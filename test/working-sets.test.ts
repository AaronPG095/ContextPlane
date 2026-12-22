import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { CoordinatedWorkingSet, measureRetrievalTokens, type ValidatedEvidenceMetadata } from '../src/index.js';
import { countExactTokens } from '../src/budget/token-counter.js';

const evidence: ValidatedEvidenceMetadata = {
  evidenceId: 'repo::symbol::shared',
  contentHash: 'hash-v1',
  tokenCount: 400,
  ownerAgent: 'agent-a',
  validatedAt: 1000,
  summary: 'Shared validation logic',
  pointer: 'src/shared.ts',
};

describe('CoordinatedWorkingSet', () => {
  it('rejects conflicting claims and transfers a live lease to its recipient', () => {
    let now = 1000;
    const store = new CoordinatedWorkingSet(() => now);
    const id = evidence.evidenceId;
    expect(store.acquireLease(id, 'agent-a', 100)).toBe(true);
    expect(store.acquireLease(id, 'agent-b', 100)).toBe(false);
    expect(() => store.handoffLease(id, 'agent-b', 'agent-c', 100)).toThrow(/conflict/i);
    now += 20;
    store.handoffLease(id, 'agent-a', 'agent-b', 100);
    expect(store.getLease(id)).toMatchObject({ agentId: 'agent-b', expiresAt: 1120 });
    expect(store.releaseLease(id, 'agent-a')).toBe(false);
    expect(store.acquireLease(id, 'agent-c', 100)).toBe(false);
    expect(store.releaseLease(id, 'agent-b')).toBe(true);
    expect(store.getLease(id)).toBeUndefined();
    expect(store.acquireLease(id, 'agent-c', 100)).toBe(true);
  });

  it('reclaims expired leases at the TTL boundary and refuses expired handoffs', () => {
    let now = 1000;
    const store = new CoordinatedWorkingSet(() => now);
    const id = evidence.evidenceId;
    expect(store.acquireLease(id, 'agent-a', 0)).toBe(false);
    expect(store.acquireLease(id, 'agent-a', 50)).toBe(true);
    now += 49;
    expect(store.acquireLease(id, 'agent-b', 50)).toBe(false);
    now += 1;
    expect(() => store.handoffLease(id, 'agent-a', 'agent-c', 50)).toThrow(/conflict/i);
    expect(store.acquireLease(id, 'agent-b', 50)).toBe(true);
    expect(store.releaseLease(id, 'agent-a')).toBe(false);
    expect(store.getLease(id)).toMatchObject({ agentId: 'agent-b', expiresAt: 1100 });
  });

  it('shares immutable metadata, preserves provenance through handoff, and invalidates on hash mismatch', () => {
    const store = new CoordinatedWorkingSet(() => 1000);
    const id = evidence.evidenceId;
    expect(() => store.recordValidated(evidence)).toThrow(/conflict/i);
    store.acquireLease(id, 'agent-a', 100);
    store.recordValidated(evidence);
    expect(store.getValidated(id, 'hash-v1')).toEqual(evidence);
    expect(Object.isFrozen(store.getValidated(id, 'hash-v1'))).toBe(true);
    store.handoffLease(id, 'agent-a', 'agent-b', 100);
    expect(store.getValidated(id, 'hash-v1')?.ownerAgent).toBe('agent-a');
    expect(() => store.recordValidated(evidence)).toThrow(/conflict/i);
    expect(store.getValidated(id, 'hash-v2')).toBeUndefined();
    expect(store.getValidated(id, 'hash-v1')).toBeUndefined();
    expect(store.getLease(id)?.agentId).toBe('agent-b');
    const updated = { ...evidence, contentHash: 'hash-v2', ownerAgent: 'agent-b' };
    store.recordValidated(updated);
    store.releaseLease(id, 'agent-b');
    expect(store.getValidated(id, 'hash-v2')).toEqual(updated);
  });

  it('reduces duplicate retrieval tokens across three agents, including metadata overhead', () => {
    const store = new CoordinatedWorkingSet(() => 1000);
    const source = Array.from({ length: 60 }, (_, i) =>
      `export function validateField${i}(value: unknown): boolean { return typeof value === 'string' && value.trim().length > ${i}; }`,
    ).join('\n');
    const contentHash = createHash('sha256').update(source).digest('hex');
    const tokenCount = countExactTokens(source);
    const agents = ['agent-a', 'agent-b', 'agent-c'];
    const id = evidence.evidenceId;
    let fullRetrievals = 0;
    expect(store.acquireLease(id, agents[0], 100)).toBe(true);

    const costs = agents.map((agentId, i) => {
      if (i > 0) store.handoffLease(id, agents[i - 1], agentId, 100);
      const shared = store.getValidated(id, contentHash);
      if (shared) {
        return { baselineTokens: tokenCount, coordinatedTokens: countExactTokens(JSON.stringify(shared)) };
      }
      fullRetrievals++;
      store.recordValidated({ ...evidence, contentHash, tokenCount, ownerAgent: agentId });
      return { baselineTokens: tokenCount, coordinatedTokens: tokenCount };
    });
    expect(store.releaseLease(id, agents[2])).toBe(true);
    expect(fullRetrievals).toBe(1);
    const total = measureRetrievalTokens(costs);
    const duplicates = measureRetrievalTokens(costs.slice(1));
    expect(total.baselineTokens).toBe(tokenCount * 3);
    expect(total.reductionPercent).toBeGreaterThanOrEqual(40);
    expect(duplicates.reductionPercent).toBeGreaterThanOrEqual(40);
    console.log('Three-agent retrieval tokens', { total, duplicates });
  });

  it('accounts for zero baseline and coordination overhead exceeding savings', () => {
    expect(measureRetrievalTokens([])).toEqual({
      baselineTokens: 0, coordinatedTokens: 0, savedTokens: 0, reductionPercent: 0,
    });
    expect(measureRetrievalTokens([{ baselineTokens: 10, coordinatedTokens: 15 }])).toEqual({
      baselineTokens: 10, coordinatedTokens: 15, savedTokens: -5, reductionPercent: -50,
    });
    expect(() => measureRetrievalTokens([{ baselineTokens: 10, coordinatedTokens: -1 }])).toThrow(RangeError);
  });
});
