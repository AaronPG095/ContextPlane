import { createHash } from 'node:crypto';
import { strict as assert } from 'node:assert';
import { parseArgs } from 'node:util';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { performance } from 'node:perf_hooks';
import { openDatabase } from '../dist/src/store/db.js';
import { SymbolStore } from '../dist/src/store/symbols.js';
import { WorkspaceIndex } from '../dist/src/ast/workspace-index.js';
import { repoMap } from '../dist/src/tools/repo-map.js';
import { symbolOutline } from '../dist/src/tools/symbol-outline.js';
import { readSymbol } from '../dist/src/tools/read-symbol.js';
import { findReferences } from '../dist/src/tools/find-references.js';

function sha256(text) {
  return createHash('sha256').update(text).digest('hex').slice(0, 12);
}

function percentile(values, p) {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return Number(sorted[idx].toFixed(2));
}

function summarize(samples, stages) {
  const stageSummary = {};
  for (const [k, vals] of Object.entries(stages)) {
    stageSummary[k] = { p50_ms: percentile(vals, 50), p95_ms: percentile(vals, 95) };
  }
  return {
    samples: samples.length,
    p50_ms: percentile(samples, 50),
    p95_ms: percentile(samples, 95),
    stages: stageSummary,
  };
}

function createFixtureRepo(root) {
  mkdirSync(join(root, 'src'), { recursive: true });
  writeFileSync(join(root, 'src', 'core.ts'), [
    'export function computeScore(value: number): number {',
    '  return value * 2 + 1;',
    '}',
    'export class Engine {',
    '  run(input: number): number { return computeScore(input); }',
    '}',
  ].join('\n'));
  writeFileSync(join(root, 'src', 'service.ts'), [
    "import { Engine, computeScore } from './core.js';",
    'export function executeTask(n: number): number {',
    '  const engine = new Engine();',
    '  return engine.run(n) + computeScore(n);',
    '}',
  ].join('\n'));
  for (let i = 0; i < 8; i++) {
    writeFileSync(join(root, 'src', `mod${i}.ts`), [
      "import { executeTask } from './service.js';",
      `export function helper${i}(x: number): number { return executeTask(x + ${i}); }`,
    ].join('\n'));
  }
}

async function runNavCycle(index, rootDir, stages) {
  const t0 = performance.now();
  const tIdx0 = performance.now();
  await index.ensureIndexed();
  stages.index.push(performance.now() - tIdx0);

  const map = repoMap(index.store, { rootDir, limit: 20 }, (stage, ms) => {
    (stages[stage] ??= []).push(ms);
  });
  const outline = symbolOutline(index.store, { file: 'src/service.ts' });
  const read = readSymbol(index.store, { rootDir, file: 'src/service.ts', symbol: 'executeTask' });
  const refs = findReferences(index.store, { symbol: 'executeTask' });
  const total = performance.now() - t0;
  const digest = sha256(`${map.content}\n---\n${outline.content}\n---\n${read.content}\n---\n${refs.content}`);
  return { total, digest };
}

