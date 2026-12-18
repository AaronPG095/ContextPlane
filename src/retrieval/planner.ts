import { scorePolicies, selectAdaptivePolicy, type PolicyOutcome } from './policy.js';
import type { RetrievalTaskType } from '../tools/retrieval-policy.js';

export interface RetrievalCandidate {
  id: string;
  policyName: PolicyOutcome['policyName'];
  tokens: number;
}

/** Prefer the active route within each task priority. Shadow scores never affect delivery. */
export function rankByPolicy<T extends Pick<RetrievalCandidate, 'policyName'>>(
  candidates: readonly T[], taskType: RetrievalTaskType, tokenBudget: number,
) {
  // Match budget/estimator. The allocator still checks exact token costs.
  const { active } = selectAdaptivePolicy({ taskType, budgetChars: tokenBudget * 4 });
  return [...candidates].sort((a, b) =>
    Number(b.policyName === active.name) - Number(a.policyName === active.name));
}

/** Greedily pack whole candidates. Equal scores preserve the caller's ranking. */
export function planRetrieval<T extends RetrievalCandidate>(
  candidates: readonly T[],
  tokenBudget: number,
  outcomes: readonly PolicyOutcome[] = [],
) {
  const selected: (T & { score: number })[] = [];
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
