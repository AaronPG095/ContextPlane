import { describe, it, expect } from 'vitest';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { openDatabase } from '../src/store/db.js';
import { SymbolStore } from '../src/store/symbols.js';
import { indexWorkspace } from '../src/ast/indexer.js';

interface SearchTask {
  id: string;
  query: string;
  expectedDeclarations: string[];
  requiredEvidence: string[];
  negative: boolean;
}

interface SearchEvalFixtures {
  version: string;
  tuning: SearchTask[];
  heldOut: SearchTask[];
}

describe('Era 4 search evaluation fixtures (v3.4)', () => {
  const fixtures: SearchEvalFixtures = JSON.parse(
    readFileSync(resolve('benchmarks/search-eval-v1.json'), 'utf8'),
  );

  it('separates tuning and heldOut splits with valid negative cases', () => {
    expect(fixtures.version).toBe('1.0.0');
    const tuningIds = new Set(fixtures.tuning.map((t) => t.id));
    const heldOutIds = new Set(fixtures.heldOut.map((t) => t.id));
    for (const id of heldOutIds) expect(tuningIds.has(id)).toBe(false);
    expect(fixtures.heldOut.some((t) => t.negative && t.expectedDeclarations.length === 0)).toBe(true);
  });

  it('evaluates lexical search on tuning and held-out tasks with zero false positives on negative cases', async () => {
    const tempDir = mkdtempSync(join(tmpdir(), 'cgk-search-eval-test-'));
    const db = openDatabase(join(tempDir, 'eval.db'));
    const store = new SymbolStore(db);
    try {
      await indexWorkspace(store, process.cwd());
      for (const task of [...fixtures.tuning, ...fixtures.heldOut]) {
        const hits = store.searchSymbols(task.query, 10);
        if (task.negative) {
          expect(hits).toHaveLength(0);
        } else {
          const names = new Set(hits.map((h) => h.qualified_name));
          const files = new Set(hits.map((h) => h.rel_path));
          for (const decl of task.expectedDeclarations) expect(names.has(decl)).toBe(true);
          for (const file of task.requiredEvidence) expect(files.has(file)).toBe(true);
        }
      }

      process.env.CONTEXTPLANE_GRAPH_SEARCH = '1';
      try {
        for (const task of fixtures.heldOut) {
          const hits = store.searchSymbols(task.query, 10);
          if (task.negative) expect(hits).toHaveLength(0);
          else {
            const names = new Set(hits.map((h) => h.qualified_name));
            for (const decl of task.expectedDeclarations) expect(names.has(decl)).toBe(true);
          }
        }
      } finally {
        delete process.env.CONTEXTPLANE_GRAPH_SEARCH;
      }
    } finally {
      db.close();
      try {
        rmSync(tempDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
      } catch {
        // ignore Windows cleanup
      }
    }
  });
});
