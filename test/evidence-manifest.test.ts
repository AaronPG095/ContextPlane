import { describe, expect, it } from 'vitest';
import {
  clearSessionManifest, detectOverlap, getSessionManifest, recordEvidence,
} from '../src/evidence/manifest.js';

const range = { source: 'src/a.ts', revision: 'r1', startLine: 3, endLine: 7 };

describe('evidence manifests', () => {
  it('assigns stable IDs across path spellings, field order and sessions', () => {
    const first = recordEvidence('a', range);
    const equivalent = { endLine: 7, startLine: 3, revision: 'r1', source: './src\\a.ts' };
    expect(recordEvidence('a', equivalent)).toEqual(first);
    expect(getSessionManifest('a')).toEqual([first]);
    expect(getSessionManifest('b')).toEqual([]);
    expect(recordEvidence('b', equivalent).id).toBe(first.id);
    clearSessionManifest('a');
    expect(getSessionManifest('a')).toEqual([]);
    expect(getSessionManifest('b')).toEqual([first]);
  });

  it('includes source, revision and both endpoints in the identity', () => {
    const changes = [{}, { source: 'src/b.ts' }, { revision: 'r2' }, { startLine: 4 }, { endLine: 8 }];
    const ids = changes.map(change => recordEvidence('ids', { ...range, ...change }).id);
    expect(new Set(ids).size).toBe(changes.length);
  });

  it('protects stored receipts from caller mutations', () => {
    const input = { ...range };
    const receipt = recordEvidence('snapshot', input);
    input.startLine = 1;
    const snapshot = getSessionManifest('snapshot');
    expect(Reflect.set(receipt, 'endLine', 100)).toBe(false);
    snapshot.pop();
    expect(getSessionManifest('snapshot')).toMatchObject([range]);
  });

  it('returns all inclusive intersections without recording the candidate', () => {
    const first = recordEvidence('lines', range);
    const last = recordEvidence('lines', { ...range, startLine: 10, endLine: 12 });
    const matches = (startLine: number, endLine: number) =>
      detectOverlap('lines', { ...range, startLine, endLine });
    expect(matches(7, 10)).toEqual([first, last]);
    expect(matches(8, 9)).toEqual([]);
    expect(matches(4, 4)).toEqual([first]);
    expect(matches(1, 15)).toEqual([first, last]);
    expect(getSessionManifest('lines')).toEqual([first, last]);
  });

  it('requires matching session, source and revision', () => {
    const receipt = recordEvidence('scope', range);
    expect(detectOverlap('other', range)).toEqual([]);
    expect(detectOverlap('scope', { ...range, source: 'src/b.ts' })).toEqual([]);
    expect(detectOverlap('scope', { ...range, revision: 'r2' })).toEqual([]);
    expect(detectOverlap('scope', { ...range, source: './src/a.ts' })).toEqual([receipt]);
  });

  it('rejects invalid ranges before storing or comparing evidence', () => {
    expect(() => recordEvidence('invalid', { ...range, startLine: 0 })).toThrow(RangeError);
    expect(() => detectOverlap('invalid', { ...range, endLine: 2 })).toThrow(RangeError);
    expect(getSessionManifest('invalid')).toEqual([]);
  });
});
