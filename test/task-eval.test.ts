import { execFileSync } from 'node:child_process';
import { expect, test } from 'vitest';
test('task evaluation charges cold discovery, arguments, responses and recovery per successful task', () => {
  const output = execFileSync(process.execPath, ['--import', 'tsx', 'benchmarks/task-eval.mjs']);
  const report = JSON.parse(output.toString());
  expect(report).toMatchObject({ encoding: 'o200k_base', successRate: 1, recovered: 1 });
  expect(report.results.map((r: { category: string }) => r.category)).toEqual(['lookup', 'debugging', 'impact-analysis', 'edit']);
  // Full tools/list, run_compact arguments and summary. Only edit needs
  // fetch_chunk arguments (7 tokens) and the full source (38 tokens).
  for (const result of report.results) {
    const retry = result.category === 'edit';
    expect(result.retry).toBe(retry);
    expect(result.breakdown).toEqual({
      discovery: 778, arguments: 11, responses: 75, recovery: retry ? 7 + 38 : 0,
    });
    expect(result.tokenCost).toBe(retry ? 909 : 864);
  }
  expect(report.totalTokens).toBe(3501);
  expect(report.costPerSuccessfulTask).toBe(3501 / 4);
  expect(report.liveBaseline).toHaveLength(4);
  expect(report.unified).toHaveLength(4);
  let legacyTotal = 0;
  let unifiedTotal = 0;
  for (const [i, task] of report.unified.entries()) {
    const baseline = report.liveBaseline[i];
    expect(baseline.category).toBe(report.results[i].category);
    expect(task).toMatchObject({ category: baseline.category, baselineTokens: baseline.tokenCost });
    for (const result of [baseline, task]) {
      const cost = result.breakdown;
      expect(result.success).toBe(true);
      expect(cost.discovery).toBe(778);
      expect(cost.arguments).toBeGreaterThan(0);
      expect(cost.responses).toBeGreaterThan(0);
      expect(cost.recovery > 0).toBe(result.retry);
      expect(result.tokenCost).toBe(cost.discovery + cost.arguments + cost.responses + cost.recovery);
    }
    expect(task.breakdown.arguments).toBe(baseline.breakdown.arguments);
    expect(task.tokenCost).toBeLessThanOrEqual(baseline.tokenCost);
    legacyTotal += baseline.tokenCost;
    unifiedTotal += task.tokenCost;
  }
  expect(report.baselineCostPerSuccessfulTask).toBe(legacyTotal / 4);
  expect(report.unifiedTotalTokens).toBe(unifiedTotal);
  expect(report.unifiedCostPerSuccessfulTask).toBe(unifiedTotal / 4);
  expect(report.reduction).toBeCloseTo(1 - unifiedTotal / legacyTotal);
  expect(report.reduction).toBeGreaterThanOrEqual(0.35);
  // Calibration and unified assembly compare only the response text.
  expect(report.calibration.exactTokens).toBe(338);
  expect(report.unifiedPassed).toBe(true);
  expect(report.assembly.map((r: { baselineTokens: number }) => r.baselineTokens)).toEqual([75, 75, 75, 113]);
}, 30_000);