async function main() {
  const { values } = parseArgs({
    options: {
      watch: { type: 'boolean' },
      'no-watch': { type: 'boolean' },
      'ttl-ms': { type: 'string', default: '0' },
      samples: { type: 'string' },
    },
  });
  assert(!(values.watch && values['no-watch']), 'Choose either --watch or --no-watch');
  const ttlMs = Number(values['ttl-ms']);
  const samples = values.samples === undefined ? undefined : Number(values.samples);
  assert(/^\d+$/.test(values['ttl-ms']) && Number.isSafeInteger(ttlMs), 'Invalid --ttl-ms');
  if (samples !== undefined) {
    assert(/^\d+$/.test(values.samples) && Number.isSafeInteger(samples) && samples > 0, 'Invalid --samples');
  }

  const baseTemp = mkdtempSync(join(tmpdir(), 'cgk-nav-prof-'));
  const prevCache = process.env.CONTEXTPLANE_CACHE_DIR;
  process.env.CONTEXTPLANE_CACHE_DIR = join(baseTemp, 'cache');
  const dbPath = join(baseTemp, 'cache', 'nav-bench.db');
  mkdirSync(join(baseTemp, 'cache'), { recursive: true });

  const repoDir = join(baseTemp, 'repo');
  try {
    createFixtureRepo(repoDir);

    // 1. Cold
    const coldStages = { index: [] };
    const db1 = openDatabase(dbPath);
    const idx1 = new WorkspaceIndex(new SymbolStore(db1), repoDir, ttlMs, undefined);
    const coldRes = await runNavCycle(idx1, repoDir, coldStages);
    const cold = { ...summarize([coldRes.total], coldStages), digest: coldRes.digest };

    // 2. Warm
    const warmSamples = [];
    const warmStages = { index: [] };
    let warmDigest = '';
    for (let i = 0; i < (samples ?? 9); i++) {
      const r = await runNavCycle(idx1, repoDir, warmStages);
      assert.equal(r.digest, cold.digest, "Warm digest mismatch");
      warmSamples.push(r.total);
      warmDigest = r.digest;
    }
    const warm = { ...summarize(warmSamples, warmStages), digest: warmDigest };
    await idx1.close();
    db1.close();

    // 3. Reopened
    const reopenedSamples = [];
    const reopenedStages = { index: [] };
    let reopenedDigest = '';
    for (let i = 0; i < (samples ?? 5); i++) {
      const db = openDatabase(dbPath);
      const idx = new WorkspaceIndex(new SymbolStore(db), repoDir, ttlMs, undefined);
      const r = await runNavCycle(idx, repoDir, reopenedStages);
      assert.equal(r.digest, cold.digest, "Reopened digest mismatch");
      reopenedSamples.push(r.total);
      reopenedDigest = r.digest;
      await idx.close();
      db.close();
    }
    const reopened = { ...summarize(reopenedSamples, reopenedStages), digest: reopenedDigest };

    // 4. Edited
    const editedSamples = [];
    const editedStages = { index: [] };
    let editedDigest = '';
    const dbEdit = openDatabase(dbPath);
    // Each edit must trigger a timed refresh even when warm runs use a cache TTL.
    const idxEdit = new WorkspaceIndex(new SymbolStore(dbEdit), repoDir, 0, undefined);
    for (let i = 0; i < (samples ?? 5); i++) {
      writeFileSync(join(repoDir, 'src', 'service.ts'), [
        "import { Engine, computeScore } from './core.js';",
        `export function executeTask(n: number): number { return new Engine().run(n + ${i + 1}) + computeScore(n); }`,
      ].join('\n'));
      const r = await runNavCycle(idxEdit, repoDir, editedStages);
      assert.notEqual(r.digest, editedDigest || cold.digest, "Edit did not change digest");
      editedSamples.push(r.total);
      editedDigest = r.digest;
    }
    const edited = { ...summarize(editedSamples, editedStages), digest: editedDigest };
    await idxEdit.close();
    dbEdit.close();

    const results = { cold, warm, reopened, edited };
    if (!values['no-watch']) {
      const watchSamples = [];
      const watchStages = { index: [] };
      const dbWatch = openDatabase(dbPath);
      const idxWatch = new WorkspaceIndex(new SymbolStore(dbWatch), repoDir, ttlMs, dbPath);
      try {
        for (let i = 0; i < (samples ?? 5); i++) {
          const r = await runNavCycle(idxWatch, repoDir, watchStages);
          assert.equal(idxWatch.watcherActive, true, 'Watcher inactive');
          assert.equal(r.digest, edited.digest, 'Watcher digest mismatch');
          watchSamples.push(r.total);
        }
        results.watcher_fallback = {
          ...summarize(watchSamples, watchStages), watcherActive: idxWatch.watcherActive, digest: edited.digest,
        };
      } finally {
        await idxWatch.close();
        dbWatch.close();
      }
    }

    console.log(JSON.stringify(results, null, 2));
  } finally {
    if (prevCache === undefined) delete process.env.CONTEXTPLANE_CACHE_DIR;
    else process.env.CONTEXTPLANE_CACHE_DIR = prevCache;
    try {
      rmSync(baseTemp, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
    } catch {
      // ignore Windows EBUSY cleanup on temp dir
    }
  }
}

await main();
