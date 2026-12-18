import { z } from 'zod';
import type { ArtifactStore } from '../store/artifacts.js';
import type { SymbolStore } from '../store/symbols.js';
import type { TelemetryStore } from '../store/telemetry.js';
import { findReferences } from './find-references.js';
import { measuredFetchChunk } from './measured-artifacts.js';
import { readSymbolsWithRefresh } from './read-symbol.js';
import { repoMap } from './repo-map.js';
import { RESPONSE_CHAR_BUDGET, safeFragmentEnd } from './response-budget.js';
import { symbolOutline } from './symbol-outline.js';

export const batchStepSchema = z.discriminatedUnion('tool', [
  z.object({
    id: z.string().optional(),
    tool: z.literal('repo_map'),
    args: z.object({
      path: z.string().optional(),
      depth: z.number().int().positive().optional(),
      limit: z.number().int().positive().optional(),
      query: z.string().optional(),
      focus_files: z.array(z.string()).optional(),
    }).optional(),
  }),
  z.object({
    id: z.string().optional(),
    tool: z.literal('symbol_outline'),
    args: z.object({
      file: z.string(),
      limit: z.number().int().positive().optional(),
      query: z.string().optional(),
    }),
  }),
  z.object({
    id: z.string().optional(),
    tool: z.literal('read_symbol'),
    args: z.object({
      file: z.string(),
      symbol: z.string().optional(),
      symbols: z.array(z.string()).optional(),
      include_deps: z.boolean().optional(),
      profile: z.enum(['standard', 'compact', 'minimal']).optional(),
      cursor: z.string().optional(),
    }),
  }),
  z.object({
    id: z.string().optional(),
    tool: z.literal('find_references'),
    args: z.object({
      symbol: z.string(),
      file: z.string().optional(),
      limit: z.number().int().positive().optional(),
    }),
  }),
  z.object({
    id: z.string().optional(),
    tool: z.literal('fetch_chunk'),
    args: z.object({
      artifact_id: z.string(),
      query: z.string().optional(),
      line_range: z.union([z.string(), z.tuple([z.number(), z.number()])]).optional(),
      context_lines: z.number().int().min(0).optional(),
      max_lines: z.number().int().positive().optional(),
      cursor: z.string().optional(),
    }),
  }),
]);

export const batchQuerySchema = z.object({
  steps: z.array(batchStepSchema).min(1).max(10),
  root: z.string().optional(),
});

export type BatchStep = z.infer<typeof batchStepSchema>;
export type BatchQueryInput = z.infer<typeof batchQuerySchema>;

export interface BatchQueryDeps {
  rootDir: string;
  sessionId: string;
  symbolStore: SymbolStore;
  artifactStore: ArtifactStore;
  telemetryStore: TelemetryStore;
  refreshFile: (file: string) => Promise<void>;
}

export async function runBatchQuery(
  deps: BatchQueryDeps,
  input: BatchQueryInput,
): Promise<string> {
  const sections: string[] = [];

  for (const [index, step] of input.steps.entries()) {
    const label = step.id?.trim() || `step_${index + 1}`;
    try {
      let output: string;
      switch (step.tool) {
        case 'repo_map': {
          const res = repoMap(deps.symbolStore, {
            ...(step.args ?? {}),
            rootDir: deps.rootDir,
          });
          output = res.content;
          break;
        }
        case 'symbol_outline': {
          const res = deps.symbolStore.readSnapshot(() =>
            symbolOutline(deps.symbolStore, step.args),
          );
          output = res.content;
          break;
        }
        case 'read_symbol': {
          const targets = step.args.symbols ?? (step.args.symbol ? [step.args.symbol] : []);
          const res = await readSymbolsWithRefresh(deps.symbolStore, {
            rootDir: deps.rootDir,
            file: step.args.file,
            symbols: targets,
            includeDeps: step.args.include_deps,
            profile: step.args.profile,
            cursor: step.args.cursor,
          }, deps.refreshFile);
          output = res.text;
          break;
        }
        case 'find_references': {
          const res = findReferences(deps.symbolStore, step.args);
          output = res.content;
          break;
        }
        case 'fetch_chunk': {
          output = measuredFetchChunk(
            {
              artifactStore: deps.artifactStore,
              telemetryStore: deps.telemetryStore,
              sessionId: deps.sessionId,
            },
            step.args,
            'mcp',
          );
          break;
        }
      }
      sections.push(`## [${label}] ${step.tool} (ok)\n${output}`);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      sections.push(`## [${label}] ${step.tool} (error)\nError: ${message}`);
    }
  }

  const combined = sections.join('\n\n');
  if (combined.length <= RESPONSE_CHAR_BUDGET) {
    return combined;
  }
  const errorSteps = sections
    .filter((s) => s.includes('(error)\n'))
    .map((s) => s.split('\n')[0]);
  const errorSummary = errorSteps.length > 0 ? `\nErrors in batch: ${errorSteps.join('; ')}` : '';
  const notice = `\n\n[Truncated batch_query output at response budget; narrow step limits or split into smaller batches.${errorSummary}]`;
  const cut = safeFragmentEnd(combined, Math.max(0, RESPONSE_CHAR_BUDGET - notice.length));
  return combined.slice(0, cut) + notice;
}
