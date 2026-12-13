import { describe, it, expect } from 'vitest';
import { SessionDedupCache } from '../src/store/session-dedup.js';

describe('SessionDedupCache (v3.8)', () => {
  it('tracks first deliveries per agent and clears receipts on eviction', () => {
    const cache = new SessionDedupCache(1);
    const payload = 'alpha\r\n';
    const { handle } = cache.deliver(payload);
    for (const agent of ['a', 'b']) {
      expect(cache.deliverForAgent(agent, payload)).toEqual({ handle, content: payload, deduplicated: false });
      expect(cache.deliverForAgent(agent, payload).deduplicated).toBe(true);
    }
    expect(cache.recover(handle)).toBe(payload);
    cache.deliver('beta');
    expect(cache.recover(handle)).toBeUndefined();
    expect(cache.deliverForAgent('a', payload).deduplicated).toBe(false);
  });

  it('preserves exact evidence across revisions even when content repeats', () => {
    const cache = new SessionDedupCache();
    const first = cache.deliverForAgent('a', 'before\n', 0);
    const next = cache.deliverForAgent('a', 'before\n', 1);
    expect(first.handle).toMatch(/^dedup:[0-9a-f]{12}@r0$/);
    expect(next.handle).toBe(first.handle.replace('@r0', '@r1'));
    expect(next.deduplicated).toBe(false);
    const changed = cache.deliverForAgent('a', 'after\n', 2);
    expect(cache.recover(first.handle)).toBe('before\n');
    expect(cache.recover(changed.handle)).toBe('after\n');
    expect(cache.recover(first.handle.replace('@r0', '@r2'))).toBeUndefined();
  });

  it('returns full payload on first delivery, compact handle on repeat, and recovers exact content', () => {
    const cache = new SessionDedupCache();
    const payload = 'export function alpha() { return 42; }\n'.repeat(20);

    const first = cache.deliver(payload);
    expect(first.deduplicated).toBe(false);
    expect(first.content).toBe(payload);
    expect(first.handle).toMatch(/^dedup:[0-9a-f]{12}$/);

    const second = cache.deliver(payload);
    expect(second.deduplicated).toBe(true);
    expect(second.handle).toBe(first.handle);
    expect(second.content.length).toBeLessThan(payload.length);
    expect(second.content).toContain(first.handle);

    expect(cache.recover(first.handle)).toBe(payload);
    expect(cache.recover('dedup:000000000000')).toBeUndefined();

    const expanded = cache.deliver(payload, true);
    expect(expanded.deduplicated).toBe(false);
    expect(expanded.content).toBe(payload);
  });

  it('keeps distinct payloads separate', () => {
    const cache = new SessionDedupCache();
    const a = cache.deliver('alpha');
    const b = cache.deliver('beta');
    expect(a.handle).not.toBe(b.handle);
    expect(b.deduplicated).toBe(false);
    expect(cache.size).toBe(2);
  });
});
