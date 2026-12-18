'use client';
import { AnimatePresence, motion } from 'motion/react';
import { useId, useState, type PointerEvent } from 'react';
import { monotonePath, type Point } from '../../lib/curve';
import { isNum } from '../../lib/stream';
import { niceDomain, thinLabels } from '../../lib/scale';
import { useMeasure } from '../../lib/use-measure';
import { useTweenedPoints } from '../../lib/use-tweened-points';
import { seriesColor, springs, tweens } from '../../motion';
import { Num } from '../../primitives/num';
import { XLabels, tipPosition } from './columns';
import type { ChartModel } from './data';
import { Grid, Legend, Tooltip, tickFormat, tooltipRows } from './parts';

const H = 220;
const GUTTER = 40;
const PAD_R = 6;
/** While streaming, the x axis holds room for at least this many points, so the line draws rightward instead of re-squeezing on every point. */
const RESERVED_POINTS = 8;
const STREAM = { type: 'spring', visualDuration: 0.4, bounce: 0 } as const;
/** The settle beat: one spring stretches the line to the full width. */
const STRETCH = { ...springs.data, bounce: 0 } as const;

/**
 * Line and area charts. While streaming, the line draws rightward into reserved
 * space; each new point grows out of the previous one behind an amber head.
 * When the data is complete, one spring stretches it to the full width and the
 * head settles into the series color.
 */
