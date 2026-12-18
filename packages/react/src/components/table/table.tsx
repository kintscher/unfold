'use client';
import type { PartialPropsOf, table as tableSpec } from '@unfold-ui/core';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowDown, ArrowDownRight, ArrowRight, ArrowUp, ArrowUpRight, Check } from 'lucide-react';
import { useState, type CSSProperties } from 'react';
import { cn } from '../../lib/cn';
import { inferDecimals } from '../../lib/format';
import { hasLaterKey, isNum, itemFinal, str } from '../../lib/stream';
import { enter, springs, tweens } from '../../motion';
import { Frame } from '../../primitives/frame';
import { Num } from '../../primitives/num';
import { Skeleton } from '../../primitives/skeleton';
import type { UnfoldComponentProps } from '../../types';
import { colType, compareCells, parseNum, type ColType } from './data';

type Props = PartialPropsOf<typeof tableSpec>;
type Column = NonNullable<NonNullable<Props['columns']>[number]>;
type Dir = 'asc' | 'desc';
interface Sort {
  col: number;
  dir: Dir;
}

const GHOST_ROWS = 5;
const GHOST_WIDTHS = [96, 56, 72, 48, 64, 52];
/** Opaque so the sticky first column can share it. */
const HIGHLIGHT = 'color-mix(in oklch, var(--surface-2) 70%, var(--card))';

/**
 * A sortable table. The header lands first, rows slide into ghost slots as they
 * stream, numbers roll in only once their cell is final, and bar columns
 * rescale whenever a larger value arrives. Settled tables sort on header click;
 * in the latest turn a row click asks about that row.
 */
