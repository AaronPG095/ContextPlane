import { execFile } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { encode } from 'gpt-tokenizer/encoding/o200k_base';
import { beforeAll, expect, it } from 'vitest';
import { startHttpServer } from '../src/http/server.js';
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

it('advertises identical tools under 900 o200k_base tokens', async () => {
  const list = await stdio.listTools();
  expect(await http.listTools()).toEqual(list);
  expect(list.tools.map(tool => tool.name)).toEqual(expect.arrayContaining([
    'repo_map', 'symbol_outline', 'read_symbol', 'find_references',
  ]));
  expect(encode(JSON.stringify(list)).length).toBeLessThan(900);
});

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
