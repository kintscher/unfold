'use client';
import type { PartialPropsOf, schedule as scheduleSpec } from '@unfold-ui/core';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { CalendarPlus, Check } from 'lucide-react';
import { useEffect, useState } from 'react';
import { cn } from '../../lib/cn';
import { hasLaterKey, itemFinal, str } from '../../lib/stream';
import { useMeasure } from '../../lib/use-measure';
import { enter, seriesColor, springs, tint, tweens } from '../../motion';
import { Frame } from '../../primitives/frame';
import { Skeleton } from '../../primitives/skeleton';
import type { UnfoldComponentProps } from '../../types';
import { buildIcs, downloadText, slug } from './ics';
import { addDays, formatDay, formatTime, parseDate, parseTime } from './time';

type Props = PartialPropsOf<typeof scheduleSpec>;
type RawDay = NonNullable<NonNullable<Props['days']>[number]>;
type RawBlock = NonNullable<NonNullable<RawDay['blocks']>[number]>;

interface Block {
  key: string;
  day: number;
  title: string;
  detail: string;
  /** Minutes after midnight, set once final. `end` may pass 1440. */
  start: number | null;
  end: number | null;
  kind: string | null;
  final: boolean;
  /** Has a final position on the time grid. */
  placed: boolean;
}

interface Day {
  index: number;
  label: string;
  date: string | null;
  final: boolean;
  blocks: Block[];
}

interface Kind {
  label: string;
  color: string;
}

const NEUTRAL = 'var(--fg-subtle)';
/** Narrower than this, days stack into an agenda. */
const WIDE = 600;
const AXIS = '2.75rem';
/** The time grid keeps one height and zooms its hours to fit, so the frame never jumps. */
const GRID_HEIGHT = 468;

/**
 * A plan of up to seven days. Day columns open left to right as they stream,
 * blocks drop into place, and the hour grid refits itself to the earliest and
 * latest block so far. Blocks tick off locally; a dated plan exports to .ics.
 */
export function Schedule({ props, status }: UnfoldComponentProps<Props>) {
  const streaming = status === 'streaming';
  const rawDays = (props.days ?? []).filter((d): d is RawDay => d != null);
  const daysDone = !streaming || hasLaterKey(props, 'days');
  const startDate = !streaming || hasLaterKey(props, 'startDate') ? parseDate(props.startDate) : null;

  const days: Day[] = rawDays.map((day, d) => {
    const final = itemFinal(d, rawDays.length, daysDone);
    return {
      index: d,
      label: str(day.label),
      date: startDate ? formatDay(addDays(startDate, d)) : null,
      final,
      blocks: readBlocks(day, d, final, streaming),
    };
  });
  const all = days.flatMap((d) => d.blocks);
  const kinds = collectKinds(all);
  const colorOf = (b: Block) => (b.kind ? (kinds.get(b.kind.toLowerCase())?.color ?? NEUTRAL) : NEUTRAL);

  // Timed unless the blocks so far turned out to have no times at all.
  const anyStart = rawDays.some((day) => (day.blocks ?? []).some((b) => b != null && 'start' in b));
  const timed = anyStart || !all.some((b) => b.final);

  const [ref, { width }] = useMeasure<HTMLDivElement>();
  const wide = width >= WIDE;

  const [checked, setChecked] = useState<ReadonlySet<string>>(() => new Set());
  const toggle = (key: string) =>
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  const finals = all.filter((b) => b.final);
  const doneCount = finals.filter((b) => checked.has(b.key)).length;
  const placed = all.filter((b) => b.placed);
  const title = str(props.title);
  const exportable = !streaming && startDate !== null && placed.length > 0;
  const note = str(props.note);

  const exportIcs = () => {
    if (!startDate) return;
    const text = buildIcs({
      name: title || 'Schedule',
      startDate,
      events: placed.map((b) => ({
        day: b.day,
        start: b.start!,
        end: b.end!,
        title: b.title,
        detail: b.detail || undefined,
        kind: b.kind ?? undefined,
      })),
    });
    downloadText(`${slug(title)}.ics`, text, 'text/calendar;charset=utf-8');
  };

  return (
    <Frame
      verb="Scheduling"
      kind="Schedule"
      title={title}
      subtitle={str(props.subtitle)}
      source={str(props.source)}
      status={status}
      raw={props}
      reserve={timed ? 380 : 280}
    >
      <div ref={ref}>
        {width === 0 ? null : timed && wide ? (
          <WeekGrid days={days} daysDone={daysDone} streaming={streaming} colorOf={colorOf} checked={checked} onToggle={toggle} />
        ) : (
          <Agenda days={days} columns={wide} timed={timed} streaming={streaming} colorOf={colorOf} checked={checked} onToggle={toggle} />
        )}

        {note && (
          <motion.p className="m-0 mt-4 text-[13px] leading-5 text-muted-foreground [text-wrap:pretty]" {...enter}>
            {note}
          </motion.p>
        )}

        {(kinds.size > 0 || (!streaming && finals.length > 0)) && (
          <div className="mt-4 flex min-h-7 flex-wrap items-center gap-x-4 gap-y-2">
            {[...kinds.values()].map((k) => (
              <motion.span
                key={k.label}
                className="inline-flex items-center gap-1.5 text-[12px] leading-4 text-muted-foreground"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={springs.micro}
              >
                <span aria-hidden className="size-2 rounded-[2px]" style={{ background: k.color }} />
                {k.label}
              </motion.span>
            ))}
            <span className="ml-auto flex items-center gap-3">
              {!streaming && finals.length > 0 && (
                <motion.span className="tabular text-[12px] leading-4 text-subtle" aria-live="polite" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={tweens.fade}>
                  {doneCount === finals.length ? 'All done' : `${doneCount} of ${finals.length} done`}
                </motion.span>
              )}
              {exportable && <ExportButton onExport={exportIcs} />}
            </span>
          </div>
        )}
      </div>
    </Frame>
  );
}

