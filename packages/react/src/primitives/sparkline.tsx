'use client';
import { motion, useReducedMotion } from 'motion/react';
import { useId } from 'react';
import { monotonePath, type Point } from '../lib/curve';
import { useMeasure } from '../lib/use-measure';
import { tweens } from '../motion';

/** Neutral history line; the last segment and end dot carry the accent. Draws on once. */
export function Sparkline({ values, color = 'var(--chart-1)', height = 28 }: { values: number[]; color?: string; height?: number }) {
  const gid = useId().replace(/:/g, '');
  const reduce = useReducedMotion();
  const [ref, { width }] = useMeasure<HTMLDivElement>();
  const min = Math.min(...values);
  const max = Math.max(...values);
  const pad = 4;
  const pts: Point[] = values.map((v, i) => [
    values.length === 1 ? width : (i / (values.length - 1)) * (width - pad),
    pad + (1 - (v - min) / (max - min || 1)) * (height - pad * 2),
  ]);
  const d = monotonePath(pts);
  const tail = pts.length > 1 ? monotonePath(pts.slice(-2)) : '';
  const end = pts[pts.length - 1];

  return (
    <div ref={ref} style={{ height }} aria-hidden>
      {width > 0 && (
        <svg width={width} height={height} className="block overflow-visible">
          <defs>
            <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.16} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
            <clipPath id={`${gid}-c`}>
              <motion.rect
                x={0}
                y={-8}
                height={height + 16}
                initial={{ width: reduce ? width + 8 : 0 }}
                animate={{ width: width + 8 }}
                transition={tweens.sparkline}
              />
            </clipPath>
          </defs>
          <g clipPath={`url(#${gid}-c)`}>
            {pts.length > 1 && <path d={`${d}L${end![0]},${height}L0,${height}Z`} fill={`url(#${gid})`} />}
            <path d={d} fill="none" stroke="var(--fg-faint)" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
            {tail && <path d={tail} fill="none" stroke={color} strokeWidth={1.5} strokeLinecap="round" />}
          </g>
          {end && (
            <motion.circle
              cx={end[0]}
              cy={end[1]}
              r={3}
              fill={color}
              stroke="var(--card)"
              strokeWidth={2}
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: reduce ? 0 : 0.55, duration: 0.2 }}
            />
          )}
        </svg>
      )}
    </div>
  );
}
