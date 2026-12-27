import { SessionDedupCache } from './session-dedup.js';

interface EditLease {
  symbolKey: string;
  agentId: string;
  expiresAt: number;
}

/** Shared by transport sessions using the same workspace in this daemon. */
export class WorkingSetBus {
  readonly dedupCache = new SessionDedupCache();
  private readonly leases = new Map<string, EditLease>();

  constructor(private readonly now: () => number = () => Date.now()) {}

  deliverForAgent(agentId: string, payload: string, revision?: number | string, expand = false) {
    return this.dedupCache.deliverForAgent(agentId, payload, revision, expand);
  }

  recover(handle: string): string | undefined {
    return this.dedupCache.recover(handle);
  }

  deliverHandoff(agent: string, payload: string, revision?: number | string, known?: boolean) {
    // Restore a recoverable handle on a cold bus. An explicit miss overrides old cache entries.
    if (known) this.deliverForAgent(agent, payload, revision, true);
    return this.deliverForAgent(agent, payload, revision, known === false);
  }

  private nextSweep = 0;

  private live(key: string, now: number): EditLease | undefined {
    const lease = this.leases.get(key);
    if (lease && lease.expiresAt <= now) {
      this.leases.delete(key);
      return;
    }
    return lease;
  }

  private sweep(now: number): void {
    if (now < this.nextSweep) return;
    this.nextSweep = now + 60_000;
    for (const key of this.leases.keys()) this.live(key, now);
  }

  /** The current owner can renew a lease without releasing it first. */
  acquireLease(symbolKey: string, agentId: string, ttlMs: number): boolean {
    return this.setLease(symbolKey, agentId, ttlMs, false);
  }

  /** Renewal must never recreate a released or expired lease. */
  renewLease(symbolKey: string, agentId: string, ttlMs: number): boolean {
    return this.setLease(symbolKey, agentId, ttlMs, true);
  }

  private setLease(symbolKey: string, agentId: string, ttlMs: number, requireOwner: boolean): boolean {
    const now = this.now();
    const expiresAt = now + ttlMs;
    if (!Number.isSafeInteger(ttlMs) || ttlMs <= 0 || !Number.isSafeInteger(expiresAt)) return false;
    this.sweep(now);
    const current = this.live(symbolKey, now);
    if (current ? current.agentId !== agentId : requireOwner) return false;
    // Renewals preserve lease identity. Release and reacquisition must invalidate pending transfers.
    if (current) current.expiresAt = expiresAt;
    else this.leases.set(symbolKey, { symbolKey, agentId, expiresAt });
    return true;
  }

  /** Capture the sender's live leases and return a synchronous all-or-nothing transfer. */
  prepareLeaseTransfer(keys: readonly string[], from: string, to: string, ttlMs: number,
    recordDelivery?: () => readonly boolean[]) {
    const now = this.now();
    const deadline = now + ttlMs;
    if (!Number.isSafeInteger(ttlMs) || ttlMs <= 0 || !Number.isSafeInteger(deadline)) {
      throw new RangeError('Invalid handoff TTL');
    }
    if (!from.trim() || !to.trim() || from === to || !keys.length || new Set(keys).size !== keys.length) {
      throw new Error('Invalid handoff agents or targets');
    }
    const held = keys.map(key => {
      const lease = this.live(key, now);
      if (!lease || lease.agentId !== from) throw new Error(`Lease conflict: ${key}`);
      return lease;
    });

    return () => {
      const acceptedAt = this.now();
      const expiresAt = acceptedAt + ttlMs;
      if (acceptedAt >= deadline || !Number.isSafeInteger(expiresAt)) throw new Error('Expired handoff');
      for (const lease of held) {
        if (this.live(lease.symbolKey, acceptedAt) !== lease) throw new Error(`Lease conflict: ${lease.symbolKey}`);
      }
      const known = recordDelivery?.();
      for (const { symbolKey } of held) {
        this.leases.set(symbolKey, { symbolKey, agentId: to, expiresAt });
      }
      return known;
    };
  }

  getLease(symbolKey: string): EditLease | undefined {
    const lease = this.live(symbolKey, this.now());
    return lease && { ...lease };
  }

  releaseLease(symbolKey: string, agentId: string): boolean {
    if (this.live(symbolKey, this.now())?.agentId !== agentId) return false;
    return this.leases.delete(symbolKey);
  }

  listLeases(): EditLease[] {
    const now = this.now();
    for (const key of this.leases.keys()) this.live(key, now);
    return Array.from(this.leases.values(), lease => ({ ...lease }));
  }
}
