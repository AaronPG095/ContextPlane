import { calibratedEstimateTokens } from '../src/budget/estimator.js';
import { expect, test } from 'vitest';
import { calibrateEstimator, countExactTokens } from '../src/budget/token-counter.js';

test('counts literal evidence using o200k_base', () => {
  expect(countExactTokens('')).toBe(0);
  expect(countExactTokens('hello world')).toBe(2);
  expect(countExactTokens('お誕生日おめでとう')).toBe(8);
  expect(countExactTokens('<|endoftext|>')).toBe(7);
});

test('calibrates against separate responses without rounding the estimate', () => {
  expect(calibrateEstimator(['a', 'b', 'hello world'])).toEqual({
    exactTokens: 4, estimatedTokens: 3.25, correctionFactor: 4 / 3.25,
  });
});

test('empty samples leave the estimator unchanged', () => {
  for (const samples of [[], ['']]) {
    expect(calibrateEstimator(samples)).toEqual({
      exactTokens: 0, estimatedTokens: 0, correctionFactor: 1,
    });
  }
});

test('predicts held-out diagnostic output within 5% using a frozen calibration', () => {
  const diagnostics = (files: string[], line: number) => files.map((file, i) =>
    `src/${file}.ts(${line + i},12): error TS2322: Type 'number' is not assignable to type 'string'.\n`);
  const training = diagnostics(['server', 'store/db', 'tools/run', 'cli'], 10);
  const heldOut = diagnostics(['store/query', 'budget', 'index', 'tools/search'], 84);
  const { correctionFactor } = calibrateEstimator(training);
  const exact = heldOut.reduce((sum, text) => sum + countExactTokens(text), 0);
  const chars = heldOut.reduce((sum, text) => sum + text.length, 0);
  expect(Math.abs(calibratedEstimateTokens(chars, correctionFactor) - exact) / exact).toBeLessThanOrEqual(0.05);
});
