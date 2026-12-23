import { mkdir, readFile, rename, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { CANDIDATE_LIMIT, documentFingerprint } from './content-model';
import type { RecommendationModel } from './content-model';

export type ModelManifest = { active: string; previous: string | null };
const validVersion = (version: string) => /^tfidf-v1-[a-f0-9]{16}$/.test(version);
export async function readManifest(directory: string): Promise<ModelManifest> {
  const value = JSON.parse(await readFile(join(directory, 'active.json'), 'utf8')) as ModelManifest;
  if (!validVersion(value.active) || (value.previous !== null && !validVersion(value.previous))) throw new Error('Invalid model manifest');
  return value;
}
export async function readModel(directory: string, version: string): Promise<RecommendationModel> {
  if (!validVersion(version)) throw new Error('Invalid model version');
  const path = join(directory, `${version}.json`);
  if ((await stat(path)).size > 64 * 1024 * 1024) throw new Error('Model artifact exceeds 64 MiB');
  const model = JSON.parse(await readFile(path, 'utf8')) as RecommendationModel;
  if (model.schemaVersion !== 1 || !['catalog-text-v1', 'catalog-text-v2', 'catalog-text-v3'].includes(model.featureVersion) || model.version !== version || !Array.isArray(model.documents) || !model.candidates || !model.fingerprints || !Number.isFinite(Date.parse(model.builtAt)) || model.documentCount !== model.documents.length || !Number.isInteger(model.vocabularySize) || model.vocabularySize < 0) throw new Error('Incompatible model artifact');
  const digest = createHash('sha256').update(JSON.stringify(model.documents)).digest('hex');
  // v1 artifacts used the catalog digest directly. Their serving schema is
  // compatible, so an operator can still roll back to that earlier release.
  const legacy = model.featureVersion === 'catalog-text-v1' ? digest.slice(0, 16) : createHash('sha256').update(`tfidf-v1:${model.featureVersion}:${digest}`).digest('hex').slice(0, 16);
  const expected = createHash('sha256').update(`tfidf-v1:${model.featureVersion}:${digest}:${model.builtAt}`).digest('hex').slice(0, 16);
  const ids = new Set(model.documents.map(document => document.id));
  if (model.catalogVersion !== digest || ![expected, legacy].some(hash => version === `tfidf-v1-${hash}`) || ids.size !== model.documentCount) throw new Error('Invalid model integrity');
  for (const document of model.documents) {
    const candidates = model.candidates[document.id];
    if (typeof document.id !== 'string' || !document.id || model.fingerprints[document.id] !== documentFingerprint(document) || !Array.isArray(candidates) || candidates.length > CANDIDATE_LIMIT || new Set(candidates.map(candidate => candidate.id)).size !== candidates.length || candidates.some(candidate => candidate.id === document.id || !ids.has(candidate.id) || !Number.isFinite(candidate.score) || candidate.score < 0 || !['similar_details', 'same_category', 'related_category'].includes(candidate.reason))) throw new Error('Invalid model candidates');
  }
  return model;
}
async function atomicJson(path: string, value: unknown) {
  const temporary = `${path}.${randomUUID()}.tmp`;
  await writeFile(temporary, JSON.stringify(value), { mode: 0o600, flag: 'wx' });
  await rename(temporary, path);
}
export async function saveModel(directory: string, model: RecommendationModel) {
  await mkdir(directory, { recursive: true });
  const path = join(directory, `${model.version}.json`);
  // Content-derived version names are immutable. Repeated builds are harmless.
  try { await writeFile(path, JSON.stringify(model), { flag: 'wx', mode: 0o600 }); }
  catch (error) { if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error; }
}
export async function activateModel(directory: string, version: string): Promise<ModelManifest> {
  await readModel(directory, version);
  let previous: ModelManifest | null = null;
  try { previous = await readManifest(directory); }
  catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error; }
  if (previous?.active === version) return previous;
  const manifest = { active: version, previous: previous?.active ?? null };
  await atomicJson(join(directory, 'active.json'), manifest);
  return manifest;
}
export async function rollbackModel(directory: string) {
  const manifest = await readManifest(directory);
  if (!manifest.previous) throw new Error('No previous model to roll back to');
  return activateModel(directory, manifest.previous);
}
