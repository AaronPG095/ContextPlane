import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { performance } from 'node:perf_hooks';
import { expect, it, vi } from 'vitest';
import { indexWorkspace } from '../src/ast/indexer.js';
import { openDatabase } from '../src/store/db.js';
import { SymbolStore } from '../src/store/symbols.js';
import { symbolOutline } from '../src/tools/symbol-outline.js';

it('keeps warm symbol queries within 2x p95 at 10x corpus size', async () => {
  const resources: Array<{ root: string; db: ReturnType<typeof openDatabase> }> = [];

  async function corpus(moduleCount: number) {
    const root = mkdtempSync(join(tmpdir(), 'cgk-indexing-scaling-'));
    const db = openDatabase(':memory:');
    resources.push({ root, db });
    const store = new SymbolStore(db);
    for (let i = 0; i < moduleCount / 2; i++) {
      // Repeated declaration names exercise file-scoped lookup, while distinct
      // exports allow a global symbol search with constant result cardinality.
      writeFileSync(join(root, `target${i}.ts`),
        `export function execute() { return ${i}; }\nexport function uniqueTarget${i}() { return execute(); }\n`);
      writeFileSync(join(root, `caller${i}.ts`),
        `import { execute } from './target${i}';\nexport function run() { return execute(); }\n`);
    }
    expect(await indexWorkspace(store, root)).toMatchObject({ indexed: moduleCount });
    expect(store.listFilePaths()).toHaveLength(moduleCount);
    return store;
  }

  try {
    const stores = [await corpus(20), await corpus(200)];
    const queries = {
      search: (store: SymbolStore) => store.searchSymbols('uniqueTarget0'),
      lookup: (store: SymbolStore) => store.findSymbolInFile('target0.ts', 'execute'),
      references: (store: SymbolStore) => store.findReferences('execute', 100, 'target0.ts'),
      callers: (store: SymbolStore) => store.getImpact('target0.ts', 'execute'),
      outline: (store: SymbolStore) => symbolOutline(store, { file: 'target0.ts' }),
    };

    for (const store of stores) {
      expect(queries.search(store).map(hit => [hit.rel_path, hit.qualified_name])).toEqual([
        ['target0.ts', 'uniqueTarget0'],
      ]);
      expect(queries.lookup(store)).toMatchObject({ qualified_name: 'execute', kind: 'function', start_line: 1 });
      expect(queries.references(store).map(ref => [ref.rel_path, ref.line_no])).toEqual([
        ['caller0.ts', 2], ['target0.ts', 2],
      ]);
      expect(queries.callers(store)).toEqual({ callers: [
        { rel_path: 'caller0.ts', qualified_name: 'run', start_line: 2, depth: 1 },
        { rel_path: 'target0.ts', qualified_name: 'uniqueTarget0', start_line: 2, depth: 1 },
      ], tests: [] });
      expect(queries.outline(store)).toMatchObject({ file: 'target0.ts', symbol_count: 2 });
      expect(queries.outline(store).content).toContain('uniqueTarget0');
    }

    for (const [name, query] of Object.entries(queries)) {
      const results = stores.map(store => query(store));
      // Database-generated identities are irrelevant to declaration equality.
      if (name === 'lookup') {
        const { id, file_id, ...declaration } = queries.lookup(stores[0])!;
        expect(queries.lookup(stores[1])).toMatchObject(declaration);
      } else {
        expect(results[1]).toEqual(results[0]);
      }

      // Interleave both corpus sizes to reduce scheduler and JIT drift. Keep
      // separate p95 measurements so a slow query cannot hide in the aggregate.
      for (let i = 0; i < 200; i++) stores.forEach(query);
      const samples: number[][] = [[], []];
      for (let i = 0; i < 1000; i++) {
        for (const index of [i % 2, 1 - i % 2]) {
          const start = performance.now();
          query(stores[index]);
          samples[index].push(performance.now() - start);
        }
      }
      const [baseline, scaled] = samples.map(values => values.sort((a, b) => a - b)[Math.ceil(values.length * 0.95) - 1]);
      console.log(`${name} p95: 1x=${baseline.toFixed(6)} ms, 10x=${scaled.toFixed(6)} ms, ratio=${(scaled / baseline).toFixed(3)}x`);
      expect(scaled, `${name} p95 ratio`).toBeLessThanOrEqual(2 * baseline);
    }
  } finally {
    for (const { root, db } of resources) {
      db.close();
      rmSync(root, { recursive: true, force: true });
    }
  }
}, 60_000);

it('limits reference resolution and call synchronization to the edited dependency graph', async () => {
  const root = mkdtempSync(join(tmpdir(), 'cgk-scoped-'));
  const db = openDatabase(':memory:');
  try {
    const store = new SymbolStore(db);
    writeFileSync(join(root, 'a.ts'), 'export function a() {}');
    writeFileSync(join(root, 'b.ts'), "import { a } from './a'; a();");
    writeFileSync(join(root, 'c.ts'), 'export function c() {} c();');
    await indexWorkspace(store, root);
    const prepare = vi.spyOn(db, 'prepare');
    writeFileSync(join(root, 'a.ts'), 'export function a() { return 1; }');
    await indexWorkspace(store, root);
    const scoped = prepare.mock.calls.filter(([sql]) => sql.includes('SELECT r.id, r.ts_binding') ||
      sql.includes('INSERT INTO symbol_calls'));
    expect(scoped).toHaveLength(2);
    for (const [sql] of scoped) expect(sql).toContain('json_each(?)');
    expect(db.prepare('SELECT count(*) AS n FROM symbol_calls').get()?.n).toBe(2);
  } finally {
    db.close();
    rmSync(root, { recursive: true, force: true });
  }
});
