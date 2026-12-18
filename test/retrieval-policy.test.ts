import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, afterEach, beforeAll, describe, it, expect, vi } from 'vitest';
import { indexWorkspace } from '../src/ast/indexer.js';
import { openDatabase } from '../src/store/db.js';
import { SymbolStore } from '../src/store/symbols.js';
import { repoMap } from '../src/tools/repo-map.js';
import { RETRIEVAL_POLICIES, selectRetrievalPolicy } from '../src/tools/retrieval-policy.js';
import {
  getPolicyObservability, promotePolicyIfEligible, recordPolicyOutcome, rollbackPolicy, selectAdaptivePolicy,
} from '../src/retrieval/policy.js';

describe('Adaptive retrieval in shadow mode', () => {
  const query = { taskType: 'impact', budgetChars: 10000 } as const;
  afterEach(() => vi.unstubAllEnvs());

  it('records local outcomes without changing the active policy', () => {
    vi.stubEnv('CONTEXTPLANE_RETRIEVAL_POLICY', undefined);
    recordPolicyOutcome('lexical_tight', true, 500);
    recordPolicyOutcome('lexical_tight', false, 500);
    recordPolicyOutcome('graph_deep', true, -1);
    const result = selectAdaptivePolicy(query);
    expect(result.scores).toEqual({ lexical_tight: 1 / 3 });
    expect(result.shadow.name).toBe('lexical_tight');
    expect(result.active.name).toBe('graph_deep');
    expect(selectAdaptivePolicy(query, []).scores).toEqual({});
  });

  it('rewards cheaper successes and preserves the explicit override', () => {
    vi.stubEnv('CONTEXTPLANE_RETRIEVAL_POLICY', 'graph_deep');
    const result = selectAdaptivePolicy({ taskType: 'lookup', budgetChars: 1000 }, [
      { policyName: 'lexical_tight', success: true, tokens: 3000 },
      { policyName: 'hybrid_balanced', success: true, tokens: 1000 },
    ]);
    expect(result.scores).toEqual({ lexical_tight: 0.25, hybrid_balanced: 0.5 });
    expect(result.shadow.name).toBe('hybrid_balanced');
    expect(result.active.name).toBe('graph_deep');
  });

  it('falls back to task and budget for missing, failed or tied evidence', () => {
    vi.stubEnv('CONTEXTPLANE_RETRIEVAL_POLICY', undefined);
    const tight = selectAdaptivePolicy({ ...query, budgetChars: 3000 }, []);
    expect(tight.active.name).toBe('lexical_tight');
    expect(tight.shadow).toBe(tight.active);
    expect(selectAdaptivePolicy(query, [
      { policyName: 'lexical_tight', success: false, tokens: 0 },
    ]).shadow.name).toBe('graph_deep');
    expect(selectAdaptivePolicy(query, [
      { policyName: 'lexical_tight', success: true, tokens: 100 },
      { policyName: 'graph_deep', success: true, tokens: 100 },
    ]).shadow.name).toBe('graph_deep');
  });
});

describe('Local policy promotion', () => {
  const query = { taskType: 'impact', budgetChars: 10000 } as const;
  const name = 'hybrid_balanced';
  const evidence = Array.from({ length: 10 }, (_, i) => ({
    policyName: 'hybrid_balanced' as const, success: i < 8, tokens: 2000,
  }));
  const evaluation = { heldOut: evidence, taskOutcomes: evidence.map(o => ({ ...o })) };
  beforeAll(() => vi.stubEnv('CONTEXTPLANE_RETRIEVAL_POLICY', undefined));
  afterEach(() => {
    rollbackPolicy('cleanup');
    vi.stubEnv('CONTEXTPLANE_RETRIEVAL_POLICY', undefined);
  });
  afterAll(() => vi.unstubAllEnvs());

  it.each(['heldOut', 'taskOutcomes'])('independently gates %s', key => {
    for (const window of [
      evidence.slice(1),
      evidence.map(o => ({ ...o, success: false })),
      evidence.map(o => ({ ...o, tokens: 2001 })),
      evidence.map(o => ({ ...o, policyName: 'graph_deep' })),
    ]) {
      expect(promotePolicyIfEligible(name, { ...evaluation, [key]: window })).toBe(false);
      expect(selectAdaptivePolicy(query).active.name).toBe('graph_deep');
    }
  });

  it('requires sufficient recent, valid, affordable evidence', () => {
    expect(promotePolicyIfEligible(name, { ...evaluation, heldOut: evidence.slice(1) })).toBe(false);
    expect(promotePolicyIfEligible(name, evaluation, { minSamples: 1 })).toBe(false);
    expect(promotePolicyIfEligible(name, evaluation, { minSuccessRate: 0.81 })).toBe(false);
    expect(promotePolicyIfEligible(name, evaluation, { maxMeanTokens: 1999 })).toBe(false);
    const invalid = { ...evidence[0], tokens: -1 };
    expect(promotePolicyIfEligible(name, { ...evaluation, heldOut: [...evidence, ...Array(100).fill(invalid)] })).toBe(false);
    expect(promotePolicyIfEligible(name, evaluation)).toBe(true);
    expect(selectAdaptivePolicy(query).active.name).toBe(name);
    expect(selectAdaptivePolicy({ ...query, budgetChars: 2500 }).active.name).toBe('lexical_tight');
    expect(selectAdaptivePolicy({ ...query, taskType: 'lookup' }).active.name).toBe('lexical_tight');
    vi.stubEnv('CONTEXTPLANE_RETRIEVAL_POLICY', 'graph_deep');
    expect(selectAdaptivePolicy(query).active.name).toBe('graph_deep');
  });

  it('isolates snapshots and records a manual rollback once', () => {
    const before = getPolicyObservability();
    expect(promotePolicyIfEligible(name, evaluation)).toBe(true);
    const snapshot = getPolicyObservability();
    snapshot.thresholds!.minSamples = 99;
    expect(getPolicyObservability().thresholds?.minSamples).toBe(10);
    expect(rollbackPolicy('operator')).toBe(true);
    expect(rollbackPolicy('duplicate')).toBe(false);
    expect(snapshot.promotedPolicy).toBe(name);
    expect(getPolicyObservability()).toMatchObject({
      promotedPolicy: null, promotions: before.promotions + 1,
      rollbacks: before.rollbacks + 1, lastRollbackReason: 'operator',
    });
    expect(selectAdaptivePolicy(query).active.name).toBe('graph_deep');
  });

  it.each([[false, 100], [true, 4000]] as const)('rolls back on regression (%s, %i)', (success, tokens) => {
    expect(promotePolicyIfEligible(name, evaluation, { minSamples: 2 })).toBe(true);
    recordPolicyOutcome(name, true, 100);
    recordPolicyOutcome('graph_deep', false, 5000);
    recordPolicyOutcome(name, false, -1);
    expect(promotePolicyIfEligible(name, evaluation)).toBe(false);
    expect(getPolicyObservability().liveSamples).toBe(1);
    recordPolicyOutcome(name, success, tokens);
    expect(getPolicyObservability()).toMatchObject({
      promotedPolicy: null, lastRollbackReason: 'policy regression',
    });
    expect(selectAdaptivePolicy(query).active.name).toBe('graph_deep');
  });
});

