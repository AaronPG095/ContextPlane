export interface AdaptiveWorkspaceEngineConfig {
  readonly incrementalIndexing: boolean;
  readonly boundedHybridRetrieval: boolean;
  readonly structuralEvidenceCompression: boolean;
  readonly adaptiveNavigation: boolean;
  readonly scopedFederation: boolean;
  readonly coordinatedWorkingSets: boolean;
}

export const ADAPTIVE_WORKSPACE_ENGINE_DEFAULTS: AdaptiveWorkspaceEngineConfig = Object.freeze({
  incrementalIndexing: true,
  boundedHybridRetrieval: true,
  structuralEvidenceCompression: true,
  adaptiveNavigation: true,
  scopedFederation: true,
  coordinatedWorkingSets: true,
});

export const BASELINE_WORKSPACE_ENGINE_DEFAULTS: AdaptiveWorkspaceEngineConfig = Object.freeze({
  incrementalIndexing: false,
  boundedHybridRetrieval: false,
  structuralEvidenceCompression: false,
  adaptiveNavigation: false,
  scopedFederation: false,
  coordinatedWorkingSets: false,
});

export interface AdaptiveWorkspaceBenchmarkMetrics {
  readonly weightedSessionTokenCostDropPct: number;
  readonly warmNavigationP95DropPct: number;
  readonly regressionCount: number;
}

export interface AdaptiveWorkspaceBenchmarkGateResult {
  readonly passed: boolean;
  readonly reasons: readonly string[];
}

export function evaluateAdaptiveWorkspaceBenchmarkGates(
  metrics?: AdaptiveWorkspaceBenchmarkMetrics,
): AdaptiveWorkspaceBenchmarkGateResult {
  const reasons: string[] = [];
  if (!metrics) {
    reasons.push('Benchmark metrics are required.');
  } else {
    if (!Number.isFinite(metrics.weightedSessionTokenCostDropPct) || metrics.weightedSessionTokenCostDropPct < 45) {
      reasons.push('weightedSessionTokenCostDropPct must be at least 45%.');
    }
    if (!Number.isFinite(metrics.warmNavigationP95DropPct) || metrics.warmNavigationP95DropPct < 50) {
      reasons.push('warmNavigationP95DropPct must be at least 50%.');
    }
    if (metrics.regressionCount !== 0) {
      reasons.push('regressionCount must equal zero.');
    }
  }
  return Object.freeze({ passed: reasons.length === 0, reasons: Object.freeze(reasons) });
}

export interface AdaptiveWorkspaceEngineResolution {
  readonly profile: 'adaptive' | 'baseline';
  readonly config: AdaptiveWorkspaceEngineConfig;
  readonly reasons: readonly string[];
}

/** Require passing benchmark evidence before opting into the adaptive profile. */
export function resolveAdaptiveWorkspaceEngineDefaults(
  metrics?: AdaptiveWorkspaceBenchmarkMetrics,
  options: { readonly optOut?: boolean } = {},
): AdaptiveWorkspaceEngineResolution {
  const gates = evaluateAdaptiveWorkspaceBenchmarkGates(metrics);
  const reasons = [...gates.reasons];
  if (options.optOut) reasons.push('Adaptive workspace engine explicitly opted out.');
  const adaptive = gates.passed && !options.optOut;
  return Object.freeze({
    profile: adaptive ? 'adaptive' : 'baseline',
    config: adaptive ? ADAPTIVE_WORKSPACE_ENGINE_DEFAULTS : BASELINE_WORKSPACE_ENGINE_DEFAULTS,
    reasons: Object.freeze(reasons),
  });
}
