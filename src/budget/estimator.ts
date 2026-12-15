export function estimateTokens(chars: number): number {
  return chars / 4;
}

export function calibratedEstimateTokens(chars: number, correctionFactor: number): number {
  return estimateTokens(chars) * correctionFactor;
}
