import type { DatabaseSync } from 'node:sqlite';
import { buildSafeFtsQuery } from './artifacts.js';
import { withTransaction } from './db.js';
import type { SymbolSearchHit } from './symbols.js';

// Code-search concepts used by the local feature encoder. Bump the encoder
// version (the table suffix) when changing the vocabulary or weights.
const aliases = [
  'authentication authenticate auth login signin credentials',
  'authorization authorize authz permission permissions access',
  'delete deletes remove removes erase purge',
  'create creates add adds insert inserts',
  'find finds lookup retrieve fetch search',
  'configuration configure config settings options',
  'serialize serialization encode encoding marshal',
  'deserialize deserialization decode decoding unmarshal',
  'error errors exception exceptions failure failures',
  'artifact artifacts output outputs result results',
  'database databases db sqlite persistence',
];
const concepts = new Map(aliases.flatMap((group) => {
  const words = group.split(' ');
  return words.map((word) => [word, words[0]] as const);
}));
const stopWords = new Set('a an and as by for from in is of on or the to with this function return export const void string number boolean'.split(' '));
type Vector = Record<string, number>;

export const RRF_WINDOW = 50;
export const SEMANTIC_CANDIDATE_CAP = 200;

function features(text: string): string[] {
  const words = text.slice(0, 4096).normalize('NFKC')
    .replace(/(\p{Lu})(\p{Lu}\p{Ll})/gu, '$1 $2')
    .replace(/([\p{Ll}\d])(\p{Lu})/gu, '$1 $2')
    .toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
  return [...new Set(words.filter(word => !stopWords.has(word) && word.length >= 2)
    .map(word => concepts.get(word) ?? word))];
}

/** Track changed IDs cheaply between hybrid queries, including writes from lexical connections. */
function refreshSemanticIndex(db: DatabaseSync): void {
  const ready = () => db.prepare("SELECT 1 FROM sqlite_schema WHERE name = 'concept_changes'").get();
  if (ready() && !db.prepare('SELECT 1 FROM concept_changes LIMIT 1').get()) return;
  if (!ready()) {
    db.exec(`
      CREATE VIRTUAL TABLE symbol_concepts_v1 USING fts5(identifier, signature, docstring);
      CREATE TABLE concept_changes (id INTEGER PRIMARY KEY);
      CREATE TRIGGER concept_insert AFTER INSERT ON symbols BEGIN
        INSERT OR IGNORE INTO concept_changes VALUES (new.id);
      END;
      CREATE TRIGGER concept_delete AFTER DELETE ON symbols BEGIN
        INSERT OR IGNORE INTO concept_changes VALUES (old.id);
      END;
      INSERT INTO concept_changes SELECT id FROM symbols;
    `);
  }
  db.function('semantic_features_v1', { deterministic: true }, value => features(String(value)).join(' '));
  db.exec(`
    DELETE FROM symbol_concepts_v1 WHERE rowid IN (SELECT id FROM concept_changes);
    INSERT INTO symbol_concepts_v1(rowid, identifier, signature, docstring)
    SELECT s.id, semantic_features_v1(s.qualified_name), semantic_features_v1(s.signature),
      semantic_features_v1(s.docstring) FROM concept_changes c CROSS JOIN symbols s ON s.id = c.id;
    DELETE FROM concept_changes;
  `);
}

/** Sparse unit-length embedding of identifier, signature and documentation features. */
function embed(...fields: Array<[text: string, weight: number]>): Vector {
  const vector: Vector = Object.create(null);
  for (const [text, weight] of fields) {
    for (const feature of features(text)) {
      vector[feature] = Math.max(vector[feature] ?? 0, weight);
    }
  }
  const norm = Math.sqrt(Object.values(vector).reduce((sum, weight) => sum + weight ** 2, 0));
  for (const key of Object.keys(vector)) vector[key] /= norm;
  return vector;
}

/** Combine independent rankings using one-based ranks, with input order breaking ties. */
export function reciprocalRankFusion<T>(...rankings: ReadonlyArray<readonly T[]>): T[] {
  const scores = new Map<T, number>();
  for (const ranking of rankings) {
    let rank = 0;
    for (const item of new Set(ranking.slice(0, RRF_WINDOW))) {
      scores.set(item, (scores.get(item) ?? 0) + 1 / (60 + ++rank));
    }
  }
  return [...scores.keys()].sort((a, b) => scores.get(b)! - scores.get(a)!);
}

interface Candidate extends SymbolSearchHit {
  id: number;
}

interface EmbeddedCandidate extends Candidate {
  embedding: string | null;
  docstring: string;
}

const columns = 's.id, f.rel_path, s.qualified_name, s.kind, s.signature, s.start_line, s.end_line';
const stableOrder = 'f.rel_path, s.start_line, s.qualified_name, s.end_line, s.kind, s.signature, s.id';

