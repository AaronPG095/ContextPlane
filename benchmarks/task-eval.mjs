import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { createGatekeeperServer } from '../src/server.ts';
import { UnifiedContextEngine, passesContextBenchmark } from '../src/engine/context-engine.ts';
import { calibrateEstimator, countExactTokens } from '../src/budget/token-counter.ts';
import { AST_INDEX_VERSION } from '../src/store/symbols.ts';
import { compressSearch } from '../src/compress/rules/search.ts';
const jsonTokens = value => countExactTokens(JSON.stringify(value));

async function withClient(options, run) {
  const instance = createGatekeeperServer({ rootDir: process.cwd(), dbPath: ':memory:', ...options });
  const client = new Client({ name: 'task-eval', version: '1' });
  try {
    const [left, right] = InMemoryTransport.createLinkedPair();
    await instance.server.connect(right);
    await client.connect(left);
    return await run(client);
  } finally {
    await instance.close();
  }
}

const legacy = { unifiedContextEngine: false };
const discovery = await withClient(legacy, async client => jsonTokens(await client.listTools()));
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
const engine = UnifiedContextEngine.create();
const candidates = source.map((text, i) => ({
  id: String(i), source: 'queue.js', revision: 1, startLine: i + 1, endLine: i + 1,
  policyName: 'lexical_tight', text,
  kind: ['definition', 'implementation', 'reference', 'reference', 'reference', 'implementation'][i],
}));
// Keep the engine comparison on response text alone to preserve its evidence budget.
const assembly = results.map(({ category, retry }) => {
  const baselineTokens = summaryTokens + (retry ? sourceTokens : 0);
  const packet = engine.assemble(category, category, candidates, baselineTokens);
  const evidence = packet.selected.map(item => item.delivery.text).join('\n');
  engine.resetSession(category);
  return { category, baselineTokens, tokenCost: packet.totalTokens, success: tasks[category](evidence) };
});
// Cold, independent MCP sessions on the repository. Include complete tool results
// (including artifact handles) and both sides of any recovery call.
const cases = [
  ['lookup', 'export', 'AST_INDEX_VERSION', [`export const AST_INDEX_VERSION = ${AST_INDEX_VERSION};`]],
  ['debugging', 'throw', 'Oversized', ['Oversized LSP header', '8192']],
  ['impact-analysis', 'import', 'ReceiptStore', ['src/engine/context-engine.ts', 'src/evidence/delta.ts']],
  ['edit', 'const', 'MAX_PER_FILE', ['src/compress/rules/search.ts', 'const MAX_PER_FILE = 5;']],
];
async function evaluate([category, pattern, query, required], options) {
  return withClient(options, async client => {
    const discovery = jsonTokens(await client.listTools());
    const args = { command: 'git grep --no-color -n ' + pattern + ' -- src', query };
    const response = await client.callTool({ name: 'run_compact', arguments: args });
    if (response.isError || !response.content[0].text.includes(' exit=0 rule=search ')) throw new Error(JSON.stringify(response.content));
    const breakdown = { discovery, arguments: jsonTokens(args), responses: jsonTokens(response), recovery: 0 };
    let evidence = response.content[0].text;
    const complete = () => required.every(fragment => evidence.includes(fragment));
    const retry = !complete();
    if (retry) {
      const recoveryArgs = { artifact_id: /artifact_id=(\S+)/.exec(evidence)?.[1], query };
      const recovered = await client.callTool({ name: 'fetch_chunk', arguments: recoveryArgs });
      breakdown.recovery = jsonTokens(recoveryArgs) + jsonTokens(recovered);
      if (!recovered.isError) evidence += recovered.content[0].text;
    }
    const tokenCost = Object.values(breakdown).reduce((sum, cost) => sum + cost, 0);
    return { category, tokenCost, success: complete(), retry, breakdown };
  });
}
const liveBaseline = [];
const unified = [];
for (const fixture of cases) {
  const baseline = await evaluate(fixture, legacy);
  liveBaseline.push(baseline);
  unified.push({ ...await evaluate(fixture, {}), baselineTokens: baseline.tokenCost });
}
const baselineSuccesses = liveBaseline.filter(r => r.success).length;
const baselineCostPerSuccessfulTask = baselineSuccesses
  ? liveBaseline.reduce((sum, r) => sum + r.tokenCost, 0) / baselineSuccesses : null;
const unifiedSuccesses = unified.filter(r => r.success).length;
const unifiedTotalTokens = unified.reduce((sum, r) => sum + r.tokenCost, 0);
const unifiedCostPerSuccessfulTask = unifiedSuccesses ? unifiedTotalTokens / unifiedSuccesses : null;
const reduction = baselineCostPerSuccessfulTask && unifiedCostPerSuccessfulTask
  ? 1 - unifiedCostPerSuccessfulTask / baselineCostPerSuccessfulTask : 0;
const unifiedPassed = successRate === 1 && liveBaseline.every(r => r.success) && passesContextBenchmark(assembly)
  && passesContextBenchmark(unified) && reduction >= 0.35;
console.log(JSON.stringify({
  liveBaseline, baselineCostPerSuccessfulTask, unified, unifiedPassed, unifiedTotalTokens, unifiedCostPerSuccessfulTask, reduction, assembly,
  encoding: 'o200k_base', results, successRate, recovered, totalTokens, costPerSuccessfulTask,
  calibration: calibrateEstimator(samples),
}, null, 2));
if (!unifiedPassed) process.exitCode = 1;
