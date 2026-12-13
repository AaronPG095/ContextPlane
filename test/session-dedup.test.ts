import { describe, it, expect } from 'vitest';
import { SessionDedupCache } from '../src/store/session-dedup.js';

describe('SessionDedupCache (v3.8)', () => {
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
