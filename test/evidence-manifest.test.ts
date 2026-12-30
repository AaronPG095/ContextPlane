import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, sep } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { onTestFinished } from 'vitest';
import { UnifiedContextEngine, applyEvidenceDelta } from '../src/engine/context-engine.js';
import { ReceiptStore } from '../src/store/receipt-store.js';
import { describe, expect, it } from 'vitest';
import {
  SESSION_HISTORY_LIMIT, clearSessionManifest, detectOverlap, getSessionManifest, recordEvidence,
} from '../src/evidence/manifest.js';

const range = { source: 'src/a.ts', revision: 'r1', startLine: 3, endLine: 7 };

describe('evidence manifests', () => {
  it('assigns stable IDs across path spellings, field order and sessions', () => {
    const first = recordEvidence('a', range);
    const equivalent = { endLine: 7, startLine: 3, revision: 'r1', source: `./src${sep}a.ts` };
    expect(recordEvidence('a', equivalent)).toEqual(first);
    expect(getSessionManifest('a')).toEqual([first]);
    expect(getSessionManifest('b')).toEqual([]);
    expect(recordEvidence('b', equivalent).id).toBe(first.id);
    if (sep === '/') {
      const literal = recordEvidence('a', { ...range, source: './src\\a.ts' });
      expect(literal.source).toBe('src\\a.ts');
      expect(literal.id).not.toBe(first.id);
    }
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

describe('persistent continuity', () => {
  const item = {
    ...range, id: 'value', kind: 'definition' as const, policyName: 'lexical_tight' as const,
    text: Array.from({ length: 5 }, (_, i) => '// ' + String(i).repeat(256)).join('\n'),
  };

  function restart(limit = 8) {
    const dir = mkdtempSync(join(tmpdir(), 'receipts-'));
    onTestFinished(() => rmSync(dir, { recursive: true, force: true }));
    const path = join(dir, 'workspace.sqlite');
    return (run: (engine: UnifiedContextEngine) => void) => {
      const db = new DatabaseSync(path);
      try {
        run(UnifiedContextEngine.create({ enabled: true, receipts: new ReceiptStore(db, limit) })!);
      } finally {
        db.close();
      }
    };
  }

  function send(engine: UnifiedContextEngine, id = item.id, agent = 'a', text = item.text) {
    return engine.assemble(agent, 'lookup', [{ ...item, id, text }], 4096).selected[0].delivery;
  }

  it('reconstructs evidence after reopening SQLite with at least 40% fewer wire bytes', () => {
    const open = restart();
    const bytes = (value: unknown) => Buffer.byteLength(JSON.stringify(value));
    let fullBytes = 0;
    open(engine => {
      const first = send(engine);
      expect(first.kind).toBe('full');
      fullBytes = bytes(first);
    });
    open(engine => {
      const repeat = send(engine);
      if (repeat.kind !== 'delta') throw new Error('Expected persistent delta');
      expect(applyEvidenceDelta(item.text, repeat.delta)).toBe(item.text);
      expect(bytes(repeat)).toBeLessThanOrEqual(fullBytes * 0.6);
      expect(send(engine, item.id, 'b').kind).toBe('full');
    });
    open(engine => expect(send(engine, item.id, 'a', 'changed').kind).toBe('full'));
  });

  it('prunes the least recently delivered receipt across agents', () => {
    const open = restart(2);
    open(engine => {
      send(engine, 'one');
      send(engine, 'two');
      send(engine, 'one');
      send(engine, 'three', 'b');
    });
    open(engine => {
      expect(send(engine, 'one').kind).toBe('delta');
      expect(send(engine, 'three', 'b').kind).toBe('delta');
      expect(send(engine, 'two').kind).toBe('full');
    });
  });

  it('honors reset and file invalidation even before loading a session', () => {
    const open = restart();
    open(engine => send(engine));
    open(engine => engine.resetSession('a'));
    open(engine => expect(send(engine).kind).toBe('full'));
    open(engine => engine.invalidate(item.source));
    open(engine => expect(send(engine).kind).toBe('full'));
  });
});

it('retains only recent receipts and refreshes reused entries', () => {
  const session = 'bounded-history';
  const first = recordEvidence(session, range);
  for (let revision = 1; revision < SESSION_HISTORY_LIMIT; revision++) {
    recordEvidence(session, { ...range, revision });
  }
  recordEvidence(session, range);
  recordEvidence(session, { ...range, revision: SESSION_HISTORY_LIMIT });
  const retained = getSessionManifest(session);
  expect(retained).toHaveLength(SESSION_HISTORY_LIMIT);
  expect(retained).toContain(first);
  expect(retained.some(receipt => receipt.revision === 1)).toBe(false);
  clearSessionManifest(session);
});
