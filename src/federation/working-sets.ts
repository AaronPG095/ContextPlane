import { WorkingSetBus } from '../store/working-set-bus.js';

export interface ValidatedEvidenceMetadata {
  readonly evidenceId: string;
  readonly contentHash: string;
  readonly tokenCount: number;
  /** Agent that validated the evidence. Lease transfers preserve this provenance. */
  readonly ownerAgent: string;
  readonly validatedAt: number;
  readonly summary: string;
  readonly pointer: string;
}

export interface EvidenceLease {
  readonly evidenceId: string;
  readonly agentId: string;
  readonly expiresAt: number;
}

export interface WorkingSetEntry {
  lease?: EvidenceLease;
  metadata?: ValidatedEvidenceMetadata;
}

/** Share one store among cooperating agents within a workspace. */
export class CoordinatedWorkingSet {
  private readonly evidence = new Map<string, ValidatedEvidenceMetadata>();
  private readonly bus: WorkingSetBus;

  /** Lease clock in integer milliseconds, independent of wall-clock adjustments. */
  constructor(now: () => number = () => Math.floor(performance.timeOrigin + performance.now()), entry?: WorkingSetEntry) {
    this.bus = new WorkingSetBus(now);
    if (entry?.metadata) this.evidence.set(entry.metadata.evidenceId, Object.freeze({ ...entry.metadata }));
    if (entry?.lease) {
      const { evidenceId, agentId, expiresAt } = entry.lease;
      this.acquireLease(evidenceId, agentId, expiresAt - now());
    }
  }

  snapshot(evidenceId: string): WorkingSetEntry {
    return { lease: this.getLease(evidenceId), metadata: this.evidence.get(evidenceId) };
  }

  acquireLease(evidenceId: string, agentId: string, ttlMs: number): boolean {
    if (!evidenceId.trim() || !agentId.trim()) return false;
    return this.bus.acquireLease(evidenceId, agentId, ttlMs);
  }

  getLease(evidenceId: string): EvidenceLease | undefined {
    const lease = this.bus.getLease(evidenceId);
    return lease && { evidenceId, agentId: lease.agentId, expiresAt: lease.expiresAt };
  }

  /** Transfer a live lease atomically and start a fresh TTL for the recipient. */
  handoffLease(evidenceId: string, fromAgent: string, toAgent: string, ttlMs: number): void {
    this.bus.prepareLeaseTransfer([evidenceId], fromAgent, toAgent, ttlMs)();
  }

  releaseLease(evidenceId: string, agentId: string): boolean {
    return this.bus.releaseLease(evidenceId, agentId);
  }

  /** Only the live lease holder may publish evidence they have validated. */
  recordValidated(metadata: ValidatedEvidenceMetadata): void {
    if (!metadata.contentHash.trim() || !metadata.pointer.trim() ||
        !Number.isSafeInteger(metadata.tokenCount) || metadata.tokenCount < 0 ||
        !Number.isFinite(metadata.validatedAt) || metadata.validatedAt < 0) {
      throw new Error('Invalid evidence metadata');
    }
    if (this.bus.getLease(metadata.evidenceId)?.agentId !== metadata.ownerAgent) {
      throw new Error(`Lease conflict: ${metadata.evidenceId}`);
    }
    this.evidence.set(metadata.evidenceId, Object.freeze({ ...metadata }));
  }

  /** The caller supplies the current source hash before reusing shared metadata. */
  getValidated(evidenceId: string, currentContentHash: string): ValidatedEvidenceMetadata | undefined {
    const metadata = this.evidence.get(evidenceId);
    if (metadata && metadata.contentHash !== currentContentHash) {
      this.evidence.delete(evidenceId);
      return undefined;
    }
    return metadata;
  }
}

export interface RetrievalTokenCost {
  readonly baselineTokens: number;
  /** Actual retrieval tokens, including metadata or pointer responses on reuse. */
  readonly coordinatedTokens: number;
}

/** Aggregate comparable retrieval costs across agents, including any coordination overhead. */
export function measureRetrievalTokens(costs: readonly RetrievalTokenCost[]) {
  let baselineTokens = 0;
  let coordinatedTokens = 0;
  for (const cost of costs) {
    if (!Number.isSafeInteger(cost.baselineTokens) || cost.baselineTokens < 0 ||
        !Number.isSafeInteger(cost.coordinatedTokens) || cost.coordinatedTokens < 0) {
      throw new RangeError('Expected non-negative integer token counts');
    }
    baselineTokens += cost.baselineTokens;
    coordinatedTokens += cost.coordinatedTokens;
  }
  const savedTokens = baselineTokens - coordinatedTokens;
  return {
    baselineTokens,
    coordinatedTokens,
    savedTokens,
    reductionPercent: baselineTokens === 0 ? 0 : savedTokens / baselineTokens * 100,
  };
}
