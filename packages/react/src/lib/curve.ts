export type Point = readonly [number, number];

/** Monotone cubic interpolation (Fritsch–Carlson): smooth, never overshoots the data. */
export function monotonePath(points: readonly Point[]): string {
  const n = points.length;
  if (n === 0) return '';
  const p0 = points[0]!;
  if (n === 1) return `M${p0[0]},${p0[1]}`;
  if (n === 2) return `M${p0[0]},${p0[1]}L${points[1]![0]},${points[1]![1]}`;

  const dx: number[] = [];
  const slope: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    const a = points[i]!;
    const b = points[i + 1]!;
    const h = b[0] - a[0];
    dx.push(h);
    slope.push(h === 0 ? 0 : (b[1] - a[1]) / h);
  }
  const t: number[] = [slope[0]!];
  for (let i = 1; i < n - 1; i++) {
    const s0 = slope[i - 1]!;
    const s1 = slope[i]!;
    if (s0 * s1 <= 0) t.push(0);
    else {
      const h0 = dx[i - 1]!;
      const h1 = dx[i]!;
      const w1 = 2 * h1 + h0;
      const w2 = h1 + 2 * h0;
      t.push((w1 + w2) / (w1 / s0 + w2 / s1));
    }
  }
  t.push(slope[n - 2]!);

  let d = `M${p0[0]},${p0[1]}`;
  for (let i = 0; i < n - 1; i++) {
    const a = points[i]!;
    const b = points[i + 1]!;
    const h = dx[i]! / 3;
    d += `C${a[0] + h},${a[1] + t[i]! * h} ${b[0] - h},${b[1] - t[i + 1]! * h} ${b[0]},${b[1]}`;
  }
  return d;
}
