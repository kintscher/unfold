export interface NiceDomain {
  min: number;
  max: number;
  ticks: number[];
}

function niceStep(range: number, count: number): number {
  const raw = range / Math.max(1, count);
  const mag = 10 ** Math.floor(Math.log10(raw));
  const norm = raw / mag;
  const nice = norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 5 ? 5 : 10;
  return nice * mag;
}

/** Round a [min, max] extent out to clean tick values. Always includes 0. */
export function niceDomain(minValue: number, maxValue: number, count = 4): NiceDomain {
  let lo = Math.min(0, minValue);
  let hi = Math.max(0, maxValue);
  if (!Number.isFinite(lo) || !Number.isFinite(hi)) return { min: 0, max: 1, ticks: [0, 1] };
  if (hi === lo) hi = lo + 1;
  const step = niceStep(hi - lo, count);
  lo = Math.floor(lo / step) * step;
  hi = Math.ceil(hi / step) * step;
  const ticks: number[] = [];
  for (let v = lo; v <= hi + step / 2; v += step) ticks.push(Number(v.toPrecision(12)));
  return { min: lo, max: hi, ticks };
}

export function linear(domain: [number, number], range: [number, number]) {
  const [d0, d1] = domain;
  const [r0, r1] = range;
  const k = d1 === d0 ? 0 : (r1 - r0) / (d1 - d0);
  return (v: number) => r0 + (v - d0) * k;
}

/** Indices of x labels to show so they don't collide. Always keeps first and last. */
export function thinLabels(count: number, width: number, minGap = 56): Set<number> {
  const keep = new Set<number>();
  if (count === 0) return keep;
  const maxLabels = Math.max(2, Math.floor(width / minGap));
  const step = Math.max(1, Math.ceil(count / maxLabels));
  for (let i = 0; i < count; i += step) keep.add(i);
  keep.add(count - 1);
  // drop the label just before the last one if it would crowd it
  if (step > 1 && (count - 1) % step !== 0) keep.delete(Math.floor((count - 1) / step) * step);
  keep.add(0);
  return keep;
}
