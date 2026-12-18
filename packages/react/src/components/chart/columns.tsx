'use client';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { isNum } from '../../lib/stream';
import { niceDomain, thinLabels } from '../../lib/scale';
import { useMeasure } from '../../lib/use-measure';
import { seriesColor, springs, tint, tweens } from '../../motion';
import { Num } from '../../primitives/num';
import { finalValues, type ChartModel } from './data';
import { Grid, Legend, Tooltip, tickFormat, tooltipRows } from './parts';

const H = 220;
const GUTTER = 40;
const GHOSTS = [42, 64, 50, 78, 58, 86];

/** Vertical columns. HTML bars (not SVG) so heights spring natively; only the data end is rounded. */
export function Columns({ model }: { model: ChartModel }) {
  const [ref, { width }] = useMeasure<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);

  const all = model.data.flatMap((d) => d.values.filter(isNum));
  const dom = niceDomain(all.length ? Math.min(...all) : 0, all.length ? Math.max(...all) : 1, 4);
  const pos = (v: number) => ((v - dom.min) / (dom.max - dom.min || 1)) * 100;
  const zero = pos(0);

  const n = model.data.length;
  // While streaming, ghost columns hold the slots; each value fills its ghost in place.
  // At settle the leftover ghosts fade and the bands widen on one spring.
  const slots = model.done ? n : Math.max(n, GHOSTS.length);
  const plotW = Math.max(0, width - GUTTER);
  const band = slots ? plotW / slots : 0;
  const sCount = model.series.length;
  const gap = sCount > 1 ? 2 : 0;
  const barW = Math.max(3, Math.min(24, (band * 0.65 - gap * (sCount - 1)) / sCount));
  const groupW = barW * sCount + gap * (sCount - 1);
  const keep = thinLabels(n, n * band, 44);

  const hl = model.highlight ? model.data.findIndex((d) => d.label === model.highlight) : -1;
  const first = finalValues(model);
  const maxIdx = first.length ? first.indexOf(Math.max(...first)) : -1;
  const labelIdx = hl >= 0 ? hl : model.done && sCount === 1 ? maxIdx : -1;

  const colorOf = (i: number, s: number) => {
    const c = seriesColor(s);
    return sCount === 1 && hl >= 0 && i !== hl ? tint(c, 38) : c;
  };

  return (
    <div>
      <Legend series={sCount > 1 ? model.series : []} />
      <div ref={ref} className="relative" style={{ height: H }} onPointerLeave={() => setHover(null)}>
        <Grid ticks={all.length ? dom.ticks : [0, 0.25, 0.5, 0.75, 1]} min={dom.min} max={dom.max} gutter={GUTTER} height={H} format={all.length ? tickFormat(model, dom.ticks) : undefined} />
        <div className="absolute inset-y-0 right-0" style={{ left: GUTTER }}>
          <AnimatePresence initial={false}>
            {Array.from({ length: slots }, (_, i) =>
              model.data[i]?.final ? null : (
                <motion.div
                  key={`g${i}`}
                  aria-hidden
                  className="absolute rounded-t-[4px] bg-ghost"
                  initial={false}
                  animate={{ left: (i + 0.5) * band - groupW / 2, width: groupW, bottom: `${zero}%`, opacity: 1 }}
                  exit={{ opacity: 0, transition: tweens.fade }}
                  transition={springs.data}
                  style={{ height: `${GHOSTS[i % GHOSTS.length]! * ((100 - zero) / 100)}%` }}
                />
              ),
            )}
          </AnimatePresence>
          {model.data.map((d, i) => {
            const center = (i + 0.5) * band;
            return (
              <div key={i}>
                {model.series.map((_, s) => {
                  const v = d.values[s];
                  const final = isNum(v);
                  const top = final ? pos(v) : zero;
                  const bottom = Math.min(top, zero);
                  const height = final ? Math.max(Math.abs(top - zero), 0.6) : 1.2;
                  return (
                    <motion.div
                      key={s}
                      className="absolute"
                      initial={{ height: '0%', bottom: `${zero}%`, left: center - groupW / 2 + s * (barW + gap), width: barW, opacity: 0 }}
                      animate={{
                        height: `${height}%`,
                        bottom: `${bottom}%`,
                        left: center - groupW / 2 + s * (barW + gap),
                        width: barW,
                        opacity: hover !== null && hover !== i ? 0.35 : 1,
                      }}
                      transition={{ ...springs.data, opacity: tweens.fade }}
                      style={{
                        background: final ? colorOf(i, s) : 'var(--ghost)',
                        borderRadius: final && v < 0 ? '0 0 4px 4px' : '4px 4px 0 0',
                      }}
                    />
                  );
                })}
                <AnimatePresence>
                  {i === labelIdx && isNum(d.values[0]) && (
                    <motion.div
                      className="pointer-events-none absolute -translate-x-1/2 text-[11px] font-[560] leading-none text-foreground"
                      style={{ left: center }}
                      initial={{ opacity: 0, bottom: `calc(${pos(d.values[0])}% + 2px)` }}
                      animate={{ opacity: 1, bottom: `calc(${pos(d.values[0])}% + 7px)` }}
                      exit={{ opacity: 0 }}
                      transition={springs.data}
                    >
                      <Num value={d.values[0]} decimals={model.decimals} prefix={model.prefix} suffix={model.suffix} />
                    </motion.div>
                  )}
                </AnimatePresence>
                {d.final && (
                  <div
                    className="absolute inset-y-0"
                    style={{ left: i * band, width: band }}
                    onPointerEnter={() => setHover(i)}
                  />
                )}
              </div>
            );
          })}
          <AnimatePresence>
            {hover !== null && model.data[hover]?.final && (
              <Tooltip
                key="tip"
                title={model.data[hover]!.label}
                rows={tooltipRows(model, hover)}
                style={tipPosition((hover + 0.5) * band, groupW, plotW, H)}
              />
            )}
          </AnimatePresence>
        </div>
      </div>
      <XLabels labels={model.data.map((d) => d.label)} keep={keep} x={(i) => (i + 0.5) * band} gutter={GUTTER} edgeAlign={false} />
    </div>
  );
}

export function tipPosition(x: number, markW: number, plotW: number, h: number): React.CSSProperties {
  const right = x + markW / 2 + 10;
  const flip = right + 150 > plotW;
  return {
    left: flip ? x - markW / 2 - 10 : right,
    top: Math.max(0, h / 2 - 48),
    transform: flip ? 'translateX(-100%)' : undefined,
  };
}

export function XLabels({ labels, keep, x, gutter, edgeAlign }: { labels: string[]; keep: Set<number>; x: (i: number) => number; gutter: number; edgeAlign: boolean }) {
  const last = labels.length - 1;
  return (
    <div className="relative mt-2 h-4" style={{ marginLeft: gutter }} aria-hidden>
      {labels.map((label, i) =>
        keep.has(i) && label ? (
          <motion.span
            key={i}
            className="absolute top-0 whitespace-nowrap text-[11px] leading-4 text-subtle"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, left: x(i) }}
            transition={{ ...springs.data, opacity: tweens.fade }}
            style={{
              left: x(i),
              transform: edgeAlign && i === 0 ? 'none' : edgeAlign && i === last && last > 0 ? 'translateX(-100%)' : 'translateX(-50%)',
            }}
          >
            {label}
          </motion.span>
        ) : null,
      )}
    </div>
  );
}