/* ------------------------------------------------------------------ week grid */

function WeekGrid({
  days,
  daysDone,
  streaming,
  colorOf,
  checked,
  onToggle,
}: {
  days: Day[];
  daysDone: boolean;
  streaming: boolean;
  colorOf: (b: Block) => string;
  checked: ReadonlySet<string>;
  onToggle: (key: string) => void;
}) {
  const reduce = useReducedMotion();
  const placed = days.flatMap((d) => d.blocks.filter((b) => b.placed));
  const [from, to] = fitRange(placed);
  const spanH = (to - from) / 60;
  const pxH = GRID_HEIGHT / spanH;
  const height = GRID_HEIGHT;
  const anchored = placed.length > 0;
  const y = (min: number) => ((Math.min(Math.max(min, from), to) - from) / 60) * pxH;
  const move = reduce ? { duration: 0 } : springs.layout;

  const slots = Math.max(7, days.length);
  const ghost = (i: number) => i >= days.length;
  /** A ghost slot whose day never came: it collapses to nothing. */
  const gone = (i: number) => ghost(i) && daysDone;
  const tracks = Array.from({ length: slots }, (_, i) => (!ghost(i) || !daysDone ? '1fr' : '0fr')).join(' ');
  const hours: number[] = [];
  for (let h = from / 60; h <= to / 60; h++) hours.push(h);
  const labelEvery = spanH > 8 ? 2 : 1;
  const hourLabels = anchored ? hours.filter((h) => h % labelEvery === 0) : [];
  const loose = days.some((d) => d.blocks.some((b) => b.final && !b.placed));

  return (
    <div
      role="group"
      aria-label="Week"
      className="grid transition-[grid-template-columns] duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none"
      style={{ gridTemplateColumns: `${AXIS} ${tracks}` }}
    >
      {/* header row */}
      <div />
      {Array.from({ length: slots }, (_, i) => {
        const day = days[i];
        return (
          <div key={i} className={cn('min-w-0 pb-2.5', !gone(i) && 'px-1.5', ghost(i) && 'overflow-hidden')}>
            {day ? (
              <motion.div {...enter}>
                <div className="truncate text-[12px] font-[520] leading-4 text-foreground">{day.label}</div>
                {day.date && <div className="tabular truncate text-[11px] leading-4 text-subtle">{day.date}</div>}
              </motion.div>
            ) : (
              streaming && (
                <div className="flex h-8 flex-col justify-center gap-1.5">
                  <Skeleton className="h-2.5 w-8" />
                </div>
              )
            )}
          </div>
        );
      })}

      {/* blocks without a time */}
      {loose && (
        <>
          <div className="pr-2 pt-1 text-right text-[11px] leading-4 text-subtle">Any</div>
          {Array.from({ length: slots }, (_, i) => (
            <div key={i} className={cn('flex min-w-0 flex-col gap-0.5 pb-1.5', !gone(i) && 'border-l border-border px-0.5', ghost(i) && 'overflow-hidden')}>
              {(days[i]?.blocks ?? [])
                .filter((b) => b.final && !b.placed)
                .map((b) => (
                  <BlockButton key={b.key} block={b} day={days[i]!} color={colorOf(b)} done={checked.has(b.key)} onToggle={onToggle} compact />
                ))}
            </div>
          ))}
        </>
      )}

      {/* hour axis */}
      <div className="relative" style={{ height }} aria-hidden>
        <AnimatePresence initial={false}>
          {hourLabels.map((h) => (
              <motion.span
                key={h}
                className="tabular absolute right-2 -translate-y-1/2 text-[11px] leading-4 text-subtle"
                initial={{ opacity: 0, top: y(h * 60) }}
                animate={{ opacity: 1, top: y(h * 60) }}
                exit={{ opacity: 0 }}
                transition={{ opacity: tweens.fade, top: move }}
              >
                {formatTime(h * 60)}
              </motion.span>
            ))}
        </AnimatePresence>
      </div>

      {/* day columns */}
      {Array.from({ length: slots }, (_, i) => {
        const day = days[i];
        return (
          <div key={i} className={cn('relative min-w-0', !gone(i) && 'border-l border-border', ghost(i) && 'overflow-hidden')} style={{ height }}>
            {/* hour lines */}
            <AnimatePresence initial={false}>
              {hours.map((h) => (
                <motion.div
                  key={h}
                  aria-hidden
                  className="pointer-events-none absolute inset-x-0 h-px bg-border"
                  initial={{ opacity: 0, top: Math.min(y(h * 60), height - 1) }}
                  animate={{ opacity: 1, top: Math.min(y(h * 60), height - 1) }}
                  exit={{ opacity: 0 }}
                  transition={{ opacity: tweens.fade, top: move }}
                />
              ))}
            </AnimatePresence>
            {day?.blocks
              .filter((b) => b.placed)
              .map((b) => {
                const top = y(b.start!) + 1;
                const h = Math.max(18, y(b.end!) - y(b.start!) - 2);
                return (
                  <motion.div
                    key={b.key}
                    className="absolute inset-x-0.5"
                    initial={{ opacity: 0, y: -6, filter: 'blur(4px)', top, height: h }}
                    animate={{ opacity: 1, y: 0, filter: 'blur(0px)', top, height: h, transitionEnd: { filter: 'none' } }}
                    transition={{ ...springs.enter, top: move, height: move }}
                  >
                    <BlockButton block={b} day={day} color={colorOf(b)} done={checked.has(b.key)} onToggle={onToggle} height={h} />
                  </motion.div>
                );
              })}
          </div>
        );
      })}
    </div>
  );
}

