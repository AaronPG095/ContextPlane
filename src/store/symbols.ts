import type { DatabaseSync } from 'node:sqlite';
import { DirtyJournal } from '../index/dirty-journal.js';
import {
  bindingResolverFor, resolveIndexImports, type BindingFile, type BindingMetadata, type BindingResolver, type BindingTarget, type DeclarationSpan,
} from '../ast/binding-resolver.js';
import { isTypeScript, type TypeScriptExports, type TypeScriptTarget } from '../ast/typescript-bindings.js';
import { buildSafeFtsQuery } from './artifacts.js';
import { withTransaction } from './db.js';
import { writeScipSnapshot, type ScipSnapshot } from './scip-snapshot.js';
import { hybridSearch } from './semantic.js';
import { selectRetrievalPolicy, type RetrievalPolicy } from '../tools/retrieval-policy.js';
import { federatedImpact } from './federation.js';
import { QueryMemoCache } from './query-memo.js';
import { batchMemoryTags, historyDelta, memoryTags, temporalRisk, writeHistory, writeMemory } from './temporal.js';

const STATIC_BINDING_INDEX_VERSION = 4;
export const AST_INDEX_VERSION = 10;

export interface FileRecord {
  id: number;
  rel_path: string;
  lang: string;
  sha256: string;
  mtime_ms: number;
  stat_key?: string | null;
  line_count: number;
  indexed_at: number;
  ast_version: number;
  binding_import_path?: string | null;
}

export interface SymbolInput {
  name: string;
  qualifiedName: string;
  kind: string;
  signature: string;
  docstring?: string;
  isExported: boolean;
  startLine: number;
  endLine: number;
  parentQualifiedName?: string;
  declaration?: DeclarationSpan;
  tsDeclaration?: DeclarationSpan;
}

export interface SymbolRecord {
  id: number;
  file_id: number;
  name: string;
  qualified_name: string;
  kind: string;
  signature: string;
  docstring: string;
  is_exported: number;
  start_line: number;
  end_line: number;
  parent_id: number | null;
  ts_start_offset: number | null;
  ts_end_offset: number | null;
}

export interface SymbolRefInput {
  symbolName: string;
  lineNo: number;
  colNo: number;
  snippet: string;
  scopedOnly?: boolean;
  bindingTarget?: BindingTarget;
  bindingOffset?: number;
  tsTarget?: TypeScriptTarget;
  tsOffset?: number;
  callOffset?: number;
  calleeCol?: number;
}

export interface SymbolRefRecord {
  rel_path: string;
  symbol_name: string;
  line_no: number;
  col_no: number;
  snippet: string;
}

export interface UpsertFileIndexInput {
  markdown?: string;
  relPath: string;
  lang: string;
  sha256: string;
  mtimeMs: number;
  statKey?: string;
  lineCount: number;
  symbols: SymbolInput[];
  refs: SymbolRefInput[];
  bindings?: BindingMetadata;
  tsExports?: TypeScriptExports;
}

interface IndexChanges {
  history?: ReturnType<typeof historyDelta>;
  files?: UpsertFileIndexInput[];
  mtimes?: Array<{ relPath: string; mtimeMs: number; statKey?: string }>;
  seenPaths?: Set<string>;
  subtree?: string;
  scip?: ScipSnapshot;
}

type SnapshotChanges = IndexChanges | { definitions: ReadonlyMap<number, DefinitionTarget> };

export interface DefinitionSite {
  id: number;
  path: string;
  lang: string;
  line: number;
  column: number;
  hash: string;
}

export interface DefinitionTarget { path: string; hash: string; offset: number }

export interface SymbolSearchHit {
  rel_path: string;
  qualified_name: string;
  kind: string;
  signature: string;
  start_line: number;
  end_line: number;
}

export interface SymbolImpact {
  callers: Array<{ rel_path: string; qualified_name: string; start_line: number; depth: number }>;
  tests: string[];
}

function isTestFile(path: string): boolean {
  const filename = path.split('/').at(-1)!;
  return /(?:^|\/)(?:tests?|__tests__|specs?)(?:\/)/i.test(path) ||
    /(?:\.(?:test|spec)\.[cm]?[jt]sx?$|^test_.*\.py$|_test\.(?:py|go|rs)$|Tests?\.cs$)/i.test(filename);
}

export interface RepoMapFileEntry {
  rel_path: string;
  lang: string;
  line_count: number;
  inbound_refs: number;
  symbols: Array<{
    name: string;
    kind: string;
    is_exported: number;
    start_line: number;
    end_line: number;
  }>;
}

interface RepoMapGraph {
  files: Array<{ id: number; rel_path: string; lang: string; line_count: number; imports: string | null }>;
  symbols: Array<Pick<SymbolRecord, 'id' | 'file_id' | 'name' | 'kind' | 'is_exported' | 'parent_id'>>;
  references: Array<{ file_id: number; symbol_id: number }>;
}

/**
 * Normalizes a relative file path to forward slashes without leading `./`.
 */
