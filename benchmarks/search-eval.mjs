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

async function main() {
  const tempDir = mkdtempSync(join(tmpdir(), 'cgk-search-eval-'));
  const dbPath = join(tempDir, 'eval.db');
  const db = openDatabase(dbPath);
  const store = new SymbolStore(db);
  try {
    await indexWorkspace(store, process.cwd());
    const tuning = evaluateSplit(store, fixtures.tuning);
    const heldOut = evaluateSplit(store, fixtures.heldOut);
    console.log(JSON.stringify({ version: fixtures.version, mode: 'lexical', tuning, heldOut }, null, 2));
  } finally {
    db.close();
    try {
      rmSync(tempDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
    } catch {
      // ignore Windows cleanup
    }
  }
}

await main();
