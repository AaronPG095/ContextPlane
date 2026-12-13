import { createHash } from 'node:crypto';

export interface DedupResult {
  deduplicated: boolean;
  handle: string;
  content: string;
}

export class SessionDedupCache {
  private readonly store = new Map<string, string>();
  private readonly maxEntries: number;

  constructor(maxEntries = 256) {
    this.maxEntries = Math.max(1, maxEntries);
  }

  static isEnabled(): boolean {
    return process.env.CONTEXTPLANE_SESSION_DEDUP === '1';
  }

  deliver(payload: string, expand = false): DedupResult {
    const hash = createHash('sha256').update(payload).digest('hex').slice(0, 12);
    const handle = `dedup:${hash}`;
    const existing = this.store.get(handle);
    if (existing !== undefined && !expand) {
      return {
        deduplicated: true,
        handle,
        content: `[${handle} — unchanged from earlier in session; pass handle or re-read with dedup=false to expand]`,
      };
    }
    if (this.store.size >= this.maxEntries && !this.store.has(handle)) {
      const oldest = this.store.keys().next().value;
      if (oldest !== undefined) this.store.delete(oldest);
    }
    this.store.set(handle, payload);
    return {
      deduplicated: false,
      handle,
      content: payload,
    };
  }

  recover(handle: string): string | undefined {
    return this.store.get(handle);
  }

  get size(): number {
    return this.store.size;
  }
}
