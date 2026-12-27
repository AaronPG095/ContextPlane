import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { pathToFileURL } from 'node:url';
import { countExactTokens } from '../src/budget/token-counter.ts';
import { UnifiedContextEngine } from '../src/engine/context-engine.ts';
import { applyEvidenceDelta } from '../src/evidence/delta.ts';
import { ReceiptStore } from '../src/store/receipt-store.ts';

// Exercise real limits and their surrounding implementation without editing the checkout.
const fixtures = [
  ['compress/rules/search', 'MAX_PER_FILE', '10'],
  ['compress/rules/git', 'MAX_INLINE_HUNK_LINES', '40'],
  ['compress/rules/json', 'MAX_SHAPE_DEPTH', '16'],
  ['compress/capture', 'SPILL_LINES', '4096'],
  ['tools/symbol-outline', 'DEFAULT_LIMIT', '100'],
  ['tools/fetch-chunk', 'DEFAULT_MAX_RANGE_LINES', '160'],
  ['ast/pagerank', 'MAX_ITERATIONS', '200'],
  ['ast/lsp-enrichment', 'MAX_REQUESTS', '512'],
];
const patterns = {
  cold: ['full', 'full', 'full'],
  warm: ['full', 'delta', 'delta'],
  reopened: ['full', 'delta', 'delta'],
  edit: ['full', 'delta', 'delta'],
  'multi-agent': ['full', 'full', 'delta'],
  'same-range': ['full', 'full', 'delta'],
};
const cost = value => countExactTokens(JSON.stringify(value));

export function passesSessionRatchet(results) {
  const expected = new Set(fixtures.flatMap(([, id]) => Object.keys(patterns).map(mode => mode + '/' + id)));
  return results.length >= 40 && results.every(({ mode, id, turns }) => {
    if (!expected.delete(mode + '/' + id) || turns.length !== patterns[mode].length) return false;
    return patterns[mode].every((kind, i) => {
      const turn = turns[i];
      if (!turn || !turn.success || turn.kind !== kind) return false;
      const { tokens, baselineTokens } = turn;
      return Number.isSafeInteger(tokens) && tokens > 0 && Number.isSafeInteger(baselineTokens)
        && (kind === 'full' ? tokens === baselineTokens : tokens <= Math.min(250, baselineTokens * 0.6));
    });
  }) && expected.size === 0;
}

function replay(mode, candidate, edited, dbPath) {
  const db = mode === 'reopened' ? new DatabaseSync(dbPath) : undefined;
  const create = () => UnifiedContextEngine.create({ receipts: db && new ReceiptStore(db) });
  let engine = create();
  const firstEngine = engine;
  const snapshots = new Map();
  const turns = [];
  try {
    for (const [i, task] of ['lookup', 'edit', 'impact-analysis'].entries()) {
      const agent = mode === 'multi-agent' && i === 1 ? 'reviewer' : 'author';
      if (i && mode === 'cold') {
        engine.resetSession(agent);
        snapshots.clear();
      }
      if (i === 1 && db) {
        db.close();
        db.open();
        engine = create();
      }
      let item = mode === 'edit' && i ? { ...candidate, revision: 2, text: edited } : candidate;
      if (mode === 'same-range' && i === 1) {
        item = { ...candidate, id: candidate.id + '-other', text: edited };
      }
      const packet = engine.assemble(agent, task, [item], 4096);
      const selected = packet.selected[0];
      if (!selected) throw new Error('Missing evidence for ' + mode + '/' + item.id);
      const { delivery } = selected;
      const { kind, receipt } = delivery;
      const key = JSON.stringify([agent, item.id]);
      const previous = snapshots.get(key);
      const text = kind === 'full' ? delivery.text
        : previous && previous.id === delivery.baseId && applyEvidenceDelta(previous.text, delivery.delta);
      const success = selected.id === item.id && receipt.source === item.source
        && receipt.revision === item.revision && receipt.startLine === item.startLine
        && receipt.endLine === item.endLine && text === item.text;
      snapshots.set(key, { id: receipt.id, text });
      turns.push({ agent, task, kind, success, tokens: cost(delivery),
        baselineTokens: cost({ kind: 'full', receipt, text: item.text }) });
    }
    return { mode, id: candidate.id, turns };
  } finally {
    engine.resetSession('author');
    engine.resetSession('reviewer');
    if (engine !== firstEngine) firstEngine.resetSession('author');
    db?.close();
  }
}

export function evaluateSessions() {
  const dir = mkdtempSync(join(tmpdir(), 'session-eval-'));
  try {
    const results = fixtures.flatMap(([file, id, replacement]) => {
      const source = 'src/' + file + '.ts';
      const lines = readFileSync(new URL('../' + source, import.meta.url), 'utf8').split(/\r?\n/).slice(0, 60);
      const text = lines.join('\n');
      const edited = text.replace(new RegExp('const ' + id + ' = [\\d_]+;'), 'const ' + id + ' = ' + replacement + ';');
      if (edited === text) throw new Error('Update edit fixture for ' + id);
      const candidate = { source, id, revision: 1, startLine: 1, endLine: lines.length,
        text, policyName: 'lexical_tight', kind: 'implementation' };
      return Object.keys(patterns).map(mode => replay(mode, candidate, edited, join(dir, id + '.db')));
    });
    const turns = results.flatMap(result => result.turns);
    return { encoding: 'o200k_base', passed: passesSessionRatchet(results),
      totalTokens: turns.reduce((sum, t) => sum + t.tokens, 0),
      baselineTokens: turns.reduce((sum, t) => sum + t.baselineTokens, 0), results };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const report = evaluateSessions();
  console.log(JSON.stringify(report));
  if (!report.passed) process.exitCode = 1;
}
