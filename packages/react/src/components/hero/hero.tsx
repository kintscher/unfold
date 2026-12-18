'use client';
import type { hero, PartialPropsOf } from '@unfold-ui/core';
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react';
import { useEffect, useRef } from 'react';
import { cn } from '../../lib/cn';
import { formatNumber, inferDecimals, withAffixes } from '../../lib/format';
import { hasLaterKey, isNum, itemFinal, str } from '../../lib/stream';
import { enter, springs } from '../../motion';
import { Frame } from '../../primitives/frame';
import { Num } from '../../primitives/num';
import { Skeleton, Swap } from '../../primitives/skeleton';
import { StreamText, visibleText } from '../../primitives/stream-text';
import type { UnfoldComponentProps } from '../../types';

type Props = PartialPropsOf<typeof hero>;
type Fact = NonNullable<NonNullable<Props['facts']>[number]>;

const NEUTRAL = 'color-mix(in oklch, var(--foreground) 14%, transparent)';
const GROW = { ...springs.data, bounce: 0 } as const;

/**
 * One headline number, typeset large. It lands condensed and widens as its
 * digits roll; an optional familiar comparison grows beside it, and the ratio
 * counts up with the bars, so the size of the number is felt, not just read.
 */
export function Hero({ props, status }: UnfoldComponentProps<Props>) {
  const streaming = status === 'streaming';
  const valueReady = isNum(props.value) && (!streaming || hasLaterKey(props, 'value'));
  const value = valueReady ? (props.value as number) : null;
  const decimals = isNum(props.decimals) ? Math.max(0, Math.min(3, props.decimals)) : value !== null ? inferDecimals([value]) : 0;
  const prefix = str(props.prefix) || undefined;
  const unit = str(props.unit).trim();

  const facts = (props.facts ?? []).filter((f): f is Fact => f != null);
  const factsDone = !streaming || hasLaterKey(props, 'facts');
  const context = str(props.context);

  return (
    <Frame
      verb="Measuring"
      kind="Headline number"
      title={str(props.subject)}
      subtitle={str(props.label)}
      source={str(props.source)}
      status={status}
      raw={props}
      reserve={36 + 64 + 64}
    >
      <div className="flex min-h-16 items-baseline">
        <Swap ready={value !== null} ghost={<Skeleton className="h-14 w-52 rounded-lg" />}>
          {value !== null && (
            <Num
              value={value}
              decimals={decimals}
              prefix={prefix}
              suffix={unit ? (unit === '%' ? '%' : ` ${unit}`) : undefined}
              className={cn(
                'unfold-stretch text-[clamp(44px,11vw,64px)] font-semibold leading-none tracking-[-0.04em] text-foreground',
                unit !== '%' &&
                  '[&::part(suffix)]:pl-1 [&::part(suffix)]:text-[clamp(20px,5vw,26px)] [&::part(suffix)]:font-[520] [&::part(suffix)]:tracking-[-0.02em] [&::part(suffix)]:text-muted-foreground',
              )}
            />
          )}
        </Swap>
      </div>

      {context && (
        <p className="m-0 mt-3 max-w-[56ch] text-[15px] leading-6 text-muted-foreground">
          <StreamText text={context} final={!streaming || hasLaterKey(props, 'context')} />
        </p>
      )}

      <Comparison props={props} streaming={streaming} value={value} decimals={decimals} prefix={prefix} unit={unit} />

      {facts.length > 0 && (
        <dl
          className="m-0 mt-6 grid grid-cols-2 gap-y-3 border-t border-border pt-3 sm:[grid-template-columns:repeat(var(--n),minmax(0,1fr))]"
          style={{ '--n': Math.min(4, Math.max(facts.length, factsDone ? facts.length : 3)) } as React.CSSProperties}
        >
          {facts.map((f, i) => {
            const final = itemFinal(i, facts.length, factsDone);
            const labelFinal = final || hasLaterKey(f, 'label');
            return (
              <motion.div key={i} className="min-w-0 pr-4 sm:border-l sm:border-border sm:pl-4 sm:first:border-l-0 sm:first:pl-0" {...enter}>
                <dt className="truncate text-[12px] leading-4 text-subtle">
                  <StreamText text={str(f.label)} final={labelFinal} />
                  {'\u00a0'}
                </dt>
                <dd className="m-0 mt-1 truncate text-[15px] font-[520] leading-5 tracking-[-0.01em] text-foreground">
                  <Swap ready={visibleText(str(f.value), final) !== ''} ghost={<Skeleton className="mt-1 h-3 w-12" />}>
                    <StreamText text={str(f.value)} final={final} />
                  </Swap>
                </dd>
              </motion.div>
            );
          })}
        </dl>
      )}
    </Frame>
  );
}

