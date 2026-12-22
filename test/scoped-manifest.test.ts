import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  enrichScopedEvidence, formatScopedEvidenceId, parseScopedEvidenceId, parseScopedManifest, resolveScopedPath,
} from '../src/federation/scoped-manifest.js';

let dir: string;
let root: string;
let sibling: string;

beforeEach(() => {
  dir = realpathSync.native(mkdtempSync(join(tmpdir(), 'scoped-manifest-')));
  root = join(dir, 'repo');
  sibling = join(dir, 'repo-other');
  mkdirSync(join(root, 'src'), { recursive: true });
  mkdirSync(sibling);
  writeFileSync(join(root, 'src', 'a.ts'), 'export const a = 1;');
  writeFileSync(join(sibling, 'private.ts'), 'secret');
});

afterEach(() => rmSync(dir, { recursive: true, force: true }));

const manifest = () => parseScopedManifest({ repos: [{ id: 'app', root }, { id: 'lib', root: sibling }] });

describe('scoped repository manifests', () => {
  it('parses JSON and normalizes declared roots and scoped paths', () => {
    const scoped = parseScopedManifest(JSON.stringify({ repos: [{ id: 'app', root: `${root}/src/..` }] }));
    expect(scoped.repos).toEqual([{ id: 'app', root }]);
    expect(resolveScopedPath(scoped, 'app', './src\\a.ts')).toBe(join(root, 'src', 'a.ts'));
    expect(resolveScopedPath(manifest(), 'lib', 'private.ts')).toBe(join(sibling, 'private.ts'));
  });

  it('rejects duplicate IDs, invalid IDs, unknown fields and missing or relative roots', () => {
    for (const repos of [
      [], [{ id: 'app', root }, { id: 'app', root: sibling }],
      ...['', 'a::b', 'a/b', 'a b', '..', 'a\n'].map(id => [{ id, root }]),
      [{ id: 'app' }], [{ id: 'app', root: 'repo' }], [{ id: 'app', root: join(root, 'missing') }],
      [{ id: 'app', root: join(root, 'src', 'a.ts') }], [{ id: 'app', root, extra: true }],
    ]) expect(() => parseScopedManifest({ repos })).toThrow();
  });

  it('rejects unknown repositories, traversal and absolute paths', () => {
    const scoped = manifest();
    expect(() => resolveScopedPath(scoped, 'unknown', 'src/a.ts')).toThrow(/Unknown repository/);
    for (const path of ['../repo-other/private.ts', '..\\repo-other\\private.ts', sibling, 'C:private.ts']) {
      expect(() => resolveScopedPath(scoped, 'app', path)).toThrow();
    }
    for (const scipIndex of ['../repo-other/index.scip', join(sibling, 'index.scip')]) {
      expect(() => parseScopedManifest({ repos: [{ id: 'app', root, scipIndex }] })).toThrow();
    }
  });

  it('rejects symlinks escaping the declared root even for absent SCIP indexes', () => {
    symlinkSync(sibling, join(root, 'external'), 'junction');
    const scoped = manifest();
    expect(() => resolveScopedPath(scoped, 'app', 'external/private.ts')).toThrow(/escapes/);
    expect(() => parseScopedManifest({ repos: [{ id: 'app', root, scipIndex: 'external/missing.scip' }] })).toThrow(/escapes/);
  });

  it('rechecks an optional index path that became an escaping symlink after parsing', () => {
    const scoped = parseScopedManifest({ repos: [{ id: 'app', root, scipIndex: 'generated/index.scip' }] });
    writeFileSync(join(sibling, 'index.scip'), 'index');
    symlinkSync(sibling, join(root, 'generated'), 'junction');
    const hook = vi.fn(() => ['outside']);
    expect(enrichScopedEvidence(scoped, 'app::symbol::id', hook).scipSymbols).toEqual([]);
    expect(hook).not.toHaveBeenCalled();
  });
});

describe('repo-qualified evidence', () => {
  it('round-trips an opaque evidence ID and distinguishes identical local IDs', () => {
    const scoped = manifest();
    const evidence = { repoId: 'app', kind: 'definition', id: 'hash:123' };
    const qualified = formatScopedEvidenceId(scoped, evidence);
    expect(qualified).toBe('app::definition::hash:123');
    expect(parseScopedEvidenceId(scoped, qualified)).toEqual(evidence);
    expect(formatScopedEvidenceId(scoped, { ...evidence, repoId: 'lib' })).not.toBe(qualified);
  });

  it('rejects unknown repos and ambiguous or malformed evidence IDs in both directions', () => {
    const scoped = manifest();
    for (const value of ['unknown::symbol::id', 'app::symbol', 'app::::id', 'app::symbol::',
      'app::symbol:::id', 'app::symbol::id::extra', 'app::bad kind::id', 'app::symbol::id\n']) {
      expect(() => parseScopedEvidenceId(scoped, value)).toThrow();
    }
    for (const evidence of [
      { repoId: 'unknown', kind: 'symbol', id: 'id' },
      { repoId: 'app', kind: 'bad::kind', id: 'id' },
      { repoId: 'app', kind: 'symbol', id: 'id::extra' },
    ]) expect(() => formatScopedEvidenceId(scoped, evidence)).toThrow();
  });

  it('attaches optional SCIP symbols only when an in-root index is present', () => {
    const hook = vi.fn(() => ['scip-symbol']);
    const qualified = 'app::symbol::id';
    const scoped = parseScopedManifest({ repos: [{ id: 'app', root, scipIndex: 'index.scip' }] });
    expect(enrichScopedEvidence(manifest(), qualified, hook).scipSymbols).toEqual([]);
    expect(enrichScopedEvidence(scoped, qualified, hook).scipSymbols).toEqual([]);
    expect(hook).not.toHaveBeenCalled();
    writeFileSync(join(root, 'index.scip'), 'index');
    expect(enrichScopedEvidence(scoped, qualified).scipSymbols).toEqual([]);
    expect(enrichScopedEvidence(scoped, qualified, hook)).toEqual({
      repoId: 'app', kind: 'symbol', id: 'id', scipSymbols: ['scip-symbol'],
    });
    expect(hook).toHaveBeenCalledWith({ id: 'app', root, scipIndex: join(root, 'index.scip') },
      { repoId: 'app', kind: 'symbol', id: 'id' });
    expect(enrichScopedEvidence(scoped, qualified, () => { throw new Error('unreadable index'); }).scipSymbols).toEqual([]);
  });
});
