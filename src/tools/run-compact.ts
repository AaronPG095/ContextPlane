import type { UnifiedContextEngine } from '../engine/context-engine.js';
import { compressOutput, type CompressorRuleName } from '../compress/registry.js';
import { runCommand, type RunCommandResult } from '../compress/runner.js';
import type { ArtifactRecord, ArtifactStore } from '../store/artifacts.js';
import { fetchChunk } from './fetch-chunk.js';
import { RESPONSE_CHAR_BUDGET, boundSummary } from './response-budget.js';
import { compressStructuralEvidence } from '../compaction/structural-evidence.js';

export interface RunCompactInput {
  engine?: UnifiedContextEngine;
  sessionId?: string;
  command: string;
  argv?: readonly string[];
  cwd?: string;
  timeoutMs?: number;
  delta?: boolean;
  query?: string;
  contextLines?: number;
  compressEvidence?: boolean;
  structuralEvidenceCompression?: boolean;
}

export interface RunCompactResult {
  artifact_id: string;
  command: string;
  exit_code: number;
  duration_ms: number;
  raw_lines: number;
  summary_lines: number;
  rule: CompressorRuleName;
  summary: string;
  prev_artifact_id?: string;
  is_delta?: boolean;
  continuation?: string;
}

export function formatRunHeader(result: Pick<RunCompactResult, 'artifact_id' | 'exit_code' | 'rule' | 'raw_lines' | 'summary_lines'>): string {
  return `artifact_id=${result.artifact_id} exit=${result.exit_code} rule=${result.rule} lines=${result.raw_lines}->${result.summary_lines}\n`;
}

const RULE_HEADER_RE =
  /^\[(?:dotnet|vitest|node-test|go|git(?:\s+(?:diff|status|log))?|tsc|eslint|pytest|search|json|custom:[a-z0-9-]+|generic(?::json)?)\]\s+exit=/;

function splitSummaryBody(text: string): string[] {
  const lines = text.split('\n');
  return lines[0] && RULE_HEADER_RE.test(lines[0]) ? lines.slice(1) : lines;
}

function computeDeltaSummary(
  store: ArtifactStore,
  prev: ArtifactRecord,
  current: ArtifactRecord,
): string | null {
  const { exit_code: exitCode, raw_lines: rawLines, summary_text: currentSummary } = current;
  if (!prev.summary_text || !currentSummary) return null;
  const prevBody = splitSummaryBody(prev.summary_text);
  const currBody = splitSummaryBody(currentSummary);
  // Compare by position, retaining file headers, repeated matches and line numbers.
  const resolved = prevBody.filter((line, index) => line !== currBody[index]);
  const added = currBody.filter((line, index) => line !== prevBody[index]);
  if (prev.exit_code === exitCode && resolved.length === 0 && added.length === 0) {
    if (!store.sameOutput(prev, current)) {
      return `[delta vs ${prev.id}] Raw output changed outside the summary; use fetch_chunk.`;
    }
    return `[delta vs ${prev.id}] No change (exit=${exitCode}, raw_lines=${rawLines}).`;
  }

  const out: string[] = [
    `[delta vs ${prev.id}] exit=${exitCode} (was ${prev.exit_code}) raw_lines=${rawLines}`,
  ];
  if (resolved.length > 0) {
    out.push(`Resolved (${resolved.length}):`);
    for (const r of resolved) out.push(`  - ${r}`);
  }
  if (added.length > 0) {
    out.push(`New (${added.length}):`);
    for (const a of added) out.push(`  + ${a}`);
  }
  const unchangedCount = currBody.length - added.length;
  if (unchangedCount > 0) {
    out.push(`Unchanged: ${unchangedCount} item(s)`);
  }

  const deltaText = out.join('\n');
  return deltaText.length < currentSummary.length ? deltaText : null;
}

/**
 * Executes a shell command, indexes raw ANSI-stripped output in SQLite FTS5,
 * and returns a compact structured summary (or delta vs. previous run) + `artifact_id`.
 */
