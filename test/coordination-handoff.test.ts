import { afterEach, describe, expect, it, vi } from 'vitest';
import { acceptHandoff, prepareHandoff } from '../src/coordination/handoff.js';
import { WorkingSetBus } from '../src/store/working-set-bus.js';

function setup() {
  vi.useFakeTimers();
  const bus = new WorkingSetBus();
  const targets = [
    { symbolKey: 'file#a', payload: 'function a() {}', revision: 1 },
    { symbolKey: 'file#b', payload: 'function b() {}', revision: 2 },
  ];
  for (const t of targets) bus.acquireLease(t.symbolKey, 'sender', 100);
  const prepare = () => prepareHandoff('sender', 'receiver', targets, bus, 50);
  return { bus, targets, prepare };
}

describe('coordinated handoffs', () => {
  it('records only after lease checks and keeps the offer retryable on storage failure', () => {
    const { bus, targets } = setup();
    const record = vi.fn(() => [true, false]).mockImplementationOnce(() => { throw new Error('disk full'); });
    const offer = prepareHandoff('sender', 'receiver', targets, bus, 50, record);
    expect(() => acceptHandoff('other', offer, bus)).toThrow();
    expect(record).not.toHaveBeenCalled();
    expect(() => acceptHandoff('receiver', offer, bus)).toThrow('disk full');
    expect(bus.listLeases().map(l => l.agentId)).toEqual(['sender', 'sender']);
    const results = acceptHandoff('receiver', offer, bus);
    expect(results.map(r => r.deduplicated)).toEqual([true, false]);
    expect(bus.recover(results[0].handle)).toBe(targets[0].payload);
    expect(bus.listLeases().map(l => l.agentId)).toEqual(['receiver', 'receiver']);
  });

  afterEach(() => { vi.useRealTimers(); });

  it('compacts only revisions the receiver already has and preserves recovery', () => {
    const { bus, targets, prepare } = setup();
    const [a, b] = targets;
    const known = bus.deliverForAgent('receiver', a.payload, 1);
    bus.deliverForAgent('sender', b.payload, 2);
    bus.deliverForAgent('receiver', b.payload, 1);
    const offer = prepare();
    targets[1].payload = 'changed after preparation';
    const [first, second] = acceptHandoff('receiver', offer, bus);
    expect(first).toMatchObject({ symbolKey: a.symbolKey, handle: known.handle, deduplicated: true });
    expect(bus.recover(first.handle)).toBe(a.payload);
    expect(second).toMatchObject({ symbolKey: b.symbolKey, content: 'function b() {}', deduplicated: false });
    expect(bus.deliverForAgent('receiver', second.content, 2).deduplicated).toBe(true);
  });

  it('transfers all leases once with a fresh TTL at acceptance', () => {
    const { bus, prepare, targets } = setup();
    const offer = prepare();
    vi.advanceTimersByTime(10);
    expect(bus.acquireLease('file#a', 'other', 20)).toBe(false);
    expect(bus.renewLease('file#a', 'sender', 100)).toBe(true);
    acceptHandoff('receiver', offer, bus);
    for (const { symbolKey } of targets) {
      expect(bus.getLease(symbolKey)).toEqual({ symbolKey, agentId: 'receiver', expiresAt: Date.now() + 50 });
      expect(bus.releaseLease(symbolKey, 'sender')).toBe(false);
    }
    expect(() => acceptHandoff('receiver', offer, bus)).toThrow();
    vi.advanceTimersByTime(50);
    expect(bus.listLeases()).toEqual([]);
  });

  it('rejects a foreign lease during preparation', () => {
    const { bus, prepare } = setup();
    bus.releaseLease('file#b', 'sender');
    bus.acquireLease('file#b', 'other', 100);
    expect(prepare).toThrow(/conflict/);
    expect(bus.getLease('file#b')?.agentId).toBe('other');
  });

  it.each(['other', 'sender'])('rejects reacquisition by %s without partial transfer or delivery', owner => {
    const { bus, prepare, targets } = setup();
    const offer = prepare();
    bus.releaseLease('file#b', 'sender');
    bus.acquireLease('file#b', owner, 100);
    expect(() => acceptHandoff('receiver', offer, bus)).toThrow(/conflict/);
    expect(bus.getLease('file#a')?.agentId).toBe('sender');
    expect(bus.getLease('file#b')?.agentId).toBe(owner);
    expect(bus.deliverForAgent('receiver', targets[0].payload, 1).deduplicated).toBe(false);
  });

  it('binds the offer to its recipient and workspace and enforces the deadline', () => {
    const { bus, prepare } = setup();
    const offer = prepare();
    expect(() => acceptHandoff('other', offer, bus)).toThrow();
    expect(() => acceptHandoff('receiver', offer, new WorkingSetBus())).toThrow();
    vi.advanceTimersByTime(50);
    expect(() => acceptHandoff('receiver', offer, bus)).toThrow(/Expired/);
    expect(bus.getLease('file#a')?.agentId).toBe('sender');
  });

  it('rejects an expired sender lease before the offer deadline', () => {
    const { bus, prepare } = setup();
    bus.renewLease('file#b', 'sender', 5);
    const offer = prepare();
    vi.advanceTimersByTime(5);
    expect(() => acceptHandoff('receiver', offer, bus)).toThrow(/conflict/);
    expect(bus.getLease('file#a')?.agentId).toBe('sender');
    expect(bus.getLease('file#b')).toBeUndefined();
  });
});
