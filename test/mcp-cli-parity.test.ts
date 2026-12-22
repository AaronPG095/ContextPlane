import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { expect, it } from 'vitest';
import { createGatekeeperServer } from '../src/server.js';
import { RESPONSE_CHAR_BUDGET } from '../src/tools/response-budget.js';

const cliPath = resolve('src/cli.ts');
const artifactPattern = /^(?:artifact_id=|\[)(art_[0-9a-f]{8})/;
const footer = /\n\.\.\. \(continue fetch_chunk with cursor="((?:0|1)\.\d+\.\d+)\.([\w-]{43})"\)$/;

function normalize(text: string, artifactId: string): string {
  // Only response metadata is volatile. Keep literal evidence and cursor positions.
  return text.replace(artifactPattern, match => match.replace(artifactId, '<artifact>'))
    .replace(footer, '\n... (continue fetch_chunk with cursor="$1.<key>")');
}

const fixtures = [
  { name: 'multi-line output', lines: ['first line', '  second line', 'third line'], exit: 0 },
  { name: 'repeated paths', lines: ['src/shared.ts:1: alpha', 'src/shared.ts:2: beta', 'src/shared.ts:1: alpha'], exit: 0 },
  { name: 'non-zero exit', lines: ['error: fixture failed', 'fatal: src/shared.ts:7'], exit: 7 },
  { name: 'oversized output', lines: Array.from({ length: 28 }, (_, i) =>
    `row ${i + 1} ${'x'.repeat(i === 10 ? 13_000 : 900)}`), exit: 0 },
];

it.each(fixtures)('preserves MCP and CLI semantics for $name', async ({ lines, exit }) => {
  const root = mkdtempSync(join(tmpdir(), 'cgk-parity-'));
  const cliDb = join(root, 'cli.db');
  const instance = createGatekeeperServer({ rootDir: root, dbPath: join(root, 'mcp.db') });
  const client = new Client({ name: 'parity-test', version: '1' });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  const cli = (...args: string[]) => {
    const result = spawnSync(process.execPath, [
      '--no-warnings', '--import', 'tsx', cliPath, '--root', root, '--db', cliDb, ...args,
    ], { encoding: 'utf8', timeout: 15_000 });
    expect(result.error).toBeUndefined();
    expect(result.signal).toBeNull();
    return result;
  };
  const mcp = async (name: string, args: Record<string, unknown>, error = false) => {
    const result = await client.callTool({ name, arguments: args });
    expect(Boolean(result.isError)).toBe(error);
    expect(result.content).toEqual([{ type: 'text', text: expect.any(String) }]);
    return (result.content as Array<{ text: string }>)[0].text;
  };

  try {
    writeFileSync(join(root, 'emit.cjs'),
      `process.${exit ? 'stderr' : 'stdout'}.write(${JSON.stringify(lines.join('\n'))}); process.exitCode = ${exit};`);
    await instance.server.connect(serverTransport);
    await client.connect(clientTransport);
    const command = 'node emit.cjs' + (exit && process.platform === 'win32' ? '; exit $LASTEXITCODE' : '');
    const mcpRun = await mcp('run_compact', { command }, exit !== 0);
    const cliRun = cli('run', command);
    expect(cliRun.status).toBe(exit);
    expect(cliRun.stderr).toBe('');
    expect(cliRun.stdout.endsWith('\n')).toBe(true);
    const mcpId = artifactPattern.exec(mcpRun)?.[1];
    const cliId = artifactPattern.exec(cliRun.stdout)?.[1];
    expect(mcpId).toBeDefined();
    expect(cliId).toBeDefined();
    expect(mcpRun).toContain(`exit=${exit} rule=generic lines=${lines.length}->`);
    expect(normalize(cliRun.stdout.slice(0, -1), cliId!)).toBe(normalize(mcpRun, mcpId!));
    if (exit) {
      for (const line of lines) expect(mcpRun).toContain(line);
    } else if (lines.length <= 3) {
      expect(mcpRun.slice(mcpRun.indexOf('\n') + 1)).toBe(lines.join('\n'));
    }

    // Follow each surface's own opaque cursor and compare every page, including its position.
    let mcpCursor: string | undefined;
    let cliCursor: string | undefined;
    let evidence = '';
    let pages = 0;
    do {
      const range = `1-${lines.length}`;
      const mcpPage = await mcp('fetch_chunk', { artifact_id: mcpId, line_range: range, cursor: mcpCursor });
      const cliPage = cli('fetch', cliId!, '--range', range, ...(cliCursor ? ['--cursor', cliCursor] : []));
      expect(cliPage.status).toBe(0);
      expect(cliPage.stderr).toBe('');
      expect(cliPage.stdout.endsWith('\n')).toBe(true);
      expect(cliPage.stdout.length).toBeLessThanOrEqual(RESPONSE_CHAR_BUDGET);
      expect(mcpPage.length).toBeLessThanOrEqual(RESPONSE_CHAR_BUDGET);
      const cliText = cliPage.stdout.slice(0, -1);
      expect(normalize(cliText, cliId!)).toBe(normalize(mcpPage, mcpId!));
      const body = mcpPage.slice(mcpPage.indexOf('\n') + 1);
      evidence += body.replace(footer, '');
      const next = footer.exec(mcpPage);
      const cliNext = footer.exec(cliText);
      mcpCursor = next ? `${next[1]}.${next[2]}` : undefined;
      cliCursor = cliNext ? `${cliNext[1]}.${cliNext[2]}` : undefined;
      expect(++pages).toBeLessThan(20);
    } while (mcpCursor);
    expect(evidence).toBe(lines.map((line, i) => ` L${i + 1}: ${line}`).join('\n'));
    expect(pages > 1).toBe(lines.some(line => line.length > RESPONSE_CHAR_BUDGET));

    const missing = 'art_00000000';
    const mcpError = await mcp('fetch_chunk', { artifact_id: missing }, true);
    const cliError = cli('fetch', missing);
    expect(cliError.status).toBe(1);
    expect(cliError.stdout).toBe('');
    expect(cliError.stderr).toBe(mcpError + '\n');
    expect(mcpError).toBe(`Artifact not found (expired or evicted): ${missing}`);
  } finally {
    await client.close();
    await instance.close();
    rmSync(root, { recursive: true, force: true });
  }
}, 60_000);