export async function runCompact(
  store: ArtifactStore,
  input: RunCompactInput,
): Promise<RunCompactResult> {
  const result = await runCommand(input.command, {
    argv: input.argv,
    cwd: input.cwd,
    timeoutMs: input.timeoutMs,
    boundedCapture: true,
  });

  try {
    return saveCompactResult(store, input, result);
  } catch (error) {
    try {
      result.capture?.dispose();
    } catch (cleanupError) {
      throw new AggregateError([error, cleanupError], String(error));
    }
    throw error;
  }
}

function saveCompactResult(
  store: ArtifactStore,
  input: RunCompactInput,
  result: RunCommandResult,
): RunCompactResult {
  const compressed = result.capture
    ? { rule: 'generic' as const, summary: result.capture.summarize(result.exitCode) }
    : compressOutput(input.command, result.lines, result.exitCode, result.cwd);
  const focusQuery = input.query?.trim();
  const useDelta = input.delta !== false && !focusQuery;
  const prev = useDelta
    ? store.getLatestArtifactForCommand(result.command, result.cwd)
    : undefined;

  const record = store.saveArtifact({
    command: result.command,
    cwd: result.cwd,
    exitCode: result.exitCode,
    durationMs: result.durationMs,
    ...(result.capture ? { capture: result.capture } : { lines: result.lines }),
    summaryText: compressed.summary,
    rule: compressed.rule,
  });

  const deltaSummary = prev
    ? computeDeltaSummary(store, prev, record)
    : null;
  let finalSummary = deltaSummary ?? compressed.summary;
  let continuation: string | undefined;
  if (focusQuery) {
    const queryLabel = focusQuery.length <= 120 ? ` query=${JSON.stringify(focusQuery)}` : '';
    const matchesHeader = `[matches${queryLabel}]\n`;
    const header = formatRunHeader({
      artifact_id: record.id, exit_code: record.exit_code, rule: compressed.rule,
      raw_lines: record.raw_lines, summary_lines: RESPONSE_CHAR_BUDGET,
    });
    const chunk = fetchChunk(store, {
      artifact_id: record.id,
      query: focusQuery,
      context_lines: input.contextLines,
    }, header.length + matchesHeader.length);
    const evidence = matchesHeader + chunk.content;
    const remaining = RESPONSE_CHAR_BUDGET - header.length - evidence.length;
    if (input.engine && compressed.rule === 'search' && result.exitCode === 0 &&
        chunk.returned_lines && !chunk.truncated && finalSummary.length + 1 <= remaining) {
      finalSummary = input.engine.focusSearch(record.id, record.raw_lines, evidence, finalSummary,
        input.sessionId && JSON.stringify([input.sessionId, result.command, focusQuery]));
    } else {
      if (finalSummary.length + 1 <= remaining) {
        finalSummary += '\n';
      } else {
        const notice = '\n... (summary truncated)\n';
        const end = remaining > notice.length ? finalSummary.lastIndexOf('\n', remaining - notice.length) : -1;
        finalSummary = end >= 0 ? finalSummary.slice(0, end) + notice : '';
      }
      finalSummary += evidence;
    }
    continuation = chunk.continuation;
  }
  if (input.compressEvidence === true && input.structuralEvidenceCompression === true) {
    finalSummary = compressStructuralEvidence(finalSummary);
  }
  if (!focusQuery) {
    const header = formatRunHeader({
      artifact_id: record.id, exit_code: record.exit_code, rule: compressed.rule,
      raw_lines: record.raw_lines, summary_lines: RESPONSE_CHAR_BUDGET,
    });
    finalSummary = boundSummary(finalSummary, RESPONSE_CHAR_BUDGET - header.length - 1);
  }
  const summaryLines = finalSummary ? finalSummary.split('\n').length : 0;

  return {
    artifact_id: record.id,
    command: record.command,
    exit_code: record.exit_code,
    duration_ms: record.duration_ms,
    raw_lines: record.raw_lines,
    summary_lines: summaryLines,
    rule: compressed.rule,
    summary: finalSummary,
    ...(continuation ? { continuation } : {}),
    ...(deltaSummary && prev ? { prev_artifact_id: prev.id, is_delta: true } : {}),
  };
}
