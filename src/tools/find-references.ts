import { budgetRows, RESPONSE_CHAR_BUDGET } from './response-budget.js';
import type { SymbolStore } from '../store/symbols.js';

export interface FindReferencesInput {
  symbol: string;
  file?: string;
  limit?: number;
  maxChars?: number;
}

export interface FindReferencesResult {
  symbol: string;
  count: number;
  content: string;
}

/**
 * Finds indexed call sites and type references for `symbol` across the repo.
 */
export function findReferences(
  store: SymbolStore,
  input: FindReferencesInput,
): FindReferencesResult {
  const symbol = input.symbol.trim();
  const maxChars = Math.min(input.maxChars ?? RESPONSE_CHAR_BUDGET, RESPONSE_CHAR_BUDGET);
  const limit = Math.min(Number.MAX_SAFE_INTEGER - 1, input.limit ?? 100);
  const refs = store.findReferences(symbol, limit + 1, input.file);
  if (refs.length === 0) {
    return {
      symbol,
      count: 0,
      content: `(no references found for "${symbol}")`.slice(0, maxChars),
    };
  }

  const lines = refs.slice(0, limit).map((r) => `${r.rel_path}:L${r.line_no} | ${r.snippet}`);
  const { content, included } = budgetRows(lines, refs.length - lines.length,
    count => `... (${count}${refs.length > limit ? '+' : ''} references omitted; narrow file or increase limit)`, maxChars);
  return {
    symbol,
    count: included,
    content,
  };
}
