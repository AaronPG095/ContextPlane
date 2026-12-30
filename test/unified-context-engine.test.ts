import { createGatekeeperServer } from '../src/server.js';
import { expect, test, vi } from 'vitest';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import * as runner from '../src/compress/runner.js';
import { DatabaseSync } from 'node:sqlite';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, sep } from 'node:path';
import { SESSION_HISTORY_LIMIT } from '../src/evidence/manifest.js';
import { ReceiptStore } from '../src/store/receipt-store.js';
import { countExactTokens } from '../src/budget/token-counter.js';
import {
  applyEvidenceDelta, UnifiedContextEngine, type ContextCandidate, type ContextBenchmark,
} from '../src/engine/context-engine.js';

const item: ContextCandidate = {
  id: 'value', kind: 'definition', policyName: 'lexical_tight',
  source: 'src/value.ts', revision: 1, startLine: 1, endLine: 2, text: '// value\nconst value = 1;',
};
const updated = { ...item, revision: 2, text: '// value\nconst value = 2;' };
const create = () => UnifiedContextEngine.create({ enabled: true })!;

test('same-range candidates retain independent delta bases within one session', () => {
  const engine = create();
  const other = { ...item, id: 'other', text: '// other\nconst other = 3;' };
  const deliver = (candidate: ContextCandidate) =>
    engine.assemble('author', 'lookup', [candidate], 4096).selected[0].delivery;
  try {
    const first = deliver(item);
    const second = deliver(other);
    expect(first.kind).toBe('full');
    expect(second.kind).toBe('full');
    expect(second.receipt.id).toBe(first.receipt.id);
    for (const candidate of [item, other, updated]) {
      const result = deliver(candidate);
      if (result.kind !== 'delta') throw new Error('Expected a candidate-specific delta');
      expect(applyEvidenceDelta(candidate === other ? other.text : item.text, result.delta))
        .toBe(candidate.text);
    }
  } finally {
    engine.resetSession('author');
  }
});

test('live MCP searches reuse exact receipts across restarts only for the same session', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'live-'));
  const remember = vi.spyOn(ReceiptStore.prototype, 'remember');
  const command = 'rg value';
  const run = vi.spyOn(runner, 'runCommand').mockResolvedValue({
    command, cwd: dir, exitCode: 0, durationMs: 1,
    lines: [{ stream: 'stdout', text: 'value.ts:1:const value = 1;' }],
  });
  const search = async (sessionId: string) => {
    const instance = createGatekeeperServer({ rootDir: dir, dbPath: join(dir, 'live.db'), sessionId });
    const client = new Client({ name: 'live-test', version: '1' });
    const [a, b] = InMemoryTransport.createLinkedPair();
    try {
      await instance.server.connect(a);
      await client.connect(b);
      remember.mockClear();
      const response = await client.callTool({ name: 'run_compact', arguments: { command, query: 'value' } });
      expect(response.isError).toBeFalsy();
      expect(JSON.stringify(response.content)).toContain('const value');
      expect(remember).toHaveBeenCalled();
      return remember.mock.results.map(result => result.value);
    } finally {
      await client.close();
      await instance.close();
    }
  };
  try {
    expect(await search('a')).toEqual([false, false]);
    expect(await search('a')).toEqual([true, true]);
    expect(await search('b')).toEqual([false, false]);
  } finally {
    run.mockRestore();
    remember.mockRestore();
    rmSync(dir, { recursive: true, force: true });
  }
});

