import { describe, expect, it, vi } from 'vitest';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import * as indexer from '../src/ast/indexer.js';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { encode } from 'gpt-tokenizer/encoding/o200k_base';
import {
  ADAPTIVE_WORKSPACE_ENGINE_DEFAULTS,
  BASELINE_WORKSPACE_ENGINE_DEFAULTS,
  evaluateAdaptiveWorkspaceBenchmarkGates,
  resolveAdaptiveWorkspaceEngineDefaults,
  createGatekeeperServer,
  type GatekeeperServerOptions,
} from '../src/index.js';

const passingMetrics = Object.freeze({
  weightedSessionTokenCostDropPct: 45,
  warmNavigationP95DropPct: 50,
  regressionCount: 0,
});

describe('live adaptive workspace policy', () => {
  const adaptiveTools = ['adaptive_navigation', 'federation_lookup', 'working_set'];
  const cases: Array<[string, GatekeeperServerOptions, readonly string[]]> = [
    ['passing metrics', { adaptiveBenchmarkMetrics: passingMetrics }, []],
    ['missing metrics', {}, ['Benchmark metrics are required.']],
    ['token gate', { adaptiveBenchmarkMetrics: { ...passingMetrics, weightedSessionTokenCostDropPct: 44.99 } },
      ['weightedSessionTokenCostDropPct must be at least 45%.']],
    ['latency gate', { adaptiveBenchmarkMetrics: { ...passingMetrics, warmNavigationP95DropPct: 49.99 } },
      ['warmNavigationP95DropPct must be at least 50%.']],
    ['regression gate', { adaptiveBenchmarkMetrics: { ...passingMetrics, regressionCount: 1 } },
      ['regressionCount must equal zero.']],
    ['opt-out', { adaptiveBenchmarkMetrics: passingMetrics, adaptiveOptOut: true },
      ['Adaptive workspace engine explicitly opted out.']],
  ];

  it.each(cases)('resolves %s for primary and secondary batch sessions', async (_label, options, reasons) => {
    const active = reasons.length === 0;
    const instance = createGatekeeperServer({ dbPath: ':memory:', toolProfile: 'batch', ...options });
    try {
      expect(instance.adaptivePolicy).toEqual({
        profile: active ? 'adaptive' : 'baseline',
        config: active ? ADAPTIVE_WORKSPACE_ENGINE_DEFAULTS : BASELINE_WORKSPACE_ENGINE_DEFAULTS,
        reasons,
      });
      expect(Object.values(instance.adaptivePolicy.config)).toEqual(Array(6).fill(active));
      for (const readOnly of [false, true]) {
        const client = new Client({ name: 'adaptive-policy-test', version: '1' });
        const [left, right] = InMemoryTransport.createLinkedPair();
        try {
          await (readOnly ? instance.createSession(true) : instance.server).connect(right);
          await client.connect(left);
          const names = (await client.listTools()).tools.map(tool => tool.name);
          expect(names).toContain('batch_query');
          for (const name of adaptiveTools) {
            expect(names.includes(name)).toBe(active && (!readOnly || name !== 'working_set'));
          }
        } finally {
          if (readOnly) await client.close();
        }
      }
    } finally {
      await instance.close();
    }
  });

  it.each([['full', 700], ['compact', 450]] as const)('preserves %s schema budget with adaptive metrics', async (toolProfile, budget) => {
    const instance = createGatekeeperServer({ dbPath: ':memory:', toolProfile, adaptiveBenchmarkMetrics: passingMetrics });
    const client = new Client({ name: 'adaptive-budget-test', version: '1' });
    const [left, right] = InMemoryTransport.createLinkedPair();
    try {
      await instance.server.connect(right);
      await client.connect(left);
      const list = await client.listTools();
      expect(encode(JSON.stringify(list)).length).toBeLessThanOrEqual(budget);
      expect(list.tools.some(tool => adaptiveTools.includes(tool.name))).toBe(false);
    } finally {
      await client.close();
      await instance.close();
    }
  });

  it.each([
    [true, undefined, undefined, true],
    [false, undefined, undefined, false],
    [true, '0', undefined, false],
    [false, '1', undefined, true],
    [true, '1', false, false],
    [false, '0', true, true],
  ] as const)('wires indexing and retrieval (adaptive=%s, env=%s, option=%s)', async (active, env, hybridSearch, hybrid) => {
    const rootDir = mkdtempSync(join(tmpdir(), 'cgk-adaptive-'));
    writeFileSync(join(rootDir, 'account.ts'), 'export function removeCredentials() {}');
    vi.stubEnv('CONTEXTPLANE_SEMANTIC', env);
    const index = vi.spyOn(indexer, 'indexWorkspace');
    const instance = createGatekeeperServer({ rootDir, dbPath: ':memory:', hybridSearch,
      adaptiveBenchmarkMetrics: active ? passingMetrics : undefined });
    const client = new Client({ name: 'adaptive-runtime-test', version: '1' });
    const [left, right] = InMemoryTransport.createLinkedPair();
    try {
      await instance.server.connect(right);
      await client.connect(left);
      const result = await client.callTool({ name: 'repo_map', arguments: { query: 'delete credentials' } });
      expect(result.isError).toBeFalsy();
      expect(index).toHaveBeenCalledWith(instance.symbolStore, rootDir, undefined, undefined, active);
      expect(instance.symbolStore.searchSymbols('delete credentials').some(hit => hit.qualified_name === 'removeCredentials')).toBe(hybrid);
    } finally {
      await client.close();
      await instance.close();
      index.mockRestore();
      vi.unstubAllEnvs();
      rmSync(rootDir, { recursive: true, force: true });
    }
  });
});

