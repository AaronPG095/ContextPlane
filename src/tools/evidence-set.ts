import { statSync } from 'node:fs';
import { resolve } from 'node:path';
import { QueryMemoCache } from '../store/query-memo.js';
import { normalizeRelPath, type SymbolStore } from '../store/symbols.js';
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

const evidence = new QueryMemoCache<EvidenceSetResult>();

export function assembleEvidenceSet(
  store: SymbolStore,
  input: EvidenceSetInput,
): EvidenceSetResult {
  const maxChars = Math.max(0, Math.min(RESPONSE_CHAR_BUDGET, input.maxChars ?? RESPONSE_CHAR_BUDGET));
  // Preserve readSymbol's stale-index checks for edits before the next refresh.
  const file = normalizeRelPath(input.file);
  const stat = statSync(resolve(input.rootDir, file), { bigint: true, throwIfNoEntry: false });
  if (!stat) return buildEvidence(store, input, maxChars);
  const key = JSON.stringify([input.rootDir, file, input.symbol, maxChars,
    String(stat.ino), String(stat.mtimeNs), String(stat.ctimeNs), String(stat.size)]);
  return evidence.getOrCompute(store, key, () => buildEvidence(store, input, maxChars), input.rootDir);
}

function buildEvidence(store: SymbolStore, input: EvidenceSetInput, maxChars: number): EvidenceSetResult {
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
    maxChars,
  );
  return {
    file: target.file,
    symbol: target.symbol,
    callersCount: impact?.callers.length ?? 0,
    testsCount: impact?.tests.length ?? 0,
    content,
  };
}
