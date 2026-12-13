import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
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
  execFileSync('git', ['init'], { cwd: root, stdio: 'ignore' });
  execFileSync('git', ['config', 'user.email', 'bench@example.com'], { cwd: root, stdio: 'ignore' });
  execFileSync('git', ['config', 'user.name', 'Bench'], { cwd: root, stdio: 'ignore' });
  execFileSync('git', ['add', '.'], { cwd: root, stdio: 'ignore' });
  execFileSync('git', ['commit', '-m', 'init'], { cwd: root, stdio: 'ignore' });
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
    const idx1 = new WorkspaceIndex(new SymbolStore(db1), repoDir);
    const coldRes = await runNavCycle(idx1, repoDir, coldStages);
    const cold = { ...summarize([coldRes.total], coldStages), digest: coldRes.digest };

    // 2. Warm (N=9)
    const warmSamples = [];
    const warmStages = { index: [] };
    let warmDigest = '';
    for (let i = 0; i < 9; i++) {
      const r = await runNavCycle(idx1, repoDir, warmStages);
      warmSamples.push(r.total);
      warmDigest = r.digest;
    }
    const warm = { ...summarize(warmSamples, warmStages), digest: warmDigest };
    await idx1.close();
    db1.close();

    // 3. Reopened (N=5)
    const reopenedSamples = [];
    const reopenedStages = { index: [] };
    let reopenedDigest = '';
    for (let i = 0; i < 5; i++) {
      const db = openDatabase(dbPath);
      const idx = new WorkspaceIndex(new SymbolStore(db), repoDir);
      const r = await runNavCycle(idx, repoDir, reopenedStages);
      reopenedSamples.push(r.total);
      reopenedDigest = r.digest;
      await idx.close();
      db.close();
    }
    const reopened = { ...summarize(reopenedSamples, reopenedStages), digest: reopenedDigest };

    // 4. Edited (N=5)
    const editedSamples = [];
    const editedStages = { index: [] };
    let editedDigest = '';
    const dbEdit = openDatabase(dbPath);
    const idxEdit = new WorkspaceIndex(new SymbolStore(dbEdit), repoDir);
    for (let i = 0; i < 5; i++) {
      writeFileSync(join(repoDir, 'src', 'service.ts'), [
        "import { Engine, computeScore } from './core.js';",
        `export function executeTask(n: number): number { return new Engine().run(n + ${i + 1}) + computeScore(n); }`,
      ].join('\n'));
      const r = await runNavCycle(idxEdit, repoDir, editedStages);
      editedSamples.push(r.total);
      editedDigest = r.digest;
    }
    const edited = { ...summarize(editedSamples, editedStages), digest: editedDigest };
    await idxEdit.close();
    dbEdit.close();

    // 5. Watcher fallback (N=5)
    const watchSamples = [];
    const watchStages = { index: [] };
    let watchDigest = '';
    let watcherActive = false;
    const dbWatch = openDatabase(dbPath);
    const idxWatch = new WorkspaceIndex(new SymbolStore(dbWatch), repoDir, { watch: true });
    watcherActive = idxWatch.watcherActive;
    for (let i = 0; i < 5; i++) {
      const r = await runNavCycle(idxWatch, repoDir, watchStages);
      watchSamples.push(r.total);
      watchDigest = r.digest;
    }
    const watcher_fallback = { ...summarize(watchSamples, watchStages), watcherActive, digest: watchDigest };
    await idxWatch.close();
    dbWatch.close();

    console.log(JSON.stringify({ cold, warm, reopened, edited, watcher_fallback }, null, 2));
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