function Comparison({
  props,
  streaming,
  value,
  decimals,
  prefix,
  unit,
}: {
  props: Props;
  streaming: boolean;
  value: number | null;
  decimals: number;
  prefix?: string;
  unit: string;
}) {
  const c = props.comparison;
  const reduce = useReducedMotion();
  const label = str(c?.label);
  const ready = !!c && isNum(c.value) && (!streaming || hasLaterKey(props, 'comparison') || hasLaterKey(c, 'value'));
  const other = ready ? (c!.value as number) : null;
  const otherUnit = str(c?.unit).trim() || unit;
  const both = value !== null && other !== null;
  const max = both ? Math.max(Math.abs(value), Math.abs(other), 1e-9) : 1;
  const ratio = both && other !== 0 ? value / other : null;
  const ratioDecimals = ratio !== null && Math.abs(ratio) >= 10 ? 0 : 1;
  const pctA = both ? (Math.abs(value) / max) * 100 : 0;
  const pctB = both ? (Math.abs(other) / max) * 100 : 0;

  // One progress value drives both bars and the ratio, so the ratio counts up as the bars grow.
  const a = useMotionValue(0);
  const b = useMotionValue(0);
  useEffect(() => {
    if (!both) return;
    if (reduce) {
      a.jump(1);
      b.jump(1);
      return;
    }
    const ca = animate(a, 1, GROW);
    const cb = animate(b, 1, { ...GROW, delay: 0.08 });
    return () => {
      ca.stop();
      cb.stop();
    };
  }, [both, reduce, a, b]);
  const ratioRef = useRef({ ratio, ratioDecimals });
  ratioRef.current = { ratio, ratioDecimals };
  const ratioText = useTransform(a, (p) => {
    const r = ratioRef.current;
    return `${formatNumber((r.ratio ?? 0) * Math.min(1, p), { decimals: r.ratioDecimals })}×`;
  });

  if (!c) return null;

  const fmt = (v: number, u: string) => {
    const n = withAffixes(formatNumber(v, { decimals }), prefix);
    return u === '%' ? `${n}%` : u ? `${n} ${u}` : n;
  };

  return (
    <motion.div className="mt-6" {...enter}>
      <div className="mb-2.5 flex items-baseline justify-between gap-4">
        <span className="truncate text-[12px] leading-4 text-subtle">
          {label ? (
            <>
              Compared with <StreamText text={label} final={!streaming || hasLaterKey(c, 'label')} />
            </>
          ) : (
            '\u00a0'
          )}
        </span>
        {ratio !== null && Number.isFinite(ratio) && (
          <motion.span
            className="tabular shrink-0 text-[15px] font-semibold leading-5 tracking-[-0.015em] text-foreground"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.2 }}
          >
            {ratioText}
          </motion.span>
        )}
      </div>
      <div className="flex flex-col gap-2.5">
        <Bar label={str(props.subject)} text={value !== null ? fmt(value, unit) : null} pct={pctA} progress={a} color="var(--chart-1)" strong />
        <Bar label={label} text={other !== null ? fmt(other, otherUnit) : null} pct={pctB} progress={b} color={NEUTRAL} />
      </div>
    </motion.div>
  );
}

function Bar({
  label,
  text,
  pct,
  progress,
  color,
  strong = false,
}: {
  label: string;
  text: string | null;
  pct: number;
  progress: ReturnType<typeof useMotionValue<number>>;
  color: string;
  strong?: boolean;
}) {
  const shown = useRef(0);
  shown.current = Math.max(pct > 0 ? 1 : 0, pct);
  const clipPath = useTransform(progress, (p) => `inset(0 ${100 - shown.current * Math.min(1, Math.max(0, p))}% 0 0 round 4px)`);
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between gap-4 text-[13px] leading-[18px]">
        <span className={strong ? 'truncate font-[520] text-foreground' : 'truncate text-muted-foreground'}>{label || '\u00a0'}</span>
        <span className={`tabular shrink-0 ${strong ? 'text-foreground' : 'text-muted-foreground'}`}>
          <Swap ready={text !== null} ghost={<Skeleton className="h-3 w-10" />} className="justify-items-end">
            {text}
          </Swap>
        </span>
      </div>
      <div className="h-2">
        <motion.div className="h-2 w-full rounded-[4px]" style={{ background: color, clipPath }} />
      </div>
    </div>
  );
}
