import { execFileSync } from 'node:child_process';
import { expect, test } from 'vitest';
import { evaluateSessions, passesSessionRatchet } from '../benchmarks/session-eval.mjs';

test('session ratchet covers three turns per source in all five modes', () => {
  const report = evaluateSessions();
  expect(report).toMatchObject({ encoding: 'o200k_base', passed: true });
  expect(report.results.length).toBeGreaterThanOrEqual(40);
  const modes = new Map([
    ['cold', ['full', 'full', 'full']],
    ['warm', ['full', 'delta', 'delta']],
    ['reopened', ['full', 'delta', 'delta']],
    ['edit', ['full', 'delta', 'delta']],
    ['multi-agent', ['full', 'full', 'delta']],
  ]);
  for (const [mode, pattern] of modes) {
    const cases = report.results.filter(row => row.mode === mode);
    expect(new Set(cases.map(row => row.id)).size).toBeGreaterThanOrEqual(8);
    for (const { turns } of cases) {
      expect(turns.map(t => t.kind)).toEqual(pattern);
      expect(turns.every(t => t.success)).toBe(true);
      expect(turns.map(t => t.agent)).toEqual(['author', mode === 'multi-agent' ? 'reviewer' : 'author', 'author']);
    }
  }
  expect(report.totalTokens).toBeLessThan(report.baselineTokens);
  const search = report.results.find(row => row.mode === 'edit' && row.id === 'MAX_PER_FILE')!;
  expect(search.turns.map(t => t.tokens)).toEqual([717, 227, 197]);
  expect(search.turns.map(t => t.baselineTokens)).toEqual([717, 720, 720]);
});

test('session ratchet rejects coverage gaps, stale evidence, fallback and individual overruns', () => {
  const { results } = evaluateSessions();
  expect(passesSessionRatchet(results)).toBe(true);
  expect(passesSessionRatchet(results.slice(1))).toBe(false);
  expect(passesSessionRatchet([...results.slice(1), results[1]])).toBe(false);
  const warm = results.find(row => row.mode === 'warm')!;
  const turn = warm.turns[1];
  for (const change of [{ success: false }, { kind: 'full' }, { tokens: 251 },
    { tokens: 0 }, { tokens: NaN }, { baselineTokens: turn.tokens }]) {
    warm.turns[1] = { ...turn, ...change };
    expect(passesSessionRatchet(results)).toBe(false);
  }
  warm.turns[1] = turn;
  warm.turns.pop();
  expect(passesSessionRatchet(results)).toBe(false);
});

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
