import { createHash } from 'node:crypto';

export const FEATURE_VERSION = 'catalog-text-v3';
export const BASELINE_VERSION = 'category-attributes-v1';
export const MODEL_VERSION = 'tfidf-v1';
export const CANDIDATE_LIMIT = 60;

export type CatalogDocument = {
  id: string;
  name: string;
  description: string;
  brand: string;
  productType: string;
  categoryId: string;
  /** Leaf first, department last. Only active ancestry is admitted. */
  categoryPath: Array<{ id: string; name: string }>;
  attributes: string[];
  createdAt: string;
  updatedAt: string;
  soldUnits: number;
};
export type RankedCandidate = { id: string; score: number; reason: 'similar_details' | 'same_category' | 'related_category' };
export type RecommendationModel = {
  schemaVersion: 1;
  featureVersion: string;
  version: string;
  builtAt: string;
  catalogVersion: string;
  documentCount: number;
  vocabularySize: number;
  documents: CatalogDocument[];
  fingerprints: Record<string, string>;
  candidates: Record<string, RankedCandidate[]>;
  trainingMs: number;
};

// Kept deliberately small: model numbers and material names are useful features.
const STOP_WORDS = new Set('a an and are as at be by for from in into is it its of on or our that the their these this to with you your product products item items features description'.split(' '));
const TITLE_BOILERPLATE = new Set('amazon brand basics essentials essential pack count piece pieces inch inches ml oz fluid ounce ounces liter litre size new original professional'.split(' '));
export function tokenize(text: string): string[] {
  return (text.replace(/<[^>]*>/g, ' ').normalize('NFKC').toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [])
    .filter(word => word.length > 1 && word.length <= 48 && !STOP_WORDS.has(word));
}
export const documentFingerprint = (document: CatalogDocument) => createHash('sha256')
  .update(JSON.stringify({ ...document, soldUnits: 0 })).digest('hex');

