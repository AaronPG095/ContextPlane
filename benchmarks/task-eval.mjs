import { calibrateEstimator, countExactTokens } from '../src/budget/token-counter.ts';
import { compressSearch } from '../src/compress/rules/search.ts';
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
const samples = [];
const results = Object.entries(tasks).map(([category, check]) => {
  const retry = !check(summary) && summary.includes('matches omitted');
  const evidence = retry ? source.join('\n') : summary;
  samples.push(summary);
  if (retry) samples.push(evidence);
  const tokenCost = summaryTokens + (retry ? countExactTokens(evidence) : 0);
  return { category, success: check(evidence), tokenCost, retry };
});
const successRate = results.filter(r => r.success).length / results.length;
const recovered = results.filter(r => r.retry && r.success).length;
console.log(JSON.stringify({
  encoding: 'o200k_base', results, successRate, recovered, calibration: calibrateEstimator(samples),
}, null, 2));
