'use client';
import type { PartialPropsOf, statGrid } from '@unfold-ui/core';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowDownRight, ArrowRight, ArrowUpRight } from 'lucide-react';
import { useState } from 'react';
import { cn } from '../../lib/cn';
import { formatNumber } from '../../lib/format';
import { hasLaterKey, isNum, itemFinal, str } from '../../lib/stream';
import { useMeasure } from '../../lib/use-measure';
import { enter, springs, tweens } from '../../motion';
import { Frame } from '../../primitives/frame';
import { Num } from '../../primitives/num';
import { Skeleton, Swap } from '../../primitives/skeleton';
import { Sparkline } from '../../primitives/sparkline';
import { StreamText, visibleText } from '../../primitives/stream-text';
import type { UnfoldComponentProps } from '../../types';

type Props = PartialPropsOf<typeof statGrid>;
type Stat = NonNullable<NonNullable<Props['stats']>[number]>;

const TILE_H = 112;
/** Dividers are drawn per tile, so an unfilled cell never shows as a solid block. */
const DIVIDERS = 'shadow-[1px_0_0_0_var(--border),0_1px_0_0_var(--border)]';

/** Final layout: 2 or 4 numbers sit in two columns, everything else in three. */
function columnsFor(n: number, width: number, done: boolean): number {
  const desired = !done ? 3 : n <= 2 || n === 4 ? 2 : 3;
  return Math.max(1, Math.min(desired, Math.floor(width / 176) || 1));
}

export function StatGrid({ props, status }: UnfoldComponentProps<Props>) {
  const streaming = status === 'streaming';
  const stats = (props.stats ?? []).filter((s): s is Stat => s != null);
  const done = !streaming || hasLaterKey(props, 'stats');
  const [ref, { width }] = useMeasure<HTMLDivElement>();
  const cols = columnsFor(stats.length, width || 720, done);
  // While streaming, ghost tiles fill every started row; each number fills its ghost in place.
  // Leftover ghosts collapse at settle.
  const slots = done ? stats.length : Math.max(cols, Math.ceil(stats.length / cols) * cols);
  const rows = Math.max(1, Math.ceil(slots / cols));

  return (
    <Frame
      verb="Counting"
      kind="Key numbers"
      title={str(props.title)}
      titleExpected={!props.stats}
      source={str(props.source)}
      status={status}
      raw={props}
      reserve={16 + rows * TILE_H}
      bleed
    >
      <div ref={ref} className="grid border-t border-border" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        <AnimatePresence initial={false}>
          {Array.from({ length: slots }, (_, i) => {
            const stat = stats[i];
            const last = i === stats.length - 1;
            const span = last && done ? cols - (stats.length % cols || cols) + 1 : 1;
            return (
              <motion.div
                key={i}
                layout="position"
                className={cn('flex min-h-28 min-w-0 flex-col p-5', DIVIDERS)}
                style={{ gridColumn: `span ${span}` }}
                initial={i < cols ? false : enter.initial}
                animate={enter.animate}
                exit={{ opacity: 0, transition: tweens.fade }}
                transition={{ ...springs.enter, layout: springs.layout }}
              >
                <Tile stat={stat ?? {}} final={!!stat && itemFinal(i, stats.length, done)} />
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </Frame>
  );
}

function Tile({ stat, final }: { stat: Stat; final: boolean }) {
  const [rolled, setRolled] = useState(false);
  const label = str(stat.label);
  const labelFinal = final || hasLaterKey(stat, 'label');
  const valueReady = isNum(stat.value) && (final || hasLaterKey(stat, 'value'));
  const changeReady =
    isNum(stat.change) && (final || (hasLaterKey(stat, 'change') && ('upIsGood' in stat || 'trend' in stat || 'caption' in stat)));
  const trend = Array.isArray(stat.trend) ? stat.trend.filter(isNum) : [];
  const trendReady = trend.length > 1 && (final || hasLaterKey(stat, 'trend'));
  const suffix = str(stat.suffix);
  const decimals = isNum(stat.decimals) ? Math.max(0, Math.min(3, stat.decimals)) : 0;
  const caption = str(stat.caption);

  return (
    <>
      <div className="h-[18px] text-[13px] leading-[18px] text-muted-foreground">
        <Swap ready={visibleText(label, labelFinal) !== ''} ghost={<Skeleton className="mt-[3px] h-3 w-24" />}>
          <div className="truncate">
            <StreamText text={label} final={labelFinal} />
          </div>
        </Swap>
      </div>

      <div className="mt-1.5 h-9">
        <Swap ready={valueReady} ghost={<Skeleton className="mt-1.5 h-6 w-24" />}>
          {valueReady && (
            <Num
              value={stat.value as number}
              decimals={decimals}
              prefix={str(stat.prefix) || undefined}
              suffix={suffix || undefined}
              onSettled={() => setRolled(true)}
              className={cn(
                'unfold-stretch text-[30px] font-semibold leading-9 tracking-[-0.03em] text-foreground',
                suffix !== '%' &&
                  '[&::part(suffix)]:pl-px [&::part(suffix)]:text-[17px] [&::part(suffix)]:font-[520] [&::part(suffix)]:tracking-[-0.01em] [&::part(suffix)]:text-muted-foreground',
              )}
            />
          )}
        </Swap>
      </div>

      <AnimatePresence>
        {changeReady && rolled && (
          <motion.div
            className="mt-2 flex items-center gap-2"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={springs.micro}
            style={{ transformOrigin: 'left center' }}
          >
            <DeltaChip change={stat.change as number} upIsGood={stat.upIsGood !== false} />
            {str(stat.changeLabel) && <span className="truncate text-[12px] leading-4 text-subtle">{str(stat.changeLabel)}</span>}
          </motion.div>
        )}
      </AnimatePresence>

      {trendReady && (
        <div className="mt-3">
          <Sparkline values={trend} />
        </div>
      )}

      {caption && (
        <p className="m-0 mt-auto pt-3 text-[12px] leading-4 text-subtle">
          <StreamText text={caption} final={final} />
        </p>
      )}
    </>
  );
}

function DeltaChip({ change, upIsGood }: { change: number; upIsGood: boolean }) {
  const flat = change === 0;
  const good = change > 0 === upIsGood;
  const tone = flat ? 'var(--fg-subtle)' : good ? 'var(--positive)' : 'var(--negative)';
  const Icon = flat ? ArrowRight : change > 0 ? ArrowUpRight : ArrowDownRight;
  return (
    <span
      className="tabular inline-flex h-5 items-center gap-0.5 rounded-md pl-1 pr-1.5 text-[12px] font-[520] leading-none"
      style={{ color: tone, background: `color-mix(in oklch, ${tone} 13%, transparent)` }}
    >
      <Icon size={13} strokeWidth={2} aria-hidden />
      <span className="sr-only">{change > 0 ? 'up' : change < 0 ? 'down' : 'unchanged'}</span>
      {formatNumber(Math.abs(change), { decimals: Number.isInteger(change) ? 0 : 1 })}%
    </span>
  );
}
