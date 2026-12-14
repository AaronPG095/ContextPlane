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
