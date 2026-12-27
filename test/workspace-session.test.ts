import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { createWorkspaceSessions } from '../src/workspace-session.js';
import type { UnifiedContextEngine } from '../src/engine/context-engine.js';

test('warm sessions share a workspace and reopen its receipts after the last release', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'workspace-'));
  vi.stubEnv('CONTEXTPLANE_CACHE_DIR', dir);
  const sessions = createWorkspaceSessions({ rootDir: dir, dbPath: ':memory:' });
  const root = join(dir, 'secondary');
  const deliver = (engine: UnifiedContextEngine, text = 'const value = 1;') =>
    engine.assemble('agent', 'lookup', [{
      id: 'value', kind: 'definition', policyName: 'lexical_tight', source: 'value.ts',
      revision: 1, startLine: 1, endLine: 1, text,
    }], 100).selected[0].delivery;
  const open = () => {
    const session = sessions.openSession();
    const close = session.attach(async () => {});
    return { engine: session.workspace.getWorkspace(root).contextEngine!, close };
  };
  try {
    const first = open();
    const warm = open();
    expect(deliver(first.engine).kind).toBe('full');
    expect(deliver(sessions.defaultWorkspace.contextEngine!).kind).toBe('full');
    await first.close();
    expect(warm.engine).toBe(first.engine);
    expect(deliver(warm.engine).kind).toBe('delta');
    await warm.close();
    const reopened = open();
    expect(reopened.engine === first.engine).toBe(false);
    expect(deliver(reopened.engine)).toMatchObject({ kind: 'delta', delta: { hunks: [] } });
    await reopened.close();
    expect(deliver(open().engine, 'const value = 2;').kind).toBe('full');
  } finally {
    await sessions.close();
    vi.unstubAllEnvs();
    rmSync(dir, { recursive: true, force: true });
  }
});

test('eviction and unknown IDs do not reopen inactive artifact databases', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'workspace-'));
  vi.stubEnv('CONTEXTPLANE_CACHE_DIR', dir);
  const sessions = createWorkspaceSessions({ rootDir: dir, dbPath: ':memory:' });
  try {
    const first = sessions.openSession();
    const root = join(dir, 'secondary');
    const ctx = first.workspace.getWorkspace(root);
    const save = () => {
      const { id } = ctx.artifactStore.saveArtifact({
        command: 'test', cwd: root, exitCode: 0, durationMs: 1, summaryText: '', lines: [], maxArtifacts: 1,
      });
      first.workspace.rememberArtifact(id, root);
      return id;
    };
    const evicted = save();
    const retained = save();
    await first.release();
    const next = sessions.openSession();
    expect(next.workspace.readArtifact(retained, store => store.getArtifactSize(retained))).toBeDefined();
    const misses = [evicted, 'unknown'];
    for (const id of misses) {
      expect(next.workspace.readArtifact(id, store => store)).toBe(sessions.defaultWorkspace.artifactStore);
    }
    await next.release();
  } finally {
    await sessions.close();
    vi.unstubAllEnvs();
    rmSync(dir, { recursive: true, force: true });
  }
});
