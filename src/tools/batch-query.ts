import { z } from 'zod';
import type { ArtifactStore } from '../store/artifacts.js';
import type { SymbolStore } from '../store/symbols.js';
import type { TelemetryStore } from '../store/telemetry.js';
import { findReferences } from './find-references.js';
import { fetchChunk, formatFetchHeader } from './fetch-chunk.js';
import { recordToolEvent } from './measured-artifacts.js';
import { readSymbolsWithRefresh } from './read-symbol.js';
import { repoMap } from './repo-map.js';
import { RESPONSE_CHAR_BUDGET, SessionBudgetTracker } from './response-budget.js';
import { symbolOutline } from './symbol-outline.js';
import { countExactTokens } from '../budget/token-counter.js';
import { navigationIntents, selectNavigationStrategy, type NavigationInput, type NavigationPlan } from '../navigation/adaptive-strategy.js';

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

export const adaptiveNavigationSchema = z.object({
  intent: z.enum(navigationIntents),
  confidence: z.number().min(0).max(1),
  remaining_tokens: z.number().int().nonnegative(),
  file: z.string().optional(),
  symbol: z.string().optional(),
  query: z.string().optional(),
  root: z.string().optional(),
});

export interface BatchQueryDeps {
  rootDir: string;
  sessionId: string;
  budget: SessionBudgetTracker;
  symbolStore: SymbolStore;
  artifactStore: ArtifactStore;
  telemetryStore: TelemetryStore;
  refreshFile: (file: string) => Promise<void>;
}

export async function runBatchQuery(
  deps: BatchQueryDeps,
  input: BatchQueryInput,
): Promise<string> {
  return measureDelivery(deps, 'batch_query', () => renderBatch(deps, input));
}

async function measureDelivery(deps: BatchQueryDeps, tool: 'batch_query' | 'adaptive_navigation', render: () => Promise<string>): Promise<string> {
  const started = Date.now();
  const text = await render();
  recordToolEvent(deps.telemetryStore, deps.sessionId, {
    tool, target: deps.rootDir, baselineText: text, baselineChars: text.length,
    returnedText: text, returnedChars: text.length, durationMs: Date.now() - started,
  });
  return text;
}

async function renderBatch(deps: BatchQueryDeps, input: BatchQueryInput, navigation?: NavigationPlan): Promise<string> {
  const sections: string[] = navigation
    ? [`Strategy: ${navigation.strategy}\nFallback: ${navigation.fallbackCondition}`]
    : [];

  const truncated = '\n[Step truncated; refine before proceeding.]';
  const append = (section: string, cap: number) => {
    const footer = section.match(/\n(?:\.\.\. \((?:continue |.*omitted; ).*\)|cursor=\S+)$/)?.[0];
    const recovery = footer && !footer.includes('cursor=') && countExactTokens(footer) < cap ? footer : truncated;
    const rendered = new SessionBudgetTracker(cap, cap).deliver(section, recovery);
    if (rendered) sections.push(rendered);
    return rendered !== section;
  };

  for (const [index, step] of input.steps.entries()) {
    if (!deps.budget.available) return '';
    const label = step.id?.trim() || `step_${index + 1}`;
    const heading = `## [${label}] ${step.tool} (ok)\n`;
    const used = sections.join('\n\n');
    const remaining = input.steps.length - index;
    const reserve = navigation || deps.budget.available < 256 ? 0 : 64;
    const available = Math.max(0, deps.budget.available - countExactTokens(used) - reserve - (used ? 1 : 0));
    const share = Math.floor(available / remaining);
    const cap = Math.min(navigation?.steps[index].maxTokens ?? (share < 128 ? available : share), available);
    if (!cap) break;
    const maxChars = Math.max(0, Math.floor((RESPONSE_CHAR_BUDGET - used.length - 2 - reserve * 3) / remaining) - heading.length);
    try {
      let output: string;
      let incomplete = false;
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
            symbolOutline(deps.symbolStore, { ...step.args, maxChars }),
          );
          output = res.content;
          incomplete = res.symbol_count === 0;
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
            maxChars,
            maxTokens: cap - countExactTokens(heading),
          }, deps.refreshFile);
          output = res.text;
          incomplete = res.continuation !== undefined;
          break;
        }
        case 'find_references': {
          const res = findReferences(deps.symbolStore, { ...step.args, maxChars });
          output = res.content;
          break;
        }
        case 'fetch_chunk': {
          const result = fetchChunk(deps.artifactStore, step.args, undefined,
            { maxChars, maxTokens: cap - countExactTokens(heading) });
          output = formatFetchHeader(result) + result.content;
          break;
        }
      }
      const shortened = append(heading + output, cap);
      if (navigation && (incomplete || shortened)) break;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      append(`## [${label}] ${step.tool} (error)\nError: ${message}`, cap);
      if (navigation) break;
    }
  }

  const combined = sections.join('\n\n');
  const errorSteps = sections
    .filter((s) => s.includes('(error)\n'))
    .map((s) => s.split('\n')[0]);
  const errorSummary = errorSteps.length > 0 ? `\nErrors in batch: ${errorSteps.join('; ')}` : '';
  const notice = `\n\n[Truncated batch_query output at response budget; narrow step limits or split into smaller batches.${errorSummary}]`;
  const partial = !navigation && sections.some(section => section.includes(truncated) ||
    section.includes('continue read_symbol') || section.includes('continue fetch_chunk') || section.includes('\ncursor='));
  const withNotice = combined + notice;
  const fits = withNotice.length <= RESPONSE_CHAR_BUDGET && countExactTokens(withNotice) <= deps.budget.available;
  const hasCursor = combined.includes('cursor=');
  const delivery = partial && (fits || !hasCursor) ? withNotice : combined;
  if (hasCursor && (delivery.length > RESPONSE_CHAR_BUDGET || countExactTokens(delivery) > deps.budget.available)) {
    return deps.budget.deliver('[Batch budget exhausted; retry the step for a continuation.]', truncated);
  }
  return deps.budget.deliver(delivery, notice);
}

export async function runAdaptiveNavigation(deps: BatchQueryDeps, input: NavigationInput): Promise<string> {
  return measureDelivery(deps, 'adaptive_navigation', async () => {
    const limit = Math.min(input.remaining_tokens, deps.budget.available);
    const plan = selectNavigationStrategy({ ...input, remaining_tokens: limit });
    if (!plan.steps.length) return '';
    const budget = new SessionBudgetTracker(limit, limit);
    const output = await renderBatch({ ...deps, budget }, { steps: plan.steps }, plan);
    return deps.budget.deliver(output, '[Navigation truncated; refine before proceeding.]');
  });
}
