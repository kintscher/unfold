'use client';
import { AnimatePresence, motion } from 'motion/react';
import { formatNumber, inferDecimals, withAffixes } from '../../lib/format';
import { isNum } from '../../lib/stream';
import { seriesColor, springs, tweens } from '../../motion';
import type { ChartModel } from './data';

export function Legend({ series }: { series: string[] }) {
  if (series.length < 2) return null;
  return (
    <div className="mb-4 flex flex-wrap gap-x-4 gap-y-1 text-[12px] leading-4 text-muted-foreground">
      {series.map((name, i) => (
        <span key={i} className="inline-flex items-center gap-1.5">
          <span className="size-2 rounded-[2px]" style={{ background: seriesColor(i) }} />
          {name}
        </span>
      ))}
    </div>
  );
}

export function fmt(model: ChartModel, v: number, compact = false): string {
  return withAffixes(formatNumber(v, { decimals: model.decimals, compact }), model.prefix, model.suffix);
}

export function Tooltip({ title, rows, style }: { title: string; rows: { color: string; name: string; value: string }[]; style?: React.CSSProperties }) {
  return (
    <motion.div
      role="tooltip"
      className="pointer-events-none absolute z-20 min-w-32 rounded-lg bg-popover px-2.5 py-2 text-[12px] leading-4 shadow-[var(--shadow-popover)]"
      style={style}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={tweens.fade}
    >
      <div className="mb-1 font-[560] text-foreground">{title}</div>
      {rows.map((r, i) => (
        <div key={i} className="flex items-center justify-between gap-4 text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-[2px]" style={{ background: r.color }} />
            {r.name}
          </span>
          <span className="tabular font-[520] text-foreground">{r.value}</span>
        </div>
      ))}
    </motion.div>
  );
}

export function tooltipRows(model: ChartModel, index: number) {
  const d = model.data[index];
  if (!d) return [];
  return model.series.map((name, s) => ({
    color: seriesColor(s),
    name,
    value: isNum(d.values[s]) ? fmt(model, d.values[s] as number) : '–',
  }));
}

export function DataTable({ model }: { model: ChartModel }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left text-[13px] leading-5">
        <thead>
          <tr className="text-muted-foreground">
            <th className="py-1.5 pr-4 font-[520]">Label</th>
            {model.series.map((s, i) => (
              <th key={i} className="py-1.5 pl-4 text-right font-[520]">
                {s}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {model.data.map((d, i) => (
            <tr key={i} className="border-t border-border">
              <td className="py-1.5 pr-4">{d.label}</td>
              {model.series.map((_, s) => (
                <td key={s} className="tabular py-1.5 pl-4 text-right">
                  {isNum(d.values[s]) ? fmt(model, d.values[s] as number) : '–'}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Horizontal hairlines with compact tick labels in a left gutter. Ticks glide when the domain rescales. */
export function Grid({ ticks, min, max, gutter, height, format }: { ticks: number[]; min: number; max: number; gutter: number; height: number; format?: (t: number) => string }) {
  const pos = (t: number) => ((t - min) / (max - min || 1)) * 100;
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0" style={{ height }} aria-hidden>
      <AnimatePresence initial={false}>
        {ticks.map((t) => (
          <motion.div
            key={t}
            className="absolute inset-x-0 flex h-0 items-center"
            initial={{ opacity: 0, bottom: `${pos(t)}%` }}
            animate={{ opacity: 1, bottom: `${pos(t)}%` }}
            exit={{ opacity: 0, transition: { duration: 0.12 } }}
            transition={springs.data}
          >
            <span className="tabular pr-2 text-right text-[11px] leading-none text-subtle" style={{ width: gutter }}>
              {format ? format(t) : ''}
            </span>
            <span className="h-px flex-1 bg-border" />
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

/** Tick formatter: compact numbers, with short affixes like "$" and "%" kept. */
export function tickFormat(model: ChartModel, ticks: number[]) {
  const decimals = inferDecimals(ticks);
  const prefix = model.prefix && model.prefix.length <= 1 ? model.prefix : '';
  const suffix = model.suffix === '%' ? '%' : '';
  return (t: number) => `${prefix}${formatNumber(t, { compact: true, decimals })}${suffix}`;
}
