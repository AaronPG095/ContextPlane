import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { expect, it, vi } from 'vitest';
import { federationLookup, runWorkingSet } from '../src/federation/live.js';
import type { EvidenceLease, ValidatedEvidenceMetadata } from '../src/federation/working-sets.js';

const seed = 0x9e3779b9;
const agents = ['agent-a', 'agent-b', 'agent-c'];
const transitions = 1_000;

it(`preserves lease and federation invariants over ${transitions} transitions (seed ${seed})`, () => {
  let random = seed;
  function pick<T>(values: readonly T[]): T {
    random ^= random << 13;
    random ^= random >>> 17;
    random ^= random << 5;
    return values[(random >>> 0) % values.length];
  }

  let now = 1_000;
  const clock = vi.spyOn(Date, 'now').mockImplementation(() => now);
  const dir = realpathSync.native(mkdtempSync(join(tmpdir(), 'lease-hardening-')));
  const db = new DatabaseSync(':memory:');
  const repos = ['app', 'lib'].map(id => ({ id, root: join(dir, id) }));
  const manifest = { repos };
  const states = repos.map(repo => ({
    repo,
    evidenceId: `${repo.id}::file::shared`,
    lease: null as EvidenceLease | null,
    metadata: null as ValidatedEvidenceMetadata | null,
    contentHash: '',
  }));
  const coverage = new Map<string, number>();
  const operations = ['acquire', 'conflict', 'handoff', 'stale-release', 'release', 'record',
    'mismatch', 'reuse', 'advance', 'boundary', 'escape', 'cross-repo'] as const;

  try {
    for (const state of states) {
      mkdirSync(state.repo.root);
      // Identical hashes and local IDs make accidental sharing observable even on valid reuse.
      const source = 'export const shared = 1;';
      writeFileSync(join(state.repo.root, 'shared.ts'), source);
      state.contentHash = createHash('sha256').update(source).digest('hex');
    }

    for (let step = 0; step < transitions; step++) {
      const state = pick(states);
      const other = states.find(candidate => candidate !== state)!;
      const owner = state.lease?.agentId;
      const nonOwner = pick(agents.filter(agent => agent !== owner));
      const ttlMs = pick([1, 5, 20, 100]);
      const call = (action: Record<string, unknown>) => runWorkingSet(db, { manifest, evidenceId: state.evidenceId, action });
      const eligible = operations.filter(operation => {
        if (['conflict', 'handoff', 'release', 'record', 'boundary'].includes(operation)) return !!owner;
        if (['mismatch', 'reuse'].includes(operation)) return !!state.metadata;
        return true;
      });
      const operation = pick(eligible);
      const context = `seed ${seed}, step ${step}, ${state.repo.id}, ${operation}`;
      const covered = `${state.repo.id}:${operation}`;
      coverage.set(covered, (coverage.get(covered) ?? 0) + 1);

      switch (operation) {
        case 'acquire': {
          const agentId = owner ?? nonOwner;
          state.lease = { evidenceId: state.evidenceId, agentId, expiresAt: now + ttlMs };
          expect(call({ type: 'acquire', agentId, ttlMs }), context).toEqual(state.lease);
          break;
        }
        case 'conflict':
          expect(() => call({ type: 'acquire', agentId: nonOwner, ttlMs }), context).toThrow(/Lease conflict/);
          break;
        case 'handoff':
          state.lease = { evidenceId: state.evidenceId, agentId: nonOwner, expiresAt: now + ttlMs };
          expect(call({ type: 'handoff', fromAgent: owner, toAgent: nonOwner, ttlMs }), context).toEqual(state.lease);
          expect(call({ type: 'release', agentId: owner }), context).toEqual({ released: false });
          break;
        case 'stale-release':
          expect(call({ type: 'release', agentId: nonOwner }), context).toEqual({ released: false });
          break;
        case 'release':
          expect(call({ type: 'release', agentId: owner }), context).toEqual({ released: true });
          state.lease = null;
          break;
        case 'record': {
          const record = { type: 'record', agentId: owner, contentHash: state.contentHash,
            tokenCount: 10, summary: `${state.repo.id} validation ${step}`, pointer: 'shared.ts' };
          expect(() => call({ ...record, agentId: nonOwner }), context).toThrow(/Lease conflict/);
          expect(() => call({ ...record, pointer: `../${other.repo.id}/shared.ts` }), context).toThrow(/traversal/);
          state.metadata = { evidenceId: state.evidenceId, ownerAgent: owner!, contentHash: record.contentHash,
            tokenCount: record.tokenCount, validatedAt: now, summary: record.summary, pointer: record.pointer };
          expect(call(record), context).toEqual(state.metadata);
          break;
        }
        case 'mismatch': {
          const oldHash = state.contentHash;
          const source = `export const shared = ${step + 2};`;
          writeFileSync(join(state.repo.root, 'shared.ts'), source);
          state.contentHash = createHash('sha256').update(source).digest('hex');
          expect(call({ type: 'reuse', contentHash: state.contentHash }), context).toBeNull();
          expect(call({ type: 'reuse', contentHash: oldHash }), context).toBeNull();
          state.metadata = null;
          break;
        }
        case 'reuse':
          expect(call({ type: 'reuse', contentHash: state.contentHash }), context).toEqual(state.metadata);
          break;
        case 'advance':
          now += pick([1, 3, 10, 50]);
          break;
        case 'boundary':
          now = state.lease!.expiresAt - 1;
          expect(() => call({ type: 'acquire', agentId: nonOwner, ttlMs }), context).toThrow(/Lease conflict/);
          now++;
          expect(call({ type: 'lease' }), context).toBeNull();
          expect(() => call({ type: 'handoff', fromAgent: owner, toAgent: nonOwner, ttlMs }), context).toThrow(/Lease conflict/);
          expect(call({ type: 'release', agentId: owner }), context).toEqual({ released: false });
          state.lease = { evidenceId: state.evidenceId, agentId: nonOwner, expiresAt: now + ttlMs };
          expect(call({ type: 'acquire', agentId: nonOwner, ttlMs }), context).toEqual(state.lease);
          break;
        case 'escape': {
          const path = pick([`../${other.repo.id}/shared.ts`, `..\\${other.repo.id}\\shared.ts`, join(other.repo.root, 'shared.ts')]);
          expect(() => federationLookup({ manifest, lookup: { type: 'path', repoId: state.repo.id, path } }), context).toThrow(/traversal/);
          break;
        }
        case 'cross-repo': {
          const scoped = { repos: [state.repo] };
          expect(() => federationLookup({ manifest: scoped, lookup: { type: 'evidence', evidenceId: other.evidenceId } }), context).toThrow(/Unknown repository ID/);
          expect(() => runWorkingSet(db, { manifest: scoped, evidenceId: other.evidenceId,
            action: { type: 'reuse', contentHash: other.contentHash } }), context).toThrow(/Unknown repository ID/);
          break;
        }
      }

      // Compare both repositories after every transition, including rejected operations.
      for (const expected of states) {
        if (expected.lease && expected.lease.expiresAt <= now) expected.lease = null;
        const request = { manifest, evidenceId: expected.evidenceId };
        expect(runWorkingSet(db, { ...request, action: { type: 'lease' } }), context).toEqual(expected.lease);
        expect(runWorkingSet(db, { ...request, action: { type: 'reuse', contentHash: expected.contentHash } }), context).toEqual(expected.metadata);
        expect(federationLookup({ manifest, lookup: { type: 'path', repoId: expected.repo.id, path: 'shared.ts' } }), context)
          .toEqual({ path: join(expected.repo.root, 'shared.ts') });
      }
    }

    for (const { id } of repos) {
      for (const operation of operations) expect(coverage.get(`${id}:${operation}`), `${id}: ${operation}`).toBeGreaterThan(0);
    }
  } finally {
    clock.mockRestore();
    db.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
