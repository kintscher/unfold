'use client';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { isNum } from '../../lib/stream';
import { enter, seriesColor, springs, tint, tweens } from '../../motion';
import { Num } from '../../primitives/num';
import { Skeleton, Swap, swapIn } from '../../primitives/skeleton';
import type { ChartModel } from './data';

const GHOSTS = [92, 74, 61, 48];

/**
 * Horizontal ranked bars: tinted bars with the label inside and the value in a
 * right-aligned tabular column. One series. While streaming, ghost rows hold
 * the space and each bar fills its ghost in place.
 */
export function Bars({ model }: { model: ChartModel }) {
  const [hover, setHover] = useState<number | null>(null);
  const values = model.data.map((d) => d.values[0]).filter(isNum);
  const max = Math.max(0, ...values) || 1;
  // Big ranges read better as 32.8K, 1M, 10M.
  const compact = max >= 100_000;
  const hl = model.highlight ? model.data.findIndex((d) => d.label === model.highlight) : -1;
  const color = seriesColor(0);
  const n = model.data.length;
  const rows = model.done ? n : Math.max(n, GHOSTS.length);

  return (
    <ul className="m-0 flex list-none flex-col gap-2 p-0" onPointerLeave={() => setHover(null)}>
      <AnimatePresence initial={false}>
        {Array.from({ length: rows }, (_, i) => {
          const d = model.data[i];
          const v = d?.values[0];
          const final = isNum(v);
          const strong = hl === -1 || hl === i;
          return (
            <motion.li
              key={i}
              className="flex items-center gap-4"
              initial={i < GHOSTS.length ? false : enter.initial}
              animate={{ ...enter.animate, opacity: hover !== null && hover !== i ? 0.45 : 1 }}
              exit={{ opacity: 0, transition: tweens.fade }}
              transition={{ ...springs.enter, opacity: tweens.fade }}
              onPointerEnter={() => final && setHover(i)}
            >
              <div className="relative h-8 min-w-0 flex-1">
                <AnimatePresence initial={false}>
                  {!final && (
                    <motion.div
                      key="ghost"
                      aria-hidden
                      className="absolute inset-y-0 left-0 rounded-md bg-ghost"
                      style={{ width: `${GHOSTS[i % GHOSTS.length]}%` }}
                      exit={{ opacity: 0 }}
                      transition={tweens.fade}
                    />
                  )}
                </AnimatePresence>
                <motion.div
                  className="absolute inset-y-0 left-0 rounded-md"
                  style={{ background: hl === -1 ? tint(color, 32) : strong ? tint(color, 62) : 'color-mix(in oklch, var(--foreground) 8%, transparent)' }}
                  initial={{ width: '0%' }}
                  animate={{ width: final ? `${Math.max(1.5, (Math.max(0, v as number) / max) * 100)}%` : '0%' }}
                  transition={springs.data}
                />
                {d?.labelFinal && d.label && (
                  <motion.span
                    className={`absolute inset-y-0 left-2.5 flex items-center truncate pr-2 text-[13px] leading-none ${strong ? 'font-[520] text-foreground' : 'text-muted-foreground'}`}
                    style={{ maxWidth: 'calc(100% - 10px)' }}
                    {...swapIn}
                  >
                    {d.label}
                  </motion.span>
                )}
              </div>
              <div className="flex w-16 shrink-0 justify-end text-[13px] font-[520] leading-none">
                <Swap ready={final} ghost={<Skeleton className="h-3 w-10" />} className="justify-items-end">
                  {final && (
                    <Num value={v} decimals={model.decimals} compact={compact} prefix={model.prefix} suffix={model.suffix} className={strong ? 'text-foreground' : 'text-muted-foreground'} />
                  )}
                </Swap>
              </div>
            </motion.li>
          );
        })}
      </AnimatePresence>
    </ul>
  );
}
