'use client';
import type { compare, PartialPropsOf } from '@unfold-ui/core';
import { AnimatePresence, motion } from 'motion/react';
import { hasLaterKey, isNum, itemFinal, str } from '../../lib/stream';
import { easeOut, enter, springs } from '../../motion';
import { Frame } from '../../primitives/frame';
import { Skeleton, Swap } from '../../primitives/skeleton';
import { StreamText, visibleText } from '../../primitives/stream-text';
import type { UnfoldComponentProps } from '../../types';

type Props = PartialPropsOf<typeof compare>;
type Option = NonNullable<NonNullable<Props['options']>[number]>;
type Criterion = NonNullable<NonNullable<Props['criteria']>[number]>;

const HIGHLIGHT = 'color-mix(in oklch, var(--surface-2) 60%, transparent)';
const GHOST_ROWS = [64, 52, 72, 58];
const ROW_H = 44;
const PANEL = { type: 'spring', visualDuration: 0.5, bounce: 0 } as const;

/**
 * Options side by side, in one grid from the first frame. Ghost columns and
 * rows hold the table; option headers and criteria fill their ghosts in place.
 * Each row's winner gets a check that draws once the row is complete, and the
 * recommended column's panel grows down from its header when the pick lands.
 */
export function Compare({ props, status }: UnfoldComponentProps<Props>) {
  const streaming = status === 'streaming';
  const options = (props.options ?? []).filter((o): o is Option => o != null);
  const criteria = (props.criteria ?? []).filter((c): c is Criterion => c != null);
  const optionsDone = !streaming || hasLaterKey(props, 'options');
  const criteriaDone = !streaming || hasLaterKey(props, 'criteria');

  const rec = props.recommendation;
  const recFinal = !!rec && (!streaming || hasLaterKey(rec, 'option'));
  const recName = str(rec?.option).trim().toLowerCase();
  const recIdx = recFinal && recName ? options.findIndex((o) => str(o.name).trim().toLowerCase() === recName) : -1;
  const reason = str(rec?.reason);

  const n = optionsDone ? Math.max(1, options.length) : 3;
  const rows = criteriaDone ? criteria.length : Math.max(criteria.length, GHOST_ROWS.length);
  const grid = {
    gridTemplateColumns: `minmax(116px, 1.1fr) repeat(${n}, minmax(116px, 1fr))`,
    gridTemplateRows: `repeat(${rows + 1}, auto)`,
  };

  return (
    <Frame
      verb="Comparing"
      kind="Comparison"
      title={str(props.title)}
      subtitle={str(props.subtitle)}
      source={str(props.source)}
      status={status}
      raw={props}
      reserve={36 + (rows + 1) * ROW_H}
    >
      <div className="overflow-x-auto [scrollbar-width:thin]">
        <div role="table" aria-label={str(props.title) || 'Comparison'} aria-busy={!optionsDone} className="relative grid" style={grid}>
          {/* the recommended column: a quiet full-height panel that grows down from its header */}
          <AnimatePresence>
            {recIdx >= 0 && (
              <motion.div
                key={recIdx}
                aria-hidden
                className="pointer-events-none absolute inset-0 rounded-[10px]"
                style={{ gridColumn: recIdx + 2, gridRow: '1 / -1', background: HIGHLIGHT, transformOrigin: 'top' }}
                initial={{ scaleY: 0, opacity: 0 }}
                animate={{ scaleY: 1, opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ scaleY: PANEL, opacity: { duration: 0.2, ease: easeOut } }}
              />
            )}
          </AnimatePresence>

          <div role="row" className="contents">
            <div role="columnheader" className="sticky left-0 z-[1] bg-card pb-3 pr-3" aria-label="Criterion" />
            {Array.from({ length: n }, (_, i) => {
              const o = optionsDone ? options[i] : undefined;
              return (
                <div key={i} role="columnheader" className="relative min-w-0 px-3 pb-3 pt-2.5">
                  <Swap
                    ready={!!o && !!str(o.name)}
                    delay={i * 0.05}
                    ghost={
                      <div className="flex flex-col gap-1.5">
                        <Skeleton className="h-3.5 w-16" />
                        <Skeleton className="h-2.5 w-24" />
                      </div>
                    }
                  >
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="text-[15px] font-semibold leading-5 tracking-[-0.015em] text-foreground">{str(o?.name)}</span>
                      <AnimatePresence>
                        {i === recIdx && (
                          <motion.span
                            className="inline-flex h-5 items-center rounded-md bg-card px-1.5 text-[11px] font-[520] leading-none text-foreground shadow-[0_0_0_1px_var(--border)]"
                            initial={{ opacity: 0, scale: 0.96 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ ...springs.micro, delay: 0.18 }}
                          >
                            Recommended
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </div>
                    {str(o?.tagline) && <div className="mt-0.5 text-[12px] leading-4 text-subtle">{str(o?.tagline)}</div>}
                  </Swap>
                </div>
              );
            })}
          </div>

          {Array.from({ length: rows }, (_, r) => (
            <Row
              key={r}
              index={r}
              criterion={optionsDone ? criteria[r] : undefined}
              columns={n}
              final={optionsDone && r < criteria.length && itemFinal(r, criteria.length, criteriaDone)}
              fresh={r >= GHOST_ROWS.length}
            />
          ))}
        </div>
      </div>

      <AnimatePresence initial={false}>
        {recIdx >= 0 && reason && (
          <motion.div
            className="mt-4 rounded-[10px] px-3.5 py-2.5 text-[13px] leading-5"
            style={{ background: HIGHLIGHT }}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={springs.enter}
          >
            <span className="font-[520] text-foreground">Why {str(options[recIdx]?.name)}? </span>
            <StreamText className="text-muted-foreground" text={reason} final={!streaming || hasLaterKey(rec, 'reason')} />
          </motion.div>
        )}
      </AnimatePresence>
    </Frame>
  );
}

function Row({ index, criterion, columns, final, fresh }: { index: number; criterion?: Criterion; columns: number; final: boolean; fresh: boolean }) {
  const c: Criterion = criterion ?? {};
  const values = Array.isArray(c.values) ? c.values : [];
  const valuesDone = final || hasLaterKey(c, 'values');
  const best = final && isNum(c.best) ? c.best : -1;
  const ghostW = GHOST_ROWS[index % GHOST_ROWS.length]!;
  const labelFinal = final || hasLaterKey(c, 'label');
  const motionProps = fresh ? enter : { initial: false as const };

  return (
    <div role="row" className="contents">
      <motion.div
        role="rowheader"
        className="sticky left-0 z-[1] flex items-start border-t border-border bg-card py-2.5 pr-3 text-[13px] leading-5 text-muted-foreground"
        {...motionProps}
      >
        <Swap ready={visibleText(str(c.label), labelFinal) !== ''} ghost={<Skeleton className="mt-1 h-3" style={{ width: ghostW + 16 }} />}>
          <StreamText text={str(c.label)} final={labelFinal} />
        </Swap>
      </motion.div>
      {Array.from({ length: columns }, (_, i) => {
        const v = str(values[i]);
        const cellFinal = valuesDone || i < values.length - 1;
        const win = i === best;
        return (
          <motion.div
            key={i}
            role="cell"
            className="relative flex min-w-0 items-start gap-1.5 border-t border-border px-3 py-2.5 text-[13px] leading-5 text-foreground"
            {...motionProps}
          >
            <Swap
              ready={visibleText(v, cellFinal) !== ''}
              ghost={<Skeleton className="mt-1 h-3" style={{ width: Math.max(28, ghostW - i * 6) }} />}
            >
              <span className="min-w-0" style={{ fontWeight: win ? 520 : 400, transition: 'font-weight 200ms cubic-bezier(0.23, 1, 0.32, 1)' }}>
                <StreamText text={v} final={cellFinal} />
              </span>
            </Swap>
            {win && <DrawnCheck />}
          </motion.div>
        );
      })}
    </div>
  );
}

/** A 14px check in `positive` that draws its stroke once the row is final. */
function DrawnCheck() {
  return (
    <svg width={14} height={14} viewBox="0 0 24 24" className="mt-[3px] shrink-0" fill="none" stroke="var(--positive)" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" role="img" aria-label="Best">
      <motion.path d="M20 6 9 17l-5-5" initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 1 }} transition={{ pathLength: { duration: 0.2, ease: easeOut }, opacity: { duration: 0.05 } }} />
    </svg>
  );
}
