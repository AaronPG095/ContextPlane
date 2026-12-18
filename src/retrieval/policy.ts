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

interface PolicyThresholds {
  minSamples: number;
  minSuccessRate: number;
  maxMeanTokens: number;
}

const defaults: PolicyThresholds = { minSamples: 10, minSuccessRate: 0.8, maxMeanTokens: 2000 };
let promotion: { name: RetrievalPolicyName; thresholds: PolicyThresholds; live: PolicyOutcome[] } | undefined;
let promotions = 0;
let rollbacks = 0;
let lastRollbackReason: string | null = null;

function valid({ policyName, success, tokens }: PolicyOutcome) {
  return Object.hasOwn(RETRIEVAL_POLICIES, policyName) &&
    typeof success === 'boolean' && Number.isSafeInteger(tokens) && tokens >= 0;
}

function qualifies(samples: readonly PolicyOutcome[], thresholds: PolicyThresholds) {
  return samples.length >= thresholds.minSamples &&
    samples.filter(sample => sample.success).length / samples.length >= thresholds.minSuccessRate &&
    samples.reduce((sum, sample) => sum + sample.tokens, 0) / samples.length <= thresholds.maxMeanTokens;
}

/** Keep held-out results separate from observed tasks so neither can mask a regression. */
export function promotePolicyIfEligible(
  candidate: RetrievalPolicyName,
  { heldOut, taskOutcomes = recent }: {
    heldOut: readonly PolicyOutcome[];
    taskOutcomes?: readonly PolicyOutcome[];
  },
  overrides: Partial<PolicyThresholds> = {},
) {
  const thresholds = { ...defaults, ...overrides };
  const { minSamples, minSuccessRate, maxMeanTokens } = thresholds;
  if (!Object.hasOwn(RETRIEVAL_POLICIES, candidate) || promotion?.name === candidate ||
    !Number.isInteger(minSamples) || minSamples < 2 || minSamples > historyLimit ||
    !Number.isFinite(minSuccessRate) || !(minSuccessRate > 0 && minSuccessRate <= 1) ||
    !Number.isSafeInteger(maxMeanTokens) || maxMeanTokens < 0) return false;

  for (const window of [heldOut, taskOutcomes]) {
    if (!Array.isArray(window)) return false;
    const samples = window.slice(-historyLimit).filter(o => o?.policyName === candidate && valid(o));
    if (!qualifies(samples, thresholds)) return false;
  }
  promotion = { name: candidate, thresholds, live: [] };
  promotions++;
  return true;
}

export function rollbackPolicy(reason: string) {
  if (!promotion) return false;
  promotion = undefined;
  rollbacks++;
  lastRollbackReason = reason.slice(0, 200);
  return true;
}

export function getPolicyObservability() {
  return {
    promotedPolicy: promotion?.name ?? null,
    promotions, rollbacks, lastRollbackReason,
    recentSamples: recent.length,
    liveSamples: promotion?.live.length ?? 0,
    thresholds: promotion ? { ...promotion.thresholds } : null,
  };
}

export function recordPolicyOutcome(policyName: RetrievalPolicyName, success: boolean, tokens: number) {
  const outcome = { policyName, success, tokens };
  if (!valid(outcome)) return;
  if (recent.length === historyLimit) recent.shift();
  recent.push(outcome);
  if (promotion?.name !== policyName) return;
  const { live, thresholds } = promotion;
  live.push(outcome);
  if (live.length > thresholds.minSamples) live.shift();
  if (live.length === thresholds.minSamples && !qualifies(live, thresholds)) {
    rollbackPolicy('policy regression');
  }
}

/** Only active controls routing. Shadow evidence stays local to this process. */
export function selectAdaptivePolicy(
  query: { taskType: RetrievalTaskType; budgetChars: number },
  outcomes: readonly PolicyOutcome[] = recent,
) {
  const fallback = selectRetrievalPolicy(query.taskType, query.budgetChars);
  const candidate = promotion && RETRIEVAL_POLICIES[promotion.name];
  const active = candidate && !selectRetrievalPolicy() && candidate.maxChars <= query.budgetChars &&
    candidate.maxChars <= fallback.maxChars ? candidate : fallback;
  const scores = scorePolicies(outcomes);
  let shadow = active;
  let best = 0;
  for (const policy of Object.values(RETRIEVAL_POLICIES)) {
    const score = scores[policy.name];
    if (score !== undefined && (score > best || (score === best && policy === active))) {
      best = score;
      shadow = policy;
    }
  }
  return { active, shadow, scores };
}

export function scorePolicies(outcomes: readonly PolicyOutcome[]) {
  const scores: Partial<Record<RetrievalPolicyName, number>> = {};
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
    scores[policy.name] = successes / (attempts + tokens / 1000);
  }
  return scores;
}
