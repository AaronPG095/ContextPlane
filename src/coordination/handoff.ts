import type { WorkingSetBus } from '../store/working-set-bus.js';

export interface HandoffTarget {
  symbolKey: string;
  payload: string;
  revision?: number | string;
}

export interface Handoff {
  readonly fromAgent: string;
  readonly toAgent: string;
  readonly targets: readonly Readonly<HandoffTarget>[];
}

// Keep transfer authority local to the originating workspace and the original offer.
const pending = new WeakMap<Handoff, { bus: WorkingSetBus; transfer: () => readonly boolean[] | undefined }>();

export function prepareHandoff(
  fromAgent: string,
  toAgent: string,
  targets: readonly HandoffTarget[],
  bus: WorkingSetBus,
  ttlMs: number,
  recordDelivery?: () => readonly boolean[],
): Handoff {
  const snapshot = targets.map(({ symbolKey, payload, revision }) => {
    if (!symbolKey.trim() || typeof payload !== 'string' ||
        (revision !== undefined && typeof revision !== 'string' && typeof revision !== 'number')) {
      throw new Error('Invalid handoff target');
    }
    return Object.freeze({ symbolKey, payload, revision });
  });
  const transfer = bus.prepareLeaseTransfer(snapshot.map(t => t.symbolKey), fromAgent, toAgent, ttlMs, recordDelivery);
  const handoff = Object.freeze({ fromAgent, toAgent, targets: Object.freeze(snapshot) });
  pending.set(handoff, { bus, transfer });
  return handoff;
}

/** Only accepted deliveries count toward the recipient's deduplication history. */
export function acceptHandoff(toAgent: string, handoff: Handoff, bus: WorkingSetBus) {
  const offer = pending.get(handoff);
  if (!offer || offer.bus !== bus || handoff.toAgent !== toAgent) throw new Error('Invalid handoff');
  const known = offer.transfer();
  pending.delete(handoff);
  return handoff.targets.map(({ symbolKey, payload, revision }, i) => ({
    symbolKey,
    ...bus.deliverHandoff(toAgent, payload, revision, known?.[i]),
  }));
}
