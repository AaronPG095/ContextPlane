import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

describe('Replay fixtures for TokenHUD, ADW & Router (v3.9)', () => {
  function replayFixtures(): string {
    const fixtures = JSON.parse(readFileSync(resolve('benchmarks/replay-fixtures-v1.json'), 'utf8'));
    expect(fixtures.version).toBe('1.0.0');

    expect(fixtures.tokenhud.sessionId).toBeTruthy();
    expect(Array.isArray(fixtures.tokenhud.tools)).toBe(true);
    expect(fixtures.tokenhud.savedTokens).toBe(
      fixtures.tokenhud.totalRawTokens - fixtures.tokenhud.totalOutputTokens,
    );
    expect(fixtures.tokenhud.budgetPct).toBeGreaterThan(0);

    expect(fixtures.adw.plan).toMatch(/\.plan\.md$/);
    expect(fixtures.adw.filesChanged).toBeGreaterThan(0);
    expect(fixtures.adw.testsPassed).toBe(true);
    expect(['pass', 'warn', 'block']).toContain(fixtures.adw.verdict);

    expect(fixtures.router.task).toBeTruthy();
    expect(['default', 'local', 'non_sensitive']).toContain(fixtures.router.privacy);
    expect(fixtures.router.estimatedTokens).toBeGreaterThan(0);
    expect(fixtures.router.route).toBeTruthy();

    // The local contracts contain no volatile fields. Preserve all values and ordering.
    return JSON.stringify(fixtures);
  }

  it('validates tokenhud, adw, and router local contracts across 10 identical replays', () => {
    const baseline = replayFixtures();
    for (let run = 2; run <= 10; run++) {
      expect(replayFixtures(), `Replay ${run} differs from replay 1`).toBe(baseline);
    }
  });
});
