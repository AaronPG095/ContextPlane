import { execFileSync } from 'node:child_process';
import { expect, test } from 'vitest';
test('task evaluation charges for recovery and covers all four categories', () => {
  const output = execFileSync(process.execPath, ['--import', 'tsx', 'benchmarks/task-eval.mjs']);
  const report = JSON.parse(output.toString());
  expect(report).toMatchObject({ successRate: 1, recovered: 1 });
  expect(report.results.map((r: { category: string }) => r.category)).toEqual(['lookup', 'debugging', 'impact-analysis', 'edit']);
  for (const result of report.results) expect(result.tokenCost).toBeGreaterThan(0);
  expect(report.results[3].tokenCost).toBeGreaterThan(report.results[0].tokenCost);
});
