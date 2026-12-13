import { createHash } from 'node:crypto';

export interface DedupResult {
  deduplicated: boolean;
  handle: string;
  content: string;
}

export class SessionDedupCache {
  private readonly store = new Map<string, { payload: string; recipients: Set<string | undefined> }>();
  private readonly maxEntries: number;

  constructor(maxEntries = 256) {
    this.maxEntries = Math.max(1, maxEntries);
  }

  static isEnabled(): boolean {
    return process.env.CONTEXTPLANE_SESSION_DEDUP === '1';
  }

  deliver(payload: string, expand = false): DedupResult {
    // Legacy workspace deliveries share one receipt distinct from every named agent.
    return this.deliverForAgent(undefined, payload, undefined, expand);
  }

  deliverForAgent(
    agentId: string | undefined,
    payload: string,
    revision?: number | string,
    expand = false,
  ): DedupResult {
    const hash = createHash('sha256').update(payload).digest('hex').slice(0, 12);
    const handle = revision === undefined ? `dedup:${hash}` : `dedup:${hash}@r${revision}`;
    let entry = this.store.get(handle);
    if (!entry) {
      if (this.store.size >= this.maxEntries) {
        const oldest = this.store.keys().next().value;
        if (oldest !== undefined) this.store.delete(oldest);
      }
      entry = { payload, recipients: new Set() };
      this.store.set(handle, entry);
    }
    if (entry.recipients.has(agentId) && !expand) {
      return {
        deduplicated: true,
        handle,
        content: `[${handle} — unchanged in workspace, re-read with dedup=false to expand]`,
      };
    }
    entry.recipients.add(agentId);
    return {
      deduplicated: false,
      handle,
      content: payload,
    };
  }

  recover(handle: string): string | undefined {
    return this.store.get(handle)?.payload;
  }

  get size(): number {
    return this.store.size;
  }
}
