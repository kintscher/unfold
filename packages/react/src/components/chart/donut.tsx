'use client';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { isNum } from '../../lib/stream';
import { useTweenedNumbers } from '../../lib/use-tweened-numbers';
import { enter, seriesColor, springs, tweens } from '../../motion';
import { Num } from '../../primitives/num';
import { Skeleton, Swap } from '../../primitives/skeleton';
import type { ChartModel } from './data';
import { fmt } from './parts';

const SIZE = 184;
const RING = 16;
const R = SIZE / 2 - RING / 2;
const GAP = 2 / R; // 2px surface gap, in radians
const GHOST_ROWS = 3;
const SWEEP = { ...springs.data, bounce: 0 } as const;

function point(a: number): [number, number] {
  return [SIZE / 2 + R * Math.sin(a), SIZE / 2 - R * Math.cos(a)];
}
function arc(a0: number, a1: number): string {
  const span = Math.min(a1 - a0, Math.PI * 2 - 0.0001);
  const [x0, y0] = point(a0);
  const [x1, y1] = point(a0 + span);
  return `M${x0},${y0}A${R},${R} 0 ${span > Math.PI ? 1 : 0} 1 ${x1},${y1}`;
}

/** Parts of a whole. Slices sweep clockwise from 12 o'clock and re-flow as new slices arrive. */
export function Donut({ model }: { model: ChartModel }) {
  const [hover, setHover] = useState<number | null>(null);
  const values = model.data.map((d) => d.values[0]).filter(isNum);
  const total = values.reduce((a, v) => a + Math.max(0, v), 0) || 1;
  const fractions = useTweenedNumbers(
    values.map((v) => Math.max(0, v) / total),
    () => 0,
    SWEEP,
  );

  const colorOf = (i: number) =>
    model.data[i]?.label === 'Other' && i === model.data.length - 1 ? 'var(--fg-faint)' : seriesColor(i);

  const hl = model.highlight ? model.data.findIndex((d) => d.label === model.highlight) : -1;
  const largest = values.length ? values.indexOf(Math.max(...values)) : -1;
  const focus = hover ?? (hl >= 0 && isNum(model.data[hl]?.values[0]) ? hl : model.done ? largest : -1);
  const focusValue = focus >= 0 ? model.data[focus]?.values[0] : undefined;

  let a = 0;
  const slices = fractions.map((f, i) => {
    const a0 = a;
    a += f * Math.PI * 2;
    const span = a - a0;
    return { i, d: span > GAP * 1.5 ? arc(a0 + GAP / 2, a - GAP / 2) : null };
  });

  return (
    <div className="flex flex-wrap items-center gap-x-10 gap-y-6">
      <div className="relative shrink-0" style={{ width: SIZE, height: SIZE }}>
        <svg width={SIZE} height={SIZE} aria-hidden className="block">
          <circle cx={SIZE / 2} cy={SIZE / 2} r={R} fill="none" stroke="var(--ghost)" strokeWidth={RING} />
          {slices.map(({ i, d }) =>
            d ? (
              <motion.path
                key={i}
                d={d}
                fill="none"
                stroke={colorOf(i)}
                strokeWidth={RING}
                animate={{ opacity: hover !== null && hover !== i ? 0.32 : 1 }}
                transition={tweens.fade}
                onPointerEnter={() => setHover(i)}
                onPointerLeave={() => setHover(null)}
              />
            ) : null,
          )}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-8 text-center">
          <AnimatePresence mode="popLayout" initial={false}>
            {isNum(focusValue) ? (
              <motion.div key={focus} className="flex flex-col items-center" initial={{ opacity: 0, filter: 'blur(4px)' }} animate={{ opacity: 1, filter: 'blur(0px)' }} exit={{ opacity: 0, filter: 'blur(4px)' }} transition={tweens.fade}>
                <Num value={focusValue} decimals={model.decimals} prefix={model.prefix} suffix={model.suffix} className="text-[26px] font-semibold leading-8 tracking-[-0.03em]" />
                <span className="mt-0.5 max-w-24 truncate text-[12px] leading-4 text-muted-foreground">{model.data[focus]?.label}</span>
              </motion.div>
            ) : (
              <motion.div key="ghost" className="flex flex-col items-center gap-2" exit={{ opacity: 0 }}>
                <Skeleton className="h-5 w-14" />
                <Skeleton className="h-2.5 w-10" />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <ul className="m-0 flex min-w-48 flex-1 list-none flex-col gap-0.5 p-0" onPointerLeave={() => setHover(null)}>
        <AnimatePresence initial={false}>
          {Array.from({ length: model.done ? model.data.length : Math.max(model.data.length, GHOST_ROWS) }, (_, i) => {
            const d = model.data[i];
            const v = d?.values[0];
            return (
              <motion.li
                key={i}
                className="-mx-2 flex h-8 cursor-default items-center gap-2.5 rounded-md px-2 text-[13px] leading-none"
                initial={i < GHOST_ROWS ? false : enter.initial}
                animate={{ ...enter.animate, opacity: hover !== null && hover !== i ? 0.45 : 1 }}
                exit={{ opacity: 0, transition: tweens.fade }}
                transition={{ ...springs.enter, opacity: tweens.fade }}
                onPointerEnter={() => isNum(v) && setHover(i)}
              >
                <span className="size-2 shrink-0 rounded-[2px]" style={{ background: isNum(v) ? colorOf(i) : 'var(--ghost)', transition: 'background 300ms' }} />
                <Swap ready={!!d?.labelFinal && !!d.label} ghost={<Skeleton className="h-2.5 w-24" />} className="flex-1">
                  <span className="block truncate text-foreground">{d?.label}</span>
                </Swap>
                <span className="tabular text-muted-foreground">
                  <Swap ready={isNum(v)} ghost={<Skeleton className="h-2.5 w-8" />} className="justify-items-end">
                    {isNum(v) ? fmt(model, v) : null}
                  </Swap>
                </span>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>
    </div>
  );
}