export function normalizeRelPath(p: string): string {
  const norm = (process.platform === 'win32' ? p.replace(/\\/g, '/') : p).replace(/^\.\//, '').replace(/\/+$/, '');
  return norm === '.' ? '' : norm;
}

/**
 * Persists and queries AST-extracted files, symbols, and references in SQLite.
 */
export class SymbolStore {
  private static readonly impacts = new QueryMemoCache<SymbolImpact | undefined>();

  constructor(private readonly db: DatabaseSync, private readonly hybrid = false) {}

  historyDelta(root: string) { return historyDelta(this.db, root); }
  temporalRisk(path: string) { return temporalRisk(this.db, path); }
  batchMemoryTags(items: readonly { rel_path: string; qualified_name?: string }[]) {
    return batchMemoryTags(this.db, items);
  }
  memoryTags(path: string, symbol?: string) { return memoryTags(this.db, path, symbol); }

  readSnapshot<T>(read: () => T): T {
    return withTransaction(this.db, 'read', read);
  }

  getGeneration(): number {
    const row = this.db.prepare("SELECT value FROM meta WHERE key = 'ast_generation'").get();
    return Number(row?.value ?? 0);
  }

  /** Returns the number of pruned files for an index refresh or resolved sites for LSP facts. */
  commitSnapshot(expectedGeneration: number, changes: SnapshotChanges): number {
    return this.writeSnapshot(changes, expectedGeneration);
  }

  onIndexChange?: (files: string[]) => void;

  private affectedFiles(paths: string[]): string[] {
    const files = this.indexedModules();
    if (files.length === 0) return paths;
    const journal = new DirtyJournal();
    for (const [index, target] of resolveIndexImports(files, true)) {
      journal.recordDependency(files[index].rel_path, target);
    }
    const refs = this.db.prepare(`
      SELECT DISTINCT caller.rel_path
      FROM files target JOIN symbols s ON s.file_id = target.id
      JOIN effective_symbol_refs r ON r.target_symbol_id = s.id
      JOIN files caller ON caller.id = r.file_id
      WHERE target.rel_path = ? AND caller.id <> target.id
    `);
    return journal.invalidateMany(paths, path => refs.all(path).map(row => String(row.rel_path)));
  }

  private writeSnapshot(changes: SnapshotChanges, expected?: number): number {
    const affected = new Set<string>();
    const result = withTransaction(this.db, 'write', () => {
      const generation = this.getGeneration();
      if (expected !== undefined && generation !== expected) {
        if ('definitions' in changes) return 0;
        throw new Error('AST snapshot changed during refresh. Retry the request.');
      }

      if ('definitions' in changes) {
        const resolved = this.writeDefinitions(changes.definitions);
        if (resolved) this.finishSnapshot(generation, [...changes.definitions.keys()]);
        return resolved;
      }

      const { files = [], mtimes = [], seenPaths, subtree, scip } = changes;
      if (changes.history) writeHistory(this.db, changes.history);
      const deleted = seenPaths
        ? this.listFilePaths(subtree).filter((path) => !seenPaths.has(path))
        : [];
      // Capture callers before edits or deletions remove their binding targets.
      const changed = files.map(file => normalizeRelPath(file.relPath)).concat(deleted);
      const full = !subtree && files.length === seenPaths?.size;
      const globalLanguages = new Set<string>();
      if (!full && !scip) {
        // Static language adapters can bind across packages without explicit module edges.
        for (const path of changed) {
          const lang = this.getFileMeta(path)?.lang;
          if (lang && !isTypeScript(lang) && bindingResolverFor(lang)) globalLanguages.add(lang);
        }
        for (const { lang } of files) {
          if (!isTypeScript(lang) && bindingResolverFor(lang)) globalLanguages.add(lang);
        }
      }
      if (changed.length && (!full || this.onIndexChange)) {
        for (const path of this.affectedFiles(changed)) affected.add(path);
      }
      for (const file of files) this.writeFileIndex(file);
      for (const { relPath, mtimeMs, statKey } of mtimes) {
        this.db.prepare('UPDATE files SET mtime_ms = ?, stat_key = ?, indexed_at = ? WHERE rel_path = ?')
          .run(mtimeMs, statKey ?? null, Date.now(), normalizeRelPath(relPath));
      }
      if (deleted.length > 0) {
        const remove = this.db.prepare('DELETE FROM files WHERE rel_path = ?');
        for (const path of deleted) remove.run(path);
      }
      if (files.length || deleted.length || scip) {
        // LSP facts are invalidated across snapshots, including sites outside the edited files.
        for (const row of this.db.prepare(`
          SELECT DISTINCT f.rel_path FROM lsp_targets l
          JOIN symbol_refs r ON r.id = l.ref_id JOIN files f ON f.id = r.file_id
        `).all()) affected.add(String(row.rel_path));
        this.db.exec(`
          UPDATE symbol_refs SET target_symbol_id = NULL WHERE id IN (SELECT ref_id FROM lsp_targets);
          DELETE FROM lsp_targets;
        `);
        // Recheck surviving import edges after additions and deletions.
        if (changed.length && !full) {
          for (const path of this.affectedFiles(changed)) affected.add(path);
        }
        const scope = full || scip ? undefined : [...affected];
        if (scope) {
          for (const lang of globalLanguages) {
            for (const row of this.db.prepare('SELECT rel_path FROM files WHERE lang = ?').all(lang)) {
              scope.push(String(row.rel_path));
            }
          }
        }
        this.resolveBindings(scope, affected);
        if (scip) writeScipSnapshot(this.db, scip, AST_INDEX_VERSION);
        this.finishSnapshot(generation, undefined, scope);
      } else if (mtimes.length || changes.history) {
        this.db.prepare("UPDATE meta SET value = ? WHERE key = 'ast_generation'")
          .run(String(generation + 1));
      }
      return deleted.length;
    });
    if (affected.size) this.onIndexChange?.([...affected]);
    return result;
  }

  listScipOnlyFiles(): Array<{ rel_path: string; sha256: string }> {
    return this.db.prepare(`SELECT f.rel_path, f.sha256 FROM files f JOIN scip_files sf ON sf.file_id = f.id
      ORDER BY f.rel_path`).all() as Array<{ rel_path: string; sha256: string }>;
  }

  unresolvedDefinitionSites(limit: number): DefinitionSite[] {
    return this.db.prepare(`
      SELECT r.id, f.rel_path AS path, f.lang, r.line_no AS line,
        coalesce(r.callee_col, r.col_no) AS column, f.sha256 AS hash
      FROM effective_symbol_refs r JOIN files f ON f.id = r.file_id
      WHERE r.target_symbol_id IS NULL AND r.ts_binding IS NOT 'scip'
        AND (r.call_offset IS NOT NULL OR r.ts_binding IS NOT NULL)
      ORDER BY f.rel_path, r.line_no, column, r.id LIMIT ?
    `).all(limit) as unknown as DefinitionSite[];
  }

  applyDefinitions(expectedGeneration: number, definitions: ReadonlyMap<number, DefinitionTarget>): number {
    return this.commitSnapshot(expectedGeneration, { definitions });
  }

  private finishSnapshot(generation: number, refIds?: number[], scope?: string[]): void {
    this.syncCalls(refIds, scope);
    this.db.prepare("UPDATE meta SET value = ? WHERE key = 'ast_generation'").run(String(generation + 1));
  }

  private writeDefinitions(definitions: ReadonlyMap<number, DefinitionTarget>): number {
    const lookup = this.db.prepare(`
      SELECT s.id FROM files f JOIN symbols s ON s.file_id = f.id
      WHERE f.rel_path = ? AND f.sha256 = ? AND s.ts_name_offset = ? LIMIT 2
    `);
    const update = this.db.prepare(`UPDATE symbol_refs SET target_symbol_id = ?
      WHERE id = ? AND target_symbol_id IS NULL`);
    const track = this.db.prepare('INSERT INTO lsp_targets (ref_id) VALUES (?)');
    let resolved = 0;
    for (const [refId, { path, hash, offset }] of definitions) {
      const [target, other] = lookup.all(path, hash, offset);
      if (!target || other || !update.run(target.id, refId).changes) continue;
      track.run(refId);
      resolved++;
    }
    return resolved;
  }

  getFileMeta(relPath: string): FileRecord | undefined {
    const norm = normalizeRelPath(relPath);
    return this.db
      .prepare("SELECT *, json_extract(ts_exports, '$.importPath') AS binding_import_path FROM files WHERE rel_path = ?")
      .get(norm) as FileRecord | undefined;
  }

  listFilePaths(subtree?: string): string[] {
    const rows = (subtree === undefined
      ? this.db.prepare('SELECT rel_path FROM files ORDER BY rel_path ASC').all()
      : this.db.prepare(`SELECT rel_path FROM files WHERE rel_path = ?
          OR (rel_path >= ? AND rel_path < ?) ORDER BY rel_path ASC`)
        .all(subtree, `${subtree}/`, `${subtree}0`)) as Array<{ rel_path: string }>;
    return rows.map((r) => r.rel_path);
  }

  touchFileMtime(relPath: string, mtimeMs: number): void {
    this.writeSnapshot({ mtimes: [{ relPath, mtimeMs }] });
  }

  upsertFileIndex(input: UpsertFileIndexInput): void {
    this.writeSnapshot({ files: [input] });
  }

  private writeFileIndex(input: UpsertFileIndexInput): void {
    const relPath = normalizeRelPath(input.relPath);
    const now = Date.now();

    const upsertFile = this.db.prepare(`
      INSERT INTO files (rel_path, lang, sha256, mtime_ms, line_count, indexed_at, ast_version, ts_exports, stat_key)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(rel_path) DO UPDATE SET
        lang = excluded.lang,
        sha256 = excluded.sha256,
        mtime_ms = excluded.mtime_ms,
        stat_key = excluded.stat_key,
        line_count = excluded.line_count,
        indexed_at = excluded.indexed_at,
        ast_version = excluded.ast_version,
        ts_exports = excluded.ts_exports
      RETURNING id
    `);

    const deleteSymbols = this.db.prepare('DELETE FROM symbols WHERE file_id = ?');
    const deleteRefs = this.db.prepare('DELETE FROM symbol_refs WHERE file_id = ?');
    const insertSymbol = this.db.prepare(`
      INSERT INTO symbols (
        file_id, name, qualified_name, kind, signature, docstring,
        is_exported, start_line, end_line, parent_id, ts_name_offset, ts_start_offset, ts_end_offset
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertRef = this.db.prepare(`
      INSERT INTO symbol_refs (
        file_id, symbol_name, line_no, col_no, snippet, scoped_only, ts_binding, ts_offset, call_offset,
        target_symbol_id, callee_col
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const fileRow = upsertFile.get(
      relPath,
      input.lang,
      input.sha256,
      input.mtimeMs,
      input.lineCount,
      now,
      AST_INDEX_VERSION,
      JSON.stringify(input.bindings ?? input.tsExports) ?? null,
      input.statKey ?? null,
    ) as { id: number };
    const fileId = fileRow.id;
    if (input.lang === 'markdown') writeMemory(this.db, fileId, relPath, input.markdown ?? '');

    this.db.prepare('DELETE FROM scip_files WHERE file_id = ?').run(fileId);
    this.db.prepare('DELETE FROM scip_symbols WHERE file_id = ?').run(fileId);
    deleteSymbols.run(fileId);
    deleteRefs.run(fileId);

    const idByQualified = new Map<string, number>();
    const idByOffset = new Map<number, number>();
    for (const sym of input.symbols) {
      const declaration = sym.declaration ?? sym.tsDeclaration;
      const parentId = sym.parentQualifiedName
        ? (idByQualified.get(sym.parentQualifiedName) ?? null)
        : null;
      const info = insertSymbol.run(
        fileId,
        sym.name,
        sym.qualifiedName,
        sym.kind,
        sym.signature,
        sym.docstring ?? '',
        sym.isExported ? 1 : 0,
        sym.startLine,
        sym.endLine,
        parentId,
        declaration?.name ?? null,
        declaration?.start ?? null,
        declaration?.end ?? null,
      );
      const id = Number(info.lastInsertRowid);
      idByQualified.set(sym.qualifiedName, id);
      if (declaration) idByOffset.set(declaration.name, id);
    }

    for (const ref of input.refs) {
      const binding = ref.bindingTarget ?? ref.tsTarget;
      insertRef.run(
        fileId, ref.symbolName, ref.lineNo, ref.colNo, ref.snippet, ref.scopedOnly ? 1 : 0,
        JSON.stringify(binding) ?? null, ref.bindingOffset ?? ref.tsOffset ?? null,
        ref.callOffset ?? null,
        typeof binding === 'number' ? idByOffset.get(binding) ?? null : null,
        ref.calleeCol ?? null,
      );
    }
  }

  private resolveBindings(scope?: string[], affected?: Set<string>): void {
    // Keep the original SQLite column names so existing TypeScript snapshots remain readable.
    const files = this.db.prepare('SELECT id, rel_path, lang, ts_exports FROM files').all() as Array<{
      id: number; rel_path: string; lang: string; ts_exports: string | null;
    }>;
    const declarations = this.db.prepare(`
      SELECT s.id, s.ts_name_offset FROM symbols s
      WHERE s.file_id = ? AND s.ts_name_offset IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM scip_symbols scip WHERE scip.symbol_id = s.id AND scip.added = 1
      )
    `);
    const declarationsByFile = new Map<number, Map<number, number>>();
    // JavaScript and TypeScript share module resolution while exposing different reference-query policies.
    const selected = scope && new Set(scope);
    const needed = new Set(files.filter(file => !selected || selected.has(file.rel_path))
      .map(file => bindingResolverFor(file.lang)?.prepare));
    const groups = new Map<BindingResolver['prepare'], BindingFile[]>();
    for (const file of files) {
      const resolver = bindingResolverFor(file.lang);
      if (file.ts_exports === null || !resolver || !needed.has(resolver.prepare)) continue;
      const group = groups.get(resolver.prepare) ?? [];
      group.push({
        path: file.rel_path, lang: file.lang,
        get metadata() { return JSON.parse(file.ts_exports!) as BindingMetadata; },
        get declarations() {
          let positions = declarationsByFile.get(file.id);
          if (!positions) {
            positions = new Map();
            for (const row of declarations.all(file.id)) positions.set(Number(row.ts_name_offset), Number(row.id));
            declarationsByFile.set(file.id, positions);
          }
          return positions;
        },
      });
      groups.set(resolver.prepare, group);
    }
    const indexedPaths = new Set(files.map((file) => file.rel_path));
    const resolvers = new Map<string, ReturnType<BindingResolver['prepare']>>();
    for (const [prepare, group] of groups) {
      const resolve = prepare(group, indexedPaths);
      for (const { lang } of group) resolvers.set(lang, resolve);
    }
    const refs = this.db.prepare(`
      SELECT r.id, r.ts_binding, r.target_symbol_id, f.rel_path, f.lang FROM symbol_refs r
      JOIN files f ON f.id = r.file_id WHERE substr(r.ts_binding, 1, 1) = '{'
      ${scope ? 'AND r.file_id IN (SELECT id FROM files WHERE rel_path IN (SELECT value FROM json_each(?)))' : ''}
    `).all(...(scope ? [JSON.stringify(scope)] : [])) as Array<{ id: number; ts_binding: string; target_symbol_id: number | null; rel_path: string; lang: string }>;
    const update = this.db.prepare('UPDATE symbol_refs SET target_symbol_id = ? WHERE id = ?');
    for (const ref of refs) {
      const target = resolvers.get(ref.lang)?.(ref.rel_path, JSON.parse(ref.ts_binding) as BindingTarget) ?? null;
      if (target !== ref.target_symbol_id) {
        update.run(target, ref.id);
        affected?.add(ref.rel_path);
      }
    }
  }

  private syncCalls(refIds?: number[], scope?: string[]): void {
    // Cascades remove deleted references and declarations. Only surviving changed sites need sync.
    const filter = refIds ? 'r.id IN (SELECT value FROM json_each(?))' : scope
      ? 'r.file_id IN (SELECT id FROM files WHERE rel_path IN (SELECT value FROM json_each(?)))'
      : '1';
    const params = refIds || scope ? [JSON.stringify(refIds ?? scope)] : [];
    if (!scope && !refIds) {
      // Compiler overrides may hide an otherwise valid AST call.
      this.db.exec(`
        DELETE FROM symbol_calls WHERE NOT EXISTS (
          SELECT 1 FROM effective_symbol_refs r WHERE r.id = symbol_calls.ref_id AND r.target_symbol_id IS NOT NULL
        )
      `);
    } else {
      this.db.prepare(`
        DELETE FROM symbol_calls WHERE ref_id IN (
          SELECT r.id FROM symbol_refs r WHERE ${filter} AND r.target_symbol_id IS NULL
        )
      `).run(...params);
    }
    this.db.prepare(`
      INSERT INTO symbol_calls (ref_id, caller_symbol_id, callee_symbol_id)
      SELECT r.id, (
        SELECT s.id FROM symbols s
        WHERE s.file_id = r.file_id AND s.kind IN ('function', 'method', 'constructor', 'property')
          AND s.ts_start_offset <= r.call_offset AND r.call_offset < s.ts_end_offset
        ORDER BY s.ts_end_offset - s.ts_start_offset, s.id LIMIT 1
      ), r.target_symbol_id
      FROM effective_symbol_refs r LEFT JOIN symbol_calls c ON c.ref_id = r.id
      WHERE ${filter} AND r.call_offset IS NOT NULL AND r.target_symbol_id IS NOT NULL
        AND c.callee_symbol_id IS NOT r.target_symbol_id
      ON CONFLICT(ref_id) DO UPDATE SET callee_symbol_id = excluded.callee_symbol_id
    `).run(...params);
  }

  pruneDeletedFiles(existingRelPaths: Set<string>): number {
    return this.writeSnapshot({ seenPaths: existingRelPaths });
  }

  getRepoMapEntries(pathPrefix?: string): RepoMapFileEntry[] {
    return this.readSnapshot(() => this.queryRepoMapEntries(pathPrefix));
  }

  private indexedModules(): RepoMapGraph['files'] {
    return this.db.prepare(`
      SELECT id, rel_path, lang, line_count, json_extract(ts_exports, '$.imports') AS imports
      FROM files ORDER BY rel_path
    `).all() as RepoMapGraph['files'];
  }

  getRepoMapGraph(): RepoMapGraph {
    return this.readSnapshot(() => ({
      files: this.indexedModules(),
      symbols: this.db.prepare(`
        SELECT s.id, s.file_id, s.name, s.kind, s.is_exported, s.parent_id
        FROM symbols s JOIN files f ON f.id = s.file_id
        ORDER BY f.rel_path, s.start_line, s.end_line, s.qualified_name, s.kind, s.signature, s.ts_name_offset
      `).all() as RepoMapGraph['symbols'],
      references: this.db.prepare(`
        SELECT r.file_id, r.target_symbol_id AS symbol_id
        FROM effective_symbol_refs r
        WHERE r.target_symbol_id IS NOT NULL
        UNION
        SELECT r.file_id, s.id
        FROM effective_symbol_refs r
        JOIN files f ON f.id = r.file_id
        JOIN symbols s ON s.name = r.symbol_name AND s.is_exported = 1 AND s.parent_id IS NULL
        WHERE (f.lang NOT IN ('typescript', 'tsx') OR f.ts_exports IS NULL)
          AND r.scoped_only = 0 AND r.target_symbol_id IS NULL
          AND s.file_id != r.file_id
      `).all() as RepoMapGraph['references'],
    }));
  }

  private queryRepoMapEntries(pathPrefix?: string): RepoMapFileEntry[] {
    const normPrefix = pathPrefix ? normalizeRelPath(pathPrefix) : '';
    const escapedPrefix = normPrefix.replace(/[\\%_]/g, (m) => `\\${m}`);
    const fileRows = (
      normPrefix
        ? this.db
            .prepare(
              `SELECT id, rel_path, lang, line_count
               FROM files
               WHERE rel_path = ? OR rel_path LIKE ? ESCAPE '\\'
               ORDER BY rel_path ASC`,
            )
            .all(normPrefix, `${escapedPrefix}/%`)
        : this.db
            .prepare(
              `SELECT id, rel_path, lang, line_count
               FROM files
               ORDER BY rel_path ASC`,
            )
            .all()
    ) as Array<{ id: number; rel_path: string; lang: string; line_count: number }>;

    const topSymbolsStmt = this.db.prepare(`
      SELECT name, kind, is_exported, start_line, end_line
      FROM symbols
      WHERE file_id = ? AND parent_id IS NULL
      ORDER BY is_exported DESC, start_line ASC, id ASC
    `);

    const inboundRows = this.db
      .prepare(
        `SELECT s.file_id, COUNT(*) AS cnt
             FROM effective_symbol_refs r
         JOIN symbols s ON s.name = r.symbol_name AND s.is_exported = 1 AND s.parent_id IS NULL
         WHERE r.file_id != s.file_id AND r.scoped_only = 0
         GROUP BY s.file_id`,
      )
      .all() as Array<{ file_id: number; cnt: number }>;
    const inboundMap = new Map(inboundRows.map((r) => [r.file_id, r.cnt]));

    return fileRows.map((f) => {
      const allTop = topSymbolsStmt.all(f.id) as RepoMapFileEntry['symbols'];
      const exported = allTop.filter((s) => s.is_exported === 1);
      return {
        rel_path: f.rel_path,
        lang: f.lang,
        line_count: f.line_count,
        inbound_refs: inboundMap.get(f.id) ?? 0,
        symbols: exported.length > 0 ? exported : allTop,
      };
    });
  }

  getFileSymbols(relPath: string): SymbolRecord[] {
    const norm = normalizeRelPath(relPath);
    return this.db
      .prepare(
        `SELECT s.*
         FROM symbols s
         JOIN files f ON f.id = s.file_id
         WHERE f.rel_path = ?
         ORDER BY s.start_line ASC, s.id ASC`,
      )
      .all(norm) as unknown as SymbolRecord[];
  }

  private symbolCandidates(relPath: string, query: string) {
    const matches = this.db.prepare(`
      SELECT s.*, CASE
        WHEN EXISTS (SELECT 1 FROM scip_symbols WHERE symbol_id = s.id AND added = 1) THEN 'scip'
        WHEN EXISTS (SELECT 1 FROM symbols other WHERE other.file_id = s.file_id AND other.id != s.id
          AND other.ts_start_offset = s.ts_start_offset AND other.ts_end_offset = s.ts_end_offset) THEN 'shared'
        ELSE 'ast' END AS span_source
      FROM symbols s JOIN files f ON f.id = s.file_id
      WHERE f.rel_path = ? AND (s.qualified_name = ? OR s.name = ?)
      ORDER BY s.start_line, s.id
    `).all(normalizeRelPath(relPath), query, query) as unknown as Array<SymbolRecord & {
      span_source: 'ast' | 'scip' | 'shared';
    }>;
    const exact = matches.filter(match => match.qualified_name === query);
    return exact.length ? exact : matches;
  }

  findSymbolInFile(relPath: string, symbolQuery: string, forEdit = false) {
    const candidates = this.symbolCandidates(relPath, symbolQuery);
    if (forEdit && candidates.length > 1) {
      const names = candidates.map(s => `${s.qualified_name} (line ${s.start_line})`);
      throw new Error(`Ambiguous symbol "${symbolQuery}". Candidates: ${names.join(', ')}`);
    }
    return candidates[0];
  }

  findReferences(symbolName: string, limit = 100, declarationFile?: string): SymbolRefRecord[] {
    return this.readSnapshot(() => this.queryReferences(symbolName, limit, declarationFile));
  }

  getImpact(declarationFile: string, symbol: string, rootDir?: string): SymbolImpact | undefined {
    const key = JSON.stringify([rootDir, normalizeRelPath(declarationFile), symbol]);
    return SymbolStore.impacts.getOrCompute(this, key,
      () => this.queryImpact(declarationFile, symbol, rootDir), rootDir);
  }

  private queryImpact(declarationFile: string, symbol: string, rootDir?: string): SymbolImpact | undefined {
    return this.readSnapshot(() => {
      const [target, other] = this.symbolCandidates(declarationFile, symbol);
      if (!target || other) return;
      if (rootDir) {
        const impact = federatedImpact(this.db, rootDir, target.id, isTestFile);
        if (impact) return impact;
      }

      const rows = this.db.prepare(`
        WITH RECURSIVE callers(id, depth) AS (
          VALUES (?, 0)
          UNION
          SELECT c.caller_symbol_id, callers.depth + 1
          FROM callers JOIN symbol_calls c ON c.callee_symbol_id = callers.id
          -- Within two hops, a cycle can only repeat the seed or the previous caller.
          WHERE callers.depth < 2 AND c.caller_symbol_id NOT IN (?, callers.id)
        ), nearest AS (
          SELECT id, MIN(depth) AS depth FROM callers GROUP BY id
        )
        SELECT f.rel_path, s.qualified_name, s.start_line, n.depth
        FROM nearest n JOIN symbols s ON s.id = n.id JOIN files f ON f.id = s.file_id
        WHERE n.depth > 0
        UNION ALL
        SELECT DISTINCT f.rel_path, NULL, NULL, 0
        FROM nearest n JOIN symbol_calls c ON c.callee_symbol_id = n.id
        JOIN symbol_refs r ON r.id = c.ref_id JOIN files f ON f.id = r.file_id
        WHERE n.depth < 2 AND c.caller_symbol_id IS NULL
        ORDER BY depth, rel_path, start_line, qualified_name
      `).all(target.id, target.id) as Array<
        SymbolImpact['callers'][number] | { rel_path: string; qualified_name: null; start_line: null; depth: 0 }
      >;
      return {
        callers: rows.filter((row) => row.qualified_name !== null),
        tests: [...new Set(rows.map((row) => row.rel_path).filter(isTestFile))].sort(),
      };
    });
  }

  private queryReferences(symbolName: string, limit: number, declarationFile?: string): SymbolRefRecord[] {
    let cte = '';
    let predicate = 'r.symbol_name = ? AND r.scoped_only = 0';
    let parameters: Array<string | number> = [symbolName];
    if (declarationFile !== undefined) {
      const file = this.getFileMeta(declarationFile);
      if (!file) return [];
      const strict = (bindingResolverFor(file.lang)?.declarationQueries &&
        (file.ast_version >= STATIC_BINDING_INDEX_VERSION || isTypeScript(file.lang))) ||
        this.db.prepare('SELECT 1 FROM scip_files WHERE file_id = ?').get(file.id);
      const [candidate, other] = this.db.prepare(`
        SELECT id, qualified_name FROM symbols WHERE file_id = ? AND (qualified_name = ? OR name = ?)
        ORDER BY (qualified_name = ?) DESC LIMIT 2
      `).all(file.id, symbolName, symbolName, symbolName) as Array<{ id: number; qualified_name: string }>;
      if (candidate && (!other || (candidate.qualified_name === symbolName && other.qualified_name !== symbolName))) {
        cte = `WITH RECURSIVE linked(source, target) AS (
          SELECT source, target FROM scip_relationships WHERE reference = 1
          UNION
          SELECT target, source FROM scip_relationships WHERE reference = 1
        ), related(scip_id) AS (
          SELECT scip_id FROM scip_symbols WHERE symbol_id = ?
          UNION
          SELECT linked.target FROM related JOIN linked ON linked.source = related.scip_id
        )`;
        const bound = `r.target_symbol_id IN (
          SELECT ? UNION SELECT s.symbol_id FROM scip_symbols s JOIN related USING (scip_id)
        )`;
        predicate = strict ? bound : `(${bound} AND (
          r.ts_binding = 'scip' OR EXISTS (SELECT 1 FROM lsp_targets WHERE ref_id = r.id)
        )) OR (r.symbol_name = ? AND r.scoped_only = 0)`;
        parameters = [candidate.id, candidate.id, ...(strict ? [] : [symbolName])];
      } else if (strict) {
        return [];
      }
    }
    return this.db
      .prepare(
        `${cte}
         SELECT DISTINCT f.rel_path, r.symbol_name, r.line_no, r.col_no, r.snippet
         FROM effective_symbol_refs r
         JOIN files f ON f.id = r.file_id
         WHERE ${predicate}
         ORDER BY f.rel_path ASC, r.line_no ASC, r.col_no ASC
         LIMIT ?`,
      )
      .all(...parameters, Math.max(1, limit)) as unknown as SymbolRefRecord[];
  }

  searchSymbols(
    query: string, limit = 30, pathPrefix?: string, policy = selectRetrievalPolicy(),
  ): SymbolSearchHit[] {
    const trimmed = query.trim();
    if (!trimmed) return [];
    const max = Math.max(1, Math.min(limit, policy?.limit ?? limit));
    const graphAssist = policy?.graphAssist ?? (process.env.CONTEXTPLANE_GRAPH_SEARCH === '1');
    const rank = (hits: SymbolSearchHit[]) => graphAssist ? this.applyGraphBoost(hits) : hits;
    const ftsQuery = buildSafeFtsQuery(trimmed);
    const prefix = pathPrefix ? normalizeRelPath(pathPrefix) : '';
    const scope = prefix
      ? 'AND (f.rel_path = ? OR substr(f.rel_path, 1, length(?)) = ?)'
      : '';
    const scopeParams = prefix ? [prefix, `${prefix}/`, `${prefix}/`] : [];

    if (policy?.semantic ?? this.hybrid) {
      const hits = hybridSearch(this.db, trimmed, max, scope, scopeParams, rank);
      if (hits.length > 0) return hits;
    }

    if (ftsQuery) {
      // The symbol tokenizer preserves dots for qualified names. Prefix
      // matching in prose also finds a word followed by sentence punctuation.
      const docstringQuery = buildSafeFtsQuery(trimmed, true);
      try {
        const rows = this.db
          .prepare(
            `SELECT f.rel_path, s.qualified_name, s.kind, s.signature, s.start_line, s.end_line
             FROM symbols_fts fts
             JOIN symbols s ON s.id = fts.rowid
             JOIN files f ON f.id = s.file_id
             WHERE symbols_fts MATCH ? ${scope}
             ORDER BY s.is_exported DESC, f.rel_path, s.start_line, s.qualified_name, s.end_line, s.kind, s.signature
             LIMIT ?`,
          )
          .all(`${ftsQuery} OR docstring : (${docstringQuery})`, ...scopeParams, max) as unknown as SymbolSearchHit[];
        if (rows.length > 0) return rank(rows);
      } catch {
        // Fall back to LIKE below.
      }
    }

    const escaped = trimmed.replace(/[\\%_]/g, (m) => `\\${m}`);
    const rows = this.db
      .prepare(
        `SELECT f.rel_path, s.qualified_name, s.kind, s.signature, s.start_line, s.end_line
         FROM symbols s
         JOIN files f ON f.id = s.file_id
         WHERE (s.qualified_name LIKE ? ESCAPE '\\' OR s.signature LIKE ? ESCAPE '\\'
            OR s.docstring LIKE ? ESCAPE '\\') ${scope}
         ORDER BY s.is_exported DESC, f.rel_path, s.start_line, s.qualified_name, s.end_line, s.kind, s.signature
         LIMIT ?`,
      )
      .all(`%${escaped}%`, `%${escaped}%`, `%${escaped}%`, ...scopeParams, max) as unknown as SymbolSearchHit[];
    return rank(rows);
  }

  getOneHopDependencies(
    relPath: string,
    startLine: number,
    endLine: number,
    limit = 15,
    symbol?: SymbolRecord,
  ): SymbolSearchHit[] {
    const norm = normalizeRelPath(relPath);
    const typed = isTypeScript(this.getFileMeta(norm)?.lang);
    const offsets = symbol?.ts_start_offset != null && symbol.ts_end_offset != null
      ? [symbol.ts_start_offset, symbol.ts_end_offset] : undefined;
    const fallback = typed ? '' : 'OR (r.target_symbol_id IS NULL AND r.scoped_only = 0 AND s.name = r.symbol_name)';
    const span = offsets
      ? '((r.ts_offset >= ? AND r.ts_offset < ?) OR (r.ts_offset IS NULL AND r.line_no BETWEEN ? AND ?))'
      : 'r.line_no BETWEEN ? AND ?';
    return this.db
      .prepare(
        `SELECT DISTINCT f2.rel_path, s.qualified_name, s.kind, s.signature, s.start_line, s.end_line
         FROM effective_symbol_refs r
         JOIN files f1 ON f1.id = r.file_id
         JOIN symbols s ON s.id = r.target_symbol_id ${fallback}
         JOIN files f2 ON f2.id = s.file_id
         WHERE f1.rel_path = ? AND ${span}
         ORDER BY s.is_exported DESC, (f2.rel_path = f1.rel_path) DESC, f2.rel_path ASC, s.start_line ASC
         LIMIT ?`,
      )
      .all(norm, ...(offsets ?? []), startLine, endLine, Math.max(1, limit)) as unknown as SymbolSearchHit[];
  }

  private applyGraphBoost(hits: SymbolSearchHit[]): SymbolSearchHit[] {
    if (hits.length <= 2) return hits;
    const anchor = hits[0];
    type Location = Pick<SymbolSearchHit, 'rel_path' | 'qualified_name' | 'start_line'>;
    const key = (hit: Location) => `${hit.rel_path}\0${hit.qualified_name}\0${hit.start_line}`;
    const connected = new Set<string>();
    try {
      const rows = this.db.prepare(
        `WITH anchor AS (
           SELECT s.id FROM symbols s JOIN files f ON f.id = s.file_id
           WHERE f.rel_path = ? AND s.qualified_name = ? AND s.start_line = ?
         )
         SELECT f.rel_path, s.qualified_name, s.start_line FROM symbols s JOIN files f ON f.id = s.file_id
         WHERE s.id IN (
           SELECT caller_symbol_id FROM symbol_calls WHERE callee_symbol_id IN (SELECT id FROM anchor)
           UNION
           SELECT callee_symbol_id FROM symbol_calls WHERE caller_symbol_id IN (SELECT id FROM anchor)
         )`,
      ).all(anchor.rel_path, anchor.qualified_name, anchor.start_line) as Location[];
      for (const r of rows) connected.add(key(r));
    } catch {
      return hits;
    }
    if (connected.size === 0) return hits;
    const rest = hits.slice(1);
    const boosted = rest.filter((h) => connected.has(key(h)));
    const other = rest.filter((h) => !connected.has(key(h)));
    return [hits[0], ...boosted, ...other];
  }
}