function BlockButton({
  block,
  day,
  color,
  done,
  onToggle,
  height = 40,
  compact = false,
}: {
  block: Block;
  day: Day;
  color: string;
  done: boolean;
  onToggle: (key: string) => void;
  height?: number;
  compact?: boolean;
}) {
  const time = block.placed ? `${formatTime(block.start!)}–${formatTime(block.end!)}` : '';
  // What fits: py-1 leaves `room` px for 16px title lines, a 16px time and 15px detail lines.
  const room = height - 8;
  const titleLines = compact || room < 30 ? 1 : 2;
  const showTime = !compact && room >= 48;
  const detailLines = !compact && block.detail ? Math.min(3, Math.floor((room - 50) / 15)) : 0;
  return (
    <motion.button
      type="button"
      aria-pressed={done}
      aria-label={`${day.label}${time ? `, ${time}` : ''}: ${block.title}${block.detail ? `. ${block.detail}` : ''}`}
      disabled={!block.final}
      onClick={() => onToggle(block.key)}
      whileTap={block.final ? { scale: 0.98 } : undefined}
      transition={springs.press}
      className={cn(
        'relative flex w-full flex-col items-start overflow-hidden rounded-[6px] border-0 py-1 pl-2 pr-1.5 text-left transition-[background-color,box-shadow] duration-200',
        compact ? 'h-auto' : 'h-full',
        block.final ? 'cursor-pointer' : 'cursor-default',
      )}
      style={{ background: solid(color, done ? 7 : 17), boxShadow: `inset 2px 0 0 ${done ? solid(color, 45) : color}` }}
    >
      <span
        className={cn(
          'w-full shrink-0 pr-3 text-[12px] font-[520] leading-4 transition-colors duration-200',
          titleLines === 2 ? 'line-clamp-2' : 'truncate',
          done ? 'text-muted-foreground' : 'text-foreground',
        )}
      >
        {block.title}
      </span>
      {showTime && <span className="tabular w-full shrink-0 truncate text-[11px] leading-4 text-muted-foreground">{time}</span>}
      {detailLines > 0 && (
        <span className="mt-0.5 w-full shrink-0 overflow-hidden text-[11px] leading-[15px] text-subtle" style={{ display: '-webkit-box', WebkitBoxOrient: 'vertical', WebkitLineClamp: detailLines }}>
          {block.detail}
        </span>
      )}
      <AnimatePresence initial={false}>
        {done && (
          <motion.span
            className="absolute right-1 top-1 text-foreground"
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.6 }}
            transition={springs.micro}
          >
            <Check size={12} strokeWidth={2.5} aria-hidden />
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
}

/* --------------------------------------------------------------------- agenda */

function Agenda({
  days,
  columns,
  timed,
  streaming,
  colorOf,
  checked,
  onToggle,
}: {
  days: Day[];
  columns: boolean;
  timed: boolean;
  streaming: boolean;
  colorOf: (b: Block) => string;
  checked: ReadonlySet<string>;
  onToggle: (key: string) => void;
}) {
  return (
    <div className={cn('grid gap-x-6 gap-y-5', columns ? 'grid-cols-[repeat(auto-fill,minmax(180px,1fr))]' : 'grid-cols-1')}>
      {days.map((day) => {
        const visible = day.blocks.filter((b) => b.title || b.final);
        return (
          <motion.section key={day.index} aria-label={day.label} {...enter}>
            <h4 className="m-0 flex items-baseline gap-2 text-[13px] font-[520] leading-5 text-foreground">
              {day.label}
              {day.date && <span className="tabular text-[12px] font-normal text-subtle">{day.date}</span>}
            </h4>
            <ul className="-mx-2 m-0 mt-1 flex list-none flex-col gap-0.5 p-0">
              {visible.map((b) => (
                <motion.li key={b.key} {...enter}>
                  <AgendaRow block={b} timed={timed} color={colorOf(b)} done={checked.has(b.key)} onToggle={onToggle} />
                </motion.li>
              ))}
              {streaming && !day.final && visible.length === 0 && <GhostRow timed={timed} />}
            </ul>
          </motion.section>
        );
      })}
      {streaming &&
        days.length === 0 &&
        [0, 1].map((i) => (
          <div key={i} aria-hidden>
            <Skeleton className="mt-1 h-3 w-12" />
            <div className="-mx-2 mt-2 flex flex-col gap-0.5">
              <GhostRow timed={timed} />
              <GhostRow timed={timed} />
            </div>
          </div>
        ))}
    </div>
  );
}

function AgendaRow({ block, timed, color, done, onToggle }: { block: Block; timed: boolean; color: string; done: boolean; onToggle: (key: string) => void }) {
  return (
    <motion.button
      type="button"
      aria-pressed={done}
      disabled={!block.final}
      onClick={() => onToggle(block.key)}
      whileTap={block.final ? { scale: 0.99 } : undefined}
      transition={springs.press}
      className={cn(
        'grid w-full items-start gap-x-3 rounded-lg border-0 bg-transparent px-2 py-2 text-left transition-colors duration-150',
        timed ? 'grid-cols-[2.75rem_1fr_16px]' : 'grid-cols-[1fr_16px]',
        block.final ? 'cursor-pointer [@media(hover:hover)]:hover:bg-surface-2' : 'cursor-default',
      )}
    >
      {timed && (
        <span className="tabular flex flex-col pt-px text-[12px] leading-[18px] text-subtle">
          {block.start !== null ? (
            <span className="text-muted-foreground">{formatTime(block.start)}</span>
          ) : block.final ? (
            <span>Any</span>
          ) : (
            <Skeleton className="mt-1 h-2.5 w-9" />
          )}
          {block.end !== null && <span>{formatTime(block.end)}</span>}
        </span>
      )}
      <span className="min-w-0 border-l-2 pl-2.5 transition-colors duration-200" style={{ borderColor: done ? tint(color, 45) : color }}>
        <span className={cn('block text-[14px] font-[520] leading-5 tracking-[-0.006em] transition-colors duration-200', done ? 'text-muted-foreground' : 'text-foreground')}>
          {block.title}
        </span>
        {block.detail && <span className="mt-0.5 block text-[13px] leading-[19px] text-muted-foreground">{block.detail}</span>}
      </span>
      <Tick done={done} />
    </motion.button>
  );
}

function Tick({ done }: { done: boolean }) {
  return (
    <span className="relative mt-0.5 grid size-4 place-items-center">
      <motion.span
        className="absolute inset-0 rounded-full"
        initial={false}
        animate={{
          backgroundColor: done ? 'var(--foreground)' : 'var(--card)',
          boxShadow: `inset 0 0 0 1.5px ${done ? 'var(--foreground)' : 'var(--border-strong)'}`,
        }}
        transition={springs.micro}
      />
      <AnimatePresence initial={false}>
        {done && (
          <motion.span
            className="relative grid place-items-center text-background"
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.6 }}
            transition={springs.micro}
          >
            <Check size={11} strokeWidth={2.75} aria-hidden />
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}

function GhostRow({ timed }: { timed: boolean }) {
  return (
    <div className={cn('grid items-start gap-x-3 px-2 py-2', timed ? 'grid-cols-[2.75rem_1fr_16px]' : 'grid-cols-[1fr_16px]')} aria-hidden>
      {timed && <Skeleton className="mt-1 h-2.5 w-9" />}
      <div className="flex flex-col gap-2 pt-1">
        <Skeleton className="h-3 w-36" />
        <Skeleton className="h-2.5 w-52 max-w-full" />
      </div>
      <div className="mt-0.5 size-4 rounded-full bg-ghost" />
    </div>
  );
}

/* --------------------------------------------------------------------- export */

function ExportButton({ onExport }: { onExport: () => void }) {
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    if (!saved) return;
    const id = setTimeout(() => setSaved(false), 2200);
    return () => clearTimeout(id);
  }, [saved]);
  return (
    <motion.button
      type="button"
      onClick={() => {
        onExport();
        setSaved(true);
      }}
      whileTap={{ scale: 0.97 }}
      transition={springs.press}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md border-0 bg-transparent px-2.5 text-[12px] font-[520] leading-4 text-foreground shadow-[0_0_0_1px_var(--border-strong)] transition-colors duration-150 [@media(hover:hover)]:hover:bg-surface-2"
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={saved ? 'saved' : 'add'}
          className="inline-flex items-center gap-1.5"
          initial={{ opacity: 0, filter: 'blur(2px)' }}
          animate={{ opacity: 1, filter: 'blur(0px)' }}
          exit={{ opacity: 0, filter: 'blur(2px)' }}
          transition={tweens.fade}
        >
          {saved ? <Check size={14} strokeWidth={2} aria-hidden /> : <CalendarPlus size={14} strokeWidth={1.5} aria-hidden className="text-subtle" />}
          {saved ? 'Saved .ics' : 'Add to calendar'}
        </motion.span>
      </AnimatePresence>
    </motion.button>
  );
}

