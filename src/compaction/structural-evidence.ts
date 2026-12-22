import { countExactTokens } from '../budget/token-counter.js';

const HEADER = '[structural evidence: references = JSON strings]\n';
const REFERENCE = /@[pds]\d+;/g;
const COLLISION = /@[pds]\d+/;

// Match complete frames before diagnostics, then paths in the remaining text.
const PATTERNS = [
  ['s', /(?<=^[ \t]*(?:[-+][ \t]+)?(?:\*?L\d+(?: \[\w+\])?:[ \t]*)?)(?:at[ \t]+[^\r\n]+|File[ \t]+"[^"\r\n]+",[ \t]+line[ \t]+\d+[^\r\n]*)/gm],
  ['d', /\b(?:(?:(?:error|warning|fatal)(?:[ \t]+[A-Z]+\d+)?|(?:[A-Z][A-Za-z]*Error|Exception|Error)|[A-Z]{1,6}\d{3,5}|[\w@-]+\/[\w-]+)[ \t]*:[ \t]+[^\r\n]+|[A-Z]{1,6}\d{3,5}\b)/g],
  ['p', /(?<![\w.@~+\\/\-])(?:[A-Za-z]:[\\/]|[\\/]|\.{1,2}[\\/])?(?:[\w.@~+\-]+[\\/])*[\w.@~+\-]+\.[A-Za-z][\w-]*/gu],
] as const;

/** Deliver a self-contained dictionary only when it saves both bytes and exact tokens. */
export function compressStructuralEvidence(text: string): string {
  if (text.includes(HEADER) || COLLISION.test(text)) return text;

  let body = text;
  const dictionary: string[] = [];
  for (const [kind, pattern] of PATTERNS) {
    const counts = new Map<string, number>();
    for (const [value] of body.matchAll(pattern)) {
      if (!COLLISION.test(value)) counts.set(value, (counts.get(value) ?? 0) + 1);
    }
    const references = new Map<string, string>();
    for (const [value, count] of counts) {
      const ref = `@${kind}${references.size + 1};`;
      const entry = `${ref}=${JSON.stringify(value)}`;
      // Include the dictionary row and its newline in the byte savings estimate.
      if (count < 2 || count * Buffer.byteLength(value) <= count * ref.length + Buffer.byteLength(entry) + 1) continue;
      references.set(value, ref);
      dictionary.push(entry);
    }
    body = body.replace(pattern, value => references.get(value) ?? value);
  }

  if (!dictionary.length) return text;
  const candidate = HEADER + dictionary.join('\n') + '\n\n' + body;
  return Buffer.byteLength(candidate) < Buffer.byteLength(text) &&
    countExactTokens(candidate) < countExactTokens(text) ? candidate : text;
}

/** Restore the original text, including whitespace and line endings. */
export function expandStructuralEvidence(text: string): string {
  if (!text.startsWith(HEADER)) return text;
  const end = text.indexOf('\n\n', HEADER.length);
  if (end < 0) return text;
  const references = new Map<string, string>();
  for (const row of text.slice(HEADER.length, end).split('\n')) {
    const match = /^(@[pds]\d+;)=([\s\S]*)$/.exec(row);
    if (!match) return text;
    try {
      const value: unknown = JSON.parse(match[2]);
      if (typeof value !== 'string') return text;
      references.set(match[1], value);
    } catch {
      return text;
    }
  }
  return text.slice(end + 2).replace(REFERENCE, ref => references.get(ref) ?? ref);
}
