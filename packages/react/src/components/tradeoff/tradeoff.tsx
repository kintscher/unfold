'use client';
import type { PartialPropsOf, tradeoff as tradeoffSpec } from '@unfold-ui/core';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import { useEffect, useId, useRef, useState } from 'react';
import { cn } from '../../lib/cn';
import { formatNumber } from '../../lib/format';
import { hasLaterKey, isNum, itemFinal, str } from '../../lib/stream';
import { enter, seriesColor, springs, tweens } from '../../motion';
import { Frame } from '../../primitives/frame';
import { Num } from '../../primitives/num';
import { Skeleton } from '../../primitives/skeleton';
import { Slider } from '../../primitives/slider';
import type { UnfoldComponentProps } from '../../types';
import { SendAction } from '../calculator/action';

type Props = PartialPropsOf<typeof tradeoffSpec>;
type RawOption = NonNullable<NonNullable<Props['options']>[number]>;
type RawCriterion = NonNullable<NonNullable<Props['criteria']>[number]>;

interface Criterion {
  label: string;
  note: string;
  /** Model's weight, once final (0–5). */
  weight: number | null;
  /** One score per option (0–10), once the row is final. */
  scores: number[] | null;
}

const HIGHLIGHT = 'color-mix(in oklch, var(--surface-2) 60%, transparent)';
const WEIGHT_WORDS = ['Ignore', 'Minor', 'Low', 'Medium', 'High', 'Critical'];
const GHOST_OPTIONS = 3;
const GHOST_CRITERIA = 4;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** Criterion identity colors in fixed order; past six they fold to neutral. */
const critColor = (i: number) => (i < 6 ? seriesColor(i) : 'var(--fg-faint)');

/**
 * A weighted decision. Options sit in a leaderboard of stacked bars, one
 * colored segment per criterion. Each criterion streams in with its own weight
 * slider and lengthens every bar; rows re-rank on the layout spring, so the
 * leader can change while the answer is still arriving, and again as the user
 * drags the weights.
 */