/* ---------------------------------------------------------------------- data */

/** An opaque tint over the card, so hour lines never show through a block. */
function solid(color: string, pct: number): string {
  return `color-mix(in oklch, ${color} ${pct}%, var(--card))`;
}

function readBlocks(day: RawDay, d: number, dayFinal: boolean, streaming: boolean): Block[] {
  const raw = (day.blocks ?? []).filter((b): b is RawBlock => b != null);
  const done = !streaming || dayFinal || hasLaterKey(day, 'blocks');
  return raw.map((b, i) => {
    const final = itemFinal(i, raw.length, done);
    const start = final || hasLaterKey(b, 'start') ? parseTime(b.start) : null;
    let end = final || hasLaterKey(b, 'end') ? parseTime(b.end) : null;
    if (start !== null && end !== null && end <= start) end += 1440; // runs past midnight
    if (start !== null && end === null && final) end = start + 60;
    const kind = final || hasLaterKey(b, 'kind') ? str(b.kind).trim() || null : null;
    return {
      key: `${d}:${i}`,
      day: d,
      title: str(b.title),
      detail: final || hasLaterKey(b, 'detail') ? str(b.detail) : '',
      start,
      end,
      kind,
      final,
      placed: start !== null && end !== null,
    };
  });
}

/** Kinds in order of first appearance, each with a fixed chart slot; past six they go neutral. */
function collectKinds(blocks: Block[]): Map<string, Kind> {
  const kinds = new Map<string, Kind>();
  for (const b of blocks) {
    if (!b.kind) continue;
    const id = b.kind.toLowerCase();
    if (!kinds.has(id)) kinds.set(id, { label: b.kind, color: kinds.size < 6 ? seriesColor(kinds.size) : NEUTRAL });
  }
  return kinds;
}

/** Whole hours around the placed blocks, at least four hours, within the day. */
function fitRange(blocks: Block[]): [number, number] {
  if (blocks.length === 0) return [9 * 60, 17 * 60];
  let lo = Math.floor(Math.min(...blocks.map((b) => b.start!)) / 60) * 60;
  let hi = Math.ceil(Math.max(...blocks.map((b) => b.end!)) / 60) * 60;
  if (hi - lo < 240) {
    const pad = 240 - (hi - lo);
    lo -= Math.floor(pad / 120) * 60;
    hi = lo + 240;
  }
  lo = Math.max(0, lo);
  hi = Math.min(1440, Math.max(hi, lo + 240));
  return [lo, hi];
}
