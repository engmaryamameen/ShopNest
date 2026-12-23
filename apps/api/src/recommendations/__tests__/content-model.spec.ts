import { buildContentModel, documentFingerprint, evaluateRankings, rankBaseline, tokenize } from '../content-model';
import { categoryPaths, toDocument, type DocumentRow } from '../catalog-snapshot';
import { document, fixtureCatalog, FIXTURE_TIME } from './fixtures';

describe('catalog content ranker', () => {
  it('learns catalog TF-IDF, favors matching features and excludes cross-department lexical traps and duplicates', () => {
    const model = buildContentModel(fixtureCatalog(), FIXTURE_TIME);
    expect(model.candidates['desk-fan'][0].id).toBe('table-fan');
    expect(model.candidates['desk-fan'].map(candidate => candidate.id)).not.toEqual(expect.arrayContaining(['desk-fan', 'duplicate', 'fan-shirt']));
    expect(model.candidates['desk-fan'][0].reason).toBe('similar_details');
    expect(model.vocabularySize).toBeGreaterThan(20);
    expect(model.candidates['desk-fan'].every(candidate => candidate.score > 0 && candidate.score <= 1)).toBe(true);
  });
  it('is deterministic across retrieval order and versions a changed catalog', () => {
    const catalog = fixtureCatalog();
    const left = buildContentModel(catalog, FIXTURE_TIME), right = buildContentModel([...catalog].reverse(), FIXTURE_TIME);
    expect(left.version).toBe(right.version);
    expect(left.candidates).toEqual(right.candidates);
    expect(buildContentModel([...catalog, document('new')], FIXTURE_TIME).version).not.toBe(left.version);
    expect(() => buildContentModel([catalog[0], catalog[0]])).toThrow('Duplicate');
  });
  it('removes HTML and stop words while retaining model numbers and non-Latin words', () => {
    expect(tokenize('<b>The</b> 12-inch Metal پنکھا')).toEqual(['12', 'inch', 'metal', 'پنکھا']);
  });
  it('respects explicit product audiences in both rankers without inferring shopper identity', () => {
    const common = { categoryId: 'watches', categoryPath: [{ id: 'watches', name: 'Watches' }, { id: 'fashion', name: 'Fashion' }] };
    const source = document('women-source', { ...common, name: 'Women’s silver strap watch' });
    const peer = document('women-peer', { ...common, name: 'Women’s digital strap watch' });
    const unisex = document('unisex', { ...common, name: 'Unisex silver strap watch' });
    const men = document('men', { ...common, name: 'Men’s silver strap watch' });
    const kids = document('kids', { ...common, name: 'Kids silver strap watch' });
    const catalog = [source, peer, unisex, men, kids];
    for (const candidates of [buildContentModel(catalog, FIXTURE_TIME).candidates[source.id], rankBaseline(source, catalog)]) {
      expect(candidates.map(candidate => candidate.id).sort()).toEqual(['unisex', 'women-peer']);
    }
  });
  it('does not treat a shared seller brand or broad department as proof of similar use', () => {
    const common = { brand: 'Solimo', categoryId: 'beauty', categoryPath: [{ id: 'beauty', name: 'Beauty' }] };
    const source = document('mouthwash', { ...common, name: 'Amazon Brand Solimo Antiseptic Mouthwash Blue Mint 1 Liter' });
    const peer = document('mint', { ...common, name: 'Amazon Brand Solimo Mouthwash Blue Mint 33 Fluid Ounces' });
    const unrelated = document('tweezer', { ...common, name: 'Amazon Brand Solimo Eyebrow Tweezer', description: source.description });
    const model = buildContentModel([source, peer, unrelated], FIXTURE_TIME);
    expect(model.candidates.mouthwash.map(candidate => candidate.id)).toEqual(['mint']);
    expect(rankBaseline(source, [peer, unrelated]).map(candidate => candidate.id)).toEqual(['mint']);
  });
  it('bounds saved candidates and retains products with no similar peers as empty rows', () => {
    const model = buildContentModel(Array.from({ length: 85 }, (_, index) => document(String(index), { name: `Distinct model ${index}` })), FIXTURE_TIME);
    expect(model.candidates['0']).toHaveLength(60);
    expect(buildContentModel([document('alone')], FIXTURE_TIME).candidates.alone).toEqual([]);
  });
  it('baseline uses category, compatible attributes and real popularity without imaginary sales', () => {
    const seed = document('source', { name: 'Source fan', attributes: ['metal', 'oscillating'] });
    const newest = document('new', { name: 'New ceiling fan', attributes: ['ceiling'], createdAt: '2026-01-02T00:00:00Z' });
    const compatible = document('old', { name: 'Older desk fan', attributes: ['metal', 'oscillating'], createdAt: '2025-01-01T00:00:00Z', soldUnits: 30 });
    expect(rankBaseline(seed, [newest, compatible], Date.parse('2026-02-01'))[0].id).toBe('old');
  });
  it('fingerprints features and taxonomy, and ignores popularity for seed compatibility', () => {
    const source = document('source');
    expect(documentFingerprint(source)).toBe(documentFingerprint({ ...source, soldUnits: 100 }));
    expect(documentFingerprint(source)).not.toBe(documentFingerprint({ ...source, attributes: ['color: red'] }));
  });
});

describe('evaluation and feature boundaries', () => {
  it('computes independently checkable Recall@K and NDCG@K, and reports missing evidence', () => {
    const metrics = evaluateRankings([{ seedId: 'seed', relevantIds: ['a', 'b'] }], () => ['x', 'a'], 2);
    expect(metrics.recallAtK).toBe(0.5);
    expect(metrics.ndcgAtK).toBeCloseTo((1 / Math.log2(3)) / (1 + 1 / Math.log2(3)));
    expect(evaluateRankings([], () => [])).toMatchObject({ queries: 0, recallAtK: null, ndcgAtK: null });
  });
  it('does not reward duplicate predictions or self-recommendation', () => {
    expect(evaluateRankings([{ seedId: 'seed', relevantIds: ['seed', 'a', 'b'] }], () => ['seed', 'a', 'a', 'b'], 2)).toMatchObject({ recallAtK: 1, ndcgAtK: 1 });
  });
  it('excludes inactive/missing ancestors and cycles, and hides raw source objects', () => {
    const paths = categoryPaths([{ id: 'root', name: 'Root', parentId: null, isActive: false }, { id: 'leaf', name: 'Leaf', parentId: 'root', isActive: true }, { id: 'cycle', name: 'Cycle', parentId: 'cycle', isActive: true }, { id: 'orphan', name: 'Orphan', parentId: 'missing', isActive: true }, { id: 'active', name: 'Active', parentId: null, isActive: true }]);
    expect([...paths.keys()]).toEqual(['active']);
    const row = { id: 'one', name: 'One', description: '', productType: null, categoryId: 'active', brand: null, createdAt: new Date(FIXTURE_TIME), updatedAt: new Date(FIXTURE_TIME), attributeValues: [], contentAttributes: [{ label: 'Hidden source object', value: { private: 'do not fit this' }, unit: null }] } as unknown as DocumentRow;
    expect(toDocument(row, paths)?.attributes.join(' ')).not.toContain('do not fit this');
    expect(toDocument({ ...row, categoryId: 'leaf' }, paths)).toBeNull();
  });
});
