import { ConfigService } from '@nestjs/config';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { RecommendationsService } from '../recommendations.service';
import { RecommendationTicketService } from '../recommendation-ticket.service';
import { activateModel, saveModel } from '../model-artifacts';
import { buildContentModel } from '../content-model';
import { categoryPaths, toDocument, type DocumentRow } from '../catalog-snapshot';
import { RecommendationQueryDto } from '../recommendation-query.dto';
import type { PrismaService } from '../../prisma/prisma.service';
import type { CatalogService } from '../../catalog/catalog.service';

describe('shared recommendation serving', () => {
  let directory: string;
  const categories = [{ id: 'root', name: 'Home', parentId: null, isActive: true }, { id: 'fans', name: 'Fans', parentId: 'root', isActive: true }];
  const rows = ['source', 'similar', 'other', 'extra'].map((id, index) => ({ id, name: index < 2 ? `${id} desk cooling fan` : `${id} ceiling fan`, description: 'Quiet cooling appliance', categoryId: 'fans', productType: null, brand: null, createdAt: new Date(), updatedAt: new Date(), attributeValues: [], contentAttributes: [] })) satisfies DocumentRow[];
  let config: ConfigService, prisma: { category: { findMany: jest.Mock }; product: { findMany: jest.Mock }; cart: { findUnique: jest.Mock }; orderItem: { findMany: jest.Mock } }, catalog: { getEligibleRecommendationCards: jest.Mock; addRecommendationSignals: jest.Mock };
  const make = () => new RecommendationsService(prisma as unknown as PrismaService, catalog as unknown as CatalogService, config, new RecommendationTicketService(config));
  const query = () => Object.assign(new RecommendationQueryDto(), { limit: 2 });
  beforeEach(async () => {
    directory = await mkdtemp(join(process.cwd(), '.recommendations-test-'));
    config = new ConfigService({ app: { recommendationModelDir: directory, jwtAccessSecret: 'test-only'.repeat(8), recommendationMode: 'tfidf' } });
    prisma = { cart: { findUnique: jest.fn().mockResolvedValue(null) }, orderItem: { findMany: jest.fn().mockResolvedValue([]) }, category: { findMany: jest.fn().mockResolvedValue(categories) }, product: { findMany: jest.fn().mockImplementation(({ where }) => {
      if (where.slug) return Promise.resolve([rows[0]]);
      if (where.id?.in) return Promise.resolve(rows.filter(row => where.id.in.includes(row.id)));
      if (where.offers?.some?.vendorId) return Promise.resolve([]);
      return Promise.resolve(rows.slice(1));
    }) } };
    catalog = { getEligibleRecommendationCards: jest.fn().mockImplementation((ids: string[]) => Promise.resolve(rows.filter(row => ids.includes(row.id)).map(row => ({ ...row, offerId: `offer-${row.id}`, vendorId: 'seller', brand: null, stockQuantity: 4, priceCents: 1000, soldCount: 0 })))), addRecommendationSignals: jest.fn().mockImplementation(items => Promise.resolve(items)) };
  });
  afterEach(async () => { await rm(directory, { recursive: true, force: true }); });
  const release = async (builtAt = new Date().toISOString()) => {
    const model = buildContentModel(rows.map(row => toDocument(row, categoryPaths(categories))!), builtAt);
    await saveModel(directory, model); await activateModel(directory, model.version);
    return model;
  };
  it('serves learned candidates with live eligibility, signed context and complete endpoint timing', async () => {
    const model = await release(), service = make();
    const result = await service.forProduct('source', query());
    expect(result.meta).toMatchObject({ modelVersion: model.version, strategy: 'tfidf', fallback: false });
    expect(result.related).toHaveLength(2);
    expect(result.related.every(card => card.id !== 'source')).toBe(true);
    expect(result.tracking?.token).toBeTruthy();
    expect(catalog.getEligibleRecommendationCards).toHaveBeenCalledWith(expect.any(Array), ['root', 'fans'], undefined);
    expect((await service.diagnostics()).runtime).toMatchObject({ requests: 1, sampleCount: 1 });
  });
  it.each(['missing', 'corrupt', 'stale'] as const)('uses the baseline when a model is %s', async state => {
    if (state === 'corrupt') await writeFile(join(directory, 'active.json'), '{invalid');
    if (state === 'stale') await release('2020-01-01T00:00:00Z');
    const result = await make().forProduct('source', query());
    expect(result.meta.fallback).toBe(true);
    expect(result.meta.modelVersion).toBe('category-attributes-v1');
    expect(result.related).toHaveLength(2);
  });
  it('falls back for a changed anchor and never trains in the request path', async () => {
    await release();
    const changed = { ...rows[0], description: 'Newly edited product details' };
    prisma.product.findMany.mockImplementation(({ where }) => Promise.resolve(where.slug ? [changed] : rows.slice(1)));
    const result = await make().forProduct('source', query());
    expect(result.meta.strategy).toBe('new_or_changed_product');
    expect(result.related).toHaveLength(2);
  });
  it('uses the same ranker for the cart, excluding every cart product and carrying the placement', async () => {
    await release();
    const result = await make().forCart(['source', 'similar', 'source'], query());
    expect(result.items.map(item => item.id)).toEqual(expect.arrayContaining(['other', 'extra']));
    expect(result.items.map(item => item.id)).not.toEqual(expect.arrayContaining(['source', 'similar']));
    expect(result.meta.placement).toBe('cart_discovery');
  });
  it('blends verified purchases and cart with recent views, clicks and searches for discovery', async () => {
    await release();
    prisma.cart.findUnique.mockResolvedValue({ items: [{ vendorOffer: { productId: 'similar' } }] });
    prisma.orderItem.findMany.mockResolvedValue([{ vendorOffer: { productId: 'source' } }]);
    const result = await make().forYou(query(), { enabled: true, owner: 'signed-in-user', viewedProductIds: ['other'], clickedProductIds: ['extra'], searchTerms: ['cooling fan'] });
    expect(result.meta).toMatchObject({ placement: 'personal_discovery', personalized: true, signals: { purchases: 1, cart: 1, views: 1, clicks: 1, searches: 1 } });
    expect(result.items.map(item => item.id).sort()).toEqual(['extra', 'other']);
    expect(prisma.orderItem.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({ order: expect.objectContaining({ userId: 'signed-in-user', status: { not: 'CANCELLED' } }), returnRequest: { isNot: { status: 'REFUNDED' } } }), take: 12 }));
  });
  it('does not read account history when personalization is paused or globally disabled', async () => {
    await release();
    const service = make();
    const result = await service.forProduct('source', query(), { enabled: false, owner: 'signed-in-user', viewedProductIds: ['other'] });
    expect(result.meta).toMatchObject({ personalized: false });
    config.set('app.recommendationMode', 'off');
    await service.forCart(['source'], query(), { enabled: true, owner: 'signed-in-user' });
    expect(prisma.orderItem.findMany).not.toHaveBeenCalled();
    expect(prisma.cart.findUnique).not.toHaveBeenCalled();
  });
  it('provides an honest cold start and never loads another account’s purchases for a guest', async () => {
    const result = await make().forYou(query(), { enabled: true, owner: { guestTokenHash: 'guest-proof' } });
    expect(result.meta).toMatchObject({ strategy: 'cold_start', personalized: false });
    expect(result.tracking).toBeNull();
    expect(prisma.orderItem.findMany).not.toHaveBeenCalled();
    expect(prisma.cart.findUnique).toHaveBeenCalledWith(expect.objectContaining({ where: { guestTokenHash: 'guest-proof' } }));
  });
  it('does not resurrect unavailable candidates and applies price constraints to live prices', async () => {
    await release();
    catalog.getEligibleRecommendationCards.mockResolvedValue([{ id: 'other', name: 'Other ceiling fan', priceCents: 1500, stockQuantity: 2, brand: null }]);
    const options = Object.assign(query(), { maxPriceCents: 1200, postalCode: '12345' });
    const result = await make().forProduct('source', options);
    expect(result.related).toEqual([]);
    expect(catalog.getEligibleRecommendationCards).toHaveBeenCalledWith(expect.any(Array), expect.any(Array), '12345');
  });
  it('can disable or force the baseline and validates reversed price bounds', async () => {
    config.set('app.recommendationMode', 'off');
    expect((await make().forCart(['source'], query())).items).toEqual([]);
    config.set('app.recommendationMode', 'baseline');
    expect((await make().forProduct('source', query())).meta).toMatchObject({ strategy: 'baseline_selected', fallback: false });
    await expect(make().forProduct('source', Object.assign(query(), { minPriceCents: 2000, maxPriceCents: 1000 }))).rejects.toThrow('Minimum price');
  });
  it('does not expose hidden or inactive seed products', async () => {
    prisma.product.findMany.mockResolvedValue([]);
    await expect(make().forProduct('hidden', query())).rejects.toThrow('Product not found');
  });
});