function cacheEmbeddings(db: DatabaseSync, missing: Map<number, string>): void {
  if (!missing.size) return;
  const timeout = Number(db.prepare('PRAGMA busy_timeout').get()?.timeout ?? 0);
  db.exec('PRAGMA busy_timeout = 0');
  try {
    withTransaction(db, 'read', () => {
      db.exec(`
        CREATE TABLE IF NOT EXISTS symbol_embeddings_v1 (
          symbol_id INTEGER PRIMARY KEY REFERENCES symbols(id) ON DELETE CASCADE,
          embedding TEXT NOT NULL
        )
      `);
      // Another indexer may have replaced a symbol since the search snapshot.
      const insert = db.prepare(`
        INSERT OR IGNORE INTO symbol_embeddings_v1 (symbol_id, embedding)
        SELECT id, ? FROM symbols WHERE id = ?
      `);
      for (const [id, embedding] of missing) insert.run(embedding, id);
    });
  } catch (error) {
    // Busy, locked, or read-only caches can still serve the computed results.
    const code = error instanceof Error && 'errcode' in error ? Number(error.errcode) & 0xff : 0;
    if (![5, 6, 8].includes(code)) throw error;
  } finally {
    db.exec(`PRAGMA busy_timeout = ${timeout}`);
  }
}

export function hybridSearch(
  db: DatabaseSync, query: string, limit: number, scope: string, scopeParams: string[],
  rank: (hits: SymbolSearchHit[]) => SymbolSearchHit[] = hits => hits,
): SymbolSearchHit[] {
  const queryFeatures = Object.entries(embed([query, 1]));
  const alreadyInTransaction = db.isTransaction;
  const missing = new Map<number, string>();
  const hits = withTransaction(db, 'read', () => {
    if (queryFeatures.length) refreshSemanticIndex(db);
    const exact = db.prepare(`
      SELECT ${columns} FROM symbols s JOIN files f ON f.id = s.file_id
      WHERE (s.qualified_name = ? OR s.name = ?) ${scope}
      ORDER BY (s.qualified_name = ?) DESC, s.is_exported DESC, ${stableOrder}
      LIMIT ?
    `).all(query, query, ...scopeParams, query, limit) as unknown as Candidate[];
    const match = `${buildSafeFtsQuery(query)} OR docstring : (${buildSafeFtsQuery(query, true)})`;
    const lexical = db.prepare(`
      SELECT ${columns}
      FROM symbols_fts JOIN symbols s ON s.id = symbols_fts.rowid JOIN files f ON f.id = s.file_id
      WHERE symbols_fts MATCH ? ${scope}
      ORDER BY bm25(symbols_fts, 5, 3, 1, 1), s.is_exported DESC, ${stableOrder}
      LIMIT ?
    `).all(match, ...scopeParams, RRF_WINDOW) as unknown as Candidate[];

    const related: Array<{ hit: Candidate; score: number }> = [];
    if (queryFeatures.length) {
      const hasCache = db.prepare("SELECT 1 FROM sqlite_schema WHERE name = 'symbol_embeddings_v1'").get();
      const conceptMatch = queryFeatures.map(([key]) => buildSafeFtsQuery(key)).join(' OR ');
      const rows = db.prepare(`
        SELECT ${columns}, s.docstring, ${hasCache ? 'e.embedding' : 'NULL AS embedding'}
        FROM symbol_concepts_v1 JOIN symbols s ON s.id = symbol_concepts_v1.rowid
        JOIN files f ON f.id = s.file_id
        ${hasCache ? 'LEFT JOIN symbol_embeddings_v1 e ON e.symbol_id = s.id' : ''}
        WHERE symbol_concepts_v1 MATCH ? ${scope}
        ORDER BY bm25(symbol_concepts_v1, 3, 2, 1), ${stableOrder}
        LIMIT ?
      `).iterate(conceptMatch, ...scopeParams, SEMANTIC_CANDIDATE_CAP) as Iterable<EmbeddedCandidate>;
      for (const { embedding, docstring, ...hit } of rows) {
        const vector = embedding === null
          ? embed([hit.qualified_name, 3], [hit.signature, 2], [docstring, 1])
          : JSON.parse(embedding) as Vector;
        if (embedding === null) missing.set(hit.id, JSON.stringify(vector));
        const score = queryFeatures.reduce((sum, [key, weight]) =>
          sum + (Object.hasOwn(vector, key) ? vector[key] * weight : 0), 0);
        if (score > 0) related.push({ hit, score });
      }
    }
    const semantic = related.sort((a, b) => b.score - a.score).slice(0, RRF_WINDOW).map(({ hit }) => hit);
    const hits = new Map([...exact, ...lexical, ...semantic].map((hit) => [hit.id, hit]));
    const ids = [...new Set([...exact.map(({ id }) => id),
      ...reciprocalRankFusion(lexical.map(({ id }) => id), semantic.map(({ id }) => id))])];
    const results = ids.slice(0, limit).map(id => {
      const { id: _, ...hit } = hits.get(id)!;
      return hit;
    });
    const protectedHits = results.slice(0, exact.length);
    const protectedSet = new Set(protectedHits);
    return [...protectedHits, ...rank(results).filter(hit => !protectedSet.has(hit))];
  });
  if (!alreadyInTransaction) cacheEmbeddings(db, missing);
  return hits;
}
