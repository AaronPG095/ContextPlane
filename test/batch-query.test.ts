import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createGatekeeperServer } from '../src/server.js';
import { runBatchQuery, runAdaptiveNavigation } from '../src/tools/batch-query.js';
import { countExactTokens } from '../src/budget/token-counter.js';
import { SessionBudgetTracker } from '../src/tools/response-budget.js';
import { createWorkspaceSessions } from '../src/workspace-session.js';

const ROOT = resolve(process.cwd());

describe('batch_query read-only navigation pipeline', () => {
  it('chains repo_map, symbol_outline, read_symbol, and find_references in one call', async () => {
    const tmp = mkdtempSync(join(tmpdir(), 'ctxplane-batch-'));
    try {
      writeFileSync(
        join(tmp, 'math.ts'),
        `export function add(a: number, b: number): number {\n  return a + b;\n}\n\nexport function doubleAdd(x: number): number {\n  return add(x, x);\n}\n`,
        'utf8',
      );
      writeFileSync(
        join(tmp, 'large.ts'),
        `export function large(): number {\n${'  // deterministic budget filler line\n'.repeat(700)}  return 1;\n}\n`,
        'utf8',
      );
      const sessions = createWorkspaceSessions({ dbPath: ':memory:', rootDir: tmp });
      const workspace = sessions.defaultWorkspace;
      await workspace.index.ensureIndexed();

      const budget = new SessionBudgetTracker();
      const out = await runBatchQuery(
        {
          budget,
          rootDir: workspace.rootDir,
          sessionId: 'test-session',
          symbolStore: workspace.symbolStore,
          artifactStore: workspace.artifactStore,
          telemetryStore: workspace.telemetryStore,
          refreshFile: (target) => workspace.index.refreshFile(target),
        },
        {
          steps: [
            { id: 'map', tool: 'repo_map', args: { limit: 10 } },
            { id: 'outline', tool: 'symbol_outline', args: { file: 'math.ts' } },
            { id: 'read', tool: 'read_symbol', args: { file: 'math.ts', symbol: 'add' } },
            { id: 'missing', tool: 'read_symbol', args: { file: 'nonexistent.ts', symbol: 'nope' } },
            { id: 'refs', tool: 'find_references', args: { symbol: 'add', file: 'math.ts' } },
          ],
        },
      );

      expect(out).toContain('## [map] repo_map (ok)');
      expect(out).toContain('## [outline] symbol_outline (ok)');
      expect(out).toContain('## [read] read_symbol (ok)');
      expect(out).toContain('return a + b;');
      expect(out).toContain('## [missing] read_symbol (error)');
      expect(out).toContain('## [refs] find_references (ok)');

      // Budget truncation preserves error summary
      const bigOut = await runBatchQuery(
        {
          budget,
          rootDir: workspace.rootDir,
          sessionId: 'test-session',
          symbolStore: workspace.symbolStore,
          artifactStore: workspace.artifactStore,
          telemetryStore: workspace.telemetryStore,
          refreshFile: (target) => workspace.index.refreshFile(target),
        },
        {
          steps: [
            ...Array.from({ length: 8 }, (_, i) => ({
              id: `r${i}`,
              tool: 'read_symbol' as const,
              args: { file: 'large.ts', symbol: 'large' },
            })),
            { id: 'tail_err', tool: 'read_symbol', args: { file: 'missing.ts', symbol: 'x' } },
          ],
        },
      );
      expect(bigOut).toContain('## [r0] read_symbol (ok)');
      expect(bigOut).toMatch(/continue read_symbol .*cursor="\d+\.[a-f0-9]{64}\.[a-f0-9]{64}"/);
      expect(bigOut).toContain('## [tail_err] read_symbol (error)');
      expect(bigOut).toContain('Truncated batch_query output');
      expect(bigOut).toContain('Errors in batch:');
      expect(bigOut).toContain('tail_err');
      expect(bigOut.length).toBeLessThanOrEqual(12000);
      expect(countExactTokens(bigOut)).toBeLessThanOrEqual(3000);

      const deps = {
        ...workspace, budget: new SessionBudgetTracker(), sessionId: 'continued',
        refreshFile: (target: string) => workspace.index.refreshFile(target),
      };
      const adaptive = await runAdaptiveNavigation(deps, {
        intent: 'understand', confidence: 1, remaining_tokens: 800, file: 'large.ts', symbol: 'large',
      });
      const cursor = adaptive.match(/cursor="([^"]+)"/)?.[1];
      expect(cursor).toBeDefined();
      expect(countExactTokens(adaptive)).toBeLessThanOrEqual(800);
      const next = await runBatchQuery(deps, { steps: [
        { tool: 'read_symbol', args: { file: 'large.ts', symbol: 'large', cursor } },
      ] });
      const lastLine = Number(adaptive.match(/L(\d+):[^\n]*\n\n?\.\.\. \(continue/)?.[1]);
      expect(next).toContain(`L${lastLine + 1}:`);

      const artifact = workspace.artifactStore.saveArtifact({
        command: 'fixture', cwd: tmp, exitCode: 0, durationMs: 0, summaryText: '',
        lines: [{ stream: 'stdout', text: 'needle '.repeat(5_000) }],
      });
      const args = { artifact_id: artifact.id, query: 'needle' };
      const page = await runBatchQuery({ ...deps, budget: new SessionBudgetTracker(300) },
        { steps: [{ tool: 'fetch_chunk', args }] });
      const events = workspace.db.prepare(`SELECT tool, returned_chars, returned_tokens FROM tool_events
        WHERE session_id = 'continued' ORDER BY id`).all();
      expect(events).toEqual([adaptive, next, page].map((text, index) => ({
        tool: index === 0 ? 'adaptive_navigation' : 'batch_query',
        returned_chars: text.length, returned_tokens: countExactTokens(text),
      })));
      const fetchCursor = page.match(/continue fetch_chunk with cursor="([^"]+)"/)?.[1];
      expect(fetchCursor).toBeDefined();
      expect(countExactTokens(page)).toBeLessThanOrEqual(300);
      const offset = Number(fetchCursor!.split('.')[2]);
      expect(page).toContain(('*L1: ' + 'needle '.repeat(5_000)).slice(0, offset) + '\n... (continue');
      const shared = new SessionBudgetTracker(100, 140);
      const query = () => runBatchQuery({
        ...workspace, budget: shared, sessionId: 'limited',
        refreshFile: target => workspace.index.refreshFile(target),
      }, { steps: [
        { tool: 'read_symbol', args: { file: 'large.ts', symbol: 'large' } },
        { tool: 'read_symbol', args: { file: 'missing.ts', symbol: 'x' } },
      ] });
      const responses = await Promise.all([query(), query(), query()]);
      const costs = responses.map(countExactTokens);
      // Whole lines and intact cursors can leave a few tokens unused.
      expect(Math.max(...costs)).toBeLessThanOrEqual(100);
      expect(costs.reduce((sum, n) => sum + n, 0) + shared.available).toBe(140);
      expect(costs.reduce((sum, n) => sum + n, 0)).toBeGreaterThan(100);
      for (const response of responses) {
        if (response.includes('cursor=')) expect(response).toMatch(/cursor="\d+\.[a-f0-9]{64}\.[a-f0-9]{64}"/);
      }
      await sessions.close();
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('saves at least 20% of MCP calls for equivalent navigation results in batch profile', async () => {
    const tmp = mkdtempSync(join(tmpdir(), 'ctxplane-batch-mcp-'));
    try {
      writeFileSync(join(tmp, 'index.ts'), 'export function answer() { return 42; }\n', 'utf8');

      const fullInstance = createGatekeeperServer({ dbPath: ':memory:', rootDir: tmp, toolProfile: 'full' });
      expect(fullInstance).toBeDefined();
      await fullInstance.close();

      const transport = new StdioClientTransport({
        command: process.execPath,
        args: [join(ROOT, 'dist', 'src', 'cli.js'), '--root', tmp, '--db', ':memory:'],
        cwd: ROOT,
        env: { ...process.env, CONTEXTPLANE_TOOL_PROFILE: 'batch' },
      });
      const client = new Client({ name: 'batch-test', version: '1.0.0' });
      await client.connect(transport);
      try {
        const list = await client.listTools();
        const names = list.tools.map((t) => t.name);
        expect(names).toContain('batch_query');

        let calls = 0;
        const call = async (name: string, args: Record<string, unknown>) => {
          calls++;
          const res = await client.callTool({ name, arguments: args });
          expect(res.isError).toBeFalsy();
          if (!Array.isArray(res.content) || typeof res.content[0]?.text !== 'string') throw new Error('Expected text result');
          return res.content[0].text;
        };
        const steps = [
          { id: 'map', tool: 'repo_map', args: { limit: 5 } },
          { id: 'outline', tool: 'symbol_outline', args: { file: 'index.ts' } },
        ];
        const expected = [];
        for (const step of steps) expected.push(await call(step.tool, step.args));
        const baseline = calls;
        const text = await call('batch_query', { steps });
        for (const result of expected) expect(text).toContain(result);
        expect((calls - baseline) / baseline).toBeLessThanOrEqual(0.8);
        expect(text).toContain('## [outline] symbol_outline (ok)');
        expect(text).toContain('answer');
      } finally {
        await client.close();
      }
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });
});
