import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { performance } from 'node:perf_hooks';
import { resolve } from 'node:path';
import { PrismaService } from '../prisma/prisma.service';
import { CatalogService } from '../catalog/catalog.service';
import { categoryPaths, DOCUMENT_SELECT, toDocument } from './catalog-snapshot';
import { BASELINE_VERSION, categoryAffinity, documentFingerprint, duplicateConcept, rankBaseline, tokenize } from './content-model';
import type { CatalogDocument, RankedCandidate, RecommendationModel } from './content-model';
import { readManifest, readModel } from './model-artifacts';
import { RecommendationTicketService } from './recommendation-ticket.service';
import type { RecommendationQueryDto } from './recommendation-query.dto';
import { shoppingAffinity } from './shopping-context';
import type { ShoppingContextInput, ShoppingProfile } from './shopping-context';

type Card = Awaited<ReturnType<CatalogService['getEligibleRecommendationCards']>>[number];
type ModelState = 'ready' | 'missing_model' | 'invalid_model' | 'stale_model';
type ServingCandidate = Omit<RankedCandidate, 'reason'> & { reason: string };
const MODEL_MAX_AGE_MS = 7 * 24 * 60 * 60_000;

@Injectable()
export class RecommendationsService {
  private readonly logger = new Logger(RecommendationsService.name);
  private model: RecommendationModel | null = null;
  private modelState: ModelState = 'missing_model';
  private checkedAt = 0;
  private refreshing?: Promise<void>;
  private readonly latencies: number[] = [];
  private requests = 0;
  private readonly strategies: Record<string, number> = {};

  constructor(private readonly prisma: PrismaService, private readonly catalog: CatalogService, private readonly config: ConfigService, private readonly tickets: RecommendationTicketService) {}

