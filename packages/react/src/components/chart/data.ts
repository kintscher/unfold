import { CHART_TYPES, type chart, type PartialPropsOf } from '@unfold-ui/core';
import { inferDecimals } from '../../lib/format';
import { hasLaterKey, isNum, itemFinal, str } from '../../lib/stream';

export type ChartType = (typeof CHART_TYPES)[number];
export type ChartInput = PartialPropsOf<typeof chart>;

export interface Datum {
  label: string;
  /** One value per series; null until final. */
  values: Array<number | null>;
  final: boolean;
  /** The label has fully arrived (a later key exists, or the datum is final). */
  labelFinal: boolean;
}

export interface ChartModel {
  type?: ChartType;
  series: string[];
  data: Datum[];
  decimals: number;
  prefix?: string;
  suffix?: string;
  highlight?: string;
  /** All data points have arrived. */
  done: boolean;
}

export const MAX_SLICES = 5;

export function toModel(p: ChartInput, streaming: boolean): ChartModel {
  const type = CHART_TYPES.find((t) => t === p.type);
  const series = (p.series ?? []).map((s) => str(s?.name)).filter(Boolean);
  if (series.length === 0) series.push('Value');

  const raw = (p.data ?? []).filter((d): d is NonNullable<typeof d> => d != null);
  const done = !streaming || hasLaterKey(p, 'data');
  let data: Datum[] = raw.map((d, i) => {
    const final = itemFinal(i, raw.length, done);
    const values = final && Array.isArray(d.values) ? d.values.map((v) => (isNum(v) ? v : null)) : [];
    return { label: str(d.label), values, final, labelFinal: final || hasLaterKey(d, 'label') };
  });

  if (type === 'donut' && data.length > MAX_SLICES) {
    const head = data.slice(0, MAX_SLICES - 1);
    const rest = data.slice(MAX_SLICES - 1);
    const sum = rest.reduce((a, d) => a + (d.values[0] ?? 0), 0);
    const final = rest.every((d) => d.final);
    data = [...head, { label: 'Other', values: [sum], final, labelFinal: true }];
  }

  const all = data.flatMap((d) => d.values.filter(isNum));
  return {
    type,
    series,
    data,
    decimals: inferDecimals(all),
    prefix: str(p.prefix) || undefined,
    suffix: str(p.suffix) || undefined,
    highlight: str(p.highlight) || undefined,
    done,
  };
}

export function finalValues(model: ChartModel, s = 0): number[] {
  return model.data.flatMap((d) => (isNum(d.values[s]) ? [d.values[s] as number] : []));
}
