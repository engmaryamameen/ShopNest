import { PrismaClient } from '@prisma/client';
import { mkdir, open, readFile, readdir, unlink, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { performance } from 'node:perf_hooks';
import { createRequire } from 'node:module';
import type { Judgment } from '../src/recommendations/content-model.ts';

// Run the same compiled implementation as the API. Build the API first; this
// avoids a separate TypeScript loader or divergent source-module resolution.
const require = createRequire(import.meta.url);
const { buildContentModel, evaluateRankings, rankBaseline } = require('../dist/src/recommendations/content-model.js') as typeof import('../src/recommendations/content-model.ts');
const { loadCatalogSnapshot } = require('../dist/src/recommendations/catalog-snapshot.js') as typeof import('../src/recommendations/catalog-snapshot.ts');
const { activateModel, readManifest, readModel, rollbackModel, saveModel } = require('../dist/src/recommendations/model-artifacts.js') as typeof import('../src/recommendations/model-artifacts.ts');

const [command = 'help', ...args] = process.argv.slice(2);
const option = (name: string) => { const index = args.indexOf(name); return index < 0 ? undefined : args[index + 1]; };
const directory = resolve(option('--directory') ?? process.env.RECOMMENDATIONS_MODEL_DIR ?? '.cache/recommendations');
const prisma = new PrismaClient();
const print = (value: unknown) => process.stdout.write(`${JSON.stringify(value, null, 2)}\n`);

async function exclusive<T>(operation: () => Promise<T>) {
  await mkdir(directory, { recursive: true });
  const path = join(directory, '.build.lock');
  const lock = await open(path, 'wx').catch(() => { throw new Error(`A model operation is already locked at ${path}. Check the recorded process before removing a stale lock.`); });
  await lock.writeFile(String(process.pid));
  try { return await operation(); }
  finally { await lock.close(); await unlink(path); }
}
async function main() {
  if (command === 'build') return exclusive(async () => {
    const started = performance.now();
    const documents = await loadCatalogSnapshot(prisma);
    const retrievedAt = performance.now();
    if (!documents.length) throw new Error('No published products with active categories; no model activated');
    const model = buildContentModel(documents);
    await saveModel(directory, model);
    const manifest = args.includes('--no-activate') ? null : await activateModel(directory, model.version);
    print({ version: model.version, catalogVersion: model.catalogVersion, builtAt: model.builtAt, products: model.documentCount, vocabulary: model.vocabularySize, retrievalMs: Math.round(retrievedAt - started), trainingMs: model.trainingMs, totalMs: Math.round(performance.now() - started), candidateCoverage: Object.values(model.candidates).filter(items => items.length).length / model.documentCount, manifest });
  });
  if (command === 'activate') return exclusive(async () => print(await activateModel(directory, args[0])));
  if (command === 'rollback') return exclusive(async () => print(await rollbackModel(directory)));
  if (command === 'list') {
    const manifest = await readManifest(directory).catch(() => null);
    const versions = (await readdir(directory).catch((error: NodeJS.ErrnoException) => { if (error.code === 'ENOENT') return []; throw error; })).filter(file => /^tfidf-v1-[a-f0-9]{16}\.json$/.test(file));
    print({ manifest, versions: versions.map(file => file.slice(0, -5)).sort() });
    return;
  }
  if (command === 'evaluate') {
    const version = option('--version') ?? (await readManifest(directory)).active;
    const model = await readModel(directory, version);
    const documents = new Map(model.documents.map(document => [document.id, document]));
    const judgmentsPath = option('--judgments');
    let judgments: Judgment[], evidence: string, excludedColdStartQueries = 0;
    if (judgmentsPath) {
      const input = JSON.parse(await readFile(resolve(judgmentsPath), 'utf8')) as { label: string; queries: Judgment[] };
      if (!input.label || !Array.isArray(input.queries) || input.queries.some(query => !documents.has(query.seedId) || !Array.isArray(query.relevantIds) || query.relevantIds.some(id => !documents.has(id)))) throw new Error('Judgments must name their evidence and reference only products in this model snapshot');
      judgments = input.queries;
      evidence = input.label;
    } else {
      const since = new Date(option('--since') ?? model.builtAt);
      const until = new Date(option('--until') ?? Date.now());
      if (!Number.isFinite(since.getTime()) || !Number.isFinite(until.getTime()) || since >= until || new Date(model.builtAt) > since) throw new Error('Temporal evaluation requires model.builtAt <= since < until; use a model retained before the test period');
      const interactions = await prisma.recommendationInteraction.findMany({ where: { placement: 'product_similar', servedAt: { gte: since, lt: until }, clickedAt: { gte: since, lt: until } }, select: { seedProductId: true, productId: true, requestId: true } });
      const grouped = new Map<string, Judgment>();
      for (const event of interactions) {
        if (!documents.has(event.seedProductId) || !documents.has(event.productId)) { excludedColdStartQueries++; continue; }
        const key = `${event.requestId}:${event.seedProductId}`;
        const query = grouped.get(key) ?? { seedId: event.seedProductId, relevantIds: [] };
        query.relevantIds.push(event.productId);
        grouped.set(key, query);
      }
      judgments = [...grouped.values()];
      evidence = 'Temporal replay of real post-snapshot clicks; exposure-biased observational evidence, not a randomized quality comparison';
    }
    const baseline = evaluateRankings(judgments, id => rankBaseline(documents.get(id)!, model.documents, Date.parse(model.builtAt)).map(candidate => candidate.id));
    const content = evaluateRankings(judgments, id => model.candidates[id]?.map(candidate => candidate.id) ?? []);
    const report = { modelVersion: model.version, catalogVersion: model.catalogVersion, evaluatedAt: new Date().toISOString(), evidence, excludedColdStartQueries, baseline, content, limitation: judgments.length ? 'This evaluates catalog similarity, not the activity blend. Offline relevance is not evidence of conversion uplift; marketplace eligibility must be tested live.' : 'No eligible evaluation history. Quality and conversion gains have not been established.' };
    const output = option('--output');
    if (output) await writeFile(resolve(output), JSON.stringify(report, null, 2));
    print(report);
    return;
  }
  if (command === 'prune-events') {
    print(await prisma.recommendationInteraction.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - 30 * 86400000) } } }));
    return;
  }
  print({ usage: ['build [--no-activate]', 'list', 'activate VERSION', 'rollback', 'evaluate [--judgments FILE | --since ISO --until ISO] [--version VERSION] [--output FILE]', 'prune-events'], directory });
}
try { await main(); }
catch (error) { process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`); process.exitCode = 1; }
finally { await prisma.$disconnect(); }
