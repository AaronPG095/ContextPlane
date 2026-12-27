import { createHash } from 'node:crypto';
import type { ReceiptStore } from '../store/receipt-store.js';
import { normalizeRelPath } from '../store/symbols.js';
import { getSessionReceipt, recordEvidence, type Evidence, type EvidenceReceipt } from './manifest.js';

// Copy runs use zero-based line offsets into the original text.
type Hunk = string | { start: number; count: number };
export interface EvidenceDelta {
  baseHash: string;
  targetHash: string;
  hunks: Hunk[];
}

function hash(text: string): string {
  return createHash('sha256').update(text, 'utf16le').digest('hex');
}

function lines(text: string): string[] {
  return text.match(/[^\r\n]*(?:\r\n|[\r\n])|[^\r\n]+$/g) ?? [];
}

export function computeEvidenceDelta(previous: string, current: string): EvidenceDelta {
  const delta: EvidenceDelta = { baseHash: hash(previous), targetHash: hash(current), hunks: [] };
  if (previous === current) return delta;

  const base = lines(previous);
  const positions = new Map(base.map((line, index) => [line, index]));
  for (const line of lines(current)) {
    const last = delta.hunks.at(-1);
    if (typeof last === 'object' && base[last.start + last.count] === line) {
      last.count++;
      continue;
    }
    const start = positions.get(line);
    if (start === undefined) delta.hunks.push(line);
    else delta.hunks.push({ start, count: 1 });
  }
  return delta;
}

export function applyEvidenceDelta(previous: string, delta: EvidenceDelta): string {
  if (hash(previous) !== delta.baseHash) throw new Error('Evidence base mismatch');
  if (!delta.hunks.length && delta.baseHash === delta.targetHash) return previous;

  const base = lines(previous);
  const result = delta.hunks.map(hunk => {
    if (typeof hunk === 'string') return hunk;
    const { start, count } = hunk;
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(count)
        || start < 0 || count < 1 || start + count > base.length) {
      throw new RangeError('Invalid evidence copy range');
    }
    return base.slice(start, start + count).join('');
  }).join('');
  if (hash(result) !== delta.targetHash) throw new Error('Evidence target mismatch');
  return result;
}

// IDs are shared across sessions. Only a live receipt object owns its snapshot.
const snapshots = new WeakMap<EvidenceReceipt, string>();

export function rememberHandoff(sessionId: string, agent: string,
  entries: readonly { item: string; receipt: EvidenceReceipt; text: string }[], store?: ReceiptStore) {
  const matches = store?.rememberMany(agent, entries.map(({ item, receipt, text }) =>
    ({ item, receipt, hash: hash(text) })));
  return entries.map(({ item, receipt, text }, i) => {
    const local = recordEvidence(sessionId, receipt, item);
    snapshots.set(local, text);
    return { receipt: local, text, known: matches?.[i] };
  });
}

export function deliverWithDeltaFallback(
  sessionId: string,
  candidate: Evidence & { text: string; id?: string },
  manifest: readonly EvidenceReceipt[],
  persistence?: { store: ReceiptStore; agent: string; item: string },
) {
  const source = normalizeRelPath(candidate.source);
  const candidateId = candidate.id ?? persistence?.item;
  let prior: EvidenceReceipt | undefined;
  for (let i = manifest.length - 1; i >= 0; i--) {
    const r = manifest[i];
    if (r.source === source && r.startLine === candidate.startLine && r.endLine === candidate.endLine) {
      prior = r;
      break;
    }
  }
  const base = prior && getSessionReceipt(sessionId, prior.id, candidateId);
  const receipt = recordEvidence(sessionId, candidate, candidateId);
  const text = candidate.text;
  const existing = snapshots.get(receipt);
  const digest = persistence && hash(text);
  const repeated = persistence && digest && persistence.store.remember(
    persistence.agent, persistence.item, receipt, digest);
  snapshots.set(receipt, text);

  // After restart only an exact match can be reconstructed without storing source text.
  if (!manifest.length && repeated && digest) {
    const delta: EvidenceDelta = { baseHash: digest, targetHash: digest, hunks: [] };
    return { kind: 'delta', receipt, baseId: receipt.id, delta } as const;
  }

  if (!base || !prior || base.source !== source || base.revision !== prior.revision
      || base.startLine !== prior.startLine || base.endLine !== prior.endLine
      || (existing !== undefined && existing !== text)) {
    return { kind: 'full', receipt, text } as const;
  }
  const previous = base === receipt ? existing : snapshots.get(base);
  if (previous === undefined) return { kind: 'full', receipt, text } as const;
  const delta = computeEvidenceDelta(previous, text);
  return { kind: 'delta', receipt, baseId: base.id, delta } as const;
}
