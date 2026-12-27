import { createHash, randomUUID } from 'node:crypto';
import { assembleTaskPacket, type TaskCandidate, type TaskType } from '../budget/allocator.js';
import { countExactTokens } from '../budget/token-counter.js';
import { acceptHandoff, prepareHandoff, type Handoff } from '../coordination/handoff.js';
import { deliverWithDeltaFallback, rememberHandoff } from '../evidence/delta.js';
import { canonicalize, clearSessionManifest, retainRecent, type Evidence, type EvidenceReceipt } from '../evidence/manifest.js';
import { DirtyJournal } from '../index/dirty-journal.js';
import { rankByPolicy } from '../retrieval/planner.js';
import { normalizeRelPath } from '../store/symbols.js';
import { WorkingSetBus } from '../store/working-set-bus.js';
import type { ReceiptStore } from '../store/receipt-store.js';

export { applyEvidenceDelta } from '../evidence/delta.js';
export type ContextCandidate = TaskCandidate & Evidence;
export interface ContextBenchmark {
  category: TaskType;
  success: boolean;
  tokenCost: number;
  baselineTokens: number;
}

const tasks: TaskType[] = ['lookup', 'debugging', 'impact-analysis', 'edit'];

/** Require complete task coverage and no task-level cost or correctness regression. */
export function passesContextBenchmark(results: readonly ContextBenchmark[]): boolean {
  return tasks.every(task => results.some(r => r.category === task))
    && results.every(r => r.success === true && Number.isSafeInteger(r.tokenCost)
      && r.tokenCost > 0 && Number.isSafeInteger(r.baselineTokens) && r.tokenCost <= r.baselineTokens);
}

interface Snapshot {
  receipt: EvidenceReceipt;
  text: string;
}

/** One workspace per engine. Agent IDs identify independent delivery sessions. */
export class UnifiedContextEngine {
  readonly bus = new WorkingSetBus();
  private readonly journal = new DirtyJournal();
  private readonly sessions = new Map<string, { id: string; latest: Map<string, Snapshot> }>();
  private readonly offers = new WeakSet<Handoff>();

  private constructor(private readonly receipts?: ReceiptStore) {}

  static create({ enabled, benchmark, receipts }: {
    receipts?: ReceiptStore;
    enabled?: boolean;
    benchmark?: readonly ContextBenchmark[];
  } = {}): UnifiedContextEngine | undefined {
    return (enabled ?? (benchmark === undefined || passesContextBenchmark(benchmark)))
      ? new UnifiedContextEngine(receipts) : undefined;
  }

  /** Prefer focused matches to a broad search preview. Raw lines stay in the artifact. */
  focusSearch(artifact: string, lines: number, matches: string, preview: string, searchKey?: string): string {
    // Artifact IDs change on every run. Keep raw commands and queries out of receipt keys.
    const agent = searchKey ? 'search-' + createHash('sha256').update(searchKey).digest('hex') : randomUUID();
    const base = { source: searchKey ? agent : artifact, revision: 1, startLine: 1, endLine: lines, policyName: 'lexical_tight' } as const;
    try {
      // Complete focused evidence is mandatory, including matches above the preview budget.
      const packet = this.assemble(agent, 'lookup', [
        { ...base, id: 'matches', kind: 'definition', text: matches },
        { ...base, id: 'preview', kind: 'reference', text: preview },
      ], Math.max(256, countExactTokens(matches)));
      const notice = '[search preview omitted; use fetch_chunk]';
      if (preview.length > notice.length && packet.selected.length === 1 && packet.selected[0].id === 'matches') {
        return notice + '\n' + matches;
      }
      return preview + '\n' + matches;
    } finally {
      if (searchKey) this.releaseSession(agent);
      else this.resetSession(agent);
    }
  }

  recordDependency(file: string, dependency: string): void {
    this.journal.recordDependency(normalizeRelPath(file), normalizeRelPath(dependency));
  }

