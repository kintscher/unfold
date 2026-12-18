export interface FormatOptions {
  decimals?: number;
  /** Use compact notation (12.9K, 4.2M) for values >= 10,000. */
  compact?: boolean;
}

const cache = new Map<string, Intl.NumberFormat>();
function nf(key: string, opts: Intl.NumberFormatOptions): Intl.NumberFormat {
  let f = cache.get(key);
  if (!f) {
    f = new Intl.NumberFormat('en-US', opts);
    cache.set(key, f);
  }
  return f;
}

export function formatNumber(value: number, { decimals = 0, compact = false }: FormatOptions = {}): string {
  if (!Number.isFinite(value)) return '–';
  if (compact && Math.abs(value) >= 10_000) {
    return nf('compact', { notation: 'compact', maximumFractionDigits: 1 }).format(value);
  }
  const d = Math.max(0, Math.min(4, Math.round(decimals)));
  return nf(`fixed-${d}`, { minimumFractionDigits: d, maximumFractionDigits: d }).format(value);
}

/** Largest number of decimal places present in the values (capped at 2). */
export function inferDecimals(values: number[]): number {
  let max = 0;
  for (const v of values) {
    if (!Number.isFinite(v) || Number.isInteger(v)) continue;
    const s = String(v);
    const i = s.indexOf('.');
    if (i >= 0) max = Math.max(max, s.length - i - 1);
  }
  return Math.min(2, max);
}

export function withAffixes(text: string, prefix?: string, suffix?: string): string {
  return `${prefix ?? ''}${text}${suffix ?? ''}`;
}
