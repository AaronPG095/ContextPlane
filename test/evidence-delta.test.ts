import { describe, expect, it } from 'vitest';
import {
  applyEvidenceDelta, computeEvidenceDelta, deliverWithDeltaFallback,
} from '../src/evidence/delta.js';
import { clearSessionManifest, getSessionManifest, recordEvidence } from '../src/evidence/manifest.js';

const first = { source: 'a.ts', revision: 1, startLine: 1, endLine: 3, text: 'one\r\ntwo\nthree' };
const next = { ...first, revision: 2, text: 'one\r\n🌱\nthree' };

describe('evidence deltas', () => {
  it('sends zero hunks for unchanged evidence', () => {
    deliverWithDeltaFallback('same', first, []);
    const result = deliverWithDeltaFallback('same', first, getSessionManifest('same'));
    if (result.kind !== 'delta') throw new Error('Expected delta');
    expect(result.delta.hunks).toEqual([]);
    expect(applyEvidenceDelta(first.text, result.delta)).toBe(first.text);
  });

  it('sends only the edited line across revisions', () => {
    const { receipt } = deliverWithDeltaFallback('edit', first, []);
    const result = deliverWithDeltaFallback('edit', next, [{ ...receipt }]);
    if (result.kind !== 'delta') throw new Error('Expected delta');
    expect(result.baseId).toBe(receipt.id);
    expect(result.delta.hunks).toEqual([{ start: 0, count: 1 }, '🌱\n', { start: 2, count: 1 }]);
    expect(applyEvidenceDelta(first.text, result.delta)).toBe(next.text);
    expect(() => applyEvidenceDelta('stale', result.delta)).toThrow(/base/);
    expect(() => applyEvidenceDelta(first.text, { ...result.delta, hunks: ['bad'] })).toThrow(/target/);
  });

  it.each([
    ['', ''], ['a', ''], ['', 'a\n'], ['a\ra\r', 'a\rb\ra\r'],
    ['a\nb\nc\nd\n', 'A\nb\nc\nD\n'], ['a\nb\nc', 'a\nc'], ['a\n', 'a'],
  ])('round-trips %j to %j', (before, after) => {
    expect(applyEvidenceDelta(before, computeEvidenceDelta(before, after))).toBe(after);
  });

  it('recovers exact text on missing, stale, forged or foreign receipts', () => {
    const initial = deliverWithDeltaFallback('owner', first, []);
    expect(initial).toMatchObject({ kind: 'full', text: first.text });
    const { receipt } = initial;
    const full = { kind: 'full', text: next.text };
    recordEvidence('foreign', first);
    expect(deliverWithDeltaFallback('foreign', next, [receipt])).toMatchObject(full);
    expect(deliverWithDeltaFallback('owner', next, [])).toMatchObject(full);
    expect(deliverWithDeltaFallback('owner', next, [{ ...receipt, revision: 9 }])).toMatchObject(full);
    expect(deliverWithDeltaFallback('owner', { ...next, revision: 1 }, [receipt])).toMatchObject(full);
    clearSessionManifest('owner');
    expect(deliverWithDeltaFallback('owner', next, [receipt])).toMatchObject(full);
  });
});
