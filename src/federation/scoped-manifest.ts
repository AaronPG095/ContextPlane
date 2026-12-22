import { lstatSync, realpathSync, statSync } from 'node:fs';
import { isAbsolute, relative, resolve, sep, win32 } from 'node:path';
import { z } from 'zod';

const identifier = z.string().regex(/^[A-Za-z0-9][A-Za-z0-9._-]*$/);
const manifestSchema = z.strictObject({
  repos: z.array(z.strictObject({
    id: identifier,
    root: z.string().min(1),
    scipIndex: z.string().min(1).optional(),
  })).min(1),
});

export interface ScopedRepository {
  readonly id: string;
  readonly root: string;
  readonly scipIndex?: string;
}

export interface ScopedManifest {
  readonly repos: readonly ScopedRepository[];
}

function assertInside(root: string, path: string): void {
  const rel = relative(root, path);
  if (isAbsolute(rel) || rel === '..' || rel.startsWith(`..${sep}`)) {
    throw new Error(`Path escapes repository root: ${path}`);
  }
}

// Recheck the root and every existing component. Missing components are allowed
// only for optional indexes, which may be generated after manifest parsing.
function resolveInside(root: string, path: string, allowMissing = false): string {
  const parts = path.split(/[\\/]/);
  if (!path || path.includes('\0') || /[\\/]/.test(path[0]) ||
      win32.isAbsolute(path) || path.includes(':') || parts.includes('..') ||
      (process.platform === 'win32' && parts.some(part => part !== '.' && /[. ]$/.test(part)))) {
    throw new Error(`Expected a repository-relative path without traversal: ${path}`);
  }
  if (realpathSync.native(root) !== root || !statSync(root).isDirectory()) {
    throw new Error(`Repository root changed: ${root}`);
  }
  const target = resolve(root, path.replaceAll('\\', '/'));
  assertInside(root, target);
  let current = root;
  for (const part of relative(root, target).split(sep).filter(Boolean)) {
    current = resolve(current, part);
    try {
      lstatSync(current);
    } catch (error) {
      if (allowMissing && (error as NodeJS.ErrnoException).code === 'ENOENT') return target;
      throw error;
    }
    assertInside(root, realpathSync.native(current));
  }
  return realpathSync.native(target);
}

/** Parse a JSON manifest or its decoded object. Roots must be existing absolute directories. */
export function parseScopedManifest(input: unknown): ScopedManifest {
  const { repos } = manifestSchema.parse(typeof input === 'string' ? JSON.parse(input) : input);
  const ids = new Set<string>();
  const normalized = repos.map(repo => {
    if (ids.has(repo.id)) throw new Error(`Duplicate repository ID: ${repo.id}`);
    ids.add(repo.id);
    if (!isAbsolute(repo.root) || (process.platform === 'win32' && !/^(?:[A-Za-z]:|[\\/]{2})/.test(repo.root))) {
      throw new Error(`Repository root must be absolute: ${repo.root}`);
    }
    const root = realpathSync.native(resolve(repo.root));
    if (!statSync(root).isDirectory()) throw new Error(`Repository root must be a directory: ${root}`);
    if (repo.scipIndex === undefined) return Object.freeze({ id: repo.id, root });
    if (repo.scipIndex.split(/[\\/]/).includes('..')) throw new Error('SCIP index path contains traversal');
    const indexPath = isAbsolute(repo.scipIndex) ? relative(root, repo.scipIndex) : repo.scipIndex;
    const scipIndex = resolveInside(root, indexPath, true);
    return Object.freeze({ id: repo.id, root, scipIndex });
  });
  return Object.freeze({ repos: Object.freeze(normalized) });
}

function getRepository(manifest: ScopedManifest, id: string): ScopedRepository {
  const repo = manifest.repos.find(repo => repo.id === id);
  if (!repo) throw new Error(`Unknown repository ID: ${id}`);
  return repo;
}

/** Resolve an existing repository-relative path to its canonical in-root location. */
export function resolveScopedPath(manifest: ScopedManifest, repoId: string, path: string): string {
  return resolveInside(getRepository(manifest, repoId).root, path);
}

export interface ScopedEvidenceId {
  repoId: string;
  kind: string;
  id: string;
}

export function formatScopedEvidenceId(manifest: ScopedManifest, evidence: ScopedEvidenceId): string {
  const { repoId, kind, id } = evidence;
  getRepository(manifest, identifier.parse(repoId));
  identifier.parse(kind);
  if (typeof id !== 'string' || !id || /[\s\x00-\x1f\x7f]/.test(id) || id.startsWith(':') || id.includes('::')) {
    throw new Error('Invalid scoped evidence ID');
  }
  return `${repoId}::${kind}::${id}`;
}

export function parseScopedEvidenceId(manifest: ScopedManifest, qualifiedId: string): ScopedEvidenceId {
  const parts = qualifiedId.split('::');
  if (parts.length !== 3) throw new Error('Invalid scoped evidence ID');
  const [repoId, kind, id] = parts;
  const evidence = { repoId, kind, id };
  formatScopedEvidenceId(manifest, evidence);
  return evidence;
}

/** Providers can use the existing SCIP importer to associate symbols with evidence. */
export type ScipEnrichmentHook = (repo: ScopedRepository, evidence: ScopedEvidenceId) => readonly string[];

export function enrichScopedEvidence(manifest: ScopedManifest, qualifiedId: string, hook?: ScipEnrichmentHook): ScopedEvidenceId & { scipSymbols: readonly string[] } {
  const evidence = parseScopedEvidenceId(manifest, qualifiedId);
  const repo = getRepository(manifest, evidence.repoId);
  let scipSymbols: readonly string[] = [];
  if (hook && repo.scipIndex) {
    try {
      const scipIndex = resolveScopedPath(manifest, repo.id, relative(repo.root, repo.scipIndex));
      if (statSync(scipIndex).isFile()) scipSymbols = [...hook({ ...repo, scipIndex }, { ...evidence })];
    } catch {
      // Optional enrichment cannot prevent normal evidence lookup.
    }
  }
  return { ...evidence, scipSymbols };
}
