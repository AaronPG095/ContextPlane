import { describe, expect, it, vi, afterEach } from 'vitest';
import { UnifiedContextEngine } from '../src/engine/context-engine.js';
import { promotePolicyIfEligible, recordPolicyOutcome, rollbackPolicy } from '../src/retrieval/policy.js';
import { planRetrieval, rankByPolicy } from '../src/retrieval/planner.js';

const first = { id: 'z', policyName: 'graph_deep', tokens: 6 } as const;
const second = { id: 'a', policyName: 'lexical_tight', tokens: 5 } as const;
const last = { id: 'b', policyName: 'hybrid_balanced', tokens: 4 } as const;
const candidates = [first, second, last] as const;

describe('planRetrieval', () => {
  it('uses policy success and historical cost to prioritize candidates', () => {
    const plan = planRetrieval(candidates, 10, [
      { policyName: 'graph_deep', success: false, tokens: 100 },
      { policyName: 'lexical_tight', success: true, tokens: 3000 },
      { policyName: 'hybrid_balanced', success: true, tokens: 1000 },
    ]);
    expect(plan).toEqual({
      selected: [{ ...last, score: 0.5 }, { ...second, score: 0.25 }],
      totalTokens: 9,
    });
  });

  it('skips candidates that no longer fit and accepts an exact fit', () => {
    expect(planRetrieval(candidates, 10)).toEqual({
      selected: [{ ...first, score: 0 }, { ...last, score: 0 }],
      totalTokens: 10,
    });
    expect(planRetrieval(candidates, 3).selected).toEqual([]);
  });

  it('preserves input order without outcomes across repeated calls', () => {
    const plan = planRetrieval(candidates, 15);
    expect(plan.selected.map(item => item.id)).toEqual(['z', 'a', 'b']);
    expect(planRetrieval(candidates, 15, [])).toEqual(plan);
  });

  it.each([0, -1, 1.5, NaN, Infinity])('rejects invalid budgets and costs of %s', tokens => {
    expect(planRetrieval(candidates, tokens)).toEqual({ selected: [], totalTokens: 0 });
    expect(planRetrieval([{ ...first, tokens }, second], 4).selected).toEqual([]);
  });
});

describe('live retrieval planning', () => {
  afterEach(() => {
    rollbackPolicy('cleanup');
    vi.unstubAllEnvs();
  });

  it('uses evaluated promotion until live outcomes regress, then restores task order', () => {
    vi.stubEnv('CONTEXTPLANE_RETRIEVAL_POLICY', undefined);
    const engine = UnifiedContextEngine.create({ enabled: true })!;
    const items = [second, last, first].map(({ id, policyName }) => ({
      id, policyName, kind: 'reference' as const, text: 'hello',
      source: id + '.ts', revision: 1, startLine: 1, endLine: 1,
    }));
    const assemble = () => engine.assemble('agent', 'impact-analysis', items, 3000).selected.map(c => c.id);
    const baseline = ['z', 'a', 'b'];
    const name = last.policyName;
    const heldOut = Array.from({ length: 10 }, () => ({ policyName: name, success: true, tokens: 500 }));
    for (const o of heldOut) recordPolicyOutcome(name, o.success, o.tokens);
    expect(assemble()).toEqual(baseline);
    expect(promotePolicyIfEligible(name, { heldOut })).toBe(true);
    expect(assemble()).toEqual(['b', 'a', 'z']);
    expect(rankByPolicy(candidates, 'impact', 500)[0]).toBe(second);
    for (let i = 0; i < 9; i++) recordPolicyOutcome(name, false, 100);
    expect(assemble()[0]).toBe('b');
    recordPolicyOutcome(name, false, 100);
    expect(assemble()).toEqual(baseline);
    expect(assemble()).toEqual(baseline);
  });
});