describe('Offline retrieval policy replay (v4.0)', () => {
  it('selects deterministic policy by task type and budget', () => {
    expect(selectRetrievalPolicy('lookup', 10000).name).toBe('lexical_tight');
    expect(selectRetrievalPolicy('explore', 2000).name).toBe('lexical_tight');
    expect(selectRetrievalPolicy('explore', 6000).name).toBe('hybrid_balanced');
    expect(selectRetrievalPolicy('impact', 10000).name).toBe('graph_deep');
    expect(Object.keys(RETRIEVAL_POLICIES)).toEqual([
      'lexical_tight',
      'hybrid_balanced',
      'graph_deep',
    ]);
  });
});

describe('Live retrieval policy execution', () => {
  const db = openDatabase(':memory:');
  const store = new SymbolStore(db);
  const hybrid = new SymbolStore(db, true);

  beforeAll(async () => {
    const root = mkdtempSync(join(tmpdir(), 'policy-'));
    try {
      const functions = Array.from({ length: 22 }, (_, i) =>
        `/** marker */\nexport function item${i}() { ${i === 0 ? 'item3();' : ''} }`);
      writeFileSync(join(root, 'sample.ts'), [...functions, 'export function verifyCredentials() {}'].join('\n'));
      await indexWorkspace(store, root);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
  afterEach(() => vi.unstubAllEnvs());
  afterAll(() => db.close());

  it('keeps store defaults when no valid policy is configured', () => {
    vi.stubEnv('CONTEXTPLANE_RETRIEVAL_POLICY', undefined);
    expect(store.searchSymbols('marker')).toHaveLength(22);
    vi.stubEnv('CONTEXTPLANE_RETRIEVAL_POLICY', 'constructor');
    expect(hybrid.searchSymbols('authentication')[0].qualified_name).toBe('verifyCredentials');
  });

  it.each([
    ['lexical_tight', 5],
    ['hybrid_balanced', 10],
    ['graph_deep', 20],
  ] as const)('caps store and map results for %s', (name, cap) => {
    vi.stubEnv('CONTEXTPLANE_RETRIEVAL_POLICY', name);
    expect(store.searchSymbols('marker')).toHaveLength(cap);
    expect(repoMap(store, { query: 'marker', limit: 50 }).content.split('\n')).toHaveLength(cap);
    expect(store.searchSymbols('marker', 2)).toHaveLength(2);
  });

  it('overrides legacy hybrid and graph settings for lexical lookup', () => {
    vi.stubEnv('CONTEXTPLANE_RETRIEVAL_POLICY', 'lexical_tight');
    vi.stubEnv('CONTEXTPLANE_GRAPH_SEARCH', '1');
    expect(hybrid.searchSymbols('authentication')).toEqual([]);
    expect(hybrid.searchSymbols('marker')[1].qualified_name).toBe('item1');
  });

  it('enables concept matches on a lexical store and respects explicit policies', () => {
    vi.stubEnv('CONTEXTPLANE_RETRIEVAL_POLICY', 'hybrid_balanced');
    expect(store.searchSymbols('authentication')[0].qualified_name).toBe('verifyCredentials');
    expect(repoMap(store, { query: 'authentication' }).content).toContain('verifyCredentials');
    expect(repoMap(store, { query: 'authentication', policy: RETRIEVAL_POLICIES.lexical_tight }).files_count).toBe(0);
  });

  it('boosts the connected symbol in full-text and substring results without semantic expansion', () => {
    vi.stubEnv('CONTEXTPLANE_RETRIEVAL_POLICY', 'graph_deep');
    vi.stubEnv('CONTEXTPLANE_GRAPH_SEARCH', '0');
    expect(hybrid.searchSymbols('authentication')).toEqual([]);
    for (const query of ['marker', 'tem']) {
      expect(hybrid.searchSymbols(query).slice(0, 2).map(h => h.qualified_name)).toEqual(['item0', 'item3']);
      expect(repoMap(store, { query }).content.split('\n')[1]).toContain('item3');
    }
  });
});
