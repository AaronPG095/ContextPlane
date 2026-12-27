import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout } from 'node:timers/promises';
import { promisify } from 'node:util';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { expect, it } from 'vitest';
import { countExactTokens } from '../src/budget/token-counter.js';
import { runWorkingSet } from '../src/federation/live.js';
import { openDatabase } from '../src/store/db.js';
import { measureRetrievalTokens } from '../src/federation/working-sets.js';

it('coordinates scoped lookup, leases and reuse across live MCP and CLI processes', async () => {
  const dir = realpathSync.native(mkdtempSync(join(tmpdir(), 'live-federation-')));
  const app = join(dir, 'app');
  const lib = join(dir, 'lib');
  mkdirSync(app);
  mkdirSync(lib);
  const source = Array.from({ length: 60 }, (_, i) =>
    `export function validateField${i}(value: unknown) { return typeof value === 'string' && value.trim().length > ${i}; }`,
  ).join('\n');
  writeFileSync(join(app, 'shared.ts'), source);
  writeFileSync(join(lib, 'shared.ts'), 'export const value = 2;');
  const manifest = { repos: [{ id: 'app', root: app }, { id: 'lib', root: lib }] };
  const baseArgs = ['dist/src/cli.js', '--root', app, '--db', join(dir, 'workspace.db')];
  const client = new Client({ name: 'live-federation', version: '1' });
  const transport = new StdioClientTransport({
    command: process.execPath, args: [...baseArgs, '--tool-profile', 'batch'],
    env: {
      CONTEXTPLANE_ADAPTIVE_BENCHMARK_METRICS: JSON.stringify({
        weightedSessionTokenCostDropPct: 45, warmNavigationP95DropPct: 50, regressionCount: 0,
      }),
      CONTEXTPLANE_ADAPTIVE_OPT_OUT: 'false',
    },
  });
  const mcp = async (tool: string, input: Record<string, unknown>) => {
    const result = await client.callTool({ name: tool, arguments: { manifest, ...input } });
    const text = (result.content as Array<{ text: string }>)[0].text;
    if (result.isError) throw new Error(text);
    return text;
  };
  const cli = async (tool: string, input: Record<string, unknown>) => {
    const request = join(dir, 'request.json');
    writeFileSync(request, JSON.stringify({ manifest, ...input }));
    const { stdout } = await promisify(execFile)(process.execPath, [
      ...baseArgs, tool === 'federation_lookup' ? 'federation' : 'working-set', request,
    ]);
    return stdout;
  };
  try {
    await client.connect(transport);
    expect((await client.listTools()).tools.map(tool => tool.name)).toEqual(expect.arrayContaining(['federation_lookup', 'working_set']));
    for (const call of [mcp, cli]) {
      for (const [repoId, root] of [['app', app], ['lib', lib]]) {
        expect(JSON.parse(await call('federation_lookup', { lookup: { type: 'path', repoId, path: 'shared.ts' } })))
          .toEqual({ path: join(root, 'shared.ts') });
        expect(JSON.parse(await call('federation_lookup', { lookup: { type: 'evidence', evidenceId: `${repoId}::file::shared` } })))
          .toEqual({ repoId, kind: 'file', id: 'shared' });
      }
      for (const lookup of [
        { type: 'path', repoId: 'app', path: '../lib/shared.ts' },
        { type: 'path', repoId: 'unknown', path: 'shared.ts' },
        { type: 'evidence', evidenceId: 'app::file::' },
        { type: 'evidence', evidenceId: 'unknown::file::shared' },
      ]) await expect(call('federation_lookup', { lookup })).rejects.toThrow();
      await expect(call('working_set', { evidenceId: 'unknown::file::shared', action: { type: 'lease' } })).rejects.toThrow();
    }

    const evidenceId = 'app::file::shared';
    const set = (call: typeof mcp, action: Record<string, unknown>) => call('working_set', { evidenceId, action });
    const acquire = (agentId: string, ttlMs = 60_000) => ({ type: 'acquire', agentId, ttlMs });
    const handoff = (fromAgent: string, toAgent: string, ttlMs = 60_000) => ({ type: 'handoff', fromAgent, toAgent, ttlMs });
    const contentHash = createHash('sha256').update(source).digest('hex');
    const tokenCount = countExactTokens(source);
    const record = { type: 'record', agentId: 'agent-a', contentHash, tokenCount, summary: 'Shared validation', pointer: 'shared.ts' };
    const reuse = { type: 'reuse', contentHash };
    const responses = [await set(mcp, acquire('agent-a'))];
    await expect(set(cli, acquire('agent-b'))).rejects.toThrow(/Lease conflict/);
    await expect(set(mcp, acquire('agent-b'))).rejects.toThrow(/Lease conflict/);
    await expect(set(cli, { ...record, pointer: '../lib/shared.ts' })).rejects.toThrow();
    responses.push(await set(cli, record));
    await expect(set(mcp, handoff('agent-b', 'agent-c'))).rejects.toThrow(/Lease conflict/);
    const transfer = await set(cli, handoff('agent-a', 'agent-b'));
    expect(JSON.parse(transfer)).toMatchObject({ agentId: 'agent-b' });
    const sharedB = await set(mcp, reuse);
    expect(JSON.parse(sharedB)).toMatchObject({ ownerAgent: 'agent-a', contentHash, tokenCount });
    const transferC = await set(mcp, handoff('agent-b', 'agent-c'));
    const sharedC = await set(cli, reuse);
    expect(JSON.parse(sharedC)).toEqual(JSON.parse(sharedB));
    const costs = [
      { baselineTokens: tokenCount, coordinatedTokens: tokenCount + responses.reduce((n, text) => n + countExactTokens(text), 0) },
      { baselineTokens: tokenCount, coordinatedTokens: countExactTokens(transfer) + countExactTokens(sharedB) },
      { baselineTokens: tokenCount, coordinatedTokens: countExactTokens(transferC) + countExactTokens(sharedC) },
    ];
    const reduction = measureRetrievalTokens(costs);
    expect(reduction.reductionPercent).toBeGreaterThanOrEqual(40);
    expect(measureRetrievalTokens(costs.slice(1)).reductionPercent).toBeGreaterThanOrEqual(40);
    console.info('Live three-agent retrieval tokens', reduction);

    writeFileSync(join(app, 'shared.ts'), 'changed');
    const changedHash = createHash('sha256').update('changed').digest('hex');
    expect(JSON.parse(await set(mcp, { type: 'reuse', contentHash: changedHash }))).toBeNull();
    expect(JSON.parse(await set(cli, reuse))).toBeNull();
    expect(JSON.parse(await set(cli, acquire('agent-c', 50)))).toMatchObject({ agentId: 'agent-c' });
    await setTimeout(80);
    expect(JSON.parse(await set(mcp, acquire('agent-a')))).toMatchObject({ agentId: 'agent-a' });
    await expect(set(cli, handoff('agent-c', 'agent-b'))).rejects.toThrow(/Lease conflict/);
    expect(JSON.parse(await set(mcp, { type: 'release', agentId: 'agent-a' }))).toEqual({ released: true });
    expect(JSON.parse(await set(cli, acquire('agent-b')))).toMatchObject({ agentId: 'agent-b' });
    expect(JSON.parse(await set(mcp, { type: 'lease' }))).toMatchObject({ agentId: 'agent-b' });
  } finally {
    await client.close();
    rmSync(dir, { recursive: true, force: true });
  }
}, 60_000);

it('retires expired leases on unrelated requests while preserving metadata', () => {
  const db = openDatabase(':memory:');
  try {
    const manifest = { repos: [{ id: 'app', root: process.cwd() }] };
    const lookup = () => runWorkingSet(db, { manifest, evidenceId: 'app::file::other', action: { type: 'lease' } });
    lookup();
    db.exec(`
      INSERT INTO federation_working_sets VALUES
        ('expired', '{"lease":{"expiresAt":1}}'),
        ('validated', '{"lease":{"expiresAt":1},"metadata":{}}');
    `);
    lookup();
    expect(db.prepare('SELECT key FROM federation_working_sets').all()).toEqual([{ key: 'validated' }]);
  } finally {
    db.close();
  }
});
