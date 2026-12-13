import {
  RETRIEVAL_POLICIES,
  selectRetrievalPolicy,
  type RetrievalPolicyName,
  type RetrievalTaskType,
} from '../tools/retrieval-policy.js';

export interface PolicyOutcome {
  policyName: RetrievalPolicyName;
  success: boolean;
  tokens: number;
}

const recent: PolicyOutcome[] = [];
const historyLimit = 100;

function valid({ policyName, success, tokens }: PolicyOutcome) {
  return Object.hasOwn(RETRIEVAL_POLICIES, policyName) &&
    typeof success === 'boolean' && Number.isSafeInteger(tokens) && tokens >= 0;
}

export function recordPolicyOutcome(policyName: RetrievalPolicyName, success: boolean, tokens: number) {
  const outcome = { policyName, success, tokens };
  if (!valid(outcome)) return;
  if (recent.length === historyLimit) recent.shift();
  recent.push(outcome);
}

/** Only active controls routing. Shadow evidence stays local to this process. */
export function selectAdaptivePolicy(
  query: { taskType: RetrievalTaskType; budgetChars: number },
  outcomes: readonly PolicyOutcome[] = recent,
) {
  const active = selectRetrievalPolicy(query.taskType, query.budgetChars);
  const scores: Partial<Record<RetrievalPolicyName, number>> = {};
  let shadow = active;
  let best = 0;
  for (const policy of Object.values(RETRIEVAL_POLICIES)) {
    let attempts = 0;
    let successes = 0;
    let tokens = 0;
    for (const outcome of outcomes) {
      if (outcome.policyName !== policy.name || !valid(outcome)) continue;
      attempts++;
      if (outcome.success) successes++;
      tokens += outcome.tokens;
    }
    if (!attempts) continue;
    // Success rate discounted by mean cost in thousands of tokens.
    const score = successes / (attempts + tokens / 1000);
    scores[policy.name] = score;
    if (score > best || (score === best && policy === active)) {
      best = score;
      shadow = policy;
    }
  }
  return { active, shadow, scores };
}
