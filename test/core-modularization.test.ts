import { createHash } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { indexWorkspace } from '../src/ast/indexer.js';
import { countExactTokens } from '../src/budget/token-counter.js';
import { RESPONSE_CHAR_BUDGET } from '../src/tools/response-budget.js';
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

it.each(['compact', 'minimal'] as const)('%s saves tokens and preserves locations across pages', profile => {
  const file = 'app.ts';
  const item = {
    file, symbol: 'run', start_line: 3, end_line: 4, hash: 'abc',
    content: 'L3: function run() {\nL4:   work(); }',
  };
  const sections = [{ item, tags: ' [hot]' }];
  const path = 'src/shared/helpers.ts';
  const hits = Array.from({ length: 900 }, (_, i) => ({
    rel_path: path, qualified_name: `helper${i}`, kind: 'function',
    signature: `function helper${i}()`, start_line: i + 1, end_line: i + 1,
  }));
  const pair = hits.slice(0, 2);
  const standard = renderSymbolPage(file, layoutSymbols(sections, pair), 0, String);
  expect(standard).toEqual(renderSymbolPage(file, layoutSymbols(sections, pair, 'standard'), 0, String));
  const page = renderSymbolPage(file, layoutSymbols(sections, pair, profile), 0, String);
  expect(countExactTokens(page.text)).toBeLessThan(countExactTokens(standard.text));
  expect(page.text).toContain('app.ts:\nrun L3-L4');
  expect(page.text).toContain(item.content);
  expect(page.text.split(path)).toHaveLength(2);
  expect(page.text).toMatch(/L1 .*helper0.*\nL2 .*helper1/);
  expect(page.items).toEqual([item]);
  expect(page.dependencies).toEqual(pair);

  const layout = layoutSymbols(sections, hits, profile);
  const first = renderSymbolPage(file, layout, 0, String);
  expect(first.continuation).toBeDefined();
  const collected = [...first.dependencies];
  let current = first;
  while (current.continuation) {
    expect(current.text.length).toBeLessThanOrEqual(RESPONSE_CHAR_BUDGET);
    current = renderSymbolPage(file, layout, Number(current.continuation), String);
    expect(current.text).toContain(`${path}:L${collected.length + 1} `);
    collected.push(...current.dependencies);
  }
  expect(collected).toEqual(hits);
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

it('saves at least 30% per preview profile and expands to unchanged numbered source', async () => {
  const rootDir = mkdtempSync(join(tmpdir(), 'symbol-preview-'));
  const db = openDatabase(':memory:');
  try {
    const store = new SymbolStore(db);
    const file = 'stats.ts';
    const signature = 'export function mean(values: number[]): number';
    const lines = [
      signature + ' {',
      '  if (!values.length) throw new Error("Missing values");',
      '  let total = 0;',
      '  for (const value of values) {',
      '    if (!Number.isFinite(value)) throw new Error("Invalid value");',
      '    total += value;',
      '  }',
      '  return total / values.length;',
      '}',
    ];
    writeFileSync(join(rootDir, file), lines.join('\n'));
    await indexWorkspace(store, rootDir);

    const input = { rootDir, file, symbols: ['mean'] };
    const standard = readSymbols(store, input);
    const tokens = countExactTokens(standard.text);
    for (const profile of ['compact', 'minimal'] as const) {
      const preview = readSymbols(store, { ...input, profile });
      expect(countExactTokens(preview.text)).toBeLessThanOrEqual(tokens * 0.7);
      expect(preview.text).toContain('mean L1-L9');
      expect(preview.text.includes(standard.items[0].hash)).toBe(profile === 'compact');
      expect(preview.items).toEqual([{ ...standard.items[0], content: signature }]);
      expect(readSymbol(store, { rootDir, file, symbol: 'mean', profile })).toEqual(preview.items[0]);
    }

    const expanded = readSymbols(store, { ...input, profile: 'standard' });
    expect(expanded).toEqual(standard);
    expect(expanded.items[0].content).toBe(lines.map((line, i) => `L${i + 1}: ${line}`).join('\n'));
  } finally {
    db.close();
    rmSync(rootDir, { recursive: true, force: true });
  }
});
