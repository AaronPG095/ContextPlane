import { createHash } from 'node:crypto';
import { normalizeRelPath } from '../store/symbols.js';

/** Source paths are workspace-relative. Line ranges are one-based and inclusive. */
export interface Evidence {
  source: string;
  revision: string | number;
  startLine: number;
  endLine: number;
}

export type EvidenceReceipt = Readonly<Evidence & { id: string }>;

// Only receipts are session-local. The same evidence ID survives process restarts.
export const SESSION_HISTORY_LIMIT = 256;

export function retainRecent<T>(items: Map<string, T>, key: string, value: T): void {
  items.delete(key);
  items.set(key, value);
  if (items.size > SESSION_HISTORY_LIMIT) items.delete(items.keys().next().value!);
}

const sessions = new Map<string, Map<string, EvidenceReceipt>>();

export function canonicalize({ source, revision, startLine, endLine }: Evidence): Evidence {
  if (!Number.isSafeInteger(startLine) || !Number.isSafeInteger(endLine)
      || startLine < 1 || endLine < startLine) {
    throw new RangeError('Expected a positive, inclusive line range');
  }
  if (typeof revision === 'number' && !Number.isFinite(revision)) {
    throw new RangeError('Expected a finite revision');
  }
  return { source: normalizeRelPath(source), revision, startLine, endLine };
}

// Keep persisted range IDs stable while giving each candidate its own live receipt.
function receiptKey(id: string, candidateId?: string): string {
  return JSON.stringify([id, candidateId]);
}

export function getSessionReceipt(sessionId: string, id: string, candidateId?: string) {
  return sessions.get(sessionId)?.get(receiptKey(id, candidateId));
}

export function recordEvidence(sessionId: string, evidence: Evidence, candidateId?: string): EvidenceReceipt {
  const range = canonicalize(evidence);
  const id = createHash('sha256').update(JSON.stringify(range)).digest('hex');
  let manifest = sessions.get(sessionId);
  if (!manifest) {
    manifest = new Map();
    sessions.set(sessionId, manifest);
  }
  const key = receiptKey(id, candidateId);
  const existing = manifest.get(key);
  const receipt = existing ?? Object.freeze({ ...range, id });
  retainRecent(manifest, key, receipt);
  return receipt;
}

export function getSessionManifest(sessionId: string): EvidenceReceipt[] {
  return Array.from(sessions.get(sessionId)?.values() ?? []);
}

export function detectOverlap(sessionId: string, candidate: Evidence): EvidenceReceipt[] {
  const range = canonicalize(candidate);
  return getSessionManifest(sessionId).filter(receipt =>
    receipt.source === range.source && receipt.revision === range.revision
    && receipt.startLine <= range.endLine && range.startLine <= receipt.endLine);
}

export function clearSessionManifest(sessionId: string): void {
  sessions.delete(sessionId);
}
