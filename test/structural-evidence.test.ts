import { describe, expect, it, vi } from 'vitest';
import { countExactTokens } from '../src/budget/token-counter.js';
import { compressStructuralEvidence, expandStructuralEvidence } from '../src/compaction/structural-evidence.js';
import { compressOutput } from '../src/compress/registry.js';
import * as runner from '../src/compress/runner.js';
import { ArtifactStore } from '../src/store/artifacts.js';
import { openDatabase } from '../src/store/db.js';
import { TelemetryStore } from '../src/store/telemetry.js';
import { measuredFetchChunk, measuredRunCompact } from '../src/tools/measured-artifacts.js';
import { runCompact } from '../src/tools/run-compact.js';
import { createGatekeeperServer } from '../src/server.js';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';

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

  it('preserves literal run_compact delivery, stored summaries and delta semantics', async () => {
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
      expect(first.summary).toBe(rawSummary);
      expect(first.summary).toContain(path);
      expect(first.summary).not.toMatch(/@[pds]\d+;/);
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

  it.each(['mcp', 'cli'] as const)('reconstructs literal query evidence across %s pages', async surface => {
    const db = openDatabase(':memory:');
    const measurement = {
      artifactStore: new ArtifactStore(db),
      telemetryStore: new TelemetryStore(db),
      sessionId: 'structural-evidence-test',
    };
    const command = 'tsc --noEmit';
    const query = 'commerce';
    const rows = Array.from({ length: 36 }, (_, i) => `${path}(${i + 1},5): ${diagnostic}`);
    rows.push(`    ${frame}`);
    const execution = vi.spyOn(runner, 'runCommand').mockImplementation(async () => ({
      command, cwd: process.cwd(), exitCode: 1, durationMs: 1,
      lines: rows.map(text => ({ stream: 'stderr' as const, text })),
    }));
    try {
      for (const oversized of [false, true]) {
        if (oversized) rows[20] += ' ' + 'x'.repeat(13_000);
        const { result, text } = await measuredRunCompact(measurement, { command, query }, surface);
        const marker = `[matches query=${JSON.stringify(query)}]\n`;
        expect(text).toContain(marker);
        expect(Boolean(result.continuation)).toBe(oversized);
        let page = text.slice(text.indexOf(marker) + marker.length);
        let reconstructed = '';
        for (;;) {
          expect(page).not.toMatch(/@[pds]\d+;/);
          if (surface === 'cli') page = page.slice(0, -1);
          const footer = /\n\.\.\. \(continue fetch_chunk with cursor="([^"]+)"\)$/.exec(page);
          reconstructed += footer ? page.slice(0, footer.index) : page;
          if (!footer) break;
          const next = measuredFetchChunk(measurement, {
            artifact_id: result.artifact_id, query, cursor: footer[1],
          }, surface);
          expect(next.length).toBeLessThanOrEqual(12_000);
          page = surface === 'mcp' ? next.slice(next.indexOf('\n') + 1) : next;
        }
        expect(reconstructed).toBe(rows.map((row, i) => `*L${i + 1}: ${row}`).join('\n'));
        expect(text.length).toBeLessThanOrEqual(12_000);
      }
    } finally {
      execution.mockRestore();
      db.close();
    }
  });

  it.each([[true, undefined], [true, false], [false, true], [true, true]] as const)(
    'gates live compression (adaptive=%s, opt-in=%s)', async (active, compressEvidence) => {
      const command = 'tsc --noEmit';
      const query = 'commerce';
      const rows = lines.slice(0, 24);
      const execution = vi.spyOn(runner, 'runCommand').mockResolvedValue({
        command, cwd: process.cwd(), exitCode: 1, durationMs: 1,
        lines: rows.map(text => ({ stream: 'stderr' as const, text })),
      });
      const instance = createGatekeeperServer({ dbPath: ':memory:', compressEvidence,
        adaptiveBenchmarkMetrics: active ? { weightedSessionTokenCostDropPct: 45, warmNavigationP95DropPct: 50, regressionCount: 0 } : undefined });
      const client = new Client({ name: 'compression-gate-test', version: '1' });
      const [left, right] = InMemoryTransport.createLinkedPair();
      try {
        await instance.server.connect(right);
        await client.connect(left);
        const response = await client.callTool({ name: 'run_compact', arguments: { command, query } });
        expect(response.isError).toBeFalsy();
        const text = (response.content as Array<{ text: string }>)[0].text;
        const summary = text.slice(text.indexOf('\n') + 1);
        const compressed = active && compressEvidence === true;
        expect(summary.startsWith('[structural evidence:')).toBe(compressed);
        const expanded = expandStructuralEvidence(summary);
        const marker = `[matches query=${JSON.stringify(query)}]\n`;
        expect(expanded.slice(expanded.indexOf(marker) + marker.length)).toBe(rows.map((row, i) => `*L${i + 1}: ${row}`).join('\n'));
      } finally {
        await client.close();
        await instance.close();
        execution.mockRestore();
      }
    });
});