describe('adaptive workspace engine defaults', () => {
  it('activates all six capabilities at the inclusive thresholds', () => {
    expect(evaluateAdaptiveWorkspaceBenchmarkGates(passingMetrics)).toEqual({ passed: true, reasons: [] });
    expect(resolveAdaptiveWorkspaceEngineDefaults(passingMetrics)).toEqual({
      profile: 'adaptive',
      config: ADAPTIVE_WORKSPACE_ENGINE_DEFAULTS,
      reasons: [],
    });
    expect(ADAPTIVE_WORKSPACE_ENGINE_DEFAULTS).toEqual({
      incrementalIndexing: true,
      boundedHybridRetrieval: true,
      structuralEvidenceCompression: true,
      adaptiveNavigation: true,
      scopedFederation: true,
      coordinatedWorkingSets: true,
    });
  });

  it.each([
    ['weightedSessionTokenCostDropPct', 44.99],
    ['warmNavigationP95DropPct', 49.99],
    ['regressionCount', 1],
    ['weightedSessionTokenCostDropPct', Infinity],
    ['warmNavigationP95DropPct', NaN],
    ['regressionCount', -1],
  ] as const)('falls back when %s is %s', (metric, value) => {
    const metrics = { ...passingMetrics, [metric]: value };
    const gates = evaluateAdaptiveWorkspaceBenchmarkGates(metrics);
    expect(gates.passed).toBe(false);
    expect(gates.reasons).toHaveLength(1);
    expect(gates.reasons[0]).toContain(metric);
    expect(resolveAdaptiveWorkspaceEngineDefaults(metrics)).toEqual({
      profile: 'baseline', config: BASELINE_WORKSPACE_ENGINE_DEFAULTS, reasons: gates.reasons,
    });
    expect(Object.values(BASELINE_WORKSPACE_ENGINE_DEFAULTS)).toEqual(Array(6).fill(false));
  });

  it('falls back on explicit opt-out even when all gates pass', () => {
    expect(resolveAdaptiveWorkspaceEngineDefaults(passingMetrics, { optOut: true })).toEqual({
      profile: 'baseline', config: BASELINE_WORKSPACE_ENGINE_DEFAULTS,
      reasons: ['Adaptive workspace engine explicitly opted out.'],
    });
  });

  it('fails safely without benchmark evidence', () => {
    expect(resolveAdaptiveWorkspaceEngineDefaults()).toEqual({
      profile: 'baseline', config: BASELINE_WORKSPACE_ENGINE_DEFAULTS,
      reasons: ['Benchmark metrics are required.'],
    });
  });

  it('returns deterministic, immutable profiles and all failure reasons', () => {
    const failingMetrics = { weightedSessionTokenCostDropPct: 0, warmNavigationP95DropPct: 0, regressionCount: 2 };
    const gates = evaluateAdaptiveWorkspaceBenchmarkGates(failingMetrics);
    expect(gates.reasons).toHaveLength(3);
    expect(Object.isFrozen(gates)).toBe(true);
    expect(Object.isFrozen(gates.reasons)).toBe(true);
    for (const metrics of [passingMetrics, failingMetrics]) {
      const result = resolveAdaptiveWorkspaceEngineDefaults(metrics);
      expect(result).toEqual(resolveAdaptiveWorkspaceEngineDefaults({ ...metrics }));
      expect(Object.isFrozen(result)).toBe(true);
      expect(Object.isFrozen(result.config)).toBe(true);
      expect(Object.isFrozen(result.reasons)).toBe(true);
      expect(Reflect.set(result.config, 'adaptiveNavigation', !result.config.adaptiveNavigation)).toBe(false);
      expect(result).toEqual(resolveAdaptiveWorkspaceEngineDefaults(metrics));
    }
  });
});
