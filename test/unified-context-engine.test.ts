import { expect, test } from 'vitest';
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

test('requires a passing comparison for every task unless explicitly configured', () => {
  const categories: ContextBenchmark['category'][] = ['lookup', 'debugging', 'edit', 'impact-analysis'];
  const benchmark = categories.map(category => ({ category, success: true, tokenCost: 8, baselineTokens: 9 }));
  expect(UnifiedContextEngine.create()).toBeUndefined();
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
  expect(engine.invalidate('./src\\base.ts')).toEqual(['src/base.ts', 'lib.ts', item.source]);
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
