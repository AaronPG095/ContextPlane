import type { SymbolSearchHit } from '../store/symbols.js';
import type { ReadSymbolResult, ReadSymbolsResult } from '../tools/read-symbol.js';
import { budgetPage } from '../tools/response-budget.js';

export function formatEdit(file: string, symbol: string): string {
  return `Edited ${file}: ${symbol}`;
}

export function formatEdits(count: number, verified: boolean): string {
  return `Edited ${count} symbol${count === 1 ? '' : 's'}${verified ? ' and verified' : ''}.`;
}

export function numberLines(lines: string[], start: number): string {
  return lines.map((text, idx) => `L${start + idx}: ${text}`).join('\n');
}

export function layoutSymbols(
  sections: { item: ReadSymbolResult; tags: string }[],
  dependencies: SymbolSearchHit[],
) {
  const separator = '\n---\n';
  let body = '';
  const itemRanges = sections.map(({ item, tags }) => {
    if (body) body += separator;
    const sectionStart = body.length;
    body += `## ${item.symbol} (L${item.start_line}-L${item.end_line}) hash=${item.hash}${tags}\n`;
    const start = body.length;
    body += item.content;
    return { item, sectionStart, start, end: body.length };
  });

  const dependencyRanges: Array<{ hit: SymbolSearchHit; start: number; end: number }> = [];
  if (dependencies.length > 0) {
    body += `${separator}## Dependencies (1-hop)`;
    for (const hit of dependencies) {
      body += '\n';
      const start = body.length;
      body += `  ${hit.rel_path}:L${hit.start_line} [${hit.kind}] ${hit.signature}`;
      dependencyRanges.push({ hit, start, end: body.length });
    }
  }
  return { body, itemRanges, dependencyRanges };
}

export function renderSymbolPage(
  file: string,
  { body, itemRanges, dependencyRanges }: ReturnType<typeof layoutSymbols>,
  offset: number,
  cursorAt: (end: number) => string,
): ReadSymbolsResult {
  const prefix = file.length <= 1024 ? `${file}:\n` : 'Source:\n';
  const { end, footer } = budgetPage(body, offset, prefix, (end) =>
    `\n... (continue read_symbol with the same arguments and cursor="${cursorAt(end)}")`,
  );
  const content = body.slice(offset, end) + footer;
  const pageItems = itemRanges
    .filter((range) => range.sectionStart < end && range.end > offset)
    .map(({ item, start, end: itemEnd }) => ({
      ...item,
      content: body.slice(Math.max(start, offset), Math.min(itemEnd, end)),
    }));

  return {
    file,
    items: pageItems,
    dependencies: dependencyRanges
      .filter((range) => range.start >= offset && range.end <= end)
      .map((range) => range.hit),
    content,
    text: prefix + content,
    ...(footer ? { continuation: cursorAt(end) } : {}),
  };
}
