import { createHash } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { indexWorkspace } from '../src/ast/indexer.js';
import { formatEdit, formatEdits, layoutSymbols, renderSymbolPage } from '../src/render/formatters.js';
import { openDatabase } from '../src/store/db.js';
import { SymbolStore } from '../src/store/symbols.js';
import { readSymbol, readSymbols } from '../src/tools/read-symbol.js';

it('preserves edit acknowledgements and verification wording', () => {
  expect(formatEdit('a.ts', 'A.run')).toBe('Edited a.ts: A.run');
  expect(formatEdits(1, false)).toBe('Edited 1 symbol.');
  expect(formatEdits(2, true)).toBe('Edited 2 symbols and verified.');
});

it('renders tags without adding them to the retrieved source', () => {
  const item = {
    file: 'a.ts', symbol: 'n', start_line: 3, end_line: 3,
    hash: 'abc', content: 'L3: const n = 1;',
  };
  const layout = layoutSymbols([{ item, tags: ' [hot]' }], []);
  const page = renderSymbolPage(item.file, layout, 0, String);
  expect(page.text).toBe('a.ts:\n## n (L3-L3) hash=abc [hot]\nL3: const n = 1;');
  expect(page.items).toEqual([item]);
  expect(page.continuation).toBeUndefined();
});

it('keeps individual source lines separate from the ordered batch response', async () => {
  const rootDir = mkdtempSync(join(tmpdir(), 'core-modules-'));
  const db = openDatabase(':memory:');
  try {
    const store = new SymbolStore(db);
    const file = 'sample.ts';
    const first = 'export function first() {}';
    const second = 'export function second() {}';
    writeFileSync(join(rootDir, file), first + '\r\n' + second);
    await indexWorkspace(store, rootDir);

    // The indexed declaration span excludes the export keyword.
    const hash = (source: string) => createHash('sha256').update(source.slice('export '.length)).digest('hex');
    const batch = readSymbols(store, { rootDir, file, symbols: ['second', 'first'] });
    const content = [
      `## second (L2-L2) hash=${hash(second)}\nL2: ${second}`,
      `## first (L1-L1) hash=${hash(first)}\nL1: ${first}`,
    ].join('\n---\n');
    expect(batch.content).toBe(content);
    expect(batch.text).toBe('sample.ts:\n' + content);
    expect(batch.items.map(item => item.content)).toEqual(['L2: ' + second, 'L1: ' + first]);
    expect(readSymbol(store, { rootDir, file, symbol: 'first' })).toEqual(batch.items[1]);
  } finally {
    db.close();
    rmSync(rootDir, { recursive: true, force: true });
  }
});
