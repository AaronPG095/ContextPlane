export type RetrievalPolicyName = 'lexical_tight' | 'hybrid_balanced' | 'graph_deep';
export type RetrievalTaskType = 'lookup' | 'explore' | 'impact';

export interface RetrievalPolicy {
  name: RetrievalPolicyName;
  limit: number;
  maxChars: number;
  semantic: boolean;
  graphAssist: boolean;
}

export const RETRIEVAL_POLICIES: Record<RetrievalPolicyName, RetrievalPolicy> = {
  lexical_tight: {
    name: 'lexical_tight',
    limit: 5,
    maxChars: 2400,
    semantic: false,
    graphAssist: false,
  },
  hybrid_balanced: {
    name: 'hybrid_balanced',
    limit: 10,
    maxChars: 6000,
    semantic: true,
    graphAssist: false,
  },
  graph_deep: {
    name: 'graph_deep',
    limit: 20,
    maxChars: 12000,
    semantic: false,
    graphAssist: true,
  },
};

/** Live searches without a task keep their existing settings unless explicitly configured. */
export function selectRetrievalPolicy(): RetrievalPolicy | undefined;
export function selectRetrievalPolicy(taskType: RetrievalTaskType, budgetChars: number): RetrievalPolicy;
export function selectRetrievalPolicy(
  taskType?: RetrievalTaskType,
  budgetChars?: number,
): RetrievalPolicy | undefined {
  const override = process.env.CONTEXTPLANE_RETRIEVAL_POLICY as RetrievalPolicyName | undefined;
  if (override && Object.hasOwn(RETRIEVAL_POLICIES, override)) {
    return RETRIEVAL_POLICIES[override];
  }
  if (taskType === undefined || budgetChars === undefined) return undefined;
  if (budgetChars <= 3000 || taskType === 'lookup') {
    return RETRIEVAL_POLICIES.lexical_tight;
  }
  if (taskType === 'impact' && budgetChars >= 8000) {
    return RETRIEVAL_POLICIES.graph_deep;
  }
  return RETRIEVAL_POLICIES.hybrid_balanced;
}