test('accepted swarm receipts survive restart and cut serialized handoff tokens by at least 30%', () => {
  const dir = mkdtempSync(join(tmpdir(), 'swarm-'));
  const file = join(dir, 'receipts.db');
  let db = new DatabaseSync(file);
  const open = () => UnifiedContextEngine.create({ enabled: true, receipts: new ReceiptStore(db) })!;
  const large = { ...item, text: Array.from({ length: 80 }, (_, i) => `const value${i} = ${i};`).join('\n'), endLine: 80 };
  const tokens = (result: unknown) => countExactTokens(JSON.stringify(result));
  try {
    let engine = open();
    const pass = (from: string, to: string) =>
      engine.acceptHandoff(to, engine.prepareHandoff(from, to, [item.id], 10000));
    engine.assemble('a', 'edit', [large], 5000);
    engine.bus.acquireLease(item.id, 'a', 10000);
    const first = pass('a', 'b');
    expect(first[0].content).toBe(large.text);
    expect(pass('b', 'c')[0].content).toBe(large.text);
    db.close();
    db = new DatabaseSync(file);
    engine = open();
    expect(engine.assemble('c', 'edit', [large], 5000).selected[0].delivery.kind).toBe('delta');
    engine.bus.acquireLease(item.id, 'c', 10000);
    const repeat = pass('c', 'b');
    expect(repeat[0].deduplicated).toBe(true);
    expect(engine.bus.recover(repeat[0].handle)).toBe(large.text);
    expect(tokens(repeat)).toBeLessThanOrEqual(tokens(first) * 0.7);
    const changed = { ...large, revision: 2, text: large.text.replace(' = 0;', ' = 1;') };
    const next = engine.assemble('b', 'edit', [changed], 5000).selected[0].delivery;
    if (next.kind !== 'delta') throw new Error('Missing handoff base');
    expect(applyEvidenceDelta(large.text, next.delta)).toBe(changed.text);
    expect(pass('b', 'a')[0].content).toBe(changed.text);
  } finally {
    db.close();
    rmSync(dir, { recursive: true });
  }
});

test('lost leases leave no persistent receipt and reset forces full handoff on a warm bus', () => {
  const db = new DatabaseSync(':memory:');
  try {
    const receipts = new ReceiptStore(db);
    const engine = UnifiedContextEngine.create({ enabled: true, receipts })!;
    engine.assemble('a', 'edit', [item], 100);
    engine.bus.acquireLease(item.id, 'a', 10000);
    const offer = () => engine.prepareHandoff('a', 'b', [item.id], 10000);
    const lost = offer();
    engine.bus.releaseLease(item.id, 'a');
    engine.bus.acquireLease(item.id, 'a', 10000);
    expect(() => engine.acceptHandoff('b', lost)).toThrow(/conflict/);
    expect(engine.acceptHandoff('b', offer())[0].content).toBe(item.text);
    engine.acceptHandoff('a', engine.prepareHandoff('b', 'a', [item.id], 10000));
    engine.resetSession('b');
    expect(engine.acceptHandoff('b', offer())[0].content).toBe(item.text);
  } finally {
    db.close();
  }
});

test('invalidated in-memory receipts cannot suppress identical refreshed handoffs', () => {
  const engine = create();
  engine.assemble('b', 'edit', [item], 100);
  engine.invalidate(item.source);
  engine.assemble('a', 'edit', [item], 100);
  engine.bus.acquireLease(item.id, 'a', 10000);
  const offer = engine.prepareHandoff('a', 'b', [item.id], 10000);
  expect(engine.acceptHandoff('b', offer)[0].content).toBe(item.text);
});

test('defaults on and rejects incomplete or regressing benchmark overrides', () => {
  const categories: ContextBenchmark['category'][] = ['lookup', 'debugging', 'edit', 'impact-analysis'];
  const benchmark = categories.map(category => ({ category, success: true, tokenCost: 8, baselineTokens: 9 }));
  expect(UnifiedContextEngine.create()).toBeInstanceOf(UnifiedContextEngine);
  expect(UnifiedContextEngine.create({ benchmark: [] })).toBeUndefined();
  expect(UnifiedContextEngine.create({ benchmark })).toBeInstanceOf(UnifiedContextEngine);
  expect(UnifiedContextEngine.create({ benchmark, enabled: false })).toBeUndefined();
  expect(UnifiedContextEngine.create({ benchmark: benchmark.slice(1) })).toBeUndefined();
  for (const change of [{ success: false }, { tokenCost: 10 }, { tokenCost: NaN }]) {
    expect(UnifiedContextEngine.create({ benchmark: [...benchmark, { ...benchmark[0], ...change }] })).toBeUndefined();
  }
});

test('budgets exact selected context and records only delivered evidence', () => {
  const engine = create();
  const diagnostic = { ...item, id: 'error', source: 'error.log', kind: 'diagnostic' as const };
  const budget = countExactTokens(item.text);
  const packet = engine.assemble('a', 'debugging', [item, diagnostic], budget);
  expect(packet.totalTokens).toBe(budget);
  expect(packet.selected.map(s => s.id)).toEqual(['error']);
  expect(engine.assemble('a', 'lookup', [item], budget - 1).selected).toEqual([]);
  expect(engine.assemble('a', 'lookup', [item], budget).selected[0].delivery.kind).toBe('full');
});

