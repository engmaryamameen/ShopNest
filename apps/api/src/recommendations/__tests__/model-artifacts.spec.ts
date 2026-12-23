import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { activateModel, readManifest, readModel, rollbackModel, saveModel } from '../model-artifacts';
import { buildContentModel } from '../content-model';
import { document, fixtureCatalog, FIXTURE_TIME } from './fixtures';

describe('versioned recommendation releases', () => {
  let directory: string;
  beforeEach(async () => { directory = await mkdtemp(join(process.cwd(), '.recommendations-test-')); });
  afterEach(async () => { await rm(directory, { recursive: true, force: true }); });
  it('can refresh an unchanged catalog without overwriting a retained release', async () => {
    const original = buildContentModel(fixtureCatalog(), FIXTURE_TIME);
    const refreshed = buildContentModel(fixtureCatalog(), '2026-12-23T03:00:00.000Z');
    expect(refreshed.catalogVersion).toBe(original.catalogVersion);
    expect(refreshed.version).not.toBe(original.version);
    expect(refreshed.candidates).toEqual(original.candidates);
    await saveModel(directory, original); await activateModel(directory, original.version);
    await saveModel(directory, refreshed); await activateModel(directory, refreshed.version);
    expect((await readModel(directory, refreshed.version)).builtAt).toBe(refreshed.builtAt);
    expect((await rollbackModel(directory)).active).toBe(original.version);
  });
  it('keeps immutable snapshots and atomically switches between current and previous models', async () => {
    const original = buildContentModel(fixtureCatalog(), FIXTURE_TIME);
    const next = buildContentModel([...fixtureCatalog(), document('new')], FIXTURE_TIME);
    await saveModel(directory, original);
    const firstBytes = await readFile(join(directory, `${original.version}.json`), 'utf8');
    await saveModel(directory, { ...original, trainingMs: 999 });
    expect(await readFile(join(directory, `${original.version}.json`), 'utf8')).toBe(firstBytes);
    await activateModel(directory, original.version);
    await saveModel(directory, next);
    expect(await activateModel(directory, next.version)).toEqual({ active: next.version, previous: original.version });
    expect(await rollbackModel(directory)).toEqual({ active: original.version, previous: next.version });
    expect(await readModel(directory, original.version)).toMatchObject({ version: original.version });
  });
  it('rejects incompatible or invalid artifacts and path traversal before changing the release', async () => {
    await expect(readModel(directory, '../secrets')).rejects.toThrow('Invalid model version');
    const original = buildContentModel(fixtureCatalog(), FIXTURE_TIME);
    await saveModel(directory, original);
    await activateModel(directory, original.version);
    await expect(rollbackModel(directory)).rejects.toThrow('No previous');
    const badVersion = 'tfidf-v1-0000000000000000';
    await writeFile(join(directory, `${badVersion}.json`), JSON.stringify({ ...original, version: badVersion, schemaVersion: 99 }));
    await expect(activateModel(directory, badVersion)).rejects.toThrow('Incompatible');
    expect((await readManifest(directory)).active).toBe(original.version);
  });
  it('rejects truncated content and non-finite or unknown candidates', async () => {
    const original = buildContentModel(fixtureCatalog(), FIXTURE_TIME);
    await saveModel(directory, original);
    const file = join(directory, `${original.version}.json`);
    await writeFile(file, JSON.stringify({ ...original, documents: original.documents.slice(1) }));
    await expect(readModel(directory, original.version)).rejects.toThrow();
    original.candidates[original.documents[0].id] = [{ id: 'unknown', score: 1, reason: 'same_category' }];
    await writeFile(file, JSON.stringify(original));
    await expect(readModel(directory, original.version)).rejects.toThrow('Invalid model candidates');
  });
  it('can activate a serving-compatible v1 artifact for rollback', async () => {
    const original = buildContentModel(fixtureCatalog(), FIXTURE_TIME);
    const legacy = { ...original, featureVersion: 'catalog-text-v1', version: `tfidf-v1-${original.catalogVersion.slice(0, 16)}` };
    await saveModel(directory, legacy);
    await activateModel(directory, legacy.version);
    await saveModel(directory, original);
    await activateModel(directory, original.version);
    expect((await rollbackModel(directory)).active).toBe(legacy.version);
  });
});
