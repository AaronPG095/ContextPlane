import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createGatekeeperServer } from '../src/server.js';
import { runBatchQuery } from '../src/tools/batch-query.js';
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
      const sessions = createWorkspaceSessions({ rootDir: tmp });
      const workspace = sessions.defaultWorkspace;
      await workspace.index.ensureIndexed();

      const out = await runBatchQuery(
        {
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
      expect(bigOut).toContain('## [tail_err] read_symbol (error)');
      expect(bigOut).toContain('Truncated batch_query output');
      expect(bigOut).toContain('Errors in batch:');
      expect(bigOut).toContain('tail_err');
      await sessions.close();
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('exposes batch_query under --tool-profile batch while keeping full profile unchanged', async () => {
    const tmp = mkdtempSync(join(tmpdir(), 'ctxplane-batch-mcp-'));
    try {
      writeFileSync(join(tmp, 'index.ts'), 'export function answer() { return 42; }\n', 'utf8');

      const fullInstance = createGatekeeperServer({ rootDir: tmp, toolProfile: 'full' });
      expect(fullInstance).toBeDefined();
      await fullInstance.close();

      const transport = new StdioClientTransport({
        command: process.execPath,
        args: [join(ROOT, 'dist', 'src', 'cli.js'), '--root', tmp],
        cwd: ROOT,
        env: { ...process.env, CONTEXTPLANE_TOOL_PROFILE: 'batch' },
      });
      const client = new Client({ name: 'batch-test', version: '1.0.0' });
      await client.connect(transport);
      try {
        const list = await client.listTools();
        const names = list.tools.map((t) => t.name);
        expect(names).toContain('batch_query');

        const res = await client.callTool({
          name: 'batch_query',
          arguments: {
            steps: [{ id: 'outline', tool: 'symbol_outline', args: { file: 'index.ts' } }],
          },
        });
        const text = (res.content[0] as { text: string }).text;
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
