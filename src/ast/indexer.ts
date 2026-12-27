import { createHash } from 'node:crypto';
import { existsSync, lstatSync, readdirSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { AST_INDEX_VERSION, normalizeRelPath, type SymbolStore, type UpsertFileIndexInput } from '../store/symbols.js';
import { languageIndexAdapterFor } from './binding-resolver.js';
import { extractFileAst, extractMarkdown, extractPowerShell, extractXaml } from './extract.js';
import { detectLanguage, getParserForLang, type SupportedLang } from './parser.js';
import type { ScipSnapshot } from '../store/scip-snapshot.js';
import type Parser from 'web-tree-sitter';

export interface IndexStats {
  indexed: number;
  skipped: number;
  pruned: number;
  totalFiles: number;
}

export const DEFAULT_IGNORED_DIRS: ReadonlySet<string> = new Set([
  '.git',
  'node_modules',
  'dist',
  'build',
  'bin',
  'obj',
  '.contextplane',
  '.context-gatekeeper',
  '.worktrees',
  'coverage',
]);

interface GitignoreRule {
  dirOnly: boolean;
  negated: boolean;
  regex: RegExp;
}

function compileGitignore(rootDir: string): GitignoreRule[] {
  const giPath = join(rootDir, '.gitignore');
  if (!existsSync(giPath)) return [];
  const rules: GitignoreRule[] = [];
  for (const rawLine of readFileSync(giPath, 'utf8').split(/\r?\n/)) {
    const line = rawLine.replace(/(?<!\\) +$/, '');
    if (!line || line.startsWith('#')) continue;
    const negated = line.startsWith('!');
    const dirOnly = line.endsWith('/');
    const pattern = line.slice(negated ? 1 : 0, dirOnly ? -1 : undefined);
    if (!pattern) continue;
    const anchored = pattern.includes('/');
    const parts = pattern.replace(/^\//, '').split('/');
    let glob = '';
    for (const [index, part] of parts.entries()) {
      if (part === '**' && index < parts.length - 1) {
        glob += '(?:[^/]+/)*';
        continue;
      }
      if (part === '**' && index > 0) {
        glob += '.+';
        continue;
      }
      glob += part.replace(/\\.|[*]+|\?|[.+^${}()|[\]\\]/g, token => {
        if (token[0] === '*') return '[^/]*';
        if (token === '?') return '[^/]';
        return token.replace(/^\\(.)$/, '$1').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      });
      if (index < parts.length - 1) glob += '/';
    }
    rules.push({ dirOnly, negated, regex: new RegExp((anchored ? '^' : '(?:^|/)') + glob + '$') });
  }
  return rules;
}

function isIgnored(relPath: string, isDir: boolean, rules: GitignoreRule[]): boolean {
  let ignored = false;
  for (const rule of rules) {
    if ((!rule.dirOnly || isDir) && rule.regex.test(relPath)) ignored = !rule.negated;
  }
  return ignored;
}

interface SourcePath {
  fullPath: string;
  relPath: string;
  lang: SupportedLang;
}

function* walkSources(rootDir: string, dir: string, rules: GitignoreRule[]): Generator<SourcePath> {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = join(dir, entry.name);
    const relPath = normalizeRelPath(relative(rootDir, fullPath));
    if (entry.isDirectory()) {
      if (!DEFAULT_IGNORED_DIRS.has(entry.name) && !isIgnored(relPath, true, rules)) {
        yield* walkSources(rootDir, fullPath, rules);
      }
    } else if (entry.isFile() && !isIgnored(relPath, false, rules)) {
      const lang = detectLanguage(entry.name);
      if (lang) yield { fullPath, relPath, lang };
    }
  }
}

/** Index supported files as one snapshot, reusing ASTs for unchanged content. */
export async function indexWorkspace(
  store: SymbolStore, rootDir: string, parsers?: Map<SupportedLang, Parser>, scip?: ScipSnapshot,
  incrementalIndexing = true,
): Promise<IndexStats> {
  return refreshIndex(store, rootDir, walkSources(rootDir, rootDir, compileGitignore(rootDir)),
    true, undefined, parsers, scip, incrementalIndexing);
}

/** Reconcile one watcher path, including a moved/removed directory, against the current filesystem. */
export async function indexWatchedPath(
  store: SymbolStore, rootDir: string, relPath: string, parsers: Map<SupportedLang, Parser>,
  verifyCasing = true,
): Promise<void> {
  const file = normalizeRelPath(relPath);
  if (!file || normalizeRelPath(relative(rootDir, resolve(rootDir, file))) !== file || file.startsWith('../') || file === '..') return;

  const rules = compileGitignore(rootDir);
  const parts = file.split('/');
  let current = rootDir;
  for (const [index, part] of parts.entries()) {
    current = join(current, part);
    const info = lstatSync(current, { throwIfNoEntry: false });
    const isDir = info?.isDirectory() ?? false;
    const path = parts.slice(0, index + 1).join('/');
    if (!info || info.isSymbolicLink() || (isDir && DEFAULT_IGNORED_DIRS.has(part)) || isIgnored(path, isDir, rules)) {
      await refreshIndex(store, rootDir, [], true, file, parsers);
      return;
    }
    if (index < parts.length - 1) {
      if (!isDir) {
        await refreshIndex(store, rootDir, [], true, file, parsers);
        return;
      }
      continue;
    }
    if (verifyCasing && process.platform === 'win32') {
      const actual = normalizeRelPath(relative(realpathSync.native(rootDir), realpathSync.native(current)));
      if (actual !== file) {
        await refreshIndex(store, rootDir, [], true, file, parsers);
        if (actual.toLowerCase() === file.toLowerCase()) {
          await indexWatchedPath(store, rootDir, actual, parsers, false);
        }
        return;
      }
    }
    const lang = info.isFile() ? detectLanguage(file) : undefined;
    const paths = isDir ? walkSources(rootDir, current, rules) : lang ? [{ fullPath: current, relPath: file, lang }] : [];
    await refreshIndex(store, rootDir, paths, true, file, parsers);
  }
}

export function checkedSourcePath(rootDir: string, relPath: string): string {
  const file = normalizeRelPath(relPath);
  const path = resolve(rootDir, file);
  const invalid = () => new Error(`Expected a regular workspace file without symlinks: "${file}".`);
  if (!file || normalizeRelPath(relative(rootDir, path)) !== file || file === '..' || file.startsWith('../')) {
    throw invalid();
  }
  let current = rootDir;
  for (const component of file.split('/')) {
    current = join(current, component);
    if (lstatSync(current).isSymbolicLink()) throw invalid();
  }
  if (!lstatSync(path).isFile() ||
      normalizeRelPath(relative(realpathSync.native(rootDir), realpathSync.native(path))) !== file) {
    throw invalid();
  }
  return path;
}

/** Refresh one previously indexed file without pruning or scanning its neighbors. */
export async function indexFile(store: SymbolStore, rootDir: string, relPath: string): Promise<void> {
  const file = normalizeRelPath(relPath);
  const rootedPath = normalizeRelPath(relative(rootDir, resolve(rootDir, file)));
  const lang = detectLanguage(file);
  if (!lang || rootedPath !== file || rootedPath.startsWith('../') || !store.getFileMeta(file)) {
    throw new Error(`Cannot refresh "${file}".`);
  }
  const fullPath = checkedSourcePath(rootDir, file);
  await refreshIndex(store, rootDir, [{ fullPath, relPath: file, lang }], false);
}

async function refreshIndex(
  store: SymbolStore,
  rootDir: string,
  paths: Iterable<SourcePath>,
  prune: boolean,
  subtree?: string,
  cachedParsers?: Map<SupportedLang, Parser>,
  scip?: ScipSnapshot,
  incrementalIndexing = true,
): Promise<IndexStats> {
  const generation = store.getGeneration();
  const scipOnly = new Map(store.listScipOnlyFiles().map(({ rel_path, sha256 }) => [rel_path, sha256]));
  const seenPaths = new Set<string>();
  const parsers = cachedParsers ?? new Map<SupportedLang, Parser>();
  const files: UpsertFileIndexInput[] = [];
  const mtimes: Array<{ relPath: string; mtimeMs: number; statKey: string }> = [];
  const cacheKeys = new Map<SupportedLang, ((path: string) => string | undefined) | undefined>();
  let skipped = 0;

  const getCachedParser = async (lang: SupportedLang): Promise<Parser> => {
    let p = parsers.get(lang);
    if (!p) {
      p = await getParserForLang(lang);
      parsers.set(lang, p);
    }
    return p;
  };

  try {
    for (const { fullPath, relPath, lang } of paths) {
      if (seenPaths.has(relPath) || resolve(rootDir, relPath) !== resolve(fullPath) ||
          normalizeRelPath(relative(rootDir, fullPath)) !== relPath || relPath.startsWith('../')) {
        throw new Error('Ambiguous or non-contained source path: ' + relPath);
      }
      seenPaths.add(relPath);
      const stat = statSync(fullPath, { bigint: true });
      const mtimeMs = Number(stat.mtimeMs);
      const statKey = [stat.dev, stat.ino, stat.size, stat.mtimeNs, stat.ctimeNs].join(':');
      const existing = store.getFileMeta(relPath);
      if (!cacheKeys.has(lang)) {
        cacheKeys.set(lang, languageIndexAdapterFor(lang)?.createCacheKey?.(rootDir));
      }
      const cacheKey = cacheKeys.get(lang)?.(relPath);
      const reusable = !scipOnly.has(relPath) && existing?.ast_version === AST_INDEX_VERSION &&
        (existing.binding_import_path ?? undefined) === cacheKey;
      // Explicit refresh and watcher events must verify bytes even with preserved timestamps.
      if (incrementalIndexing && prune && !subtree && reusable && existing.stat_key === statKey) {
        skipped += 1;
        continue;
      }
      const raw = readFileSync(fullPath);
      const sha256 = createHash('sha256').update(raw).digest('hex');
      if (reusable && existing.sha256 === sha256) {
        if (existing.stat_key !== statKey || existing.mtime_ms !== mtimeMs) mtimes.push({ relPath, mtimeMs, statKey });
        skipped += 1;
        continue;
      }

      const source = raw.toString('utf8');
      let extracted;
      switch (lang) {
        case 'markdown':
          extracted = extractMarkdown(source);
          break;
        case 'powershell':
          extracted = extractPowerShell(source);
          break;
        case 'xaml':
          extracted = extractXaml(source);
          break;
        default:
          extracted = extractFileAst(lang, source, await getCachedParser(lang), cacheKey);
      }

      files.push({
        markdown: lang === 'markdown' ? source : undefined,
        relPath,
        lang,
        sha256,
        mtimeMs,
        statKey,
        lineCount: extracted.lineCount,
        symbols: extracted.symbols,
        refs: extracted.refs,
        bindings: extracted.bindings,
      });
    }
  } finally {
    if (!cachedParsers) {
      for (const p of parsers.values()) p.delete();
    }
  }
  if (prune && scipOnly.size) {
    const root = realpathSync.native(rootDir);
    for (const [path, sha256] of scipOnly) {
      if (seenPaths.has(path) || (subtree && path !== subtree && !path.startsWith(`${subtree}/`))) continue;
      const full = join(root, path);
      if (lstatSync(full, { throwIfNoEntry: false })?.isFile() && realpathSync.native(full) === full &&
          createHash('sha256').update(readFileSync(full)).digest('hex') === sha256) {
        seenPaths.add(path);
      }
    }
  }
  const pruned = store.commitSnapshot(generation, {
    history: prune && !subtree ? store.historyDelta(rootDir) : undefined,
    files, mtimes, seenPaths: prune ? seenPaths : undefined, subtree,
    scip,
  });
  return { indexed: files.length, skipped, pruned, totalFiles: seenPaths.size };
}
