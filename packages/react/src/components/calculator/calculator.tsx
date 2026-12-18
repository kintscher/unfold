'use client';
import { evaluateFormula, type calculator as calculatorSpec, type PartialPropsOf } from '@unfold-ui/core';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useId, useRef, useState, type PointerEvent } from 'react';
import { cn } from '../../lib/cn';
import { formatNumber } from '../../lib/format';
import { niceDomain, type NiceDomain } from '../../lib/scale';
import { hasLaterKey, isNum, itemFinal, str } from '../../lib/stream';
import { useMeasure } from '../../lib/use-measure';
import { enter, springs, tweens } from '../../motion';
import { Frame } from '../../primitives/frame';
import { Num } from '../../primitives/num';
import { Skeleton } from '../../primitives/skeleton';
import { Slider } from '../../primitives/slider';
import type { UnfoldComponentProps } from '../../types';
import { affix, SendAction, stepDecimals } from './action';
import { useSmoothed } from './use-smoothed';

type Props = PartialPropsOf<typeof calculatorSpec>;
type RawInput = NonNullable<NonNullable<Props['inputs']>[number]>;
type RawOutput = NonNullable<NonNullable<Props['outputs']>[number]>;

interface InputModel {
  id: string;
  label: string;
  prefix?: string;
  suffix?: string;
  min: number;
  max: number;
  step: number;
  decimals: number;
  /** min and max are final: the slider can be drawn. */
  ready: boolean;
  /** The streamed starting value, once final. */
  value: number | null;
}

interface OutputModel {
  id: string;
  label: string;
  prefix?: string;
  suffix?: string;
  decimals: number | null;
  primary: boolean;
  /** The formula, once final. */
  formula: string | null;
}

const SAMPLES = 48;
const H = 168;
const GUTTER = 48;
const PAD_R = 10;
const NEUTRAL = 'var(--fg-faint)';
const GHOST_INPUTS = 3;
const GHOST_OUTPUTS = 2;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const autoStep = (span: number) => 10 ** Math.floor(Math.log10(Math.max(span, 1e-9) / 100));
const unit = (s?: string) => (s && /^[A-Za-z]/.test(s) ? ` ${s}` : s) || undefined;

function readInputs(raw: RawInput[], done: boolean): InputModel[] {
  return raw.map((inp, i) => {
    const final = itemFinal(i, raw.length, done);
    const min = isNum(inp.min) ? inp.min : 0;
    const max = isNum(inp.max) ? inp.max : 1;
    const ready = (final || hasLaterKey(inp, 'max')) && isNum(inp.min) && isNum(inp.max) && max > min;
    const step = isNum(inp.step) && inp.step > 0 && (final || hasLaterKey(inp, 'step')) ? inp.step : autoStep(max - min);
    const valueFinal = isNum(inp.value) && (final || hasLaterKey(inp, 'value'));
    return {
      id: final || hasLaterKey(inp, 'id') ? str(inp.id).trim() : '',
      label: str(inp.label),
      prefix: str(inp.prefix) || undefined,
      suffix: str(inp.suffix) || undefined,
      min,
      max,
      step,
      decimals: stepDecimals(step),
      ready,
      value: ready && valueFinal ? clamp(inp.value as number, min, max) : null,
    };
  });
}

function readOutputs(raw: RawOutput[], done: boolean): OutputModel[] {
  return raw.map((o, i) => {
    const final = itemFinal(i, raw.length, done);
    const formula = str(o.formula).trim();
    return {
      id: final || hasLaterKey(o, 'id') ? str(o.id).trim() : '',
      label: str(o.label),
      prefix: str(o.prefix) || undefined,
      suffix: str(o.suffix) || undefined,
      decimals: isNum(o.decimals) ? clamp(Math.round(o.decimals), 0, 4) : null,
      primary: o.primary === true,
      formula: formula && (final || hasLaterKey(o, 'formula')) ? formula : null,
    };
  });
}

