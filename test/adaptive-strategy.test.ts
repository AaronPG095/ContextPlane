import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { countExactTokens } from '../src/budget/token-counter.js';
import { navigationIntents, selectNavigationStrategy, type NavigationInput } from '../src/navigation/adaptive-strategy.js';
import { createGatekeeperServer } from '../src/server.js';

const target = { file: 'math.ts', symbol: 'add' };

describe('adaptive navigation strategy', () => {
  it.each([
    ['locate', 0.95, 2000, 'bounded_search', ['symbol_outline']],
    ['understand', 0.95, 2000, 'direct_read', ['read_symbol']],
    ['edit_symbol', 0.85, 2000, 'direct_read', ['read_symbol']],
    ['understand', 0.6, 2000, 'outline_then_symbol', ['symbol_outline', 'read_symbol']],
    ['trace_callers', 0.95, 2000, 'reference_expansion', ['read_symbol', 'find_references']],
    ['debug', 0.7, 2000, 'outline_then_symbol', ['symbol_outline', 'read_symbol', 'find_references']],
    ['debug', 0.59, 2000, 'bounded_search', ['symbol_outline']],
    ['trace_callers', 0.95, 767, 'compact_read', ['read_symbol']],
    ['edit_symbol', 0.7, 100, 'bounded_search', ['symbol_outline']],
    ['debug', 0.95, 0, 'exhausted', []],
  ] as const)('selects %s at confidence %s with %s tokens', (intent, confidence, remaining_tokens, strategy, steps) => {
    const input = { ...target, intent, confidence, remaining_tokens };
    const plan = selectNavigationStrategy(input);
    expect(plan).toEqual(selectNavigationStrategy(input));
    expect(plan.strategy).toBe(strategy);
    expect(plan.steps.map(step => step.tool)).toEqual(steps);
    expect(plan.fallbackCondition).toBeTruthy();
  });

  it('respects the total budget for all intents and threshold boundaries', () => {
    for (const intent of navigationIntents) {
      for (const confidence of [0, 0.59, 0.6, 0.84, 0.85, 1]) {
        for (const remaining_tokens of [0, 1, 128, 129, 767, 768, 3000, 10000]) {
          const { steps } = selectNavigationStrategy({ ...target, intent, confidence, remaining_tokens });
          expect(steps.reduce((sum, step) => sum + step.maxTokens, 0)).toBeLessThanOrEqual(remaining_tokens);
          expect(steps.every(step => step.maxTokens > 0 && step.maxTokens <= 1500)).toBe(true);
          if (remaining_tokens < 768) expect(steps.length).toBeLessThanOrEqual(1);
        }
      }
    }
  });

  it('uses bounded repository search when the target is unresolved', () => {
    const plan = selectNavigationStrategy({ intent: 'edit_symbol', confidence: 1, remaining_tokens: 2000, symbol: 'add' });
    expect(plan.strategy).toBe('bounded_search');
    expect(plan.steps[0]).toMatchObject({ tool: 'repo_map', args: { query: 'add', limit: 5 } });
  });
});

it('reduces actual MCP calls while preserving declaration and caller evidence, with safe fallback', async () => {
  const rootDir = mkdtempSync(join(tmpdir(), 'ctxplane-adaptive-'));
  writeFileSync(join(rootDir, target.file), 'export function add(a: number, b: number) { return a + b; }\nexport function doubleAdd(x: number) { return add(x, x); }\n');
  const instance = createGatekeeperServer({
    rootDir, dbPath: ':memory:', toolProfile: 'batch',
    adaptiveBenchmarkMetrics: { weightedSessionTokenCostDropPct: 45, warmNavigationP95DropPct: 50, regressionCount: 0 },
  });
  const client = new Client({ name: 'adaptive-test', version: '1' });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  try {
    await instance.server.connect(serverTransport);
    await client.connect(clientTransport);
    let calls = 0;
    const call = async (name: string, args: Record<string, unknown>) => {
      calls++;
      const response = await client.callTool({ name, arguments: args });
      expect(response.isError).toBeFalsy();
      if (!Array.isArray(response.content) || typeof response.content[0]?.text !== 'string') throw new Error('Expected text result');
      return response.content[0].text;
    };
    expect(await call('repo_map', { query: 'add' })).toContain('math.ts');
    expect(await call('symbol_outline', { file: target.file })).toContain('add');
    const declaration = await call('read_symbol', target);
    const references = await call('find_references', target);
    expect(declaration).toContain('return a + b;');
    expect(references).toContain('return add(x, x);');
    const naiveCalls = calls;
    const input = { ...target, intent: 'trace_callers', confidence: 0.95, remaining_tokens: 2000 } satisfies NavigationInput;
    const adaptive = await call('adaptive_navigation', input);
    const adaptiveCalls = calls - naiveCalls;
    expect(adaptive).toContain(declaration);
    expect(adaptive).toContain(references);
    const reduction = (naiveCalls - adaptiveCalls) / naiveCalls * 100;
    console.info(`Navigation MCP round trips: ${naiveCalls} -> ${adaptiveCalls} (${reduction}% reduction)`);
    expect(reduction).toBeGreaterThanOrEqual(30);

    const uncertain = await call('adaptive_navigation', { ...input, confidence: 0.2 });
    expect(uncertain).toContain('Strategy: bounded_search');
    expect(uncertain).toContain('Confirm the target');
    expect(uncertain).toContain('symbol_outline (ok)');
    expect(uncertain).not.toContain('read_symbol (ok)');
    const missing = await call('adaptive_navigation', { ...input, symbol: 'missing' });
    expect(missing).toContain('read_symbol (error)');
    expect(missing).not.toContain('find_references (ok)');
    const tight = await call('adaptive_navigation', { ...input, remaining_tokens: 100 });
    expect(countExactTokens(tight)).toBeLessThanOrEqual(100);
    expect(tight).toContain('Strategy: compact_read');
    expect(tight).not.toContain('find_references (ok)');
  } finally {
    await client.close();
    await instance.close();
    rmSync(rootDir, { recursive: true, force: true });
  }
});
