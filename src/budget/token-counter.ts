import { encode } from 'gpt-tokenizer/encoding/o200k_base';
import { estimateTokens } from './estimator.js';

export function countExactTokens(text: string): number {
  // Repository text can contain literal special-token markers.
  return encode(text, { disallowedSpecial: new Set<string>() }).length;
}

/** Offline calibration. Count each response independently, as delivered. */
export function calibrateEstimator(samples: readonly string[]) {
  let chars = 0;
  let exactTokens = 0;
  for (const sample of samples) {
    chars += sample.length;
    exactTokens += countExactTokens(sample);
  }
  const estimatedTokens = estimateTokens(chars);
  return {
    exactTokens,
    estimatedTokens,
    // Multiply the telemetry estimate by this factor for this corpus.
    correctionFactor: estimatedTokens ? exactTokens / estimatedTokens : 1,
  };
}
