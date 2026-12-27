import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { CACHE_APPLICATION_ID, getCacheDir, getDefaultDbPath } from './db.js';

const EVENT_RULE = "CASE WHEN tool = 'run_compact' THEN target ELSE rule END";

/**
 * Lists all `.db` files inside the ContextPlane cache directory.
 */
export function listCacheDbPaths(cacheDir: string = getCacheDir()): string[] {
  if (!existsSync(cacheDir)) return [];
  return readdirSync(cacheDir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.db'))
    .map((entry) => join(cacheDir, entry.name))
    .sort();
}

/** Inspect existing databases without running schema setup or migrations. */
export function hasSidecars(path: string): boolean {
  return ['-wal', '-shm', '-journal'].some(suffix => existsSync(path + suffix));
}

export function openTelemetryCandidate(path: string, allowLegacy = false): DatabaseSync | undefined {
  // A normal read-only WAL connection can create sidecars even on a closed DB.
  const source = hasSidecars(path) ? path : pathToFileURL(path).href + '?immutable=1';
  const db = new DatabaseSync(source, { readOnly: true });
  try {
    const id = db.prepare('PRAGMA application_id').get()?.application_id;
    if (id === CACHE_APPLICATION_ID) return db;
    if (allowLegacy && id === 0 && db.prepare(`
      SELECT count(*) AS count FROM sqlite_schema WHERE type = 'table'
        AND name IN ('meta', 'tool_events', 'artifacts', 'symbols', 'files')
    `).get()?.count === 5) return db;
  } catch (error) {
    db.close();
    throw error;
  }
  db.close();
}

export function telemetryDbPaths(root: string, dbPath: string | undefined, scope: 'workspace' | 'cache' | 'both'): string[] {
  const local = scope === 'cache' ? [] : [dbPath ?? getDefaultDbPath(root)];
  return scope === 'workspace' ? local : [...local, ...listCacheDbPaths()];
}

type EventTotals = {
  tool: string;
  attributed_rule: string | null;
  calls: number;
  runs: number;
  legacy_calls: number;
  baseline_chars: number;
  returned_chars: number;
  baseline_tokens: number;
  returned_tokens: number;
  calibrated_values: number;
  avg_duration_ms: number;
};

/** Read model for both repository statistics and session ledger reporting. */
export class TelemetryQuery {
  constructor(private readonly db: DatabaseSync) {}

  rootDirectory(fallback: string): string {
    const row = this.db.prepare("SELECT value FROM meta WHERE key = 'root_dir'").get();
    return String(row?.value ?? fallback);
  }

  hasSessions(): boolean {
    return this.db.prepare('PRAGMA table_info(tool_events)').all().some((column) => column.name === 'session_id');
  }

  latestSession(): { session_id: string; created_at: number } | undefined {
    return this.db.prepare(`
      SELECT session_id, created_at FROM tool_events
      WHERE session_id IS NOT NULL ORDER BY created_at DESC, id DESC LIMIT 1
    `).get() as { session_id: string; created_at: number } | undefined;
  }

  eventTotals(
    group: 'tool' | 'rule' | 'session',
    filter: { sinceMs: number } | { sessionId: string },
  ): EventTotals[] {
    const grouping = group === 'session' ? 'tool, attributed_rule' : group === 'tool' ? 'tool' : 'attributed_rule';
    const where = 'sessionId' in filter ? 'session_id = ?' : group === 'rule'
      ? "(tool = 'run_compact' OR rule IS NOT NULL) AND created_at >= ?" : 'created_at >= ?';
    // The session ledger can open older databases read-only.
    const calibrated = group !== 'session' || this.db.prepare('PRAGMA table_info(tool_events)').all()
      .some(column => column.name === 'returned_tokens');
    const tokens = (side: 'baseline' | 'returned') => {
      const fallback = side + '_chars / 4.0';
      return calibrated ? 'COALESCE(' + side + '_tokens, ' + fallback + ')' : fallback;
    };
    return this.db.prepare(`
      SELECT tool, ${EVENT_RULE} AS attributed_rule, COUNT(*) AS calls,
        SUM(tool = 'run_compact') AS runs, SUM(measurement = 'legacy_mixed') AS legacy_calls,
        SUM(baseline_chars) AS baseline_chars, SUM(returned_chars) AS returned_chars,
        SUM(${tokens('baseline')}) AS baseline_tokens, SUM(${tokens('returned')}) AS returned_tokens,
        ${calibrated ? 'SUM((baseline_tokens IS NOT NULL) + (returned_tokens IS NOT NULL))' : '0'} AS calibrated_values,
        AVG(duration_ms) AS avg_duration_ms
      FROM tool_events WHERE ${where}
      GROUP BY ${grouping} ORDER BY calls DESC, ${grouping}
    `).all('sessionId' in filter ? filter.sessionId : filter.sinceMs) as EventTotals[];
  }

  activeArtifacts(sessionId: string): Array<{ id: string; calls: number; lastUsedAt: number }> {
    return this.db.prepare(`
      SELECT a.id, COUNT(*) AS calls, MAX(e.created_at) AS lastUsedAt
      FROM tool_events e JOIN artifacts a ON a.id = e.artifact_id
      WHERE e.session_id = ? GROUP BY a.id ORDER BY lastUsedAt DESC, a.id
    `).all(sessionId) as Array<{ id: string; calls: number; lastUsedAt: number }>;
  }

  heavyCalls(sinceMs: number, rule?: string) {
    return this.db
      .prepare(
        `SELECT tool, target, artifact_id, measurement, baseline_chars, returned_chars, duration_ms, created_at,
                COALESCE(baseline_tokens, baseline_chars / 4.0) AS baseline_tokens,
                COALESCE(returned_tokens, returned_chars / 4.0) AS returned_tokens
         FROM tool_events
         WHERE created_at >= ? AND (? IS NULL OR (${EVENT_RULE}) = ?)
         ORDER BY returned_tokens DESC, created_at DESC
         LIMIT 5`,
      )
      .all(sinceMs, rule ?? null, rule ?? null) as Array<{
      tool: string;
      target: string;
      artifact_id: string | null;
      measurement: 'utf16_chars' | 'legacy_mixed';
      baseline_chars: number;
      returned_chars: number;
      baseline_tokens: number;
      returned_tokens: number;
      duration_ms: number;
      created_at: number;
    }>;
  }

  artifactSummaries(sinceMs: number) {
    return this.db.prepare(`
      SELECT id, command, cwd, raw_bytes, summary_bytes, created_at, rule, summary_text
      FROM artifacts WHERE created_at >= ?
    `).iterate(sinceMs) as Iterable<{
      id: string; command: string; cwd: string; raw_bytes: number; summary_bytes: number;
      created_at: number; rule: string | null; summary_text: string;
    }>;
  }
}
