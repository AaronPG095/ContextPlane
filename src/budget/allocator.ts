import { planRetrieval, type RetrievalCandidate } from '../retrieval/planner.js';
import { countExactTokens } from './token-counter.js';

export type TaskType = 'lookup' | 'debugging' | 'impact-analysis' | 'edit';

export interface TaskCandidate extends Pick<RetrievalCandidate, 'id' | 'policyName'> {
  kind: 'definition' | 'diagnostic' | 'reference' | 'implementation' | 'test';
  text: string;
}

const priority: Record<TaskType, TaskCandidate['kind'][]> = {
  lookup: ['definition', 'implementation', 'reference', 'test', 'diagnostic'],
  debugging: ['diagnostic', 'test', 'implementation', 'definition', 'reference'],
  'impact-analysis': ['reference', 'test', 'definition', 'implementation', 'diagnostic'],
  edit: ['implementation', 'definition', 'test', 'reference', 'diagnostic'],
};

/** Budget the selected texts as separate items. Preserve caller order within each kind. */
export function assembleTaskPacket<T extends TaskCandidate>(
  taskType: TaskType,
  candidates: readonly T[],
  tokenBudget: number,
) {
  if (!Number.isSafeInteger(tokenBudget) || tokenBudget <= 0) return { selected: [], totalTokens: 0 };

  const order = priority[taskType];
  const ranked = candidates
    .map(candidate => ({ ...candidate, tokens: countExactTokens(candidate.text) }))
    .sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind));
  return planRetrieval(ranked, tokenBudget);
}
