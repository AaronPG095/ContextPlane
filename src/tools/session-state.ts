import { createHash } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { budgetRows } from './response-budget.js';

export interface SessionStateSummary {
  hash: string;
  indexedFiles: string[];
  recentArtifacts: Array<{ id: string; command: string; exitCode: number }>;
  markdown: string;
}

export function buildSessionState(db: DatabaseSync, maxFiles = 15, maxArtifacts = 5): SessionStateSummary {
  const files = (db.prepare(
    'SELECT rel_path FROM files ORDER BY indexed_at DESC, rel_path ASC LIMIT ?',
  ).all(maxFiles) as Array<{ rel_path: string }>).map((r) => r.rel_path);

  const artifacts = db.prepare(
    'SELECT id, command, exit_code AS exitCode FROM artifacts ORDER BY created_at DESC, rowid DESC LIMIT ?',
  ).all(maxArtifacts) as Array<{ id: string; command: string; exitCode: number }>;

  const rows: string[] = ['# Working-Set State', '', '## Indexed Files'];
  if (files.length === 0) rows.push('- (none)');
  else for (const f of files) rows.push(`- \`${f}\``);
  rows.push('', '## Recent Artifacts');
  if (artifacts.length === 0) rows.push('- (none)');
  else for (const a of artifacts) rows.push(`- #${a.id} \`${a.command}\` (exit ${a.exitCode})`);

  const { content: markdown } = budgetRows(
    rows,
    0,
    (omitted) => `... (+${omitted} more state lines)`,
  );
  const hash = createHash('sha256').update(markdown).digest('hex').slice(0, 12);
  return { hash, indexedFiles: files, recentArtifacts: artifacts, markdown };
}
