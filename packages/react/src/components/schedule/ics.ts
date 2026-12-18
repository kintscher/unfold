import { addDays } from './time';

export interface IcsEvent {
  /** Day offset from the plan's start date. */
  day: number;
  /** Minutes after midnight. `end` may exceed 1440 for events that run past midnight. */
  start: number;
  end: number;
  title: string;
  detail?: string;
  kind?: string;
}

/**
 * Builds an RFC 5545 calendar with floating local times (no time zone), so
 * "19:00" lands at 19:00 wherever the file is opened.
 */
export function buildIcs({ name, startDate, events, now = new Date() }: { name: string; startDate: [number, number, number]; events: IcsEvent[]; now?: Date }): string {
  const stamp = `${ymd(now)}T${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}${pad(now.getUTCSeconds())}Z`;
  const salt = Math.random().toString(36).slice(2, 10);
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Unfold//Schedule//EN', 'CALSCALE:GREGORIAN', `X-WR-CALNAME:${escape(name)}`];
  events.forEach((e, i) => {
    lines.push(
      'BEGIN:VEVENT',
      `UID:${ymd(addDays(startDate, e.day))}-${i}-${salt}@unfold`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${local(startDate, e.day, e.start)}`,
      `DTEND:${local(startDate, e.day, e.end)}`,
      `SUMMARY:${escape(e.title)}`,
    );
    if (e.detail) lines.push(`DESCRIPTION:${escape(e.detail)}`);
    if (e.kind) lines.push(`CATEGORIES:${escape(e.kind)}`);
    lines.push('END:VEVENT');
  });
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}

export function downloadText(filename: string, text: string, type: string): void {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function slug(text: string): string {
  return (
    text
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[^\w\s-]/g, '')
      .trim()
      .replace(/[\s_-]+/g, '-')
      .slice(0, 48) || 'schedule'
  );
}

function local(date: [number, number, number], day: number, minutes: number): string {
  const d = addDays(date, day + Math.floor(minutes / 1440));
  const m = minutes % 1440;
  return `${ymd(d)}T${pad(Math.floor(m / 60))}${pad(m % 60)}00`;
}

function ymd(d: Date): string {
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}`;
}

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

function escape(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
}

const encoder = new TextEncoder();

/** Folds a content line at 75 octets, continuing with a leading space (RFC 5545 §3.1). */
function fold(line: string): string {
  if (encoder.encode(line).length <= 75) return line;
  const parts: string[] = [];
  let current = '';
  let size = 0;
  for (const ch of line) {
    const n = encoder.encode(ch).length;
    const limit = parts.length === 0 ? 75 : 74;
    if (size + n > limit) {
      parts.push(current);
      current = '';
      size = 0;
    }
    current += ch;
    size += n;
  }
  parts.push(current);
  return parts.join('\r\n ');
}