  private get directory() { return resolve(this.config.get<string>('app.recommendationModelDir', '.cache/recommendations')); }
  private get mode() { return this.config.get<string>('app.recommendationMode', 'tfidf'); }
  private async refreshModel() {
    if (Date.now() - this.checkedAt < 1000) return;
    if (this.refreshing) return this.refreshing;
    this.refreshing = (async () => {
      try {
        const manifest = await readManifest(this.directory);
        if (this.model?.version !== manifest.active) this.model = await readModel(this.directory, manifest.active);
        const age = Date.now() - Date.parse(this.model.builtAt);
        this.modelState = age < 0 || age > MODEL_MAX_AGE_MS ? 'stale_model' : 'ready';
      } catch (error) {
        const state = (error as NodeJS.ErrnoException).code === 'ENOENT' ? 'missing_model' : 'invalid_model';
        if (this.modelState !== state) this.logger.warn(`Recommendation model unavailable: ${state}; using category baseline`);
        this.modelState = state;
        this.model = null;
      } finally { this.checkedAt = Date.now(); }
    })().finally(() => { this.refreshing = undefined; });
    return this.refreshing;
  }
  private async context(ids: string[] | { slug: string }) {
    const [categories, rows] = await Promise.all([
      this.prisma.category.findMany({ select: { id: true, name: true, parentId: true, isActive: true } }),
      this.prisma.product.findMany({ where: { ...(Array.isArray(ids) ? { id: { in: ids } } : ids), publishStatus: 'PUBLISHED' }, take: 10, select: DOCUMENT_SELECT }),
    ]);
    const paths = categoryPaths(categories);
    const seeds = rows.flatMap(row => { const document = toDocument(row, paths); return document ? [document] : []; });
    if (Array.isArray(ids)) seeds.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
    return { seeds, paths };
  }
  private async shoppingProfile(input: ShoppingContextInput | undefined, paths: ReturnType<typeof categoryPaths>): Promise<ShoppingProfile | undefined> {
    if (!input || input.enabled === false || this.mode === 'off') return;
    const owner = input.owner;
    const searchTerms = [...new Set((input.searchTerms ?? []).map(term => term.trim()).filter(Boolean))].slice(-5);
    const searchTokens = [...new Set(searchTerms.flatMap(tokenize))].filter(term => !['amazon', 'brand', 'product', 'products'].includes(term)).slice(0, 8);
    const [cart, purchases, searches] = await Promise.all([
      owner ? this.prisma.cart.findUnique({ where: typeof owner === 'string' ? { userId: owner } : owner, select: { items: { take: 10, orderBy: { id: 'asc' }, select: { vendorOffer: { select: { productId: true } } } } } }) : null,
      typeof owner === 'string' ? this.prisma.orderItem.findMany({
        where: { order: { userId: owner, status: { not: 'CANCELLED' }, createdAt: { gte: new Date(Date.now() - 180 * 86400000) }, OR: [{ checkoutDetails: { path: ['paymentStatus'], equals: 'PAID' } }, { checkoutDetails: { path: ['paymentStatus'], equals: 'PAY_ON_FULFILLMENT' } }] }, vendorOrder: { status: { not: 'CANCELLED' } }, returnRequest: { isNot: { status: 'REFUNDED' } } },
        orderBy: { order: { createdAt: 'desc' } }, take: 12, select: { vendorOffer: { select: { productId: true } } },
      }) : [],
      searchTokens.length ? this.prisma.product.findMany({ where: { publishStatus: 'PUBLISHED', categoryId: { in: [...paths.keys()] }, OR: searchTokens.map(term => ({ name: { contains: term, mode: 'insensitive' as const } })) }, orderBy: [{ createdAt: 'desc' }, { id: 'asc' }], take: 30, select: DOCUMENT_SELECT }) : [],
    ]);
    const weights = new Map<string, number>(), reasons = new Map<string, string>();
    const add = (ids: string[], weight: number, reason: string) => [...new Set(ids)].forEach((id, index) => {
      weights.set(id, Math.min(8, (weights.get(id) ?? 0) + weight / (1 + index * 0.15)));
      reasons.set(id, reason);
    });
    const cartIds = cart?.items.map(item => item.vendorOffer.productId) ?? [], purchasedIds = purchases.map(item => item.vendorOffer.productId);
    add((input.viewedProductIds ?? []).slice(-12).reverse(), 1, 'based_on_views');
    add((input.clickedProductIds ?? []).slice(-12).reverse(), 2, 'based_on_clicks');
    add(purchasedIds, 3, 'based_on_purchases');
    add(cartIds, 3, 'based_on_cart');
    const sortedSearches = searches.map(row => ({ row, hits: searchTokens.filter(term => tokenize(row.name).includes(term)).length })).sort((a, b) => b.hits - a.hits || a.row.id.localeCompare(b.row.id));
    add(sortedSearches.slice(0, 8).map(item => item.row.id), 2.5, 'based_on_searches');
    const rows = weights.size ? await this.prisma.product.findMany({ where: { id: { in: [...weights.keys()] }, publishStatus: 'PUBLISHED' }, select: DOCUMENT_SELECT }) : [];
    const seeds = rows.flatMap(row => { const document = toDocument(row, paths); return document ? [document] : []; }).sort((a, b) => (weights.get(b.id) ?? 0) - (weights.get(a.id) ?? 0) || a.id.localeCompare(b.id)).slice(0, 30);
    return { seeds, weights, reasons, excluded: new Set([...cartIds, ...purchasedIds]), signals: { purchases: new Set(purchasedIds).size, cart: new Set(cartIds).size, views: (input.viewedProductIds ?? []).length, clicks: (input.clickedProductIds ?? []).length, searches: searchTerms.length } };
  }
  private async rank(seeds: CatalogDocument[], paths: ReturnType<typeof categoryPaths>, query: RecommendationQueryDto, placement: 'product_similar' | 'cart_discovery' | 'personal_discovery', profile?: ShoppingProfile) {
    if (query.minPriceCents != null && query.maxPriceCents != null && query.minPriceCents > query.maxPriceCents) throw new BadRequestException('Minimum price must not exceed maximum price');
    if (this.mode === 'off' || !seeds.length) return { items: [], tracking: null, meta: { modelVersion: BASELINE_VERSION, strategy: this.mode === 'off' ? 'disabled' : 'empty_context', fallback: false, placement } };
    if (this.mode === 'tfidf') await this.refreshModel();
    const model = this.modelState === 'ready' ? this.model : null;
    const known = model?.documents ? new Map(model.documents.map(document => [document.id, document])) : new Map<string, CatalogDocument>();
    const modelReady = this.mode === 'tfidf' && !!model && seeds.every(seed => model.fingerprints[seed.id] === documentFingerprint(seed));
    const strategy = modelReady ? 'tfidf' : this.mode === 'baseline' ? 'baseline_selected' : model ? 'new_or_changed_product' : this.modelState;
    // Same implementation for every placement. Cart pools blend reciprocal ranks
    // across up to ten seeds so a large category does not dominate a small one.
    const combined = new Map<string, ServingCandidate>();
    const strongestContribution = new Map<string, number>();
    const add = (ranked: RankedCandidate[], seedId: string) => ranked.forEach((candidate, index) => {
      const existing = combined.get(candidate.id);
      const score = (seeds.length > 1 ? 1 / (30 + index + 1) : candidate.score) * (placement === 'personal_discovery' ? profile?.weights.get(seedId) ?? 1 : 1);
      const reason = placement === 'personal_discovery' ? profile?.reasons.get(seedId) ?? candidate.reason : candidate.reason;
      combined.set(candidate.id, { ...candidate, reason: score >= (strongestContribution.get(candidate.id) ?? 0) ? reason : existing!.reason, score: (existing?.score ?? 0) + score });
      strongestContribution.set(candidate.id, Math.max(score, strongestContribution.get(candidate.id) ?? 0));
    });
    if (modelReady) for (const seed of seeds) add(model.candidates[seed.id] ?? [], seed.id);
    if (placement === 'personal_discovery') for (const seed of seeds) if (!profile?.excluded.has(seed.id)) {
      const score = (profile?.weights.get(seed.id) ?? 1) / 31;
      const existing = combined.get(seed.id);
      combined.set(seed.id, { id: seed.id, score: (existing?.score ?? 0) + score, reason: score >= (strongestContribution.get(seed.id) ?? 0) ? profile?.reasons.get(seed.id) ?? 'based_on_views' : existing!.reason });
    }
    const categoryIds = [...paths.keys()].filter(id => seeds.some(seed => categoryAffinity(seed, { ...seed, categoryId: id, categoryPath: paths.get(id)! }) >= 0.2));
    // Bounded, batched fallback retrieval; no catalog scan or model fit on a page view.
    const loadBaseline = async () => {
      const baselineRows = await this.prisma.product.findMany({
      where: { publishStatus: 'PUBLISHED', id: { notIn: seeds.map(seed => seed.id) }, categoryId: { in: categoryIds }, offers: { some: { status: 'ACTIVE', stockQuantity: { gt: 0 }, vendor: { status: 'APPROVED' } } } },
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }], take: 180, select: DOCUMENT_SELECT,
    });
      const baselineDocuments = baselineRows.flatMap(row => { const document = toDocument(row, paths, known.get(row.id)?.soldUnits ?? 0); return document ? [document] : []; });
      for (const document of baselineDocuments) known.set(document.id, document);
      const baseline = new Map<string, ServingCandidate>();
      for (const seed of seeds) for (const [index, candidate] of rankBaseline(seed, baselineDocuments).entries()) {
      const score = (seeds.length > 1 ? 1 / (30 + index + 1) : candidate.score) * (placement === 'personal_discovery' ? profile?.weights.get(seed.id) ?? 1 : 1);
        baseline.set(candidate.id, { ...candidate, reason: placement === 'personal_discovery' ? profile?.reasons.get(seed.id) ?? candidate.reason : candidate.reason, score: (baseline.get(candidate.id)?.score ?? 0) + score });
      }
      return baseline;
    };
    const baseline = modelReady ? new Map<string, ServingCandidate>() : await loadBaseline();
    if (!modelReady) for (const candidate of baseline.values()) combined.set(candidate.id, candidate);
    const learned = [...combined.values()].sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
    const fallback = [...baseline.values()].sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
    const candidates = [...learned, ...fallback.filter(candidate => !combined.has(candidate.id))].slice(0, 240);
    const excluded = new Set([...(placement === 'personal_discovery' ? [] : seeds.map(seed => seed.id)), ...(profile?.excluded ?? [])]);
    let eligible = await this.catalog.getEligibleRecommendationCards(candidates.map(candidate => candidate.id), [...paths.keys()], query.postalCode);
    if (!modelReady) eligible = await this.catalog.addRecommendationSignals(eligible);
    const cards = new Map(eligible.map(card => [card.id, card]));
    let ranked = candidates.flatMap(candidate => {
      const card = cards.get(candidate.id);
      if (!card || excluded.has(card.id) || (query.minPriceCents != null && card.priceCents < query.minPriceCents) || (query.maxPriceCents != null && card.priceCents > query.maxPriceCents) || (placement !== 'personal_discovery' && seeds.some(seed => duplicateConcept(seed, { name: card.name, brand: card.brand?.name ?? '' })))) return [];
      return [{ ...card, recommendation: { reason: candidate.reason, rank: 0 }, rankingScore: candidate.score }];
    });
    // The live sales signal is trusted server data and only breaks baseline ties.
    if (!modelReady) ranked = ranked.sort((a, b) => (b.rankingScore + 0.07 * Math.min(1, Math.log1p(b.soldCount ?? 0) / 6)) - (a.rankingScore + 0.07 * Math.min(1, Math.log1p(a.soldCount ?? 0) / 6)) || a.id.localeCompare(b.id));
    if (profile?.seeds.length && placement !== 'personal_discovery') {
      const maximum = Math.max(...ranked.map(card => card.rankingScore), 0.000001);
      ranked = ranked.map(card => ({ ...card, rankingScore: 0.85 * card.rankingScore / maximum + 0.15 * (known.has(card.id) ? shoppingAffinity(known.get(card.id)!, profile) : 0) })).sort((a, b) => b.rankingScore - a.rankingScore || a.id.localeCompare(b.id));
    }
    const selected: typeof ranked = [];
    const vendors = new Map<string, number>();
    const departments = new Map<string, number>();
    const admit = (card: typeof ranked[number], diverse: boolean, topicDiversity = true) => {
      const department = known.get(card.id)?.categoryPath.at(-1)?.id;
      if (selected.length >= query.limit || selected.some(other => other.id === card.id || duplicateConcept({ name: other.name, brand: other.brand?.name ?? '' }, { name: card.name, brand: card.brand?.name ?? '' })) || (diverse && (vendors.get(card.vendorId ?? '') ?? 0) >= 2) || (placement === 'personal_discovery' && topicDiversity && department && (departments.get(department) ?? 0) >= 3)) return;
      selected.push(card);
      vendors.set(card.vendorId ?? '', (vendors.get(card.vendorId ?? '') ?? 0) + 1);
      if (department) departments.set(department, (departments.get(department) ?? 0) + 1);
    };
    for (const card of ranked) admit(card, true);
    for (const card of ranked) admit(card, false);
    for (const card of ranked) admit(card, false, false);
    let filledFromBaseline = 0;
    if (modelReady && selected.length < query.limit) {
      const refill = [...(await loadBaseline()).values()].filter(candidate => !combined.has(candidate.id)).sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
      const available = new Map((await this.catalog.getEligibleRecommendationCards(refill.map(candidate => candidate.id), [...paths.keys()], query.postalCode)).map(card => [card.id, card]));
      for (const candidate of refill) {
        const card = available.get(candidate.id);
        if (!card || excluded.has(card.id) || (query.minPriceCents != null && card.priceCents < query.minPriceCents) || (query.maxPriceCents != null && card.priceCents > query.maxPriceCents) || (placement !== 'personal_discovery' && seeds.some(seed => duplicateConcept(seed, { name: card.name, brand: card.brand?.name ?? '' })))) continue;
        const before = selected.length;
        admit({ ...card, recommendation: { reason: candidate.reason, rank: 0 }, rankingScore: candidate.score }, false);
        filledFromBaseline += selected.length - before;
      }
    }
    const items = await this.catalog.addRecommendationSignals(selected.map(({ rankingScore: _score, ...card }, index) => ({ ...card, recommendation: { ...card.recommendation, rank: index + 1 } })));
    const modelVersion = modelReady ? model!.version : BASELINE_VERSION;
    const tracking = this.tickets.issue(seeds[0].id, modelVersion, items.map(card => ({ id: card.id, rank: card.recommendation.rank, reason: card.recommendation.reason })), placement);
    return { items, tracking, meta: { modelVersion, strategy: filledFromBaseline ? 'tfidf_with_baseline_fill' : strategy, fallback: this.mode === 'tfidf' && (!modelReady || filledFromBaseline > 0), placement, personalized: !!profile?.seeds.length, signals: profile?.signals } };
  }

  async forProduct(slug: string, query: RecommendationQueryDto, context?: ShoppingContextInput) {
    const started = performance.now();
    const { seeds, paths } = await this.context({ slug });
    if (!seeds.length) throw new NotFoundException('Product not found');
    const profile = await this.shoppingProfile(context, paths);
    const [result, seedCard] = await Promise.all([
      this.rank(seeds, paths, query, 'product_similar', profile),
      this.mode === 'off' ? Promise.resolve([]) : this.catalog.getEligibleRecommendationCards([seeds[0].id], [...paths.keys()], query.postalCode),
    ]);
    const vendorId = seedCard[0]?.vendorId;
    let sameVendor: Card[] = [];
    if (vendorId) {
      const ids = await this.prisma.product.findMany({ where: { id: { notIn: [seeds[0].id, ...result.items.map(card => card.id)] }, publishStatus: 'PUBLISHED', offers: { some: { vendorId, status: 'ACTIVE', stockQuantity: { gt: 0 } } } }, orderBy: [{ createdAt: 'desc' }, { id: 'asc' }], take: 24, select: { id: true } });
      sameVendor = (await this.catalog.getEligibleRecommendationCards(ids.map(row => row.id), [...paths.keys()], query.postalCode, vendorId)).filter(card => !result.items.some(other => duplicateConcept({ name: card.name, brand: card.brand?.name ?? '' }, { name: other.name, brand: other.brand?.name ?? '' }))).slice(0, 4);
    }
    const sellerItems = await this.catalog.addRecommendationSignals(sameVendor);
    this.measure(started, result.meta.strategy);
    return { related: result.items, sameVendor: sellerItems, tracking: result.tracking, meta: result.meta };
  }
  async forCart(productIds: string[], query: RecommendationQueryDto, context?: ShoppingContextInput) {
    const started = performance.now();
    const { seeds, paths } = await this.context([...new Set(productIds)]);
    const profile = await this.shoppingProfile(context, paths);
    const result = await this.rank(seeds, paths, query, 'cart_discovery', profile);
    this.measure(started, result.meta.strategy);
    return result;
  }
  async forYou(query: RecommendationQueryDto, context: ShoppingContextInput) {
    const started = performance.now();
    if (query.minPriceCents != null && query.maxPriceCents != null && query.minPriceCents > query.maxPriceCents) throw new BadRequestException('Minimum price must not exceed maximum price');
    const { paths } = await this.context([]);
    const profile = await this.shoppingProfile(context, paths);
    if (profile?.seeds.length) {
      const result = await this.rank(profile.seeds, paths, query, 'personal_discovery', profile);
      this.measure(started, result.meta.strategy);
      return result;
    }
    // Honest cold start: eligible popular products; no claim of personalization.
    const popular = await this.prisma.product.findMany({ where: { publishStatus: 'PUBLISHED', categoryId: { in: [...paths.keys()] }, offers: { some: { status: 'ACTIVE', stockQuantity: { gt: 0 }, vendor: { status: 'APPROVED' } } } }, orderBy: [{ createdAt: 'desc' }, { id: 'asc' }], take: 36, select: { id: true } });
    const eligible = this.mode === 'off' ? [] : await this.catalog.addRecommendationSignals(await this.catalog.getEligibleRecommendationCards(popular.map(item => item.id), [...paths.keys()], query.postalCode));
    const items = eligible.filter(card => (query.minPriceCents == null || card.priceCents >= query.minPriceCents) && (query.maxPriceCents == null || card.priceCents <= query.maxPriceCents)).sort((a, b) => (b.soldCount ?? 0) - (a.soldCount ?? 0) || a.id.localeCompare(b.id)).slice(0, query.limit);
    this.measure(started, 'cold_start');
    return { items, tracking: null, meta: { modelVersion: BASELINE_VERSION, strategy: this.mode === 'off' ? 'disabled' : 'cold_start', fallback: false, placement: 'personal_discovery', personalized: false } };
  }
  private measure(started: number, strategy: string) {
    this.requests++;
    this.strategies[strategy] = (this.strategies[strategy] ?? 0) + 1;
    this.latencies.push(performance.now() - started);
    if (this.latencies.length > 256) this.latencies.shift();
  }
  async diagnostics() {
    await this.refreshModel();
    const sorted = [...this.latencies].sort((a, b) => a - b);
    return {
      mode: this.mode, personalizationEnabled: this.mode !== 'off', state: this.modelState, activeVersion: this.model?.version ?? null, builtAt: this.model?.builtAt ?? null,
      catalogVersion: this.model?.catalogVersion ?? null, documentCount: this.model?.documentCount ?? 0, vocabularySize: this.model?.vocabularySize ?? 0,
      candidateCoverage: this.model?.documentCount ? Object.values(this.model.candidates).filter(items => items.length > 0).length / this.model.documentCount : null,
      runtime: { scope: 'this_process_since_start', requests: this.requests, strategies: { ...this.strategies }, sampleCount: sorted.length, p50Ms: sorted.length ? Math.round(sorted[Math.floor((sorted.length - 1) * 0.5)] * 10) / 10 : null, p95Ms: sorted.length ? Math.round(sorted[Math.floor((sorted.length - 1) * 0.95)] * 10) / 10 : null },
    };
  }
}
