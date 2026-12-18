import { countExactTokens } from '../budget/token-counter.js';

export const RESPONSE_CHAR_BUDGET = 12_000;

/** One instance per MCP session. Charge synchronously after async steps finish. */
export class SessionBudgetTracker {
  private remaining: number;

  constructor(private readonly perCall = 3_000, perSession = 32_000) {
    if (![perCall, perSession].every(n => Number.isSafeInteger(n) && n >= 0)) {
      throw new RangeError('Token limits must be non-negative safe integers');
    }
    this.remaining = perSession;
  }

  get available(): number {
    return Math.min(this.perCall, this.remaining);
  }

  deliver(body: string, notice: string): string {
    const limit = this.available;
    if (!limit) return '';
    let result = body;
    if (body.length > RESPONSE_CHAR_BUDGET || countExactTokens(body) > limit) {
      // Even an error summary can exceed the remaining allowance.
      const suffix = notice.length <= RESPONSE_CHAR_BUDGET && countExactTokens(notice) <= limit
        ? notice : '';
      const source = suffix ? body : notice;
      let low = 0;
      let high = Math.min(source.length, RESPONSE_CHAR_BUDGET - suffix.length);
      result = suffix;
      while (low <= high) {
        const mid = Math.floor((low + high) / 2);
        const candidate = source.slice(0, safeFragmentEnd(source, mid)) + suffix;
        if (countExactTokens(candidate) <= limit) {
          result = candidate;
          low = mid + 1;
        } else {
          high = mid - 1;
        }
      }
    }
    this.remaining -= countExactTokens(result);
    return result;
  }
}

/** Keep whole map rows and account for the omission notice in the same budget. */
export function budgetRows(
  rows: string[],
  omitted: number,
  notice: (count: number) => string,
): { content: string; included: number } {
  const full = (omitted ? [...rows, notice(omitted)] : rows).join('\n');
  if (full.length <= RESPONSE_CHAR_BUDGET) {
    return { content: full, included: rows.length };
  }

  let length = 0;
  let included = 0;
  for (const row of rows) {
    const remaining = omitted + rows.length - included - 1;
    const nextLength = length + row.length + (included > 0 ? 1 : 0);
    if (nextLength + (remaining ? 1 + notice(remaining).length : 0) > RESPONSE_CHAR_BUDGET) {
      break;
    }
    length = nextLength;
    included += 1;
  }
  return {
    content: [...rows.slice(0, included), notice(omitted + rows.length - included)].join('\n'),
    included,
  };
}

/** Prefer line boundaries. A line larger than a page is returned in exact fragments. */
export function budgetPage(
  body: string,
  offset: number,
  prefix: string,
  continuationText: (offset: number) => string,
): { end: number; footer: string } {
  const capacity = RESPONSE_CHAR_BUDGET - prefix.length;
  if (body.length - offset <= capacity) return { end: body.length, footer: '' };

  // Reserve space for the largest possible offset, including its decimal digits.
  const limit = offset + capacity - continuationText(body.length).length;
  const newline = body.lastIndexOf('\n', limit - 1);
  const end = newline >= offset ? newline + 1 : safeFragmentEnd(body, limit);
  return { end, footer: continuationText(end) };
}

/** Keep UTF-16 surrogate pairs together when a long line must be split. */
export function safeFragmentEnd(text: string, end: number): number {
  const next = text.charCodeAt(end);
  return next >= 0xdc00 && next <= 0xdfff ? end - 1 : end;
}
