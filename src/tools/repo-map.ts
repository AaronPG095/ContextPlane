import { execFileSync } from 'node:child_process';
import { existsSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { performance } from 'node:perf_hooks';
import { personalizedPageRank } from '../ast/pagerank.js';
import { resolveIndexImports } from '../ast/binding-resolver.js';
import { normalizeRelPath, type SymbolStore } from '../store/symbols.js';
import { budgetRows, RESPONSE_CHAR_BUDGET } from './response-budget.js';
import { selectRetrievalPolicy, type RetrievalPolicy } from './retrieval-policy.js';

export interface RepoMapInput {
  policy?: RetrievalPolicy;
  path?: string;
  depth?: number;
  limit?: number;
  query?: string;
  focus_files?: string[];
  maxSymbolsPerFile?: number;
  rootDir?: string;
}

function gitPaths(rootDir: string, args: string[]): string[] {
  try {
    const output = execFileSync(
      'git', args,
      { cwd: rootDir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 2000 },
    );
    return output.split('\0').filter(Boolean);
  } catch {
    return [];
  }
}

function gitStatusPaths(rootDir: string): string[] {
  try {
    const out = execFileSync('git', ['status', '--porcelain=v1', '-z', '--untracked-files=normal', '--', '.'], {
      cwd: rootDir,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 2000,
    });
    const entries = out.split('\0');
    const paths: string[] = [];
    for (let i = 0; i < entries.length; i++) {
      const entry = entries[i];
      if (entry.length < 4) continue;
      const xy = entry.slice(0, 2);
      const path = entry.slice(3);
      if (path) paths.push(path);
      if ((xy[0] === 'R' || xy[0] === 'C') && i + 1 < entries.length) {
        i++;
      }
    }
    return paths;
  } catch {
    return [];
  }
}

type StageReporter = (stage: string, ms: number) => void;

function getSeeds(input: RepoMapInput, files: ReadonlyMap<string, number>, onStage?: StageReporter): Set<number> {
  const indexed = (paths: string[]) => new Set(paths.flatMap((path) => {
    const norm = normalizeRelPath(path);
    const direct = files.get(norm);
    if (direct !== undefined) return [direct];
    const matches: number[] = [];
    for (const [rel, index] of files) {
      if (norm.endsWith(`/${rel}`)) matches.push(index);
    }
    return matches;
  }));
  if (input.focus_files !== undefined) return indexed(input.focus_files);
  if (!input.rootDir) return new Set();

  const started = performance.now();
  const changed = indexed(gitStatusPaths(input.rootDir));
  const seeds = changed.size > 0
    ? changed
    : indexed(gitPaths(input.rootDir, ['log', '-n', '20', '--name-only', '--format=', '-z', '--relative']));
  onStage?.('git', performance.now() - started);
  return seeds;
}

function rankRepoMap(graph: ReturnType<SymbolStore['getRepoMapGraph']>, seeds: Set<number>) {
  const { files, symbols, references } = graph;
  const fileById = new Map(files.map((file, index) => [file.id, index]));
  const fileByPath = new Map(files.map((file, index) => [file.rel_path, index]));
  const symbolById = new Map(symbols.map((symbol, index) => [symbol.id, files.length + index]));
  const edges = Array.from({ length: files.length + symbols.length }, () => new Set<number>());
  for (const [index, path] of resolveIndexImports(files)) {
    const target = fileByPath.get(path)!;
    if (index !== target) edges[index].add(target);
  }
  for (const { file_id, symbol_id } of references) {
    edges[fileById.get(file_id)!].add(symbolById.get(symbol_id)!);
  }
  // A referenced declaration passes its rank on to the file that contains it.
  for (const [index, symbol] of symbols.entries()) {
    edges[files.length + index].add(fileById.get(symbol.file_id)!);
  }

  const effectiveSeeds = seeds.size > 0 ? seeds : new Set(fileById.values());
  const scores = personalizedPageRank(
    edges.map((neighbors) => [...neighbors].sort((a, b) => a - b)),
    effectiveSeeds,
  );
  const byRank = (a: number, b: number) => scores[b] - scores[a] || a - b;
  const byFile = files.map(() => [] as number[]);
  for (const [index, symbol] of symbols.entries()) {
    if (symbol.parent_id === null) byFile[fileById.get(symbol.file_id)!].push(files.length + index);
  }
  return [...fileById.values()].sort(byRank).map((index) => {
    const top = byFile[index];
    const exported = top.filter((node) => symbols[node - files.length].is_exported === 1);
    return {
      ...files[index],
      symbols: (exported.length ? exported : top).sort(byRank).map((node) => symbols[node - files.length]),
    };
  });
}

export interface RepoMapResult {
  files_count: number;
  omitted_count: number;
  content: string;
}

/**
 * Returns a compact structural overview of indexed files and top-level
 * exported symbols (with line counts), or searches symbols via FTS5 when
 * `query` is provided.
 */
const repoMapCache = new WeakMap<SymbolStore, Map<string, RepoMapResult>>();
const MAX_CACHE_ENTRIES = 32;

function findGitDir(rootDir: string): string | undefined {
  let dir = rootDir;
  for (let i = 0; i < 8; i++) {
    const candidate = join(dir, '.git');
    if (existsSync(candidate)) return candidate;
    const parent = dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return undefined;
}

function gitStateFingerprint(rootDir?: string): string {
  if (!rootDir) return 'noroot';
  const gitDir = findGitDir(rootDir);
  if (!gitDir) return 'nogit';
  const statPart = (rel: string) => {
    try {
      const s = statSync(join(gitDir, rel));
      return `${s.mtimeMs}:${s.size}`;
    } catch {
      return 'none';
    }
  };
  return `${statPart('HEAD')}|${statPart('index')}`;
}

export function repoMap(
  store: SymbolStore,
  input: RepoMapInput = {},
  onStage?: StageReporter,
): RepoMapResult {
  const policy = input.policy ?? selectRetrievalPolicy();
  const limit = policy ? Math.min(input.limit ?? policy.limit, policy.limit) : input.limit ?? 50;
  const prefix = input.path ? normalizeRelPath(input.path) : '';

  if (input.query && input.query.trim().length > 0) {
    const searchStarted = performance.now();
    const hits = store.searchSymbols(input.query, limit, prefix, policy);
    onStage?.('search', performance.now() - searchStarted);
    if (hits.length === 0) {
      const renderStarted = performance.now();
      const message = `(no symbols matched "${input.query.trim()}")`;
      const result = {
        files_count: 0,
        omitted_count: 0,
        content: message.length <= RESPONSE_CHAR_BUDGET ? message : '(no symbols matched)',
      };
      onStage?.('rendering', performance.now() - renderStarted);
      return result;
    }
    const renderStarted = performance.now();
    const tags = store.batchMemoryTags(hits);
    const lines = hits.map(
      (h, i) => `${h.rel_path}:L${h.start_line} [${h.kind}] ${h.qualified_name}${tags[i]} — ${h.signature}`,
    );
    const { content, included } = budgetRows(
      lines, 0, (count) => `... (+${count} more hits; narrow query or path)`,
    );
    const result = {
      files_count: new Set(hits.slice(0, included).map((h) => h.rel_path)).size,
      omitted_count: hits.length - included,
      content,
    };
    onStage?.('rendering', performance.now() - renderStarted);
    return result;
  }

  const maxDepth = input.depth;
  const maxSyms = input.maxSymbolsPerFile ?? 8;

  const cacheKey = [
    store.getGeneration(),
    gitStateFingerprint(input.rootDir),
    prefix,
    maxDepth ?? '',
    limit,
    maxSyms,
    input.focus_files !== undefined ? `F:${input.focus_files.join(',')}` : 'G',
  ].join('\0');
  let storeCache = repoMapCache.get(store);
  const cached = storeCache?.get(cacheKey);
  if (cached) {
    onStage?.('graph', 0);
    if (input.focus_files === undefined && input.rootDir) onStage?.('git', 0);
    onStage?.('ranking_filter', 0);
    onStage?.('rendering', 0);
    return cached;
  }

  const graphStarted = performance.now();
  const graph = store.getRepoMapGraph();
  onStage?.('graph', performance.now() - graphStarted);
  const seeds = getSeeds(input, new Map(graph.files.map((file, index) => [file.rel_path, index])), onStage);
  const rankingStarted = performance.now();
  const filtered = rankRepoMap(graph, seeds).filter((entry) => {
    if (prefix && entry.rel_path !== prefix && !entry.rel_path.startsWith(`${prefix}/`)) return false;
    if (maxDepth === undefined) return true;
    const relToPrefix = prefix
      ? entry.rel_path === prefix
        ? ''
        : entry.rel_path.slice(prefix.length + 1)
      : entry.rel_path;
    if (!relToPrefix) return true;
    const segments = relToPrefix.split('/').length - 1;
    return segments <= maxDepth;
  });
  onStage?.('ranking_filter', performance.now() - rankingStarted);

  if (filtered.length === 0) {
    const renderStarted = performance.now();
    const result = { files_count: 0, omitted_count: 0, content: '(no indexed files match)' };
    onStage?.('rendering', performance.now() - renderStarted);
    return result;
  }

  const renderStarted = performance.now();
  const selected = filtered.slice(0, limit);
  const omittedCount = filtered.length - selected.length;

  const tags = store.batchMemoryTags(selected);
  const lines = selected.map((entry, i) => {
    const syms = entry.symbols
      .slice(0, maxSyms)
      .map((s) => `${s.kind} ${s.name}`);
    const more =
      entry.symbols.length > maxSyms ? `, +${entry.symbols.length - maxSyms} more` : '';
    const symText = syms.length > 0 ? `: ${syms.join(', ')}${more}` : '';
    return `${entry.rel_path} (${entry.line_count}L)${tags[i]}${symText}`;
  });

  const { content, included } = budgetRows(
    lines,
    omittedCount,
    (count) => includedNotice(count, omittedCount),
  );
  const result = {
    files_count: included,
    omitted_count: filtered.length - included,
    content,
  };
  if (!storeCache) {
    storeCache = new Map();
    repoMapCache.set(store, storeCache);
  }
  if (storeCache.size >= MAX_CACHE_ENTRIES) {
    const oldest = storeCache.keys().next().value;
    if (oldest !== undefined) storeCache.delete(oldest);
  }
  storeCache.set(cacheKey, result);
  onStage?.('rendering', performance.now() - renderStarted);
  return result;
}

function includedNotice(count: number, limitOmissions: number): string {
  const hint = count > limitOmissions ? 'narrow path or depth' : 'pass path or higher limit';
  return `... (+${count} more files; ${hint})`;
}
