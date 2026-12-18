/** Parsing and ordering for table cells, which always arrive as strings. */

export type ColType = 'text' | 'number' | 'delta' | 'tag' | 'date';
const TYPES: readonly string[] = ['text', 'number', 'delta', 'tag', 'date'];

/** A column's type; unknown or still-partial values read as text. The first column is always text. */
export function colType(col: { type?: unknown } | undefined, first: boolean): ColType {
  if (first) return 'text';
  const t = col?.type;
  return typeof t === 'string' && TYPES.includes(t) ? (t as ColType) : 'text';
}

/** "108.1", "−2.4", "1,234", "+3%" → number. Anything without digits → null. */
export function parseNum(raw: string | undefined): number | null {
  if (!raw) return null;
  const cleaned = raw.replace(/[−–]/g, '-').replace(/[^0-9.eE+-]/g, '');
  if (!/\d/.test(cleaned)) return null;
  const v = Number(cleaned);
  return Number.isFinite(v) ? v : null;
}

function parseDate(raw: string | undefined): number | null {
  if (!raw) return null;
  const t = raw.trim();
  if (/^\d{3,4}$/.test(t)) return Date.UTC(Number(t), 0, 1);
  const v = Date.parse(t);
  return Number.isFinite(v) ? v : null;
}

const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });

/** Compares two cells of the given type in `dir` order; unparseable values sort last either way. */
export function compareCells(a: string | undefined, b: string | undefined, type: ColType, dir: 'asc' | 'desc'): number {
  const sign = dir === 'asc' ? 1 : -1;
  if (type === 'number' || type === 'delta' || type === 'date') {
    const parse = type === 'date' ? parseDate : parseNum;
    const x = parse(a);
    const y = parse(b);
    if (x === null || y === null) return x === y ? 0 : x === null ? 1 : -1;
    return sign * (x - y);
  }
  return sign * collator.compare(a ?? '', b ?? '');
}
