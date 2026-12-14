import { describe, expect, it } from 'vitest';
import { assembleTaskPacket, type TaskCandidate } from '../src/budget/allocator.js';
import { countExactTokens } from '../src/budget/token-counter.js';

function item(kind: TaskCandidate['kind'], text = 'hello', id: string = kind): TaskCandidate {
  return { id, kind, text, policyName: 'hybrid_balanced' };
}

const candidates = [item('test'), item('reference'), item('implementation'), item('diagnostic'), item('definition')];

describe.each([
  ['lookup', 'definition', 'implementation'],
  ['debugging', 'diagnostic', 'test'],
  ['impact-analysis', 'reference', 'test'],
  ['edit', 'implementation', 'definition'],
] as const)('assembleTaskPacket for %s', (task, first, second) => {
  it('fills an exact budget in task priority order', () => {
    const packet = assembleTaskPacket(task, candidates, 2);
    expect(packet.selected.map(c => c.kind)).toEqual([first, second]);
    expect(packet.totalTokens).toBe(2);
  });

  it('counts actual text, skips oversized items and preserves ties', () => {
    const text = 'Δ 🧪 <|endoftext|>';
    const budget = countExactTokens(text) + 1;
    const input = [
      item(first, '', 'empty'),
      { ...item(first, text.repeat(10), 'big'), tokens: 1 },
      item(first, text, 'a'),
      item(first, text, 'b'),
      item(second),
    ];
    const packet = assembleTaskPacket(task, input, budget);
    expect(packet.selected.map(c => c.id)).toEqual(['a', second]);
    expect(packet.totalTokens).toBe(budget);
    for (let limit = 1; limit <= budget; limit++) {
      const { selected, totalTokens } = assembleTaskPacket(task, input, limit);
      expect(totalTokens).toBe(selected.reduce((sum, c) => sum + countExactTokens(c.text), 0));
      expect(totalTokens).toBeLessThanOrEqual(limit);
    }
  });

  it.each([0, -1, 1.5, Infinity, NaN, Number.MAX_SAFE_INTEGER + 1])('rejects budget %s', budget => {
    expect(assembleTaskPacket(task, candidates, budget)).toEqual({ selected: [], totalTokens: 0 });
  });
});
