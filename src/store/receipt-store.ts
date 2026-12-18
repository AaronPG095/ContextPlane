import type { DatabaseSync } from 'node:sqlite';
import type { EvidenceReceipt } from '../evidence/manifest.js';
import { withTransaction } from './db.js';

/** Use one database per workspace. The caller owns the connection. */
export class ReceiptStore {
  constructor(private readonly db: DatabaseSync, private readonly limit = 4096) {
    if (!Number.isSafeInteger(limit) || limit < 1) throw new RangeError('Invalid receipt limit');
    db.exec(`
      CREATE TABLE IF NOT EXISTS evidence_receipts (
        seq INTEGER PRIMARY KEY,
        agent TEXT NOT NULL, item TEXT NOT NULL, source TEXT NOT NULL,
        receipt_id TEXT NOT NULL, content_hash TEXT NOT NULL,
        UNIQUE(agent, item)
      )
    `);
    this.prune();
  }

  private prune(): void {
    this.db.prepare(`DELETE FROM evidence_receipts WHERE seq <= (
      SELECT seq FROM evidence_receipts ORDER BY seq DESC LIMIT 1 OFFSET ?
    )`).run(this.limit);
  }

  /** Refresh recency and return whether the last delivery matches exactly. */
  remember(agent: string, item: string, receipt: EvidenceReceipt, hash: string): boolean {
    return this.rememberMany(agent, [{ item, receipt, hash }])[0];
  }

  /** One transaction per handoff, so failed offers leave no partial history. */
  rememberMany(agent: string, entries: readonly { item: string; receipt: EvidenceReceipt; hash: string }[]): boolean[] {
    return withTransaction(this.db, 'write', () => {
      const lookup = this.db.prepare(`SELECT 1 FROM evidence_receipts
        WHERE agent = ? AND item = ? AND receipt_id = ? AND content_hash = ?`);
      const insert = this.db.prepare(`INSERT OR REPLACE INTO evidence_receipts
        (agent, item, source, receipt_id, content_hash) VALUES (?, ?, ?, ?, ?)`);
      const matches = entries.map(({ item, receipt, hash }) => {
        const match = lookup.get(agent, item, receipt.id, hash);
        insert.run(agent, item, receipt.source, receipt.id, hash);
        return !!match;
      });
      this.prune();
      return matches;
    });
  }

  invalidate(source: string): void {
    this.db.prepare('DELETE FROM evidence_receipts WHERE source = ?').run(source);
  }

  clear(agent: string): void {
    this.db.prepare('DELETE FROM evidence_receipts WHERE agent = ?').run(agent);
  }
}