/** Weight fields before sublinear TF; fit smoothed IDF on this catalog snapshot. */
function features(document: CatalogDocument): Map<string, number> {
  const terms = new Map<string, number>();
  const add = (text: string, weight: number) => {
    for (const term of tokenize(text)) terms.set(term, (terms.get(term) ?? 0) + weight);
  };
  add(document.name, 4);
  add(document.description.slice(0, 12_000), 1);
  add(document.brand, 2);
  add(document.productType, 3);
  add(document.categoryPath.map(category => category.name).join(' '), 2);
  for (const attribute of document.attributes.slice(0, 64)) add(attribute, 2);
  return terms;
}
function cosine(left: Map<string, number>, right: Map<string, number>): number {
  if (left.size > right.size) return cosine(right, left);
  let score = 0;
  for (const [term, value] of left) score += value * (right.get(term) ?? 0);
  return score;
}
function overlap(left: string[], right: string[]) {
  const a = new Set(left), b = new Set(right);
  if (!a.size || !b.size) return 0;
  return [...a].filter(term => b.has(term)).length / new Set([...a, ...b]).size;
}
function identityTerms(document: Pick<CatalogDocument, 'name' | 'brand'>) {
  const brand = new Set(tokenize(document.brand));
  return tokenize(document.name).filter(term => !brand.has(term) && !TITLE_BOILERPLATE.has(term) && !/^\d+$/.test(term));
}
function peerEvidence(document: CatalogDocument) {
    const words = new Set(tokenize(`${document.name} ${document.categoryPath.map(category => category.name).join(' ')}`));
    const audience = new Set([
      ...(['men', 'mens'].some(word => words.has(word)) ? ['men'] : []),
      ...(['women', 'womens'].some(word => words.has(word)) ? ['women'] : []),
      ...(['kids', 'children', 'boys', 'girls', 'baby', 'babies'].some(word => words.has(word)) ? ['kids'] : []),
      ...(words.has('unisex') ? ['men', 'women'] : []),
    ]);
    return { audience, identity: identityTerms(document) };
}
function plausiblePeer(seed: CatalogDocument, candidate: CatalogDocument, evidence: Map<string, ReturnType<typeof peerEvidence>>) {
  const left = evidence.get(seed.id)!, right = evidence.get(candidate.id)!;
  const leftAudience = left.audience, rightAudience = right.audience;
  // Use explicit product labels, never infer the shopper's gender or age.
  if (leftAudience.size && rightAudience.size && ![...leftAudience].some(value => rightAudience.has(value))) return false;
  // A department is too broad to establish similarity (e.g. hair cream and
  // tweezers). Broad/mismatched leaves need product-name evidence as well.
  return (seed.categoryPath.length > 1 && seed.categoryId === candidate.categoryId) || overlap(left.identity, right.identity) >= 0.08;
}
export function sameDepartment(left: CatalogDocument, right: CatalogDocument) {
  const department = left.categoryPath.at(-1)?.id;
  return !!department && department === right.categoryPath.at(-1)?.id;
}
export function categoryAffinity(left: CatalogDocument, right: CatalogDocument) {
  if (left.categoryId === right.categoryId) return 1;
  const shared = left.categoryPath.findIndex(category => right.categoryPath.some(other => other.id === category.id));
  return shared < 0 ? 0 : 1 / (shared + 2 + right.categoryPath.findIndex(category => category.id === left.categoryPath[shared].id));
}
/** Canonical products already collapse seller listings. Also suppress identical imports. */
export function duplicateConcept(left: Pick<CatalogDocument, 'name' | 'brand'>, right: Pick<CatalogDocument, 'name' | 'brand'>) {
  const a = tokenize(left.name), b = tokenize(right.name);
  return a.length > 0 && (a.join(' ') === b.join(' ') || (left.brand === right.brand && overlap(a, b) >= 0.92));
}
function order(candidates: RankedCandidate[]) {
  return candidates.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
}
export function rankBaseline(seed: CatalogDocument, documents: CatalogDocument[], now = Date.now()): RankedCandidate[] {
  const evidence = new Map([seed, ...documents].map(document => [document.id, peerEvidence(document)]));
  return order(documents.filter(document => document.id !== seed.id && sameDepartment(seed, document) && plausiblePeer(seed, document, evidence) && !duplicateConcept(seed, document)).map(document => {
    const category = categoryAffinity(seed, document);
    const attributes = overlap(tokenize(seed.attributes.join(' ')), tokenize(document.attributes.join(' ')));
    const popularity = Math.min(1, Math.log1p(Math.max(0, document.soldUnits)) / 6);
    const ageDays = Math.max(0, (now - Date.parse(document.createdAt)) / 86400000);
    return { id: document.id, score: 0.65 * category + 0.2 * attributes + 0.05 * Number(!!seed.brand && seed.brand === document.brand) + 0.07 * popularity + 0.03 / (1 + ageDays / 30), reason: seed.categoryId === document.categoryId ? 'same_category' as const : 'related_category' as const };
  }));
}

