import type { BatchStep } from '../tools/batch-query.js';

export const navigationIntents = ['locate', 'understand', 'trace_callers', 'edit_symbol', 'debug'] as const;
export type NavigationIntent = typeof navigationIntents[number];

export interface NavigationInput {
  intent: NavigationIntent;
  confidence: number;
  remaining_tokens: number;
  file?: string;
  symbol?: string;
  query?: string;
}

export interface NavigationPlan {
  strategy: 'exhausted' | 'bounded_search' | 'compact_read' | 'direct_read' | 'outline_then_symbol' | 'reference_expansion';
  steps: (BatchStep & { maxTokens: number })[];
  fallbackCondition: string;
}

/** Plan only read-only operations; confidence never authorizes an edit. */
export function selectNavigationStrategy(input: NavigationInput): NavigationPlan {
  const { intent, confidence, remaining_tokens, file, symbol, query } = input;
  const budget = Number.isSafeInteger(remaining_tokens) ? Math.max(0, remaining_tokens) : 0;
  const plan = (strategy: NavigationPlan['strategy'], steps: BatchStep[], fallbackCondition: string): NavigationPlan => ({
    strategy,
    steps: steps.map(step => ({ ...step, maxTokens: Math.min(1500, Math.floor((budget > 128 ? budget - 64 : budget) / steps.length)) })),
    fallbackCondition,
  });
  if (!budget) return plan('exhausted', [], 'Wait for additional token budget.');

  const discovery: BatchStep = file
    ? { tool: 'symbol_outline', args: { file, query: query ?? symbol, limit: 5 } }
    : { tool: 'repo_map', args: { query: query ?? symbol, limit: 5 } };
  const confirm = 'Confirm the target before reading or editing; refine the search if ambiguous.';
  if (!Number.isFinite(confidence) || confidence < 0.6 || confidence > 1 || !file || !symbol || intent === 'locate') {
    return plan('bounded_search', [discovery], confirm);
  }

  const read: BatchStep = { tool: 'read_symbol', args: { file, symbol } };
  const fallback = 'If missing, ambiguous or truncated, refine with a bounded search before proceeding.';
  if (budget < 768) {
    return confidence < 0.85
      ? plan('bounded_search', [discovery], confirm)
      : plan('compact_read', [{ tool: 'read_symbol', args: { file, symbol, profile: 'compact' } }], fallback);
  }
  const trace = intent === 'trace_callers' || intent === 'debug';
  const references: BatchStep = { tool: 'find_references', args: { file, symbol, limit: 10 } };
  if (confidence < 0.85) return plan('outline_then_symbol',
    trace ? [discovery, read, references] : [discovery, read], fallback);
  if (trace) return plan('reference_expansion', [read, references], fallback);
  return plan('direct_read', [read], fallback);
}
