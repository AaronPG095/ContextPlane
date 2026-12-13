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

  deliverForAgent(agentId: string, payload: string, revision?: number | string, expand = false) {
    return this.dedupCache.deliverForAgent(agentId, payload, revision, expand);
  }

  recover(handle: string): string | undefined {
    return this.dedupCache.recover(handle);
  }

  private expire(now: number): void {
    for (const [key, lease] of this.leases) {
      if (lease.expiresAt <= now) this.leases.delete(key);
    }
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
    const now = Date.now();
    const expiresAt = now + ttlMs;
    if (!Number.isSafeInteger(ttlMs) || ttlMs <= 0 || !Number.isSafeInteger(expiresAt)) return false;
    this.expire(now);
    const current = this.leases.get(symbolKey);
    if (current ? current.agentId !== agentId : requireOwner) return false;
    this.leases.set(symbolKey, { symbolKey, agentId, expiresAt });
    return true;
  }

  getLease(symbolKey: string): EditLease | undefined {
    this.expire(Date.now());
    const lease = this.leases.get(symbolKey);
    return lease && { ...lease };
  }

  releaseLease(symbolKey: string, agentId: string): boolean {
    this.expire(Date.now());
    if (this.leases.get(symbolKey)?.agentId !== agentId) return false;
    return this.leases.delete(symbolKey);
  }

  listLeases(): EditLease[] {
    this.expire(Date.now());
    return Array.from(this.leases.values(), lease => ({ ...lease }));
  }
}
