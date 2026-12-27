import { mkdtempSync, readFileSync, renameSync, rmSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it, vi } from 'vitest';
import { indexWorkspace } from '../src/ast/indexer.js';
import { openDatabase } from '../src/store/db.js';
import { SymbolStore } from '../src/store/symbols.js';

const seed = 0x94c0ffee;

function seededRandom() {
  let state = seed;
  return (length: number) => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) % length;
  };
}

function sorted<T>(rows: T[]): T[] {
  return rows.sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
}

function snapshot(db: ReturnType<typeof openDatabase>, store: SymbolStore) {
  // Database-local IDs and indexing timestamps differ across independent builds.
  const files = db.prepare('SELECT * FROM files').all();
  const paths = new Map(files.map(file => [file.id, file.rel_path]));
  const symbols = db.prepare('SELECT * FROM symbols').all();
  const identities = new Map(symbols.map(symbol => [symbol.id, [
    paths.get(symbol.file_id), symbol.qualified_name, symbol.kind,
    symbol.start_line, symbol.end_line, symbol.ts_name_offset, symbol.signature,
  ]]));
  const identity = (id: import('node:sqlite').SQLOutputValue) => id === null ? null : identities.get(id);
  const refs = db.prepare('SELECT * FROM effective_symbol_refs').all();
  const normalizedRefs = new Map(refs.map(({ id, file_id, target_symbol_id, ...ref }) => [id, {
    path: paths.get(file_id), ...ref, target: identity(target_symbol_id),
  }]));
  return {
    files: sorted(files.map(({ id, indexed_at, mtime_ms, stat_key, ...file }) => file)),
    symbols: sorted(symbols.map(({ id, file_id, parent_id, ...symbol }) => ({
      path: paths.get(file_id), ...symbol, parent: identity(parent_id),
    }))),
    references: sorted([...normalizedRefs.values()]),
    calls: sorted(db.prepare('SELECT * FROM symbol_calls').all().map(call => ({
      reference: normalizedRefs.get(call.ref_id),
      caller: identity(call.caller_symbol_id), callee: identity(call.callee_symbol_id),
    }))),
    graphEdges: sorted(store.getRepoMapGraph().references.map(edge => ({
      path: paths.get(edge.file_id), target: identity(edge.symbol_id),
    }))),
  };
}

it('invalidates an unchanged caller when deleting one ambiguous import candidate', async () => {
  const root = mkdtempSync(join(tmpdir(), 'cgk-ambiguous-'));
  const db = openDatabase(':memory:');
  const store = new SymbolStore(db);
  try {
    for (const file of ['base.ts', 'base.tsx']) {
      writeFileSync(join(root, file), 'export function base() {}');
    }
    writeFileSync(join(root, 'caller.ts'), "import { base } from './base'; export function caller() { base(); }");
    await indexWorkspace(store, root);
    expect(store.findReferences('base', 10, 'base.ts')).toEqual([]);
    const invalidate = vi.fn();
    store.onIndexChange = invalidate;
    unlinkSync(join(root, 'base.tsx'));
    expect(await indexWorkspace(store, root)).toMatchObject({ indexed: 0, pruned: 1 });
    expect(store.findReferences('base', 10, 'base.ts')).toMatchObject([{ rel_path: 'caller.ts' }]);
    expect(invalidate).toHaveBeenCalledWith(expect.arrayContaining(['caller.ts']));
  } finally {
    db.close();
    rmSync(root, { recursive: true, force: true });
  }
});

it('matches a clean graph after 100 seeded edit, rename and delete sequences', async () => {
  const random = seededRandom();
  const root = mkdtempSync(join(tmpdir(), 'cgk-invalidation-'));
  const db = openDatabase(':memory:');
  const store = new SymbolStore(db);
  // Exercise dependency invalidation while avoiding unrelated Git subprocesses.
  store.onIndexChange = () => {};
  const history = vi.spyOn(SymbolStore.prototype, 'historyDelta').mockReturnValue(undefined);
  const write = (file: string, source: string) => writeFileSync(join(root, file), source);
  const providers = ['base.ts', 'helper.ts'];
  const modules = [...providers, 'barrel.ts', 'worker.ts'];

  function providerSource(file: string, revision: number) {
    const name = file === 'base.ts' ? 'base' : 'helper';
    const variant = random(3);
    const declaration = variant === 0 ? `export function ${name}` : `function implementation`;
    const alias = variant === 1 ? `export { implementation as ${name} };\n` : '';
    return `${'\n'.repeat(random(4))}${declaration}() { return ${revision}; }\n${alias}`;
  }

  async function compare(label: string, indexed: number, pruned: number) {
    const stats = await indexWorkspace(store, root);
    expect(stats, label).toMatchObject({ indexed, pruned });
    expect(stats.skipped, label).toBeGreaterThan(0);
    const clean = openDatabase(':memory:');
    try {
      const cleanStore = new SymbolStore(clean);
      const rebuilt = await indexWorkspace(cleanStore, root, undefined, undefined, false);
      expect(rebuilt, label).toMatchObject({ indexed: stats.totalFiles, skipped: 0 });
      expect(snapshot(db, store), label).toEqual(snapshot(clean, cleanStore));
    } finally {
      clean.close();
    }
  }

  try {
    write('base.ts', 'export function base() { return 1; }\n');
    write('helper.ts', 'export function helper() { return 2; }\n');
    write('barrel.ts', "export * from './base';\nexport { helper } from './helper';\n");
    write('worker.ts', "import { base, helper } from './barrel';\nexport class Worker { run() { return base() + helper(); } }\n");
    write('app.ts', "import { Worker } from './worker';\nimport { base } from './base';\nexport function app() { return new Worker().run() + base(); }\n");
    await indexWorkspace(store, root);
    expect(snapshot(db, store).calls.length).toBeGreaterThan(0);

    for (let sequence = 1; sequence <= 100; sequence++) {
      const edited = providers[random(providers.length)];
      write(edited, providerSource(edited, sequence + 2));
      await compare(`seed ${seed}, sequence ${sequence}, edit ${edited}`, 1, 0);

      const renamed = modules[random(modules.length)];
      const moved = `moved-${renamed}`;
      renameSync(join(root, renamed), join(root, moved));
      await compare(`seed ${seed}, sequence ${sequence}, rename ${renamed}`, 1, 1);

      const candidates = modules.filter(file => file !== renamed);
      const deleted = candidates[random(candidates.length)];
      const source = readFileSync(join(root, deleted), 'utf8');
      unlinkSync(join(root, deleted));
      await compare(`seed ${seed}, sequence ${sequence}, delete ${deleted}`, 0, 1);

      renameSync(join(root, moved), join(root, renamed));
      write(deleted, source);
      await compare(`seed ${seed}, sequence ${sequence}, restore ${renamed} and ${deleted}`, 2, 1);
    }
  } finally {
    history.mockRestore();
    db.close();
    rmSync(root, { recursive: true, force: true });
  }
}, 60_000);
