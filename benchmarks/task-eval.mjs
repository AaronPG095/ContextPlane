import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { createGatekeeperServer } from '../src/server.ts';
import { UnifiedContextEngine, passesContextBenchmark } from '../src/engine/context-engine.ts';
import { calibrateEstimator, countExactTokens } from '../src/budget/token-counter.ts';
import { compressSearch } from '../src/compress/rules/search.ts';
const jsonTokens = value => countExactTokens(JSON.stringify(value));

async function discoveryCost() {
  const instance = createGatekeeperServer({ rootDir: process.cwd(), dbPath: ':memory:', toolProfile: 'full' });
  const client = new Client({ name: 'task-eval', version: '1' });
  try {
    const [left, right] = InMemoryTransport.createLinkedPair();
    await instance.server.connect(right);
    await client.connect(left);
    return jsonTokens(await client.listTools());
  } finally {
    await instance.close();
  }
}

// Each fixture starts cold. Measure the shared catalog once and charge it per task.
const discovery = await discoveryCost();
const searchArgs = { command: 'rg -nH ^ queue.js' };
const recoveryArgs = { artifact_id: 'queue-search' };
const source = ['export const limit = 10;', 'export const full = n => n > limit;',
  'const reject = full(size);', 'const warn = full(count);', 'log(limit);', 'const retries = 2;'];
const tasks = {
  lookup: text => text.includes('export const limit = 10;'),
  debugging: text => /full = n => n > limit/.test(text) && text.includes('limit = 10;'),
  'impact-analysis': text => text.includes('reject = full(size)') && text.includes('warn = full(count)'),
  edit: text => text.replace('retries = 2;', 'retries = 3;').includes('const retries = 3;'),
};
const lines = source.map((line, i) => ({ stream: 'stdout', text: `queue.js:${i + 1}:${line}` }));
const summary = compressSearch(lines, 0);
const summaryTokens = countExactTokens(summary);
const fullSource = source.join('\n');
const sourceTokens = countExactTokens(fullSource);
const samples = [];
const results = Object.entries(tasks).map(([category, check]) => {
  const retry = !check(summary) && summary.includes('matches omitted');
  const evidence = retry ? fullSource : summary;
  samples.push(summary);
  if (retry) samples.push(evidence);
  // Recovery includes both sides of the extra call, charged only once.
  const breakdown = {
    discovery, arguments: jsonTokens(searchArgs), responses: summaryTokens,
    recovery: retry ? jsonTokens(recoveryArgs) + sourceTokens : 0,
  };
  const tokenCost = Object.values(breakdown).reduce((sum, tokens) => sum + tokens, 0);
  return { category, success: check(evidence), tokenCost, breakdown, retry };
});
const successes = results.filter(r => r.success).length;
const successRate = successes / results.length;
const totalTokens = results.reduce((sum, result) => sum + result.tokenCost, 0);
const costPerSuccessfulTask = successes ? totalTokens / successes : null;
const recovered = results.filter(r => r.retry && r.success).length;
const engine = UnifiedContextEngine.create({ enabled: true });
const candidates = source.map((text, i) => ({
  id: String(i), source: 'queue.js', revision: 1, startLine: i + 1, endLine: i + 1,
  policyName: 'lexical_tight', text,
  kind: ['definition', 'implementation', 'reference', 'reference', 'reference', 'implementation'][i],
}));
// Keep the engine comparison on response text alone to preserve its evidence budget.
const unified = results.map(({ category, retry }) => {
  const baselineTokens = summaryTokens + (retry ? sourceTokens : 0);
  const packet = engine.assemble(category, category, candidates, baselineTokens);
  const evidence = packet.selected.map(item => item.delivery.text).join('\n');
  engine.resetSession(category);
  return { category, baselineTokens, tokenCost: packet.totalTokens, success: tasks[category](evidence) };
});
console.log(JSON.stringify({
  unified, unifiedPassed: passesContextBenchmark(unified),
  encoding: 'o200k_base', results, successRate, recovered, totalTokens, costPerSuccessfulTask,
  calibration: calibrateEstimator(samples),
}, null, 2));
