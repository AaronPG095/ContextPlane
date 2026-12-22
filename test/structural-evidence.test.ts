import { describe, expect, it, vi } from 'vitest';
import { countExactTokens } from '../src/budget/token-counter.js';
import { compressStructuralEvidence, expandStructuralEvidence } from '../src/compaction/structural-evidence.js';
import { compressOutput } from '../src/compress/registry.js';
import * as runner from '../src/compress/runner.js';
import { ArtifactStore } from '../src/store/artifacts.js';
import { openDatabase } from '../src/store/db.js';
import { runCompact } from '../src/tools/run-compact.js';

const path = 'C:\\workspaces\\commerce-platform\\packages\\checkout\\src\\services\\payment-provider.ts';
const diagnostic = 'error TS2345: Argument of type "PaymentRequest" is not assignable to parameter of type "ValidatedPaymentRequest".';
const frame = 'at CheckoutService.processPayment (/workspaces/commerce-platform/packages/checkout/src/services/checkout-service.ts:42:17)';
const lines = Array.from({ length: 16 }, (_, i) => [
  `${path}(${i + 10},5): ${diagnostic}`,
  `    ${frame}`,
  '    at async PaymentController.submit (/workspaces/commerce-platform/packages/api/src/controllers/payment-controller.ts:88:11)',
]).flat();
const fixture = lines.join('\r\n') + '\r\n\t';

describe('structural evidence compression', () => {
  it('compresses repeated paths, diagnostics and frames deterministically and losslessly', () => {
    const compressed = compressStructuralEvidence(fixture);
    const originalTokens = countExactTokens(fixture);
    const compressedTokens = countExactTokens(compressed);
    expect(compressedTokens).toBeLessThanOrEqual(originalTokens * 0.65);
    expect(Buffer.byteLength(compressed)).toBeLessThan(Buffer.byteLength(fixture));
    for (const kind of ['p', 'd', 's']) expect(compressed).toContain(`@${kind}1;=`);
    expect(compressStructuralEvidence(fixture)).toBe(compressed);
    expect(expandStructuralEvidence(compressed)).toBe(fixture);
    console.info(`Structural evidence: ${originalTokens} -> ${compressedTokens} tokens (${((1 - compressedTokens / originalTokens) * 100).toFixed(2)}% reduction)`);
  });

  it.each(['', 'src/a.ts src/a.ts', 'src/a.ts error TS1234: one\nother/b.ts Error: two', 'hello world', ...['@p1', '@d2;', '@s99'].map(ref => fixture + ref)])('passes through small, unique or colliding input', input => {
    expect(compressStructuralEvidence(input)).toBe(input);
    expect(expandStructuralEvidence(input)).toBe(input);
  });

  it('rejects byte savings when the exact token count would increase', () => {
    const file = 'a'.repeat(24) + '.ts';
    const input = Array(8).fill(file).join(' ');
    const candidate = '[structural evidence: references = JSON strings]\n' +
      `@p1;=${JSON.stringify(file)}\n\n` + Array(8).fill('@p1;').join(' ');
    expect(Buffer.byteLength(candidate)).toBeLessThan(Buffer.byteLength(input));
    expect(countExactTokens(candidate)).toBeGreaterThan(countExactTokens(input));
    expect(compressStructuralEvidence(input)).toBe(input);
  });

  it('round-trips diagnostics containing Unicode line and paragraph separators', () => {
    const input = Array(8).fill(diagnostic + '\u2028details\u2029more details').join('\r\n');
    const compressed = compressStructuralEvidence(input);
    expect(compressed).toContain('@d1;=');
    expect(expandStructuralEvidence(compressed)).toBe(input);
  });

  it('compresses run_compact delivery while keeping stored summaries and delta semantics intact', async () => {
    const db = openDatabase(':memory:');
    const store = new ArtifactStore(db);
    const command = 'tsc --noEmit';
    const output = lines.map(text => ({ stream: 'stderr' as const, text }));
    const rawSummary = compressOutput(command, output, 1, process.cwd()).summary;
    const execution = vi.spyOn(runner, 'runCommand').mockResolvedValue({
      command, cwd: process.cwd(), exitCode: 1, durationMs: 1, lines: output,
    });
    try {
      const first = await runCompact(store, { command });
      expect(first.summary).toContain('@p1;');
      expect(first.summary).toContain('@d1;');
      expect(expandStructuralEvidence(first.summary)).toBe(rawSummary);
      expect(first.summary_lines).toBe(first.summary.split('\n').length);
      expect(store.getArtifact(first.artifact_id)?.summary_text).toBe(rawSummary);
      const second = await runCompact(store, { command });
      expect(second).toMatchObject({ is_delta: true, prev_artifact_id: first.artifact_id });
      expect(second.summary).toContain('No change');
      expect(store.getArtifact(second.artifact_id)?.summary_text).toBe(rawSummary);
    } finally {
      execution.mockRestore();
      db.close();
    }
  });
});
