import { scorePolicies, type PolicyOutcome } from './policy.js';

export interface RetrievalCandidate {
  id: string;
  policyName: PolicyOutcome['policyName'];
  tokens: number;
}

/** Greedily pack whole candidates. Equal scores preserve the caller's ranking. */
export function planRetrieval(
  candidates: readonly RetrievalCandidate[],
  tokenBudget: number,
  outcomes: readonly PolicyOutcome[] = [],
) {
  const selected: (RetrievalCandidate & { score: number })[] = [];
  let totalTokens = 0;
  if (!Number.isSafeInteger(tokenBudget) || tokenBudget <= 0) return { selected, totalTokens };

  const scores = scorePolicies(outcomes);
  const ranked = candidates
    .filter(({ tokens }) => Number.isSafeInteger(tokens) && tokens > 0 && tokens <= tokenBudget)
    .map(candidate => ({ ...candidate, score: scores[candidate.policyName] ?? 0 }))
    .sort((a, b) => b.score - a.score);

  for (const candidate of ranked) {
    if (candidate.tokens > tokenBudget - totalTokens) continue;
    selected.push(candidate);
    totalTokens += candidate.tokens;
    if (totalTokens === tokenBudget) break;
  }
  return { selected, totalTokens };
}
