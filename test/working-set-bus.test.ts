import { afterEach, describe, expect, it, vi } from 'vitest';
import { WorkingSetBus } from '../src/store/working-set-bus.js';
import { createWorkspaceSessions } from '../src/workspace-session.js';

describe('WorkingSetBus', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('shares handles and leases across sessions within a workspace', async () => {
    const sessions = createWorkspaceSessions({ dbPath: ':memory:' });
    const first = sessions.openSession();
    const second = sessions.openSession();
    try {
      const a = first.workspace.getWorkspace().workingSetBus;
      const b = second.workspace.getWorkspace('.').workingSetBus;
      const payload = 'export function shared() {}';
      const { handle } = a.dedupCache.deliver(payload);
      expect(b.dedupCache.deliver(payload)).toMatchObject({ deduplicated: true, handle });
      expect(b.dedupCache.recover(handle)).toBe(payload);

      const evidence = a.deliverForAgent('a', payload, 7);
      expect(evidence.content).toBe(payload);
      expect(evidence.handle).toMatch(/@r7$/);
      expect(a.deliverForAgent('a', payload, 7).deduplicated).toBe(true);
      expect(b.deliverForAgent('b', payload, 7)).toEqual(evidence);
      expect(b.deliverForAgent('b', payload, 7).deduplicated).toBe(true);
      expect(b.deliverForAgent('b', payload, 7, true)).toEqual(evidence);
      const updated = b.deliverForAgent('b', 'changed', 8);
      expect(a.recover(updated.handle)).toBe('changed');
      expect(b.recover(evidence.handle)).toBe(payload);

      expect(a.acquireLease('shared', 'a', 60_000)).toBe(true);
      expect(b.acquireLease('shared', 'b', 60_000)).toBe(false);
      expect(b.releaseLease('shared', 'b')).toBe(false);
      expect(a.releaseLease('shared', 'a')).toBe(true);
      expect(b.acquireLease('shared', 'b', 60_000)).toBe(true);
    } finally {
      await Promise.all([first.release(), second.release()]);
      await sessions.close();
    }
  });

  it('expires leases at the deadline, including when acquiring without listing', () => {
    vi.useFakeTimers();
    const bus = new WorkingSetBus();
    bus.acquireLease('one', 'a', 10);
    bus.acquireLease('two', 'a', 10);
    vi.advanceTimersByTime(9);
    expect(bus.acquireLease('one', 'b', 20)).toBe(false);
    expect(bus.acquireLease('two', 'a', 20)).toBe(true);
    vi.advanceTimersByTime(1);
    expect(bus.acquireLease('one', 'b', 5)).toBe(true);
    expect(bus.releaseLease('one', 'a')).toBe(false);
    vi.advanceTimersByTime(5);
    expect(bus.listLeases()).toEqual([{ symbolKey: 'two', agentId: 'a', expiresAt: Date.now() + 14 }]);
    vi.advanceTimersByTime(14);
    expect(bus.listLeases()).toEqual([]);
  });

  it.each([0, -1, NaN, Infinity])('rejects invalid TTL %s', ttl => {
    const bus = new WorkingSetBus();
    expect(bus.acquireLease('one', 'a', ttl)).toBe(false);
    expect(bus.listLeases()).toEqual([]);
  });
});
