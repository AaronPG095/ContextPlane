import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it, vi } from 'vitest';
import { indexWorkspace } from '../src/ast/indexer.js';
import { openDatabase } from '../src/store/db.js';
import { QueryMemoCache } from '../src/store/query-memo.js';
import { SymbolStore } from '../src/store/symbols.js';
import { assembleEvidenceSet } from '../src/tools/evidence-set.js';

it('reuses evidence and impact until a new caller bumps the generation', async () => {
  const rootDir = mkdtempSync(join(tmpdir(), 'cgk-memo-'));
  const db = openDatabase(join(rootDir, 'index.db'));
  const store = new SymbolStore(db);
  const input = { rootDir, file: 'core.ts', symbol: 'compute' };
  try {
    writeFileSync(join(rootDir, input.file), 'export function compute() { return 1; }\n');
    await indexWorkspace(store, rootDir);
    const generation = store.getGeneration();
    const impact = vi.spyOn(store, 'getImpact');
    const first = assembleEvidenceSet(store, input);
    expect(first.callersCount).toBe(0);
    expect(assembleEvidenceSet(store, { ...input })).toBe(first);
    expect(impact).toHaveBeenCalledTimes(1);
    expect(assembleEvidenceSet(store, { ...input, maxChars: 400 })).not.toBe(first);
    expect(impact.mock.results[1].value).toBe(impact.mock.results[0].value);

    writeFileSync(join(rootDir, 'caller.ts'),
      "import { compute } from './core.js';\nexport function run() { return compute(); }\n");
    await indexWorkspace(store, rootDir);
    expect(store.getGeneration()).toBeGreaterThan(generation);
    const updated = assembleEvidenceSet(store, input);
    expect(updated.callersCount).toBe(1);
    expect(updated.content).toContain('caller.ts');
    expect(assembleEvidenceSet(store, input)).toBe(updated);
  } finally {
    db.close();
    rmSync(rootDir, { recursive: true, force: true, maxRetries: 5 });
  }
});

it('bounds entries per store and evicts the oldest insertion even after a hit', () => {
  const db = openDatabase(':memory:');
  try {
    const store = new SymbolStore(db);
    const cache = new QueryMemoCache<number | undefined>(2);
    const compute = vi.fn(() => undefined);
    cache.getOrCompute(store, 'a', compute);
    cache.getOrCompute(store, 'b', () => 2);
    cache.getOrCompute(store, 'a', compute);
    expect(compute).toHaveBeenCalledTimes(1);
    cache.getOrCompute(store, 'c', () => 3);
    expect(cache.getOrCompute(store, 'b', () => 4)).toBe(2);
    expect(cache.getOrCompute(store, 'a', () => 5)).toBe(5);
    expect(cache.getOrCompute(new SymbolStore(db), 'a', () => 6)).toBe(6);
  } finally {
    db.close();
  }
});
