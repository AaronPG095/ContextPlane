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
      expect(b.getLease('shared')?.agentId).toBe('a');
      expect(b.renewLease('shared', 'b', 60_000)).toBe(false);
      expect(b.renewLease('shared', 'a', 60_000)).toBe(true);
      expect(b.acquireLease('shared', 'b', 60_000)).toBe(false);
      expect(b.releaseLease('shared', 'b')).toBe(false);
      expect(a.releaseLease('shared', 'a')).toBe(true);
      expect(b.getLease('shared')).toBeUndefined();
      expect(a.renewLease('shared', 'a', 60_000)).toBe(false);
      expect(b.acquireLease('shared', 'b', 60_000)).toBe(true);
    } finally {
      await Promise.all([first.release(), second.release()]);
      await sessions.close();
    }
  });

  it('isolates file leases between workspace buses and protects ownership from snapshot edits', () => {
    const first = new WorkingSetBus();
    const other = new WorkingSetBus();
    const key = 'src/shared.ts';
    expect(first.acquireLease(key, 'a', 60_000)).toBe(true);
    expect(other.acquireLease(key, 'b', 60_000)).toBe(true);
    const snapshot = first.getLease(key)!;
    snapshot.agentId = 'b';
    expect(first.getLease(key)?.agentId).toBe('a');
    expect(first.releaseLease(key, 'b')).toBe(false);
    expect(other.getLease(key)?.agentId).toBe('b');
  });

  it('renews from now and rejects stale owners at and after expiry', () => {
    vi.useFakeTimers();
    const bus = new WorkingSetBus();
    const key = 'src/shared.ts#run';
    expect(bus.acquireLease(key, 'a', 10)).toBe(true);
    vi.advanceTimersByTime(8);
    expect(bus.renewLease(key, 'a', 12)).toBe(true);
    expect(bus.renewLease(key, 'b', 100)).toBe(false);
    expect(bus.getLease(key)).toEqual({ symbolKey: key, agentId: 'a', expiresAt: Date.now() + 12 });
    vi.advanceTimersByTime(11);
    expect(bus.acquireLease(key, 'b', 10)).toBe(false);
    vi.advanceTimersByTime(1);
    expect(bus.getLease(key)).toBeUndefined();
    expect(bus.renewLease(key, 'a', 10)).toBe(false);
    expect(bus.acquireLease(key, 'b', 10)).toBe(true);
    expect(bus.renewLease(key, 'a', 10)).toBe(false);
    vi.advanceTimersByTime(10);
    expect(bus.renewLease(key, 'b', 10)).toBe(false);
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

  it.each([0, -1, 0.5, NaN, Infinity, Number.MAX_SAFE_INTEGER])('rejects invalid TTL %s', ttl => {
    vi.useFakeTimers();
    const bus = new WorkingSetBus();
    expect(bus.acquireLease('one', 'a', ttl)).toBe(false);
    expect(bus.listLeases()).toEqual([]);
    expect(bus.acquireLease('one', 'a', 10)).toBe(true);
    expect(bus.renewLease('one', 'a', ttl)).toBe(false);
    expect(bus.getLease('one')?.expiresAt).toBe(Date.now() + 10);
  });
});

it('expires individual leases immediately and sweeps abandoned keys periodically', () => {
  let now = 0;
  const bus = new WorkingSetBus(() => now);
  bus.acquireLease('abandoned', 'a', 1);
  bus.acquireLease('short', 'a', 1);
  now = 1;
  expect(bus.renewLease('short', 'a', 10)).toBe(false);
  now = 60_000;
  bus.acquireLease('new', 'b', 10);
  expect(bus['leases'].has('abandoned')).toBe(false);
});
