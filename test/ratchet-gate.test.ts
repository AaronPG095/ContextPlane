import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';

function runGate(...args: string[]) {
  const result = spawnSync(process.execPath, ['--no-warnings', 'benchmarks/ratchet-gate.mjs', ...args], {
    env: { ...process.env, CONTEXTPLANE_RETRIEVAL_POLICY: 'lexical_tight', CONTEXTPLANE_SEMANTIC: '1' },
    encoding: 'utf8',
    timeout: 90_000,
  });
  if (result.error) throw result.error;
  return result;
}

it('meets the v5.0 baseline on the current checkout', () => {
  const { status, stdout, stderr } = runGate();
  expect(status, stdout + stderr).toBe(0);
  expect(stdout).toContain('PASS tools/list tokens');
}, 100_000);

it('exits nonzero and reports search, replay and schema regressions', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ratchet-'));
  try {
    const path = join(dir, 'strict.json');
    writeFileSync(path, JSON.stringify({ minTuningPassed: 4, minHeldOutPassed: 4, maxToolsListTokens: 1 }));
    const { status, stdout, stderr } = runGate(path);
    expect(status, stdout + stderr).toBe(1);
    expect(stdout).toContain('FAIL lexical tuning');
    expect(stdout).toContain('FAIL hybrid held-out');
    expect(stdout).toContain('FAIL graph_deep held-out');
    expect(stdout).toContain('FAIL tools/list tokens');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}, 100_000);
