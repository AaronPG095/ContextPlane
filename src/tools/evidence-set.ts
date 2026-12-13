import { type SymbolStore } from '../store/symbols.js';
import { readSymbol } from './read-symbol.js';
import { budgetRows, RESPONSE_CHAR_BUDGET } from './response-budget.js';

export interface EvidenceSetInput {
  rootDir: string;
  file: string;
  symbol: string;
  maxChars?: number;
}

export interface EvidenceSetResult {
  file: string;
  symbol: string;
  callersCount: number;
  testsCount: number;
  content: string;
}

export function assembleEvidenceSet(
  store: SymbolStore,
  input: EvidenceSetInput,
): EvidenceSetResult {
  const maxChars = Math.max(400, Math.min(RESPONSE_CHAR_BUDGET, input.maxChars ?? RESPONSE_CHAR_BUDGET));
  const target = readSymbol(store, {
    rootDir: input.rootDir,
    file: input.file,
    symbol: input.symbol,
  });
  const impact = store.getImpact(input.file, input.symbol, input.rootDir);
  const rows: string[] = [
    `=== Target: ${target.file} :: ${target.symbol} (L${target.start_line}-L${target.end_line}, hash=${target.hash}) ===`,
    ...target.content.split('\n'),
  ];
  if (impact && impact.callers.length > 0) {
    rows.push('=== Callers (<=2 hops) ===');
    for (const c of impact.callers) {
      rows.push(`[hop ${c.depth}] ${c.rel_path}:L${c.start_line} ${c.qualified_name}`);
    }
  }
  if (impact && impact.tests.length > 0) {
    rows.push('=== Targeted Tests ===');
    for (const t of impact.tests) {
      rows.push(`[test] ${t}`);
    }
  }
  const { content } = budgetRows(
    rows,
    0,
    (omitted) => `... (+${omitted} more evidence lines; narrow target or inspect callers)`,
  );
  return {
    file: target.file,
    symbol: target.symbol,
    callersCount: impact?.callers.length ?? 0,
    testsCount: impact?.tests.length ?? 0,
    content,
  };
}
