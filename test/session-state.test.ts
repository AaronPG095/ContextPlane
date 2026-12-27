import { describe, it, expect } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openDatabase } from '../src/store/db.js';
import { buildSessionState } from '../src/tools/session-state.js';
import { RESPONSE_CHAR_BUDGET } from '../src/tools/response-budget.js';

describe('Progressive Disclosure Session State (v4.5)', () => {
  it('produces deterministic hash-addressed Markdown and JSON within RESPONSE_CHAR_BUDGET', () => {
    const dir = mkdtempSync(join(tmpdir(), 'cgk-state-'));
    const db = openDatabase(join(dir, 'state.db'));
    try {
      const insert = db.prepare(`INSERT INTO artifacts
        (id, command, cwd, exit_code, duration_ms, raw_bytes, raw_lines, summary_bytes, created_at)
        VALUES (?, ?, '.', 0, 0, 0, 0, 0, ?)`);
      insert.run('ffff', 'old', 1);
      insert.run('abcd', 'first', 2);
      insert.run('0001', 'last', 2);
      const a = buildSessionState(db);
      expect(a.recentArtifacts.map(artifact => artifact.id)).toEqual(['0001', 'abcd', 'ffff']);
      expect(a.markdown).toContain('#0001');
      const b = buildSessionState(db);
      expect(a.hash).toMatch(/^[0-9a-f]{12}$/);
      expect(a.hash).toBe(b.hash);
      expect(a.markdown).toBe(b.markdown);
      expect(a.markdown.length).toBeLessThanOrEqual(RESPONSE_CHAR_BUDGET);
      expect(a.markdown).toContain('# Working-Set State');
    } finally {
      db.close();
      try {
        rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
      } catch {
        // ignore Windows cleanup
      }
    }
  });
});