export function DataTable({ props, status, send }: UnfoldComponentProps<Props>) {
  const streaming = status === 'streaming';
  const columns = (props.columns ?? []).filter((c): c is Column => c != null);
  const columnsDone = !streaming || hasLaterKey(props, 'columns');
  const rows = (props.rows ?? []).map((r) => (Array.isArray(r) ? r.map(str) : []));
  const rowsDone = !streaming || hasLaterKey(props, 'rows');
  const [userSort, setUserSort] = useState<Sort | null>(null);
  const [picked, setPicked] = useState<number | null>(null);

  const types: ColType[] = columns.map((c, i) => colType(c, i === 0));
  const isFinal = (r: number, c: number) => {
    const row = rows[r] ?? [];
    return !streaming || itemFinal(r, rows.length, rowsDone) || c < row.length - 1;
  };

  // Per-column scale and decimals, from final cells only.
  const stats = columns.map((col, c) => {
    const values: number[] = [];
    rows.forEach((row, r) => {
      const v = parseNum(row[c]);
      if (v !== null && isFinal(r, c)) values.push(v);
    });
    return {
      max: Math.max(0, ...values),
      decimals: isNum(col.decimals) ? Math.max(0, Math.min(4, col.decimals)) : inferDecimals(values),
    };
  });

  const modelSortFinal = !streaming || hasLaterKey(props, 'sortBy');
  const modelSort: Sort | null =
    modelSortFinal && isNum(props.sortBy) && props.sortBy >= 0 && props.sortBy < columns.length
      ? {
          col: props.sortBy,
          dir:
            (!streaming || hasLaterKey(props, 'sortDirection')) && (props.sortDirection === 'asc' || props.sortDirection === 'desc')
              ? props.sortDirection
              : defaultDir(types[props.sortBy]!),
        }
      : null;
  const sort = userSort ?? modelSort;

  // Display order: rows whose sort cell is final are ordered; a still-streaming row stays last.
  const order = rows.map((_, r) => r);
  if (sort) {
    order.sort((a, b) => {
      const fa = isFinal(a, sort.col);
      const fb = isFinal(b, sort.col);
      if (fa !== fb) return fa ? -1 : 1;
      if (!fa) return a - b;
      return compareCells(rows[a]![sort.col], rows[b]![sort.col], types[sort.col]!, sort.dir) || a - b;
    });
  }

  const highlightFinal = !streaming || hasLaterKey(props, 'highlight');
  const highlights = new Set(
    (props.highlight ?? []).filter((h, i, all): h is number => isNum(h) && itemFinal(i, all.length, highlightFinal)),
  );

  const interactive = !!send && !streaming;
  const canAsk = interactive && picked === null;
  const hasBar = columns.some((c, i) => types[i] === 'number' && c.bar === true);
  // Columns land together once all have arrived, so the layout settles in one step.
  const shown = columnsDone ? columns : [];
  const n = columnsDone ? Math.max(1, columns.length) : 4;
  const template = Array.from({ length: n }, (_, i) => track(shown[i], types[i], i, hasBar)).join(' ');
  const ghostRows = streaming && !rowsDone ? Math.max(0, GHOST_ROWS - rows.length) : 0;

  const onHeader = (c: number) => {
    if (streaming) return;
    setUserSort((prev) => {
      const current = prev ?? modelSort;
      if (current?.col === c) return { col: c, dir: current.dir === 'asc' ? 'desc' : 'asc' };
      return { col: c, dir: defaultDir(types[c]!) };
    });
  };

  const ask = (r: number) => {
    if (!canAsk) return;
    const name = rows[r]?.[0]?.trim();
    if (!name) return;
    setPicked(r);
    send!(`Tell me more about ${name}.`);
  };

  return (
    <Frame
      verb="Tabulating"
      kind="Table"
      title={str(props.title)}
      subtitle={str(props.subtitle)}
      source={str(props.source)}
      status={status}
      raw={props}
      bleed
      reserve={252}
    >
      <div className="overflow-x-auto [scrollbar-width:thin]">
        <div
          role="table"
          aria-label={str(props.title) || 'Table'}
          aria-busy={streaming}
          className="grid w-full min-w-max"
          style={{ gridTemplateColumns: template }}
        >
          {/* header */}
          <div role="row" className="col-span-full grid grid-cols-subgrid bg-card">
            {Array.from({ length: n }, (_, c) => {
              const col = shown[c];
              const type = types[c] ?? 'text';
              const label = str(col?.label);
              const sorted = sort?.col === c ? sort.dir : null;
              const right = isRight(type, col);
              return (
                <div
                  key={c}
                  role="columnheader"
                  aria-sort={col ? (sorted === 'asc' ? 'ascending' : sorted === 'desc' ? 'descending' : 'none') : undefined}
                  className={cn('flex h-9 items-end pb-2', cellPad(c, n), c === 0 && 'sticky left-0 z-[1] bg-inherit', right && 'justify-end')}
                >
                  {col ? (
                    <motion.button
                      type="button"
                      onClick={() => onHeader(c)}
                      disabled={streaming}
                      aria-label={label ? `Sort by ${label}` : undefined}
                      className={cn(
                        'group/h -mx-1 inline-flex min-w-0 items-center gap-1 rounded-md border-0 bg-transparent px-1 py-0.5 text-[12px] font-[520] leading-4 transition-colors duration-150',
                        right && 'flex-row-reverse',
                        sorted ? 'text-foreground' : 'text-subtle',
                        streaming ? 'cursor-default' : 'cursor-pointer [@media(hover:hover)]:hover:text-foreground',
                      )}
                      initial={{ opacity: 0, filter: 'blur(4px)' }}
                      animate={{ opacity: 1, filter: 'blur(0px)', transitionEnd: { filter: 'none' } }}
                      transition={{ ...springs.enter, delay: c * 0.04 }}
                    >
                      <span className="truncate">{label}</span>
                      {!streaming && (
                        <span
                          aria-hidden
                          className={cn(
                            'grid size-3 place-items-center transition-opacity duration-150',
                            sorted ? 'opacity-100' : 'opacity-0 [@media(hover:hover)]:group-hover/h:opacity-60 group-focus-visible/h:opacity-60',
                          )}
                        >
                          {sorted === 'asc' ? <ArrowUp size={12} strokeWidth={2} /> : <ArrowDown size={12} strokeWidth={2} />}
                        </span>
                      )}
                    </motion.button>
                  ) : (
                    <Skeleton className="mb-0.5 h-2.5" style={{ width: GHOST_WIDTHS[c % GHOST_WIDTHS.length]! * 0.6 }} />
                  )}
                </div>
              );
            })}
          </div>

          {/* rows */}
          {order.map((r) => {
            const row = rows[r]!;
            const hl = highlights.has(r);
            const isPicked = picked === r;
            return (
              <motion.div
                key={r}
                role="row"
                layout={streaming ? false : 'position'}
                {...enter}
                transition={{ ...springs.enter, layout: springs.layout }}
                onClick={canAsk ? () => ask(r) : undefined}
                className={cn(
                  'group/row col-span-full grid grid-cols-subgrid border-t border-border transition-colors duration-150',
                  canAsk && 'cursor-pointer [@media(hover:hover)]:hover:bg-surface-2',
                  !hl && !isPicked && 'bg-card',
                )}
                style={hl || isPicked ? { background: HIGHLIGHT } : undefined}
              >
                {Array.from({ length: n }, (_, c) => (
                  <Cell
                    key={c}
                    c={c}
                    n={n}
                    streaming={streaming}
                    type={types[c] ?? 'text'}
                    col={shown[c]}
                    raw={row[c]}
                    final={isFinal(r, c)}
                    present={c < row.length}
                    max={stats[c]?.max ?? 0}
                    decimals={stats[c]?.decimals ?? 0}
                    strong={hl}
                    askable={c === 0 && canAsk}
                    picked={c === 0 && isPicked}
                  />
                ))}
              </motion.div>
            );
          })}

          {/* ghost slots: real rows take them over in place */}
          {Array.from({ length: ghostRows }, (_, g) => (
            <motion.div
              key={`ghost-${rows.length + g}`}
              aria-hidden
              className="col-span-full grid grid-cols-subgrid border-t border-border"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={tweens.fade}
            >
              {Array.from({ length: n }, (_, c) => (
                <div
                  key={c}
                  className={cn('flex h-10 items-center', cellPad(c, n), isRight(types[c] ?? 'text', shown[c]) && 'justify-end')}
                >
                  <Skeleton className="h-3" style={{ width: GHOST_WIDTHS[(c + g) % GHOST_WIDTHS.length]! * (c === 0 ? 1.1 : 0.7) }} />
                </div>
              ))}
            </motion.div>
          ))}
        </div>
      </div>
    </Frame>
  );
}

