/** Time and date helpers for the schedule. All dates are calendar dates (no time zone). */

/** "19:00", "7:30", "7pm", "7:30 am" → minutes after midnight. */
export function parseTime(raw: unknown): number | null {
  if (typeof raw !== 'string') return null;
  const m = /^\s*(\d{1,2})(?::(\d{2}))?\s*([ap]\.?m\.?)?\s*$/i.exec(raw);
  if (!m) return null;
  let h = Number(m[1]);
  const min = m[2] ? Number(m[2]) : 0;
  const ampm = m[3]?.[0]?.toLowerCase();
  if (ampm === 'p' && h < 12) h += 12;
  if (ampm === 'a' && h === 12) h = 0;
  if (h > 24 || min > 59 || (h === 24 && min > 0)) return null;
  return h * 60 + min;
}

export function formatTime(min: number): string {
  const m = ((Math.round(min) % 1440) + 1440) % 1440;
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
}

/** "2026-12-21" → [2026, 12, 21], or null. */
export function parseDate(raw: unknown): [number, number, number] | null {
  if (typeof raw !== 'string') return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw.trim());
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const t = new Date(Date.UTC(y, mo - 1, d));
  return t.getUTCMonth() === mo - 1 && t.getUTCDate() === d ? [y, mo, d] : null;
}

/** The calendar date `offset` days after `date`, as a UTC-midnight Date. */
export function addDays(date: [number, number, number], offset: number): Date {
  return new Date(Date.UTC(date[0], date[1] - 1, date[2] + offset));
}

const dayFmt = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
export function formatDay(d: Date): string {
  return dayFmt.format(d);
}
