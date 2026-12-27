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

export type RenderProfile = 'standard' | 'compact' | 'minimal';

function symbolHeader(item: ReadSymbolResult, tags: string, profile: RenderProfile): string {
  const { symbol, start_line, end_line, hash } = item;
  if (profile === 'standard') return `## ${symbol} (L${start_line}-L${end_line}) hash=${hash}${tags}\n`;
  const anchor = start_line === end_line ? `L${start_line}` : `L${start_line}-L${end_line}`;
  return `${symbol} ${anchor}${profile === 'compact' ? ` #${hash}${tags}` : ''}\n`;
}

export function layoutSymbols(
  sections: { item: ReadSymbolResult; tags: string }[],
  dependencies: SymbolSearchHit[],
  profile: RenderProfile = 'standard',
) {
  const standard = profile === 'standard';
  const separator = standard ? '\n---\n' : '\n';
  let body = '';
  const itemRanges = sections.map(({ item, tags }) => {
    if (body) body += separator;
    const sectionStart = body.length;
    body += symbolHeader(item, tags, profile);
    const start = body.length;
    body += item.content;
    return { item, sectionStart, start, end: body.length };
  });

  const dependencyRanges: Array<{ hit: SymbolSearchHit; start: number; end: number }> = [];
  if (dependencies.length > 0) {
    body += separator + (standard ? '## Dependencies (1-hop)' : 'Deps');
    let previousPath: string | undefined;
    for (const hit of dependencies) {
      body += '\n';
      const start = body.length;
      if (standard) {
        body += `  ${hit.rel_path}:L${hit.start_line} [${hit.kind}] ${hit.signature}`;
      } else {
        const path = previousPath === hit.rel_path ? '' : hit.rel_path + ':';
        const label = profile === 'minimal' ? hit.qualified_name : hit.signature;
        body += `${path}L${hit.start_line} ${label}`;
        // Only inherit paths small enough to repeat in a page prefix.
        previousPath = hit.rel_path.length <= 1024 ? hit.rel_path : undefined;
      }
      dependencyRanges.push({ hit, start, end: body.length });
    }
  }
  return { body, itemRanges, dependencyRanges, profile };
}

export function renderSymbolPage(
  file: string,
  { body, itemRanges, dependencyRanges, profile }: ReturnType<typeof layoutSymbols>,
  offset: number,
  cursorAt: (end: number) => string,
  maxChars?: number,
  maxTokens?: number,
): ReadSymbolsResult {
  let prefix = file.length <= 1024 ? `${file}:\n` : 'Source:\n';
  if (profile !== 'standard' && offset > 0) {
    // Restore the inherited path when pagination separates consecutive hits.
    const index = dependencyRanges.findIndex(range => range.start === offset);
    if (index > 0) {
      const path = dependencyRanges[index].hit.rel_path;
      if (path.length <= 1024 && path === dependencyRanges[index - 1].hit.rel_path) prefix += path + ':';
    }
  }
  const { end, footer } = budgetPage(body, offset, prefix, (end) => profile === 'standard'
    ? `\n... (continue read_symbol with the same arguments and cursor="${cursorAt(end)}")`
    : `\ncursor=${cursorAt(end)}`, maxChars, maxTokens,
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
