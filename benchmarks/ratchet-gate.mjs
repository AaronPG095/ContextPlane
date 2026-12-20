import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { encode } from 'gpt-tokenizer/encoding/o200k_base';
import { createGatekeeperServer } from '../dist/src/server.js';
import { RETRIEVAL_POLICIES } from '../dist/src/tools/retrieval-policy.js';

const baseline = JSON.parse(readFileSync(process.argv[2] ?? new URL('./baseline-v5.json', import.meta.url), 'utf8'));
const { minTuningPassed, minHeldOutPassed, maxToolsListTokens } = baseline;

function benchmark(script, key, expected) {
  const output = execFileSync(process.execPath, ['--no-warnings', `benchmarks/${script}.mjs`], { encoding: 'utf8' });
  const { results } = JSON.parse(output);
  for (const name of expected) {
    if (!results.some(row => row[key] === name)) throw new Error(`${script} missing ${name}`);
  }
  return results;
}

async function toolsListTokens() {
  const instance = createGatekeeperServer({ dbPath: ':memory:' });
  const client = new Client({ name: 'ratchet', version: '1.0.0' });
  const [serverTransport, clientTransport] = InMemoryTransport.createLinkedPair();
  try {
    await instance.server.connect(serverTransport);
    await client.connect(clientTransport);
    const { tools, nextCursor } = await client.listTools();
    if (nextCursor !== undefined) throw new Error('Incomplete tools/list');
    return encode(JSON.stringify(tools)).length;
  } finally {
    await client.close();
    await instance.close();
  }
}

function check(label, actual, threshold, upper = false) {
  const pass = Number.isSafeInteger(actual) && Number.isSafeInteger(threshold)
    && (upper ? actual < threshold : actual >= threshold);
  console.log(`${pass ? 'PASS' : 'FAIL'} ${label}: ${actual} (required ${upper ? '<' : '>='} ${threshold})`);
  if (!pass) process.exitCode = 1;
}

for (const row of benchmark('search-eval', 'mode', ['lexical', 'hybrid', 'graph_assisted'])) {
  check(`${row.mode} tuning`, row.tuning.passed, minTuningPassed);
  check(`${row.mode} held-out`, row.heldOut.passed, minHeldOutPassed);
}
for (const row of benchmark('policy-replay', 'policy', Object.keys(RETRIEVAL_POLICIES))) {
  check(`${row.policy} held-out`, row.heldOutPassed, minHeldOutPassed);
}
check('tools/list tokens', await toolsListTokens(), maxToolsListTokens, true);

const sessions = JSON.parse(execFileSync(process.execPath,
  ['--import', 'tsx', 'benchmarks/session-eval.mjs'], { encoding: 'utf8' }));
check('multi-turn sessions', sessions.results.length, 40);