/** Outputs in order; each may use the inputs and any earlier output. */
function evaluateAll(outputs: OutputModel[], scope: Record<string, number>): number[] {
  const s: Record<string, number> = { ...scope };
  return outputs.map((o) => {
    if (!o.formula) return NaN;
    const v = evaluateFormula(o.formula, s);
    if (o.id && Number.isFinite(v)) s[o.id] = v;
    return v;
  });
}

const autoDecimals = (v: number) => (!Number.isFinite(v) || Math.abs(v) >= 100 ? 0 : 2);

function joinList(items: string[]) {
  return items.length <= 1 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

/**
 * A what-if calculator. Sliders appear as their ranges arrive and glide to the
 * user's numbers; results roll in once their formulas are complete, then follow
 * every drag. An optional curve shows a result across one input and doubles as
 * a scrubber.
 */
export function Calculator({ props, status, send }: UnfoldComponentProps<Props>) {
  const streaming = status === 'streaming';
  const rawInputs = (props.inputs ?? []).filter((x): x is RawInput => x != null);
  const rawOutputs = (props.outputs ?? []).filter((x): x is RawOutput => x != null);
  const inputsDone = !streaming || hasLaterKey(props, 'inputs');
  const outputsDone = !streaming || hasLaterKey(props, 'outputs');
  const inputs = readInputs(rawInputs, inputsDone);
  const outputs = readOutputs(rawOutputs, outputsDone);

  const [overrides, setOverrides] = useState<Record<string, number>>({});
  const [scrubbing, setScrubbing] = useState(false);
  const [sent, setSent] = useState(false);

  // a replay re-streams from scratch: forget local drags
  const prevStatus = useRef(status);
  useEffect(() => {
    if (status === 'streaming' && prevStatus.current !== 'streaming') setOverrides({});
    prevStatus.current = status;
  }, [status]);

  const defaults: Record<string, number> = {};
  const values: Record<string, number> = {};
  for (const inp of inputs) {
    if (!inp.id || inp.value === null) continue;
    defaults[inp.id] = inp.value;
    values[inp.id] = clamp(overrides[inp.id] ?? inp.value, inp.min, inp.max);
  }
  const allInputsKnown = inputsDone && inputs.every((i) => i.value !== null);
  const results = allInputsKnown ? evaluateAll(outputs, values) : outputs.map(() => NaN);
  const baseline = allInputsKnown ? evaluateAll(outputs, defaults) : results;
  const decimalsOf = (i: number) => outputs[i]!.decimals ?? autoDecimals(baseline[i] ?? NaN);

  const flagged = outputs.findIndex((o) => o.primary);
  const primaryIdx = outputs.length ? (flagged >= 0 ? flagged : 0) : -1;
  const secondary = outputs.map((o, i) => ({ o, i })).filter(({ i }) => i !== primaryIdx);

  const setValue = (id: string, v: number) => setOverrides((o) => ({ ...o, [id]: v }));

  // the curve: sweep one input, hold the others
  const curve = props.curve;
  const curveFinal = !!curve && (!streaming || hasLaterKey(props, 'curve'));
  const xInput = curveFinal ? inputs.find((i) => i.id && i.id === str(curve.x).trim() && i.ready && i.value !== null) : undefined;
  const yIdx = curveFinal && Array.isArray(curve.y)
    ? curve.y
        .map((id) => outputs.findIndex((o) => o.id && o.id === str(id).trim() && o.formula))
        .filter((i, k, arr) => i >= 0 && arr.indexOf(i) === k)
        .slice(0, 2)
    : [];
  let samples: { x: number; ys: number[] }[] = [];
  if (xInput && yIdx.length && allInputsKnown) {
    for (let k = 0; k < SAMPLES; k++) {
      const x = xInput.min + ((xInput.max - xInput.min) * k) / (SAMPLES - 1);
      const r = evaluateAll(outputs, { ...values, [xInput.id]: x });
      const ys = yIdx.map((i) => r[i]!);
      if (ys.every(Number.isFinite)) samples.push({ x, ys });
    }
  }
  if (samples.length < 2) samples = [];
  const curveOn = !!xInput && samples.length > 0 && yIdx.every((i) => Number.isFinite(results[i]!));

  const canSend = !!send && !streaming && status !== 'error' && allInputsKnown && results.some(Number.isFinite);
  const sendNumbers = () => {
    if (!send || sent) return;
    const ins = inputs
      .filter((i) => i.id && values[i.id] !== undefined)
      .map((i) => {
        const v = values[i.id]!;
        return `${i.label} = ${affix(formatNumber(v, { decimals: Number.isInteger(v) ? 0 : i.decimals }), i.prefix, i.suffix)}`;
      });
    const outs = outputs
      .map((o, i) => ({ o, v: results[i]!, d: decimalsOf(i) }))
      .filter(({ v }) => Number.isFinite(v))
      .map(({ o, v, d }) => `${o.label} = ${affix(formatNumber(v, { decimals: d }), o.prefix, o.suffix)}`);
    setSent(true);
    send(`I tried ${joinList(ins)}. That gives ${joinList(outs)}. What do you make of these numbers?`);
  };

  const inputSlots = inputsDone ? inputs.length : Math.max(inputs.length, GHOST_INPUTS);
  const outputSlots = outputsDone ? secondary.length : Math.max(secondary.length, GHOST_OUTPUTS);

  return (
    <Frame
      verb="Calculating"
      kind="Calculator"
      title={str(props.title)}
      subtitle={str(props.subtitle)}
      source={str(props.source)}
      status={status}
      raw={props}
      reserve={264}
      table={allInputsKnown && outputs.length ? <CalculatorTable inputs={inputs} values={values} outputs={outputs} results={results} decimalsOf={decimalsOf} /> : undefined}
    >
      <div className="flex flex-col gap-5 sm:grid sm:grid-cols-2 sm:gap-x-10 sm:gap-y-0">
        {/* results: first on phones, right column on wider frames */}
        <div className="min-w-0 sm:col-start-2 sm:row-start-1">
          {primaryIdx >= 0 ? (
            <motion.div {...enter}>
              <div className="truncate text-[13px] leading-[18px] text-muted-foreground">{outputs[primaryIdx]!.label || '\u00a0'}</div>
              <div className="mt-2 flex h-10 items-end">
                <ResultValue
                  value={results[primaryIdx]!}
                  known={!!outputs[primaryIdx]!.formula && allInputsKnown}
                  decimals={decimalsOf(primaryIdx)}
                  prefix={outputs[primaryIdx]!.prefix}
                  suffix={outputs[primaryIdx]!.suffix}
                  className="unfold-stretch text-[clamp(30px,7vw,40px)] font-semibold leading-none tracking-[-0.035em] text-foreground"
                  skeleton="h-9 w-44 rounded-lg"
                />
              </div>
            </motion.div>
          ) : (
            <div aria-hidden>
              <Skeleton className="mt-1 h-3 w-24" />
              <Skeleton className="mt-3 h-9 w-44 rounded-lg" />
            </div>
          )}
          {outputSlots > 0 && (
            <dl className="m-0 mt-4 flex flex-col border-t border-border">
              {Array.from({ length: outputSlots }, (_, k) => {
                const item = secondary[k];
                if (!item) {
                  return (
                    <div key={k} className="flex h-10 items-center justify-between gap-4 border-b border-border last:border-b-0" aria-hidden>
                      <Skeleton className="h-3 w-24" />
                      <Skeleton className="h-3 w-16" />
                    </div>
                  );
                }
                const { o, i } = item;
                return (
                  <motion.div key={k} className="flex min-h-10 items-center justify-between gap-4 border-b border-border py-2 last:border-b-0" {...enter}>
                    <dt className="min-w-0 truncate text-[13px] leading-[18px] text-muted-foreground">{o.label || '\u00a0'}</dt>
                    <dd className="m-0 shrink-0 text-[15px] font-[520] leading-5 tracking-[-0.01em] text-foreground">
                      <ResultValue
                        value={results[i]!}
                        known={!!o.formula && allInputsKnown}
                        decimals={decimalsOf(i)}
                        prefix={o.prefix}
                        suffix={o.suffix}
                        skeleton="h-3 w-16"
                      />
                    </dd>
                  </motion.div>
                );
              })}
            </dl>
          )}
        </div>

        {/* assumptions */}
        <div className="flex min-w-0 flex-col sm:col-start-1 sm:row-start-1">
          {Array.from({ length: inputSlots }, (_, k) => {
            const inp = inputs[k];
            if (!inp) return <GhostInput key={k} />;
            const v = inp.id && values[inp.id] !== undefined ? values[inp.id]! : null;
            const text = v !== null ? affix(formatNumber(v, { decimals: inp.decimals }), inp.prefix, inp.suffix) : '';
            return (
              <motion.div key={k} className="min-w-0" {...enter}>
                <div className="flex items-baseline justify-between gap-3 text-[13px] leading-[18px]">
                  <span className="min-w-0 truncate text-muted-foreground">{inp.label || '\u00a0'}</span>
                  {v !== null ? <span className="tabular shrink-0 font-[520] text-foreground">{text}</span> : <Skeleton className="h-3 w-10" />}
                </div>
                {inp.ready ? (
                  <Slider
                    label={inp.label || 'Value'}
                    min={inp.min}
                    max={inp.max}
                    step={inp.step}
                    value={v ?? inp.min}
                    showThumb={v !== null}
                    valueText={text || undefined}
                    instant={scrubbing && inp.id === xInput?.id}
                    onChange={inp.id ? (nv) => setValue(inp.id, nv) : undefined}
                    className="-mb-1"
                  />
                ) : (
                  <GhostTrack />
                )}
              </motion.div>
            );
          })}
        </div>
      </div>

      {curve != null &&
        (curveOn && xInput ? (
          <Curve
            xInput={xInput}
            xValue={values[xInput.id]!}
            samples={samples}
            current={yIdx.map((i) => results[i]!)}
            series={yIdx.map((i, s) => ({ label: outputs[i]!.label, color: s === 0 ? 'var(--chart-1)' : NEUTRAL, prefix: outputs[i]!.prefix, suffix: outputs[i]!.suffix, decimals: decimalsOf(i) }))}
            valueAt={(x) => {
              const r = evaluateAll(outputs, { ...values, [xInput.id]: x });
              return yIdx.map((i) => r[i]!);
            }}
            onScrub={(x) => setValue(xInput.id, x)}
            onScrubbing={setScrubbing}
          />
        ) : streaming ? (
          <Skeleton className="mt-6 h-[196px] w-full rounded-lg" />
        ) : null)}

      {str(props.note) && <p className="m-0 mt-4 max-w-[64ch] text-[13px] leading-[19px] text-muted-foreground">{str(props.note)}</p>}

      <AnimatePresence initial={false}>
        {canSend && (
          <motion.div key="send" className="mt-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={tweens.fade}>
            <SendAction label="Ask about these numbers" sentLabel="Numbers sent" sent={sent} onClick={sendNumbers} />
          </motion.div>
        )}
      </AnimatePresence>
    </Frame>
  );
}

function ResultValue({
  value,
  known,
  decimals,
  prefix,
  suffix,
  className,
  skeleton,
}: {
  value: number;
  known: boolean;
  decimals: number;
  prefix?: string;
  suffix?: string;
  className?: string;
  skeleton: string;
}) {
  if (!known) return <Skeleton className={skeleton} />;
  if (!Number.isFinite(value)) {
    return (
      <span className={cn('text-faint', className)} title="This result couldn’t be computed">
        –
      </span>
    );
  }
  return <Num value={value} decimals={decimals} prefix={prefix} suffix={unit(suffix)} className={className} />;
}

function GhostTrack() {
  return (
    <div className="relative -mb-1 h-11" aria-hidden>
      <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-ghost" />
    </div>
  );
}

function GhostInput() {
  return (
    <div aria-hidden>
      <div className="flex h-[18px] items-center justify-between">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-3 w-10" />
      </div>
      <GhostTrack />
    </div>
  );
}

interface Series {
  label: string;
  color: string;
  prefix?: string;
  suffix?: string;
  decimals: number;
}

function Curve(props: {
  xInput: InputModel;
  xValue: number;
  samples: { x: number; ys: number[] }[];
  current: number[];
  series: Series[];
  valueAt: (x: number) => number[];
  onScrub: (x: number) => void;
  onScrubbing: (on: boolean) => void;
}) {
  const [ref, { width }] = useMeasure<HTMLDivElement>();
  const { series } = props;
  return (
    <motion.div className="mt-6" {...enter}>
      {series.length > 1 && (
        <div className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-[12px] leading-4 text-muted-foreground">
          {series.map((s, i) => (
            <span key={i} className="inline-flex items-center gap-1.5">
              <span className="size-2 rounded-[2px]" style={{ background: s.color }} />
              {s.label}
            </span>
          ))}
        </div>
      )}
      <div ref={ref} style={{ height: H + 24 }}>
        {width > 0 && <Plot {...props} width={width} />}
      </div>
    </motion.div>
  );
}

function Plot({
  xInput,
  xValue,
  samples,
  current,
  series,
  valueAt,
  onScrub,
  onScrubbing,
  width,
}: {
  xInput: InputModel;
  xValue: number;
  samples: { x: number; ys: number[] }[];
  current: number[];
  series: Series[];
  valueAt: (x: number) => number[];
  onScrub: (x: number) => void;
  onScrubbing: (on: boolean) => void;
  width: number;
}) {
  const reduce = useReducedMotion();
  const gid = useId().replace(/:/g, '');
  const plotW = Math.max(1, width - GUTTER - PAD_R);
  const span = xInput.max - xInput.min;

  // y domain with hysteresis: grow at once, shrink only when the curve uses
  // less than ~40% of it, so a drag visibly moves the line inside a steady frame
  const all = samples.flatMap((s) => s.ys).concat(current);
  const lo = Math.min(...all);
  const hi = Math.max(...all);
  const domRef = useRef<NiceDomain | null>(null);
  let dom = domRef.current;
  if (!dom || hi > dom.max || lo < dom.min || hi - Math.min(0, lo) < 0.4 * (dom.max - dom.min)) dom = niceDomain(lo, hi, 3);
  domRef.current = dom;

  const px = (x: number) => ((x - xInput.min) / span) * plotW;
  const py = (v: number) => H - ((v - dom.min) / (dom.max - dom.min || 1)) * H;

  const target: number[] = [];
  series.forEach((_, s) => samples.forEach((p) => target.push(px(p.x), py(p.ys[s]!))));
  target.push(px(xValue), ...current.map(py));
  const sm = useSmoothed(target);
  const n = samples.length;
  const lineOf = (s: number) => {
    let d = '';
    for (let k = 0; k < n; k++) d += `${k ? 'L' : 'M'}${sm[(s * n + k) * 2]!.toFixed(2)},${sm[(s * n + k) * 2 + 1]!.toFixed(2)}`;
    return d;
  };
  const mBase = series.length * n * 2;
  const mx = sm[mBase]!;

  // hover shows values; press-and-drag scrubs the swept input
  const [hoverX, setHoverX] = useState<number | null>(null);
  const pressed = useRef(false);
  const snap = (clientX: number, el: HTMLElement) => {
    const rect = el.getBoundingClientRect();
    const raw = xInput.min + clamp((clientX - rect.left) / plotW, 0, 1) * span;
    const v = xInput.min + Math.round((raw - xInput.min) / xInput.step) * xInput.step;
    return clamp(Number(v.toFixed(6)), xInput.min, xInput.max);
  };
  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    pressed.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    onScrubbing(true);
    setHoverX(null);
    onScrub(snap(e.clientX, e.currentTarget));
  };
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const v = snap(e.clientX, e.currentTarget);
    if (pressed.current) onScrub(v);
    else if (e.pointerType === 'mouse') setHoverX(v);
  };
  const onUp = (e: PointerEvent<HTMLDivElement>) => {
    if (!pressed.current) return;
    pressed.current = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    onScrubbing(false);
  };

  const fx = (v: number) => affix(formatNumber(v, { decimals: xInput.decimals }), xInput.prefix, xInput.suffix);
  /** Axis ends drop needless zeros: 0% … 12%, not 0.0% … 12.0%. */
  const fxEnd = (v: number) => affix(formatNumber(v, { decimals: Number.isInteger(v) ? 0 : xInput.decimals }), xInput.prefix, xInput.suffix);
  const fy = (v: number, s: Series) => affix(formatNumber(v, { decimals: s.decimals, compact: true }), s.prefix, s.suffix);
  const tick = (v: number) => affix(formatNumber(v, { compact: true, decimals: Number.isInteger(v) ? 0 : 1 }), series[0]?.prefix, series[0]?.suffix);
  const hoverVals = hoverX !== null ? valueAt(hoverX) : null;
  const hx = hoverX !== null ? px(hoverX) : 0;
  const nearMin = mx < 48;
  const nearMax = mx > plotW - 48;

  return (
    <div className="relative" style={{ height: H + 24 }}>
      {/* grid + y ticks */}
      {dom.ticks.map((t) => (
        <div key={t} className="pointer-events-none absolute inset-x-0" style={{ top: py(t) }} aria-hidden>
          <div className="absolute border-t border-border" style={{ left: GUTTER, right: 0 }} />
          <div className="tabular absolute -translate-y-1/2 pr-2 text-right text-[11px] leading-none text-subtle" style={{ left: 0, width: GUTTER }}>
            {tick(t)}
          </div>
        </div>
      ))}

      <svg className="pointer-events-none absolute overflow-visible" style={{ left: GUTTER, top: 0 }} width={plotW} height={H} aria-hidden>
        <defs>
          <linearGradient id={`${gid}-a`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={series[0]?.color} stopOpacity={0.24} />
            <stop offset="100%" stopColor={series[0]?.color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <motion.path
          d={`${lineOf(0)}L${sm[(n - 1) * 2]!.toFixed(2)},${H}L${sm[0]!.toFixed(2)},${H}Z`}
          fill={`url(#${gid}-a)`}
          initial={reduce ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.35, ease: [0.23, 1, 0.32, 1] }}
        />
        {series.map((s, i) => (
          <motion.path
            key={i}
            d={lineOf(i)}
            fill="none"
            stroke={s.color}
            strokeWidth={i === 0 ? 2 : 1.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={reduce ? false : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ ...tweens.draw, delay: i * 0.08 }}
          />
        ))}
        {/* the current value: a hairline and a dot per series */}
        <motion.g initial={reduce ? false : { opacity: 0 }} animate={{ opacity: hoverX !== null ? 0.35 : 1 }} transition={{ duration: 0.3, delay: hoverX !== null ? 0 : 0.45 }}>
          <line x1={mx} x2={mx} y1={0} y2={H} stroke="var(--border-strong)" strokeWidth={1} />
          {series.map((s, i) => (
            <circle key={i} cx={mx} cy={sm[mBase + 1 + i]} r={i === 0 ? 4.5 : 3.5} fill={s.color} stroke="var(--card)" strokeWidth={2} />
          ))}
        </motion.g>
        {hoverVals && (
          <g>
            <line x1={hx} x2={hx} y1={0} y2={H} stroke="var(--border-strong)" strokeWidth={1} strokeDasharray="2 3" />
            {series.map((s, i) =>
              Number.isFinite(hoverVals[i]!) ? <circle key={i} cx={hx} cy={py(hoverVals[i]!)} r={3.5} fill={s.color} stroke="var(--card)" strokeWidth={2} /> : null,
            )}
          </g>
        )}
      </svg>

      {/* x labels: the ends, and the current value under the marker */}
      <div className="tabular pointer-events-none absolute inset-x-0 text-[11px] leading-none text-subtle" style={{ top: H + 10 }} aria-hidden>
        <span className="absolute transition-opacity duration-150" style={{ left: GUTTER, opacity: nearMin ? 0 : 1 }}>
          {fxEnd(xInput.min)}
        </span>
        <span className="absolute -translate-x-full transition-opacity duration-150" style={{ left: GUTTER + plotW, opacity: nearMax ? 0 : 1 }}>
          {fxEnd(xInput.max)}
        </span>
        <span className="absolute -translate-x-1/2 whitespace-nowrap font-[560] text-foreground" style={{ left: GUTTER + mx }}>
          {fx(xValue)}
        </span>
      </div>

      {/* interaction layer */}
      <div
        className="absolute cursor-ew-resize touch-pan-y"
        style={{ left: GUTTER, top: 0, width: plotW, height: H }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onPointerLeave={() => setHoverX(null)}
        aria-hidden
      />

      <AnimatePresence>
        {hoverVals && hoverX !== null && (
          <motion.div
            key="tip"
            role="tooltip"
            className="pointer-events-none absolute z-20 min-w-32 rounded-lg bg-popover px-2.5 py-2 text-[12px] leading-4 shadow-[var(--shadow-popover)]"
            style={hx > plotW / 2 ? { right: width - GUTTER - hx + 12, top: 4 } : { left: GUTTER + hx + 12, top: 4 }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={tweens.fade}
          >
            <div className="mb-1 font-[560] text-foreground">
              {xInput.label} {fx(hoverX)}
            </div>
            {series.map((s, i) => (
              <div key={i} className="flex items-center justify-between gap-4 text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2 rounded-[2px]" style={{ background: s.color }} />
                  {s.label}
                </span>
                <span className="tabular font-[520] text-foreground">{Number.isFinite(hoverVals[i]!) ? fy(hoverVals[i]!, s) : '–'}</span>
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function CalculatorTable({
  inputs,
  values,
  outputs,
  results,
  decimalsOf,
}: {
  inputs: InputModel[];
  values: Record<string, number>;
  outputs: OutputModel[];
  results: number[];
  decimalsOf: (i: number) => number;
}) {
  return (
    <table className="w-full border-collapse text-left text-[13px] leading-5">
      <thead>
        <tr className="text-muted-foreground">
          <th className="py-1.5 pr-4 font-[520]">Assumption</th>
          <th className="py-1.5 pl-4 text-right font-[520]">Value</th>
        </tr>
      </thead>
      <tbody>
        {inputs.map((inp, i) => (
          <tr key={`i${i}`} className="border-t border-border">
            <td className="py-1.5 pr-4">{inp.label}</td>
            <td className="tabular py-1.5 pl-4 text-right">
              {values[inp.id] !== undefined ? affix(formatNumber(values[inp.id]!, { decimals: inp.decimals }), inp.prefix, inp.suffix) : '–'}
            </td>
          </tr>
        ))}
        <tr className="border-t border-border text-muted-foreground">
          <th className="pb-1.5 pr-4 pt-4 font-[520]">Result</th>
          <th className="pb-1.5 pl-4 pt-4 text-right font-[520]">Value</th>
        </tr>
        {outputs.map((o, i) => (
          <tr key={`o${i}`} className="border-t border-border">
            <td className="py-1.5 pr-4">{o.label}</td>
            <td className="tabular py-1.5 pl-4 text-right">
              {Number.isFinite(results[i]!) ? affix(formatNumber(results[i]!, { decimals: decimalsOf(i) }), o.prefix, o.suffix) : '–'}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