interface CellProps {
  c: number;
  n: number;
  streaming: boolean;
  type: ColType;
  col: Column | undefined;
  raw: string | undefined;
  final: boolean;
  present: boolean;
  max: number;
  decimals: number;
  strong: boolean;
  askable: boolean;
  picked: boolean;
}

function Cell({ c, n, streaming, type, col, raw, final, present, max, decimals, strong, askable, picked }: CellProps) {
  const first = c === 0;
  const right = isRight(type, col);
  const base = cn(
    'flex h-10 min-w-0 items-center whitespace-nowrap text-[13px] leading-5',
    cellPad(c, n),
    first && 'sticky left-0 z-[1] bg-inherit',
    right && 'justify-end',
  );
  const text = raw ?? '';

  if (first) {
    const label = (
      <span className={cn('truncate', strong ? 'font-semibold' : 'font-[520]', 'text-foreground')}>{text}</span>
    );
    return (
      <div role="rowheader" className={base}>
        {askable ? (
          <button
            type="button"
            aria-label={`Tell me more about ${text}`}
            className="-mx-1 min-w-0 cursor-pointer rounded-md border-0 bg-transparent px-1 py-0.5 text-left text-inherit"
          >
            {label}
          </button>
        ) : (
          label
        )}
        <AnimatePresence initial={false}>
          {picked && (
            <motion.span
              className="ml-1.5 grid shrink-0 place-items-center text-brand"
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={springs.micro}
            >
              <Check size={14} strokeWidth={2.25} aria-label="Asked" />
            </motion.span>
          )}
        </AnimatePresence>
      </div>
    );
  }

  if (!present) {
    return (
      <div role="cell" className={base}>
        {streaming && <Skeleton className="h-3 w-10" />}
      </div>
    );
  }

  // Text streams in as it arrives; everything else waits until the cell is final.
  if (type === 'text') {
    return (
      <div role="cell" className={base}>
        <span className="truncate text-muted-foreground">{text}</span>
      </div>
    );
  }
  if (!final) {
    return (
      <div role="cell" className={base}>
        <Skeleton className="h-3 w-10" />
      </div>
    );
  }

  if (type === 'tag') {
    return (
      <div role="cell" className={base}>
        <motion.span
          className="rounded-md bg-surface-2 px-1.5 py-0.5 text-[11px] leading-3.5 text-muted-foreground"
          style={strong ? { background: 'var(--card)' } : undefined}
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={springs.micro}
        >
          {text}
        </motion.span>
      </div>
    );
  }

  if (type === 'date') {
    return (
      <div role="cell" className={base}>
        <motion.span className="tabular text-muted-foreground" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={tweens.fade}>
          {text}
        </motion.span>
      </div>
    );
  }

  const v = parseNum(text);
  if (v === null) {
    // Not a number after all (e.g. "n/a"): show it quietly.
    return (
      <div role="cell" className={base}>
        <span className="text-subtle">{text || '–'}</span>
      </div>
    );
  }

  if (type === 'delta') {
    const flat = v === 0;
    const good = v > 0 === (col?.upIsGood !== false);
    const tone = flat ? 'var(--fg-subtle)' : good ? 'var(--positive)' : 'var(--negative)';
    const Icon = flat ? ArrowRight : v > 0 ? ArrowUpRight : ArrowDownRight;
    return (
      <div role="cell" className={base}>
        <span className="inline-flex items-center gap-0.5 font-[520]" style={{ color: tone }}>
          <Icon size={13} strokeWidth={2} aria-hidden />
          <span className="sr-only">{v > 0 ? 'up' : v < 0 ? 'down' : 'unchanged'}</span>
          <Num value={Math.abs(v)} decimals={decimals} prefix={str(col?.prefix) || undefined} suffix={str(col?.suffix) || undefined} />
        </span>
      </div>
    );
  }

  const number = (
    <Num
      value={v}
      decimals={decimals}
      prefix={str(col?.prefix) || undefined}
      suffix={str(col?.suffix) || undefined}
      className={cn('text-foreground', strong && 'font-semibold')}
    />
  );

  if (col?.bar === true) {
    const pct = max > 0 ? Math.max(0, Math.min(1, v / max)) * 100 : 0;
    return (
      <div role="cell" className={cn(base, 'gap-3')}>
        <div className="relative h-1.5 min-w-16 flex-1" aria-hidden>
          <motion.div
            className="absolute inset-y-0 left-0 rounded-[3px]"
            style={{ background: 'var(--chart-1)', opacity: strong ? 1 : 0.85 } satisfies CSSProperties}
            initial={{ width: '0%' }}
            animate={{ width: `${pct}%` }}
            transition={springs.data}
          />
        </div>
        <span className="min-w-[4.5ch] text-right">{number}</span>
      </div>
    );
  }

  return (
    <div role="cell" className={base}>
      {number}
    </div>
  );
}

function track(col: Column | undefined, type: ColType | undefined, i: number, hasBar: boolean): string {
  if (i === 0) return hasBar ? 'minmax(8rem, max-content)' : 'minmax(8rem, 1fr)';
  if (type === 'number' && col?.bar === true) return 'minmax(11rem, 1fr)';
  return 'max-content';
}

function isRight(type: ColType, col: Column | undefined): boolean {
  return (type === 'number' && col?.bar !== true) || type === 'delta';
}

function cellPad(c: number, n: number): string {
  if (c === 0) return 'pl-5 pr-3';
  if (c === n - 1) return 'pl-3 pr-5';
  return 'px-3';
}

function defaultDir(type: ColType): Dir {
  return type === 'number' || type === 'delta' || type === 'date' ? 'desc' : 'asc';
}