export function Lines({ model, area, live }: { model: ChartModel; area: boolean; live: boolean }) {
  const gid = useId().replace(/:/g, '');
  const [ref, { width }] = useMeasure<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);

  const all = model.data.flatMap((d) => d.values.filter(isNum));
  const dom = niceDomain(all.length ? Math.min(...all) : 0, all.length ? Math.max(...all) : 1, 4);
  const n = model.data.length;
  const slots = live ? Math.max(n, RESERVED_POINTS) : n;
  const plotW = Math.max(0, width - GUTTER - PAD_R);
  const x = (i: number) => (slots <= 1 ? 0 : (i / (slots - 1)) * plotW);
  const y = (v: number) => H - ((v - dom.min) / (dom.max - dom.min || 1)) * H;

  const target: Point[][] = model.series.map((_, s) =>
    model.data.flatMap((d, i): Point[] => (isNum(d.values[s]) ? [[x(i), y(d.values[s] as number)]] : [])),
  );
  const shown = useTweenedPoints(width ? target : [], live ? STREAM : STRETCH);
  const empty = target.every((pts) => pts.length < 2);

  const heroIdx = model.series.findIndex((s) => s === model.highlight);
  const pointIdx = heroIdx === -1 && model.highlight ? model.data.findIndex((d) => d.label === model.highlight) : -1;
  const colorOf = (s: number) => (heroIdx >= 0 && s !== heroIdx ? 'var(--fg-faint)' : seriesColor(s));
  const lastFinal = target[0] ? target[0].length - 1 : -1;

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (lastFinal < 0 || plotW <= 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const i = Math.round((px / plotW) * Math.max(1, slots - 1));
    setHover(Math.max(0, Math.min(lastFinal, i)));
  };

  const keep = thinLabels(n, slots > 1 ? ((n - 1) / (slots - 1)) * plotW + 56 : plotW, 56);
  const endLabels = !live && model.series.length <= 2;

  return (
    <div>
      <Legend series={model.series} />
      <div ref={ref} className="relative" style={{ height: H }}>
        <Grid ticks={all.length ? dom.ticks : [0, 0.25, 0.5, 0.75, 1]} min={dom.min} max={dom.max} gutter={GUTTER} height={H} format={all.length ? tickFormat(model, dom.ticks) : undefined} />
        <div className="absolute inset-y-0" style={{ left: GUTTER, right: PAD_R }} onPointerMove={onMove} onPointerLeave={() => setHover(null)}>
          <svg className="absolute inset-0 overflow-visible" width={plotW} height={H} aria-hidden>
            <defs>
              {model.series.map((_, s) => (
                <linearGradient key={s} id={`${gid}-${s}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={colorOf(s)} stopOpacity={0.28} />
                  <stop offset="100%" stopColor={colorOf(s)} stopOpacity={0} />
                </linearGradient>
              ))}
            </defs>
            {/* a ghost line holds the plot until the first segment can draw */}
            <AnimatePresence>
              {empty && plotW > 0 && (
                <motion.path
                  key="ghost"
                  d={`M0,${H * 0.72} C${plotW * 0.25},${H * 0.7} ${plotW * 0.35},${H * 0.48} ${plotW * 0.55},${H * 0.5} S${plotW * 0.85},${H * 0.3} ${plotW},${H * 0.22}`}
                  fill="none"
                  stroke="var(--ghost)"
                  strokeWidth={2}
                  strokeLinecap="round"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={tweens.fade}
                />
              )}
            </AnimatePresence>
            {area &&
              shown.map((pts, s) =>
                pts.length > 1 && (heroIdx === -1 || heroIdx === s) ? (
                  <path key={`a${s}`} d={`${monotonePath(pts)}L${pts[pts.length - 1]![0]},${H}L${pts[0]![0]},${H}Z`} fill={`url(#${gid}-${s})`} />
                ) : null,
              )}
            {shown.map((pts, s) => (
              <path
                key={`l${s}`}
                d={monotonePath(pts)}
                fill="none"
                stroke={colorOf(s)}
                strokeWidth={heroIdx >= 0 && s !== heroIdx ? 1.5 : 2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ))}
            {hover !== null && target[0]?.[hover] && (
              <line x1={target[0][hover][0]} x2={target[0][hover][0]} y1={0} y2={H} stroke="var(--border-strong)" strokeWidth={1} />
            )}
            {/* live head / settled end dots */}
            {shown.map((pts, s) => {
              const p = pts[pts.length - 1];
              if (!p || hover !== null) return null;
              return (
                <g key={`h${s}`}>
                  {live && (
                    <motion.circle
                      cx={p[0]}
                      cy={p[1]}
                      fill="var(--live)"
                      initial={{ r: 4, opacity: 0.45 }}
                      animate={{ r: 11, opacity: 0 }}
                      transition={{ duration: 1.2, repeat: Infinity, ease: 'easeOut' }}
                    />
                  )}
                  <circle
                    cx={p[0]}
                    cy={p[1]}
                    r={4}
                    fill={live ? 'var(--live)' : colorOf(s)}
                    stroke="var(--card)"
                    strokeWidth={2}
                    style={{ transition: 'fill 400ms cubic-bezier(.23,1,.32,1)' }}
                  />
                </g>
              );
            })}
            {!live && pointIdx >= 0 && shown[0]?.[pointIdx] && hover === null && (
              <circle cx={shown[0][pointIdx][0]} cy={shown[0][pointIdx][1]} r={4} fill={colorOf(0)} stroke="var(--card)" strokeWidth={2} />
            )}
            {hover !== null &&
              target.map((pts, s) =>
                pts[hover] ? <circle key={`c${s}`} cx={pts[hover][0]} cy={pts[hover][1]} r={4} fill={colorOf(s)} stroke="var(--card)" strokeWidth={2} /> : null,
              )}
          </svg>

          {/* end-value labels, rolled in once settled */}
          <AnimatePresence>
            {endLabels &&
              hover === null &&
              target.map((pts, s) => {
                const p = pts[pts.length - 1];
                const v = model.data[pts.length - 1]?.values[s];
                if (!p || !isNum(v)) return null;
                const above = p[1] > 28;
                return (
                  <motion.div
                    key={`e${s}`}
                    className="pointer-events-none absolute -translate-x-full whitespace-nowrap text-[12px] font-[560] leading-none text-foreground"
                    style={{ left: p[0] + 4, top: above ? p[1] - 24 : p[1] + 12 }}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ ...springs.enter, delay: 0.4 }}
                  >
                    <Num value={v} decimals={model.decimals} prefix={model.prefix} suffix={model.suffix} />
                  </motion.div>
                );
              })}
            {!live && pointIdx >= 0 && hover === null && target[0]?.[pointIdx] && pointIdx !== lastFinal && (
              <motion.div
                key="pt"
                className="pointer-events-none absolute -translate-x-1/2 whitespace-nowrap text-[12px] font-[560] leading-none text-foreground"
                style={{ left: target[0][pointIdx][0], top: target[0][pointIdx][1] - 22 }}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={springs.enter}
              >
                <Num value={model.data[pointIdx]!.values[0] as number} decimals={model.decimals} prefix={model.prefix} suffix={model.suffix} />
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {hover !== null && target[0]?.[hover] && (
              <Tooltip key="tip" title={model.data[hover]!.label} rows={tooltipRows(model, hover)} style={tipPosition(target[0][hover][0], 8, plotW, H)} />
            )}
          </AnimatePresence>
        </div>
      </div>
      <XLabels labels={model.data.map((d) => d.label)} keep={keep} x={x} gutter={GUTTER} edgeAlign />
    </div>
  );
}

