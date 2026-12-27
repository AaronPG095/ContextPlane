import { describe, it, expect } from 'vitest';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openDatabase } from '../src/store/db.js';
import { SymbolStore } from '../src/store/symbols.js';
import { indexWorkspace } from '../src/ast/indexer.js';
import { assembleEvidenceSet } from '../src/tools/evidence-set.js';
import { RESPONSE_CHAR_BUDGET } from '../src/tools/response-budget.js';

describe('Bounded evidence set assembly (v3.7)', () => {
  it('combines target declaration, 2-hop callers, and targeted tests within RESPONSE_CHAR_BUDGET', async () => {
    const root = mkdtempSync(join(tmpdir(), 'cgk-evidence-'));
    mkdirSync(join(root, 'src'), { recursive: true });
    mkdirSync(join(root, 'test'), { recursive: true });
    writeFileSync(join(root, 'src', 'core.ts'), `export function compute(x: number): number {\n${'  // evidence line\n'.repeat(30)}  return x + 1;\n}\n`);
    writeFileSync(join(root, 'src', 'svc.ts'), "import { compute } from './core.js';\nexport function runSvc(n: number): number { return compute(n); }\n");
    writeFileSync(join(root, 'test', 'svc.test.ts'), "import { runSvc } from '../src/svc.js';\nexport function testRun() { return runSvc(1); }\n");

    const db = openDatabase(join(root, 'index.db'));
    const store = new SymbolStore(db);
    try {
      await indexWorkspace(store, root);
      const first = assembleEvidenceSet(store, { rootDir: root, file: 'src/core.ts', symbol: 'compute' });
      const second = assembleEvidenceSet(store, { rootDir: root, file: 'src/core.ts', symbol: 'compute' });
      expect(first.content).toBe(second.content);
      expect(first.content.length).toBeLessThanOrEqual(RESPONSE_CHAR_BUDGET);
      expect(first.content).toContain('compute');
      expect(first.callersCount).toBeGreaterThanOrEqual(1);
      const limited = assembleEvidenceSet(store, { rootDir: root, file: 'src/core.ts', symbol: 'compute', maxChars: 400 });
      expect(first.content.length).toBeGreaterThan(400);
      expect(limited.content.length).toBeLessThanOrEqual(400);
      expect(limited.content).toContain('more evidence lines');
    } finally {
      db.close();
      try {
        rmSync(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
      } catch {
        // ignore Windows cleanup
      }
    }
  });
});
