import { strict as assert } from 'node:assert';

export function assertSemanticMode(store, policy) {
  // Probe after scoring so the synthetic declaration cannot affect the ratchet.
  const fixture = 'semantic-probe.ts';
  store.upsertFileIndex({
    relPath: fixture, lang: 'typescript', sha256: 'probe', mtimeMs: 1, lineCount: 1, refs: [],
    symbols: [{
      name: 'verifyCredentials', qualifiedName: 'verifyCredentials', docstring: '',
      signature: 'function verifyCredentials()', kind: 'function', isExported: true,
      startLine: 1, endLine: 1,
    }],
  });
  const probe = store.searchSymbols('authentication', 10, fixture, policy);
  assert.deepEqual(probe.map(hit => hit.qualified_name), policy.semantic ? ['verifyCredentials'] : []);
}
