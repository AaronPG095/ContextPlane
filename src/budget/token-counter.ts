import { createRequire } from 'node:module';
import { calibratedEstimateTokens, estimateTokens } from './estimator.js';

const require = createRequire(import.meta.url);
let encode: typeof import('gpt-tokenizer/encoding/o200k_base').encode | undefined;

export function countExactTokens(text: string): number {
  // Capture and character-budgeted retrieval do not need the large BPE table.
  encode ??= (require('gpt-tokenizer/encoding/o200k_base') as typeof import('gpt-tokenizer/encoding/o200k_base')).encode;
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

// Bound live tokenizer work to 4096 UTF-16 units, spread across the response.
export function countTelemetryTokens(text: string, totalChars = text.length): number {
  const windows = 8;
  const width = 512;
  if (!text.length) return Math.round(estimateTokens(totalChars));
  if (text.length <= windows * width) return Math.round(countExactTokens(text) * totalChars / text.length);
  const samples = Array.from({ length: windows }, (_, i) => {
    const start = Math.floor((i + 0.5) * text.length / windows - width / 2);
    return text.slice(start, start + width);
  });
  return Math.round(calibratedEstimateTokens(totalChars, calibrateEstimator(samples).correctionFactor));
}
