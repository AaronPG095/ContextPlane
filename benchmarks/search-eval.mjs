import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { openDatabase } from '../dist/src/store/db.js';
import { SymbolStore } from '../dist/src/store/symbols.js';
import { indexWorkspace } from '../dist/src/ast/indexer.js';

const fixtures = JSON.parse(readFileSync(resolve('benchmarks/search-eval-v1.json'), 'utf8'));

function evaluateSplit(store, tasks) {
  let passed = 0;
  const details = [];
  for (const task of tasks) {
    const hits = store.searchSymbols(task.query, 10);
    if (task.negative) {
      const ok = hits.length === 0;
      if (ok) passed++;
      details.push({ id: task.id, query: task.query, ok, hits: hits.length });
    } else {
      const names = new Set(hits.map((h) => h.qualified_name));
      const files = new Set(hits.map((h) => h.rel_path));
      const ok = task.expectedDeclarations.every((d) => names.has(d))
        && task.requiredEvidence.every((f) => files.has(f));
      if (ok) passed++;
      details.push({ id: task.id, query: task.query, ok, hits: hits.length });
    }
  }
  return { total: tasks.length, passed, details };
}

async function runMode(mode, envOverrides) {
  const prev = {};
  for (const [k, v] of Object.entries(envOverrides)) {
    prev[k] = process.env[k];
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
  const tempDir = mkdtempSync(join(tmpdir(), `cgk-search-${mode}-`));
  const dbPath = join(tempDir, 'eval.db');
  const db = openDatabase(dbPath);
  const store = new SymbolStore(db);
  try {
    await indexWorkspace(store, process.cwd());
    const tuning = evaluateSplit(store, fixtures.tuning);
    const heldOut = evaluateSplit(store, fixtures.heldOut);
    return { mode, tuning, heldOut };
  } finally {
    db.close();
    for (const [k, v] of Object.entries(prev)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
    try {
      rmSync(tempDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
    } catch {
      // ignore Windows cleanup
    }
  }
}

async function main() {
  const lexical = await runMode('lexical', { CONTEXTPLANE_SEMANTIC: undefined, CONTEXTPLANE_GRAPH_SEARCH: undefined });
  const hybrid = await runMode('hybrid', { CONTEXTPLANE_SEMANTIC: '1', CONTEXTPLANE_GRAPH_SEARCH: undefined });
  const graph = await runMode('graph_assisted', { CONTEXTPLANE_SEMANTIC: undefined, CONTEXTPLANE_GRAPH_SEARCH: '1' });
  console.log(JSON.stringify({ version: fixtures.version, results: [lexical, hybrid, graph] }, null, 2));
}

await main();