export function Tradeoff({ props, status, send }: UnfoldComponentProps<Props>) {
  const streaming = status === 'streaming';
  const uid = useId();
  const options = (props.options ?? []).filter((o): o is RawOption => o != null);
  const optionsDone = !streaming || hasLaterKey(props, 'options');
  const rawCriteria = (props.criteria ?? []).filter((c): c is RawCriterion => c != null);
  const criteriaDone = !streaming || hasLaterKey(props, 'criteria');
  const n = options.length;

  const criteria: Criterion[] = rawCriteria.map((c, i) => {
    const final = itemFinal(i, rawCriteria.length, criteriaDone);
    const scores = Array.isArray(c.scores) ? c.scores : [];
    const scoresFinal = (final || hasLaterKey(c, 'scores')) && optionsDone && scores.length >= n && scores.slice(0, n).every(isNum);
    return {
      label: str(c.label),
      note: final || hasLaterKey(c, 'note') ? str(c.note) : '',
      weight: isNum(c.weight) && (final || hasLaterKey(c, 'weight')) ? clamp(Math.round(c.weight), 0, 5) : null,
      scores: scoresFinal ? scores.slice(0, n).map((s) => clamp(s as number, 0, 10)) : null,
    };
  });

  const [overrides, setOverrides] = useState<Record<number, number>>({});
  const [hovered, setHovered] = useState<number | null>(null);
  const [sent, setSent] = useState(false);

  const prevStatus = useRef(status);
  useEffect(() => {
    if (status === 'streaming' && prevStatus.current !== 'streaming') setOverrides({});
    prevStatus.current = status;
  }, [status]);

  const weightOf = (i: number) => overrides[i] ?? criteria[i]?.weight ?? 3;
  const counted = criteria.map((c, i) => ({ c, i })).filter(({ c }) => c.scores !== null && c.weight !== null);
  const totalW = counted.reduce((s, { i }) => s + weightOf(i), 0);
  /** Each option's segments, as shares of a 0–10 scale. */
  const segments = options.map((_, o) => counted.map(({ c, i }) => (totalW > 0 ? (weightOf(i) * c.scores![o]!) / (totalW * 10) : 0)));
  const scores = segments.map((segs) => segs.reduce((a, b) => a + b, 0) * 10);
  const ranked = counted.length > 0;
  const order = options.map((_, o) => o);
  if (ranked) order.sort((a, b) => scores[b]! - scores[a]! || a - b);
  const leader = ranked && totalW > 0 ? order[0]! : -1;

  const pick = props.pick;
  const pickFinal = !!pick && (!streaming || hasLaterKey(pick, 'option'));
  const pickName = str(pick?.option).trim().toLowerCase();
  const pickIdx = pickFinal && pickName ? options.findIndex((o) => str(o.name).trim().toLowerCase() === pickName) : -1;
  const reason = str(pick?.reason);

  const canSend = !!send && !streaming && status !== 'error' && ranked && totalW > 0;
  const sendWeights = () => {
    if (!send || sent) return;
    const ws = counted.map(({ c, i }) => `${c.label} ${weightOf(i)}`);
    const standings = order.map((o) => `${str(options[o]!.name)} (${formatNumber(scores[o]!, { decimals: 1 })})`);
    const rest = standings.slice(1);
    setSent(true);
    send(
      `My weights (out of 5): ${ws.join(', ')}. With these, ${standings[0]} comes out on top${
        rest.length ? `, then ${rest.length > 1 ? `${rest.slice(0, -1).join(', ')} and ${rest[rest.length - 1]}` : rest[0]}` : ''
      }. Which would you choose for me?`,
    );
  };

  const optionSlots = optionsDone ? n : Math.max(n, GHOST_OPTIONS);
  const critSlots = criteriaDone ? criteria.length : Math.max(criteria.length, GHOST_CRITERIA);
  const rows = order.concat(Array.from({ length: optionSlots - n }, (_, k) => n + k));

  return (
    <Frame
      verb="Weighing"
      kind="Weighted trade-off"
      title={str(props.title)}
      subtitle={str(props.subtitle)}
      source={str(props.source)}
      status={status}
      raw={props}
      reserve={380}
      table={ranked ? <TradeoffTable options={options} criteria={criteria} weightOf={weightOf} scores={scores} /> : undefined}
    >
      {/* leaderboard */}
      <LayoutGroup id={uid}>
        <ol className="m-0 flex list-none flex-col gap-1 p-0" aria-label="Ranking">
          {rows.map((o) => {
            const opt = options[o];
            if (!opt) return <GhostOption key={`g${o}`} />;
            const isLeader = o === leader;
            return (
              <motion.li
                key={o}
                layout="position"
                className="relative grid items-center gap-x-4 rounded-[10px] px-2.5 py-2 [grid-template-columns:minmax(84px,30%)_1fr_auto] sm:[grid-template-columns:minmax(120px,28%)_1fr_auto]"
                initial={enter.initial}
                animate={enter.animate}
                transition={springs.layout}
              >
                {isLeader && (
                  <motion.div layoutId={`${uid}-lead`} aria-hidden className="absolute inset-0 rounded-[10px]" style={{ background: HIGHLIGHT }} transition={springs.layout} />
                )}
                <div className="relative min-w-0">
                  <div className="flex items-center gap-2">
                    <span className={cn('truncate text-[14px] leading-5 tracking-[-0.01em] text-foreground', isLeader ? 'font-semibold' : 'font-[520]')}>
                      {str(opt.name) || '\u00a0'}
                    </span>
                  </div>
                  {str(opt.tagline) && <div className="truncate text-[12px] leading-4 text-subtle">{str(opt.tagline)}</div>}
                </div>
                <div className="relative h-2.5 overflow-hidden rounded-[4px] bg-ghost" aria-hidden>
                  <div className="flex h-full gap-[2px]">
                    {counted.map(({ i }, k) => {
                      const share = segments[o]![k]!;
                      return (
                        <motion.div
                          key={i}
                          className="h-full shrink-0 last:rounded-r-[3px]"
                          style={{ background: critColor(i) }}
                          initial={{ width: '0%' }}
                          animate={{ width: `${share * 100}%`, opacity: hovered === null || hovered === i ? 1 : 0.35 }}
                          transition={{ width: springs.data, opacity: tweens.fade }}
                        />
                      );
                    })}
                  </div>
                </div>
                <div className="relative flex w-8 items-center justify-end gap-2 sm:w-[100px]">
                  <AnimatePresence initial={false}>
                    {isLeader && n > 1 && (
                      <motion.span
                        key="lead"
                        layoutId={`${uid}-chip`}
                        className="hidden h-5 items-center whitespace-nowrap rounded-md bg-card px-1.5 text-[11px] font-[520] leading-none text-foreground shadow-[0_0_0_1px_var(--border)] sm:inline-flex"
                        initial={{ opacity: 0, scale: 0.94 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0 }}
                        transition={springs.micro}
                      >
                        Best fit
                      </motion.span>
                    )}
                  </AnimatePresence>
                  <span className="flex w-8 justify-end">
                    {ranked && totalW > 0 ? (
                      <Num value={scores[o]!} decimals={1} className="text-[15px] font-semibold leading-5 tracking-[-0.015em] text-foreground" />
                    ) : (
                      <Skeleton className="h-3 w-7" />
                    )}
                  </span>
                </div>
                <span className="sr-only">{isLeader ? ', best fit' : ''}</span>
              </motion.li>
            );
          })}
        </ol>
      </LayoutGroup>

      {/* what matters: one weight slider per criterion, doubling as the bar legend */}
      {critSlots > 0 && (
        <div className="mt-5 grid grid-cols-1 gap-x-8 border-t border-border pt-4 sm:grid-cols-2">
          {Array.from({ length: critSlots }, (_, i) => {
            const c = criteria[i];
            if (!c) return <GhostCriterion key={`g${i}`} />;
            const w = weightOf(i);
            const ready = c.weight !== null;
            return (
              <motion.div
                key={i}
                className="min-w-0"
                onPointerEnter={(e) => e.pointerType === 'mouse' && setHovered(i)}
                onPointerLeave={() => setHovered(null)}
                onFocus={() => setHovered(i)}
                onBlur={() => setHovered(null)}
                {...enter}
              >
                <div className="flex items-baseline justify-between gap-3 text-[13px] leading-[18px]">
                  <span className="flex min-w-0 items-baseline gap-2">
                    <span className="size-2 shrink-0 translate-y-[-1px] rounded-[2px]" style={{ background: critColor(i), opacity: c.scores ? 1 : 0.35 }} aria-hidden />
                    <span className="truncate font-[520] text-foreground">{c.label || '\u00a0'}</span>
                  </span>
                  {ready ? <span className="shrink-0 text-[12px] text-subtle">{WEIGHT_WORDS[w]}</span> : <Skeleton className="h-3 w-12" />}
                </div>
                {c.note && <div className="mt-0.5 truncate pl-4 text-[12px] leading-4 text-subtle">{c.note}</div>}
                <Slider
                  label={`How much ${c.label || 'this'} matters`}
                  min={0}
                  max={5}
                  step={1}
                  value={w}
                  showThumb={ready}
                  valueText={WEIGHT_WORDS[w]}
                  onChange={(v) => setOverrides((o) => ({ ...o, [i]: v }))}
                  className="-mb-1"
                />
              </motion.div>
            );
          })}
        </div>
      )}

      <AnimatePresence initial={false}>
        {pickIdx >= 0 && reason && (
          <motion.div
            key="pick"
            className="mt-4 rounded-[10px] px-3.5 py-2.5 text-[13px] leading-5"
            style={{ background: HIGHLIGHT }}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={springs.enter}
          >
            <span className="font-[520] text-foreground">Why {str(options[pickIdx]?.name)}? </span>
            <span className="text-muted-foreground">{reason}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence initial={false}>
        {canSend && (
          <motion.div key="send" className="mt-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={tweens.fade}>
            <SendAction label="Decide with my weights" sentLabel="Weights sent" sent={sent} onClick={sendWeights} />
          </motion.div>
        )}
      </AnimatePresence>
    </Frame>
  );
}

function GhostOption() {
  return (
    <li className="grid items-center gap-x-4 px-2.5 py-2 [grid-template-columns:minmax(84px,30%)_1fr_auto] sm:[grid-template-columns:minmax(120px,28%)_1fr_auto]" aria-hidden>
      <div>
        <Skeleton className="h-3.5 w-20" />
        <Skeleton className="mt-1.5 h-2.5 w-28" />
      </div>
      <div className="h-2.5 rounded-[4px] bg-ghost" />
      <div className="flex w-8 justify-end sm:w-[100px]">
        <Skeleton className="h-3 w-7" />
      </div>
    </li>
  );
}

function GhostCriterion() {
  return (
    <div aria-hidden>
      <div className="flex h-[18px] items-center justify-between">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-3 w-12" />
      </div>
      <div className="relative -mb-1 h-11">
        <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-ghost" />
      </div>
    </div>
  );
}

function TradeoffTable({
  options,
  criteria,
  weightOf,
  scores,
}: {
  options: RawOption[];
  criteria: Criterion[];
  weightOf: (i: number) => number;
  scores: number[];
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left text-[13px] leading-5">
        <thead>
          <tr className="text-muted-foreground">
            <th className="py-1.5 pr-4 font-[520]">Criterion</th>
            <th className="py-1.5 pl-4 text-right font-[520]">Weight</th>
            {options.map((o, i) => (
              <th key={i} className="py-1.5 pl-4 text-right font-[520]">
                {str(o.name)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {criteria.map((c, i) => (
            <tr key={i} className="border-t border-border">
              <td className="py-1.5 pr-4">{c.label}</td>
              <td className="tabular py-1.5 pl-4 text-right">{weightOf(i)}</td>
              {options.map((_, o) => (
                <td key={o} className="tabular py-1.5 pl-4 text-right">
                  {c.scores ? c.scores[o] : '–'}
                </td>
              ))}
            </tr>
          ))}
          <tr className="border-t border-border-strong font-[520]">
            <td className="py-1.5 pr-4">Weighted score</td>
            <td />
            {options.map((_, o) => (
              <td key={o} className="tabular py-1.5 pl-4 text-right">
                {formatNumber(scores[o] ?? NaN, { decimals: 1 })}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}
