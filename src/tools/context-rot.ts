export interface RotAuditEvent {
  tool: string;
  target: string;
  returnedChars: number;
  baselineChars?: number;
}

export interface RotAuditReport {
  status: 'healthy' | 'warn' | 'critical';
  estimatedTokens: number;
  totalEvents: number;
  repeatedReads: Array<{ key: string; count: number; wastedChars: number }>;
  bloatSpikes: Array<{ tool: string; target: string; returnedChars: number }>;
}

const BLOAT_SPIKE_CHARS = 8_000;
const WARN_TOKENS = 64_000;
const CRITICAL_TOKENS = 128_000;

export function auditContextRot(events: RotAuditEvent[]): RotAuditReport {
  let totalChars = 0;
  const seen = new Map<string, { count: number; wastedChars: number }>();
  const bloatSpikes: RotAuditReport['bloatSpikes'] = [];

  for (const ev of events) {
    totalChars += ev.returnedChars;
    const key = `${ev.tool}:${ev.target}`;
    const prev = seen.get(key);
    if (prev) {
      prev.count += 1;
      prev.wastedChars += ev.returnedChars;
    } else {
      seen.set(key, { count: 1, wastedChars: 0 });
    }
    if (ev.returnedChars > BLOAT_SPIKE_CHARS) {
      bloatSpikes.push({ tool: ev.tool, target: ev.target, returnedChars: ev.returnedChars });
    }
  }

  const repeatedReads = [...seen.entries()]
    .filter(([, v]) => v.count > 1)
    .map(([key, v]) => ({ key, count: v.count, wastedChars: v.wastedChars }));

  const estimatedTokens = Math.ceil(totalChars / 4);
  const status: RotAuditReport['status'] =
    estimatedTokens >= CRITICAL_TOKENS ? 'critical'
    : estimatedTokens >= WARN_TOKENS ? 'warn'
    : 'healthy';

  return {
    status,
    estimatedTokens,
    totalEvents: events.length,
    repeatedReads,
    bloatSpikes,
  };
}
