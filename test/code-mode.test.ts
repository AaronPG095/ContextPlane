import type { Tool } from '@modelcontextprotocol/sdk/types.js';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  executeSandboxedCode,
  isMutatingTool,
  searchCatalog,
} from '../src/proxy/code-mode.js';

const ROOT = resolve(process.cwd());

const sampleTools: Tool[] = [
  {
    name: 'notion-search',
    description: 'Search pages and databases in Notion.',
    inputSchema: {
      type: 'object',
      properties: { query: { type: 'string' } },
      required: ['query'],
    },
    annotations: { readOnlyHint: true },
  },
  {
    name: 'notion-fetch',
    description: 'Fetch a Notion page by ID.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string' } },
      required: ['id'],
    },
  },
  {
    name: 'notion-delete-pages',
    description: 'Delete pages in Notion.',
    inputSchema: {
      type: 'object',
      properties: { ids: { type: 'array', items: { type: 'string' } } },
      required: ['ids'],
    },
  },
];

describe('Code Mode unit tests', () => {
  it('detects mutating vs read-only tools', () => {
    expect(isMutatingTool(sampleTools[0]!)).toBe(false);
    expect(isMutatingTool(sampleTools[1]!)).toBe(false);
    expect(isMutatingTool(sampleTools[2]!)).toBe(true);
    expect(isMutatingTool({ name: 'create_issue', inputSchema: { type: 'object' } })).toBe(true);
    expect(isMutatingTool({ name: 'list_items', inputSchema: { type: 'object' } })).toBe(false);
  });

  it('searches catalog and returns compact TypeScript signatures', () => {
    const out = searchCatalog(sampleTools, 'fetch', 5);
    expect(out).toContain('Matched 1 of 3 upstream tool(s)');
    expect(out).toContain('mcp.notion_fetch(args: { id: string }): Promise<unknown>;');
    expect(out).toContain('// [read-only]');
  });

  it('executes multi-step async JS in isolated QuickJS-WASM and enforces read-only policy', async () => {
    const calls: Array<{ name: string; args: Record<string, unknown> }> = [];
    const res = await executeSandboxedCode({
      tools: sampleTools,
      allowWrites: false,
      code: `
        const hits = await mcp.notion_search({ query: "roadmap" });
        const page = await mcp.call("notion-fetch", { id: hits.id });
        console.log("fetched", page.title);
        return {
          title: page.title,
          hasProcess: typeof process !== "undefined",
          hasFetch: typeof fetch !== "undefined",
        };
      `,
      callUpstream: async (name, args) => {
        calls.push({ name, args });
        if (name === 'notion-search') return { id: 'pg-1' };
        if (name === 'notion-fetch') return { title: 'Roadmap 2026' };
        return {};
      },
    });

    expect(calls).toEqual([
      { name: 'notion-search', args: { query: 'roadmap' } },
      { name: 'notion-fetch', args: { id: 'pg-1' } },
    ]);
    expect(res.toolCalls).toBe(2);
    expect(res.logs).toEqual(['fetched Roadmap 2026']);
    expect(res.value).toEqual({
      title: 'Roadmap 2026',
      hasProcess: false,
      hasFetch: false,
    });

    await expect(
      executeSandboxedCode({
        tools: sampleTools,
        allowWrites: false,
        code: `return await mcp.call("notion-delete-pages", { ids: ["pg-1"] });`,
        callUpstream: async () => ({}),
      }),
    ).rejects.toThrow(/Policy blocked mutating tool/);

    const writeRes = await executeSandboxedCode({
      tools: sampleTools,
      allowWrites: true,
      code: `return await mcp.call("notion-delete-pages", { ids: ["pg-1"] });`,
      callUpstream: async () => ({ deleted: true }),
    });
    expect(writeRes.value).toEqual({ deleted: true });
  });

  it('terminates infinite loops within timeout_ms', async () => {
    await expect(
      executeSandboxedCode({
        tools: sampleTools,
        allowWrites: false,
        timeoutMs: 150,
        code: `while (true) {}`,
        callUpstream: async () => ({}),
      }),
    ).rejects.toThrow(/timed out|interrupted/i);
  });
});

describe('contextplane proxy --code-mode e2e', () => {
  it('collapses 20 upstream tools to 3 and batches calls via execute_code', async () => {
    const tmp = mkdtempSync(join(tmpdir(), 'ctxplane-cm-'));
    try {
      const upstreamScript = join(tmp, 'mock-upstream.mjs');
      writeFileSync(
        upstreamScript,
        `
        import { createInterface } from 'node:readline';
        const tools = Array.from({ length: 20 }, (_, i) => ({
          name: i === 0 ? 'get_item' : 'tool_' + i,
          description: 'Mock tool ' + i,
          inputSchema: { type: 'object', properties: { id: { type: 'string' } } },
        }));
        const rl = createInterface({ input: process.stdin });
        rl.on('line', (line) => {
          if (!line.trim()) return;
          const msg = JSON.parse(line);
          if (msg.method === 'initialize') {
            process.stdout.write(JSON.stringify({
              jsonrpc: '2.0', id: msg.id,
              result: { protocolVersion: '2024-11-05', capabilities: { tools: {} }, serverInfo: { name: 'mock', version: '1.0.0' } },
            }) + '\\n');
          } else if (msg.method === 'tools/list') {
            process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: msg.id, result: { tools } }) + '\\n');
          } else if (msg.method === 'tools/call') {
            process.stdout.write(JSON.stringify({
              jsonrpc: '2.0', id: msg.id,
              result: { content: [{ type: 'text', text: JSON.stringify({ ok: true, id: msg.params?.arguments?.id }) }] },
            }) + '\\n');
          }
        });
        `,
        'utf8',
      );

      const transport = new StdioClientTransport({
        command: process.execPath,
        args: [join(ROOT, 'dist', 'src', 'cli.js'), '--root', tmp, 'proxy', '--code-mode', '--', process.execPath, upstreamScript],
        cwd: ROOT,
      });
      const client = new Client({ name: 'test-client', version: '1.0.0' });
      await client.connect(transport);

      try {
        const list = await client.listTools();
        expect(list.tools.map((t) => t.name)).toEqual(['search_tools', 'execute_code', 'fetch_chunk']);

        const searchRes = await client.callTool({ name: 'search_tools', arguments: { query: 'get_item' } });
        const searchText = (searchRes.content[0] as { text: string }).text;
        expect(searchText).toContain('mcp.get_item');

        const execRes = await client.callTool({
          name: 'execute_code',
          arguments: {
            code: `
              const a = await mcp.get_item({ id: "A" });
              const b = await mcp.get_item({ id: "B" });
              return [a.id, b.id];
            `,
          },
        });
        const execText = (execRes.content[0] as { text: string }).text;
        expect(JSON.parse(execText)).toEqual(['A', 'B']);
      } finally {
        await client.close();
      }
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });
});