test('a rejected packet leaves no unseen delta bases on retry', () => {
  const engine = create();
  const invalid = { ...item, id: 'invalid', startLine: 0 };
  expect(() => engine.assemble('a', 'lookup', [item, invalid], 100)).toThrow(RangeError);
  expect(() => engine.assemble('a', 'lookup', [item, updated], 100)).toThrow('Duplicate context ID');
  expect(engine.assemble('a', 'lookup', [item], 100).selected[0].delivery.kind).toBe('full');
});

test('reconstructs revisions without sending full text and isolates agent histories', () => {
  const engine = create();
  const first = engine.assemble('a', 'lookup', [item], 100).selected[0].delivery;
  const next = engine.assemble('a', 'lookup', [updated], 100).selected[0].delivery;
  expect(next).not.toHaveProperty('text');
  if (next.kind !== 'delta') throw new Error('Expected delta');
  expect(next.baseId).toBe(first.receipt.id);
  expect(applyEvidenceDelta(item.text, next.delta)).toBe(updated.text);
  expect(engine.assemble('b', 'lookup', [updated], 100).selected[0].delivery.kind).toBe('full');
  engine.resetSession('a');
  expect(engine.assemble('a', 'lookup', [updated], 100).selected[0].delivery.kind).toBe('full');
});

test('invalidates transitive dependents across agents and restores delta delivery after refresh', () => {
  const engine = create();
  engine.recordDependency(item.source, 'lib.ts');
  engine.recordDependency('lib.ts', 'src/base.ts');
  const other = { ...item, id: 'other', source: 'other.ts' };
  const read = (agent: string) => engine.assemble(agent, 'edit', [item, other], 100).selected.map(s => s.delivery.kind);
  read('a');
  read('b');
  expect(engine.invalidate(`./src${sep}base.ts`)).toEqual(['src/base.ts', 'lib.ts', item.source]);
  expect(read('a')).toEqual(['full', 'delta']);
  expect(read('b')).toEqual(['full', 'delta']);
  expect(read('a')).toEqual(['delta', 'delta']);
});

test('transfers leased evidence only on acceptance and rejects dirty offers', () => {
  const engine = create();
  engine.assemble('a', 'edit', [item], 100);
  expect(engine.bus.acquireLease(item.id, 'a', 10000)).toBe(true);
  const offer = () => engine.prepareHandoff('a', 'b', [item.id], 10000);
  const stale = offer();
  engine.invalidate(item.source);
  expect(offer).toThrow();
  engine.assemble('a', 'edit', [updated], 100);
  expect(() => engine.acceptHandoff('b', stale)).toThrow();
  const fresh = offer();
  expect(engine.bus.getLease(item.id)?.agentId).toBe('a');
  expect(engine.acceptHandoff('b', fresh)[0].content).toBe(updated.text);
  expect(engine.bus.getLease(item.id)?.agentId).toBe('b');
  expect(() => engine.acceptHandoff('b', fresh)).toThrow();
});

test('server activates the unified engine by default and supports explicit legacy mode', async () => {
  const instance = createGatekeeperServer({ dbPath: ':memory:' });
  const legacy = createGatekeeperServer({ dbPath: ':memory:', unifiedContextEngine: false });
  try {
    expect(instance.contextEngine).toBeInstanceOf(UnifiedContextEngine);
    expect(legacy.contextEngine).toBeUndefined();
  } finally {
    await Promise.all([instance.close(), legacy.close()]);
  }
});

test('focused search preserves small previews and prioritizes complete matches over large previews', () => {
  const engine = create();
  const large = 'symbol '.repeat(400);
  expect(engine.focusSearch('id', 1, 'match', 'preview')).toBe('preview\nmatch');
  expect(engine.focusSearch('id', 1, large, 'preview')).toBe('preview\n' + large);
  expect(engine.focusSearch('id', 1, 'match', large)).toBe('[search preview omitted; use fetch_chunk]\nmatch');
  expect(engine.focusSearch('id', 1, large, large)).toBe('[search preview omitted; use fetch_chunk]\n' + large);
});

test('evicts old candidate snapshots while retaining recent delta bases', () => {
  const engine = create();
  const deliver = (id: string) => engine.assemble('author', 'lookup', [{ ...item, id }], 4096).selected[0].delivery;
  try {
    for (let i = 0; i <= SESSION_HISTORY_LIMIT; i++) deliver(String(i));
    expect(deliver(String(SESSION_HISTORY_LIMIT)).kind).toBe('delta');
    expect(deliver('0').kind).toBe('full');
  } finally {
    engine.dispose();
  }
});
