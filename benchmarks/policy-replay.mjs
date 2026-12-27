import { assertSemanticMode } from './semantic-probe.mjs';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { openDatabase } from '../dist/src/store/db.js';
import { SymbolStore } from '../dist/src/store/symbols.js';
import { indexWorkspace } from '../dist/src/ast/indexer.js';
import { RETRIEVAL_POLICIES } from '../dist/src/tools/retrieval-policy.js';

const fixtures = JSON.parse(readFileSync(resolve('benchmarks/search-eval-v1.json'), 'utf8'));

async function replayPolicy(policy) {
  const tempDir = mkdtempSync(join(tmpdir(), `cgk-policy-${policy.name}-`));
  const db = openDatabase(join(tempDir, 'eval.db'));
  const store = new SymbolStore(db, policy.semantic);
  try {
    await indexWorkspace(store, process.cwd());
    let passed = 0;
    let totalChars = 0;
    for (const task of fixtures.heldOut) {
      const hits = store.searchSymbols(task.query, policy.limit, undefined, policy);
      totalChars += JSON.stringify(hits).length;
      if (task.negative) {
        if (hits.length === 0) passed++;
      } else {
        const names = new Set(hits.map((h) => h.qualified_name));
        if (task.expectedDeclarations.every((d) => names.has(d))) passed++;
      }
    }
    assertSemanticMode(store, policy);
    return {
      policy: policy.name,
      heldOutPassed: passed,
      heldOutTotal: fixtures.heldOut.length,
      outputChars: totalChars,
    };
  } finally {
    db.close();
    try {
      rmSync(tempDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
    } catch {
      // ignore Windows cleanup
    }
  }
}

async function main() {
  const results = [];
  for (const policy of Object.values(RETRIEVAL_POLICIES)) {
    results.push(await replayPolicy(policy));
  }
  console.log(JSON.stringify({ version: fixtures.version, results }, null, 2));
}

await main();