export function buildContentModel(input: CatalogDocument[], builtAt = new Date().toISOString()): RecommendationModel {
  const started = performance.now();
  const documents = [...input].sort((a, b) => a.id.localeCompare(b.id));
  const evidence = new Map(documents.map(document => [document.id, peerEvidence(document)]));
  if (new Set(documents.map(document => document.id)).size !== documents.length) throw new Error('Duplicate product IDs in catalog snapshot');
  const terms = documents.map(features);
  const frequencies = new Map<string, number>();
  for (const termsForDocument of terms) for (const term of termsForDocument.keys()) frequencies.set(term, (frequencies.get(term) ?? 0) + 1);
  const vectors = terms.map(documentTerms => {
    const vector = new Map<string, number>();
    let squaredNorm = 0;
    for (const [term, count] of documentTerms) {
      const value = (1 + Math.log(count)) * (Math.log((1 + documents.length) / (1 + frequencies.get(term)!)) + 1);
      vector.set(term, value);
      squaredNorm += value * value;
    }
    const norm = Math.sqrt(squaredNorm) || 1;
    for (const [term, value] of vector) vector.set(term, value / norm);
    return vector;
  });
  const titleVectors = documents.map(document => {
    const vector = new Map<string, number>();
    for (const term of identityTerms(document)) vector.set(term, Math.log((1 + documents.length) / (1 + (frequencies.get(term) ?? 0))) + 1);
    const norm = Math.sqrt([...vector.values()].reduce((sum, value) => sum + value * value, 0)) || 1;
    for (const [term, value] of vector) vector.set(term, value / norm);
    return vector;
  });
  // Department blocks bound comparisons and prevent irrelevant cross-department matches.
  const departments = new Map<string, number[]>();
  documents.forEach((document, index) => {
    const department = document.categoryPath.at(-1)?.id;
    if (department) departments.set(department, [...(departments.get(department) ?? []), index]);
  });
  const candidates: RecommendationModel['candidates'] = Object.create(null);
  const fingerprints: RecommendationModel['fingerprints'] = Object.create(null);
  documents.forEach((seed, index) => {
    fingerprints[seed.id] = documentFingerprint(seed);
    const pool = departments.get(seed.categoryPath.at(-1)?.id ?? '') ?? [];
    candidates[seed.id] = order(pool.filter(other => other !== index && plausiblePeer(seed, documents[other], evidence) && !duplicateConcept(seed, documents[other])).map(other => {
      const document = documents[other];
      const content = 0.45 * cosine(vectors[index], vectors[other]) + 0.55 * cosine(titleVectors[index], titleVectors[other]);
      const affinity = categoryAffinity(seed, document);
      return { id: document.id, score: Math.round((0.72 * content + 0.25 * affinity + 0.03 * Number(!!seed.brand && seed.brand === document.brand)) * 1e6) / 1e6, reason: content >= 0.15 ? 'similar_details' as const : seed.categoryId === document.categoryId ? 'same_category' as const : 'related_category' as const };
    })).slice(0, CANDIDATE_LIMIT);
  });
  const catalogVersion = createHash('sha256').update(JSON.stringify(documents)).digest('hex');
  // A verified rebuild of an unchanged catalog is a fresh immutable release,
  // rather than leaving that catalog permanently stale after the age limit.
  const releaseVersion = createHash('sha256').update(`${MODEL_VERSION}:${FEATURE_VERSION}:${catalogVersion}:${builtAt}`).digest('hex').slice(0, 16);
  return { schemaVersion: 1, featureVersion: FEATURE_VERSION, version: `${MODEL_VERSION}-${releaseVersion}`, catalogVersion, builtAt, documents, fingerprints, candidates, documentCount: documents.length, vocabularySize: frequencies.size, trainingMs: Math.round(performance.now() - started) };
}

export type Judgment = { seedId: string; relevantIds: string[] };
/** Macro metrics; empty queries are excluded explicitly, never counted as success. */
export function evaluateRankings(queries: Judgment[], rank: (seedId: string) => string[], k = 6) {
  let recall = 0, ndcg = 0, count = 0, nonEmpty = 0;
  for (const query of queries) {
    const relevant = new Set(query.relevantIds.filter(id => id !== query.seedId));
    if (!relevant.size) continue;
    const result = [...new Set(rank(query.seedId))].filter(id => id !== query.seedId).slice(0, k);
    if (result.length) nonEmpty++;
    const hits = result.filter(id => relevant.has(id)).length;
    recall += hits / relevant.size;
    const dcg = result.reduce((sum, id, index) => sum + (relevant.has(id) ? 1 / Math.log2(index + 2) : 0), 0);
    const ideal = Array.from({ length: Math.min(k, relevant.size) }, (_, index) => 1 / Math.log2(index + 2)).reduce((sum, value) => sum + value, 0);
    ndcg += dcg / ideal;
    count++;
  }
  return { queries: count, k, recallAtK: count ? recall / count : null, ndcgAtK: count ? ndcg / count : null, queryCoverage: count ? nonEmpty / count : null };
}
