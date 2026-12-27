import type { DatabaseSync } from 'node:sqlite';
import { z } from 'zod';
import { withTransaction } from '../store/db.js';
import { parseScopedManifest, parseScopedEvidenceId, resolveScopedPath } from './scoped-manifest.js';
import { CoordinatedWorkingSet, type WorkingSetEntry } from './working-sets.js';

export const federationLookupSchema = z.strictObject({
  manifest: z.unknown(),
  lookup: z.discriminatedUnion('type', [
    z.strictObject({ type: z.literal('path'), repoId: z.string(), path: z.string() }),
    z.strictObject({ type: z.literal('evidence'), evidenceId: z.string() }),
  ]),
});

export function federationLookup(input: unknown) {
  const { manifest: raw, lookup } = federationLookupSchema.parse(input);
  const manifest = parseScopedManifest(raw);
  return lookup.type === 'path'
    ? { path: resolveScopedPath(manifest, lookup.repoId, lookup.path) }
    : parseScopedEvidenceId(manifest, lookup.evidenceId);
}

const agentId = z.string().trim().min(1);
const ttlMs = z.number().int().positive();
const contentHash = z.string().min(1);

export const workingSetSchema = z.strictObject({
  manifest: z.unknown(),
  evidenceId: z.string(),
  action: z.discriminatedUnion('type', [
    z.strictObject({ type: z.literal('acquire'), agentId, ttlMs }),
    z.strictObject({ type: z.literal('lease') }),
    z.strictObject({ type: z.literal('handoff'), fromAgent: agentId, toAgent: agentId, ttlMs }),
    z.strictObject({ type: z.literal('release'), agentId }),
    z.strictObject({ type: z.literal('record'), agentId, contentHash, tokenCount: z.number().int().nonnegative(),
      summary: z.string(), pointer: z.string() }),
    z.strictObject({ type: z.literal('reuse'), contentHash }),
  ]),
});

/** Restore and persist one entry atomically across independent transport processes. */
export function runWorkingSet(db: DatabaseSync, input: unknown): unknown {
  const { manifest: raw, evidenceId, action } = workingSetSchema.parse(input);
  const manifest = parseScopedManifest(raw);
  const { repoId } = parseScopedEvidenceId(manifest, evidenceId);
  const repo = manifest.repos.find(repo => repo.id === repoId)!;
  const key = JSON.stringify([repo.root, evidenceId]);
  return withTransaction(db, 'write', () => {
    db.exec(`
      CREATE TABLE IF NOT EXISTS federation_working_sets (key TEXT PRIMARY KEY, entry TEXT NOT NULL);
      CREATE INDEX IF NOT EXISTS federation_lease_expiry
        ON federation_working_sets(json_extract(entry, '$.lease.expiresAt'))
        WHERE json_extract(entry, '$.metadata') IS NULL;
    `);
    const now = Date.now();
    // Bound retirement work in each transaction. Validated metadata survives lease expiry.
    db.prepare(`
      DELETE FROM federation_working_sets WHERE rowid IN (
        SELECT rowid FROM federation_working_sets
        WHERE json_extract(entry, '$.metadata') IS NULL
          AND json_extract(entry, '$.lease.expiresAt') <= ?
        ORDER BY json_extract(entry, '$.lease.expiresAt') LIMIT 64
      )
    `).run(now);
    const row = db.prepare('SELECT entry FROM federation_working_sets WHERE key = ?').get(key);
    const entry: WorkingSetEntry | undefined = row ? JSON.parse(String(row.entry)) : undefined;
    const store = new CoordinatedWorkingSet(() => now, entry);
    let result: unknown;
    switch (action.type) {
      case 'acquire':
        if (!store.acquireLease(evidenceId, action.agentId, action.ttlMs)) throw new Error(`Lease conflict: ${evidenceId}`);
        result = store.getLease(evidenceId);
        break;
      case 'lease':
        result = store.getLease(evidenceId) ?? null;
        break;
      case 'handoff':
        store.handoffLease(evidenceId, action.fromAgent, action.toAgent, action.ttlMs);
        result = store.getLease(evidenceId);
        break;
      case 'release':
        result = { released: store.releaseLease(evidenceId, action.agentId) };
        break;
      case 'record':
        resolveScopedPath(manifest, repoId, action.pointer);
        store.recordValidated({ evidenceId, ownerAgent: action.agentId, contentHash: action.contentHash,
          tokenCount: action.tokenCount, validatedAt: now, summary: action.summary, pointer: action.pointer });
        result = store.getValidated(evidenceId, action.contentHash);
        break;
      case 'reuse': {
        const metadata = store.getValidated(evidenceId, action.contentHash);
        if (metadata) resolveScopedPath(manifest, repoId, metadata.pointer);
        result = metadata ?? null;
        break;
      }
    }
    const next = store.snapshot(evidenceId);
    if (next.lease || next.metadata) {
      db.prepare('INSERT OR REPLACE INTO federation_working_sets (key, entry) VALUES (?, ?)').run(key, JSON.stringify(next));
    } else {
      db.prepare('DELETE FROM federation_working_sets WHERE key = ?').run(key);
    }
    return result;
  });
}
