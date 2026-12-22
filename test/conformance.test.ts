import { execFile } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { encode } from 'gpt-tokenizer/encoding/o200k_base';
import { beforeAll, expect, it } from 'vitest';
import { startHttpServer } from '../src/http/server.js';
import { createGatekeeperServer } from '../src/server.js';
import type { SymbolImpact } from '../src/store/symbols.js';

const cli = ['--import', 'tsx', 'src/cli.ts'];
const stdio = new Client({ name: 'conformance-stdio', version: '1' });
const http = new Client({ name: 'conformance-http', version: '1' });
const file = 'math.ts';
const symbol = 'doubleValue';
let rootDir: string;

beforeAll(async () => {
  rootDir = mkdtempSync(join(tmpdir(), 'contextplane-conformance-'));
  writeFileSync(join(rootDir, file), [
    'export function doubleValue(n: number) { return n * 2; }',
    'export function compute() { return doubleValue(21); }',
  ].join('\n'));
  const server = await startHttpServer({ rootDir, dbPath: ':memory:', port: 0, token: 'fixture' });
  const cleanup = async () => {
    await Promise.allSettled([stdio.close(), http.close()]);
    await server.close();
    rmSync(rootDir, { recursive: true, force: true });
  };
  try {
    await stdio.connect(new StdioClientTransport({
      command: process.execPath,
      args: [...cli, '--root', rootDir, '--db', ':memory:'],
    }));
    await http.connect(new StreamableHTTPClientTransport(new URL(server.url), {
      requestInit: { headers: { authorization: 'Bearer fixture' } },
    }));
    return cleanup;
  } catch (error) {
    await cleanup();
    throw error;
  }
}, 30_000);

type Catalog = Awaited<ReturnType<Client['listTools']>>;
const catalogTokens = (list: Catalog) => encode(JSON.stringify(list)).length;
const fullBudget = 700;

function expectedCompact(full: Catalog) {
  const projected = structuredClone(full);
  projected.tools = projected.tools.filter(tool => !['edit_symbol', 'edit_symbols'].includes(tool.name));
  const map = projected.tools.find(tool => tool.name === 'repo_map')!;
  expect(map.inputSchema.properties?.focus_files).toEqual({ type: 'array', items: { type: 'string' } });
  delete map.inputSchema.properties?.focus_files;
  for (const tool of projected.tools) {
    delete tool.description;
    for (const property of Object.values(tool.inputSchema.properties ?? {})) {
      if (property && typeof property === 'object' && 'minimum' in property) delete property.minimum;
    }
  }
  return projected;
}

it('advertises byte-identical full catalogs within 700 o200k_base tokens', async () => {
  const list = await stdio.listTools();
  expect(JSON.stringify(await http.listTools())).toBe(JSON.stringify(list));
  expect(Object.fromEntries(list.tools.map(tool => [tool.name, tool.inputSchema.required ?? []]))).toEqual({
    run_compact: ['command'], fetch_chunk: ['artifact_id'], repo_map: [],
    symbol_outline: ['file'], read_symbol: ['file'], find_references: ['symbol'],
    edit_symbol: ['file', 'symbol', 'expected_hash', 'replacement'], edit_symbols: ['edits'],
  });
  expect(catalogTokens(list)).toBeLessThanOrEqual(fullBudget);
});

it('shrinks tools/list progressively and rejects hidden tools in each session', async () => {
  const navigation = ['repo_map', 'symbol_outline', 'read_symbol'];
  const compact = ['run_compact', 'fetch_chunk', ...navigation, 'find_references'];
  const expected = {
    full: ['run_compact', 'fetch_chunk', ...navigation, 'edit_symbol', 'edit_symbols', 'find_references'],
    compact,
    minimal: navigation,
  };
  let ceiling = fullBudget + 1;
  const fullCatalogs = new Map<boolean, Catalog>();
  for (const toolProfile of ['full', 'compact', 'minimal'] as const) {
    const instance = createGatekeeperServer({ rootDir, dbPath: ':memory:', toolProfile });
    try {
      for (const readOnly of [false, true]) {
        const client = new Client({ name: 'profiles', version: '1' });
        const [left, right] = InMemoryTransport.createLinkedPair();
        await (readOnly ? instance.createSession(true) : instance.server).connect(right);
        await client.connect(left);
        const list = await client.listTools();
        if (toolProfile === 'full') fullCatalogs.set(readOnly, list);
        if (toolProfile === 'compact') expect(list).toEqual(expectedCompact(fullCatalogs.get(readOnly)!));
        const names = expected[toolProfile].filter(name =>
          !readOnly || !['run_compact', 'edit_symbol', 'edit_symbols'].includes(name));
        expect(list.tools.map(tool => tool.name)).toEqual(names);
        if (toolProfile === 'compact') expect(catalogTokens(list)).toBeLessThanOrEqual(450);
        for (const name of [...expected.full, 'federation_lookup', 'working_set'].filter(name => !names.includes(name))) {
          const result = await client.callTool({ name, arguments: {} });
          expect(result.isError).toBe(true);
          expect(JSON.stringify(result.content)).toContain('Tool ' + name + ' not found');
        }
        if (!readOnly) {
          if (toolProfile === 'full') expect(list).toEqual(await stdio.listTools());
          const tokens = catalogTokens(list);
          console.info(toolProfile, tokens);
          expect(tokens).toBeLessThan(ceiling);
          ceiling = tokens;
        }
        const read = await client.callTool({ name: 'read_symbol', arguments: { file, symbol } });
        expect(JSON.stringify(read.content)).toContain('return n * 2;');
        expect(JSON.stringify(await client.listTools())).toBe(JSON.stringify(list));
      }
    } finally {
      await instance.close();
    }
  }
}, 30_000);

async function compareTool(name: string, args: Record<string, unknown>) {
  const results = await Promise.all([stdio, http].map(client =>
    client.callTool({ name, arguments: args })));
  for (const result of results) expect(result.isError).toBeFalsy();
  expect(results[1].content).toEqual(results[0].content);
  return (results[0].content as Array<{ text: string }>).map(part => part.text).join('\n');
}

it('maps, outlines and reads the same declaration over both transports', async () => {
  expect(await compareTool('repo_map', {})).toContain(file);
  expect(await compareTool('symbol_outline', { file })).toContain(symbol);
  expect(await compareTool('read_symbol', { file, symbol })).toContain('return n * 2;');
});

it('locates the direct caller reported by CLI impact on both transports', async () => {
  const { stdout } = await promisify(execFile)(process.execPath, [
    ...cli, '--root', rootDir, '--db', ':memory:', 'impact', file, symbol,
  ]);
  const { callers }: SymbolImpact = JSON.parse(stdout);
  expect(callers).toEqual([{ rel_path: file, qualified_name: 'compute', start_line: 2, depth: 1 }]);
  const refs = await compareTool('find_references', { symbol });
  expect(refs).toContain(`${callers[0].rel_path}:L${callers[0].start_line}`);
}, 20_000);
