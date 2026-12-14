import { execFileSync } from 'node:child_process';
import { expect, test } from 'vitest';
test('task evaluation charges for recovery and covers all four categories', () => {
  const output = execFileSync(process.execPath, ['--import', 'tsx', 'benchmarks/task-eval.mjs']);
  const report = JSON.parse(output.toString());
  expect(report).toMatchObject({ encoding: 'o200k_base', successRate: 1, recovered: 1 });
  expect(report.results.map((r: { category: string }) => r.category)).toEqual(['lookup', 'debugging', 'impact-analysis', 'edit']);
  // Each summary costs 75 tokens. Only the edit needs the 38-token source.
  expect(report.results.map((r: { tokenCost: number }) => r.tokenCost)).toEqual([75, 75, 75, 113]);
  expect(report.calibration.exactTokens).toBe(338);
  expect(report.unifiedPassed).toBe(true);
  expect(report.unified.map((r: { baselineTokens: number }) => r.baselineTokens)).toEqual([75, 75, 75, 113]);
});
