import { describe, expect, it } from 'vitest';
import {
  ADAPTIVE_WORKSPACE_ENGINE_DEFAULTS,
  BASELINE_WORKSPACE_ENGINE_DEFAULTS,
  evaluateAdaptiveWorkspaceBenchmarkGates,
  resolveAdaptiveWorkspaceEngineDefaults,
} from '../src/index.js';

const passingMetrics = Object.freeze({
  weightedSessionTokenCostDropPct: 45,
  warmNavigationP95DropPct: 50,
  regressionCount: 0,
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