  invalidate(file: string): string[] {
    return this.invalidateFiles([file]);
  }

  invalidateFiles(files: string[]): string[] {
    const dirty = new Set(this.journal.invalidateMany(files.map(normalizeRelPath)));
    for (const source of dirty) this.receipts?.invalidate(source);
    for (const { latest } of this.sessions.values()) {
      for (const [key, snapshot] of latest) {
        if (dirty.has(snapshot.receipt.source)) latest.delete(key);
      }
    }
    return [...dirty];
  }

  /** Budget reconstructed context. Supply fresh source text after invalidation. */
  assemble(agent: string, task: TaskType, candidates: readonly ContextCandidate[], budget: number) {
    const route = task === 'impact-analysis' ? 'impact' : task === 'lookup' ? 'lookup' : 'explore';
    const ranked = rankByPolicy(candidates, route, budget);
    const packet = assembleTaskPacket(task, ranked, budget);
    // Validate the entire packet before recording any delivery receipts.
    const ids = new Set<string>();
    for (const candidate of packet.selected) {
      canonicalize(candidate);
      if (ids.has(candidate.id)) throw new Error('Duplicate context ID');
      ids.add(candidate.id);
    }
    const session = this.sessions.get(agent) ?? { id: randomUUID(), latest: new Map<string, Snapshot>() };
    this.sessions.set(agent, session);
    const selected = packet.selected.map(candidate => {
      const { id, tokens, text } = candidate;
      const previous = session.latest.get(id);
      const delivery = deliverWithDeltaFallback(session.id, candidate, previous ? [previous.receipt] : [],
        this.receipts && { store: this.receipts, agent, item: id });
      retainRecent(session.latest, id, { receipt: delivery.receipt, text });
      this.journal.clearDirty(delivery.receipt.source);
      return { id, tokens, delivery };
    });
    return { selected, totalTokens: packet.totalTokens };
  }

  prepareHandoff(from: string, to: string, ids: readonly string[], ttlMs: number): Handoff {
    const snapshots = ids.map(id => {
      const snapshot = this.sessions.get(from)?.latest.get(id);
      if (!snapshot) throw new Error('Missing or invalidated evidence');
      return snapshot;
    });
    const targets = snapshots.map(({ receipt, text }, i) => ({
      symbolKey: ids[i], payload: text, revision: receipt.revision,
    }));
    const offer = prepareHandoff(from, to, targets, this.bus, ttlMs, () => {
      const latest = this.sessions.get(from)?.latest;
      if (snapshots.some((s, i) => latest?.get(targets[i].symbolKey) !== s)) {
        throw new Error('Invalid or stale handoff');
      }
      const session = this.sessions.get(to) ?? { id: randomUUID(), latest: new Map<string, Snapshot>() };
      const entries = snapshots.map((s, i) => ({ ...s, item: targets[i].symbolKey }));
      const received = rememberHandoff(session.id, to, entries, this.receipts);
      this.sessions.set(to, session);
      return received.map(({ receipt, text, known }, i) => {
        const key = entries[i].item;
        const previous = session.latest.get(key);
        retainRecent(session.latest, key, { receipt, text });
        return known ?? (previous?.receipt.id === receipt.id && previous.text === text);
      });
    });
    this.offers.add(offer);
    return offer;
  }

  acceptHandoff(to: string, offer: Handoff) {
    if (!this.offers.has(offer)) throw new Error('Invalid or stale handoff');
    const deliveries = acceptHandoff(to, offer, this.bus);
    this.offers.delete(offer);
    return deliveries;
  }

  dispose(): void {
    for (const agent of this.sessions.keys()) this.releaseSession(agent);
  }

  resetSession(agent: string): void {
    this.receipts?.clear(agent);
    this.releaseSession(agent);
  }

  private releaseSession(agent: string): void {
    const session = this.sessions.get(agent);
    if (session) clearSessionManifest(session.id);
    this.sessions.delete(agent);
  }
}
