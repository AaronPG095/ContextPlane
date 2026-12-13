import { describe, it, expect } from 'vitest';
import { auditContextRot } from '../src/tools/context-rot.js';

describe('Context Rot Auditor (v4.4)', () => {
  it('reports healthy for small non-repeated sessions', () => {
    const report = auditContextRot([
      { tool: 'repo_map', target: '.', returnedChars: 400 },
      { tool: 'read_symbol', target: 'src/a.ts:fn', returnedChars: 600 },
    ]);
    expect(report.status).toBe('healthy');
    expect(report.estimatedTokens).toBe(250);
    expect(report.repeatedReads).toHaveLength(0);
    expect(report.bloatSpikes).toHaveLength(0);
  });

  it('detects repeated-read waste, bloat spikes, and warn/critical thresholds', () => {
    const warnReport = auditContextRot([
      { tool: 'read_symbol', target: 'src/a.ts:fn', returnedChars: 1000 },
      { tool: 'read_symbol', target: 'src/a.ts:fn', returnedChars: 1000 },
      { tool: 'run_compact', target: 'npm test', returnedChars: 260_000 },
    ]);
    expect(warnReport.status).toBe('warn');
    expect(warnReport.repeatedReads).toEqual([
      { key: 'read_symbol:src/a.ts:fn', count: 2, wastedChars: 1000 },
    ]);
    expect(warnReport.bloatSpikes).toHaveLength(1);

    const critReport = auditContextRot([
      { tool: 'run_compact', target: 'big', returnedChars: 520_000 },
    ]);
    expect(critReport.status).toBe('critical');
  });
});
