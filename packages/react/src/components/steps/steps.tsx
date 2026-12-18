'use client';
import type { PartialPropsOf, steps as stepsSpec } from '@unfold-ui/core';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { cn } from '../../lib/cn';
import { hasLaterKey, itemFinal, str } from '../../lib/stream';
import { easeOut, enter, springs, tweens } from '../../motion';
import { Frame } from '../../primitives/frame';
import { Skeleton, Swap } from '../../primitives/skeleton';
import { StreamText, visibleText } from '../../primitives/stream-text';
import type { UnfoldComponentProps } from '../../types';

type Props = PartialPropsOf<typeof stepsSpec>;
type Step = NonNullable<NonNullable<Props['steps']>[number]>;

const GHOSTS = 3;
const ROW_H = 64;

/** A numbered procedure the reader can tick off. Ticks are local; nothing is sent back. */
export function Steps({ props, status }: UnfoldComponentProps<Props>) {
  const streaming = status === 'streaming';
  const items = (props.steps ?? []).filter((s): s is Step => s != null);
  const done = !streaming || hasLaterKey(props, 'steps');
  const [checked, setChecked] = useState<ReadonlySet<number>>(() => new Set());
  const n = items.length;
  const count = [...checked].filter((i) => i < n).length;
  // While streaming, ghost rows hold the first slots and each step fills its ghost in place.
  const slots = done ? n : Math.max(n, GHOSTS);

  const toggle = (i: number) =>
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });

  return (
    <Frame
      verb="Writing steps"
      kind="Steps"
      title={str(props.title)}
      subtitle={str(props.subtitle)}
      source={str(props.source)}
      status={status}
      raw={props}
      reserve={36 + 30 + slots * ROW_H}
    >
      {/* progress */}
      <div className="mb-3">
        <div className="flex h-4 items-center justify-between text-[12px] leading-4 text-subtle">
          {done && n > 0 ? (
            <motion.span className="tabular" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={tweens.fade} aria-live="polite">
              {count === n ? 'All done' : `${count} of ${n} done`}
            </motion.span>
          ) : (
            <Skeleton className="h-2.5 w-16" />
          )}
          {str(props.total) && <span className="tabular">{str(props.total)}</span>}
        </div>
        <div className="mt-2 h-0.5 overflow-hidden rounded-full bg-ghost">
          <motion.div
            className="h-full rounded-full"
            style={{ background: 'var(--chart-1)' }}
            initial={{ width: '0%' }}
            animate={{ width: `${n ? (count / n) * 100 : 0}%` }}
            transition={springs.data}
          />
        </div>
      </div>

      <ol className="-mx-3 my-0 flex list-none flex-col gap-0.5 p-0">
        <AnimatePresence initial={false}>
          {Array.from({ length: slots }, (_, i) => {
            const step: Step = items[i] ?? {};
            const arrived = i < n;
            const final = arrived && itemFinal(i, n, done);
            const live = streaming && arrived && !final;
            const isDone = checked.has(i);
            const titleFinal = final || hasLaterKey(step, 'title');
            return (
              <motion.li
                key={i}
                initial={i < GHOSTS ? false : enter.initial}
                animate={enter.animate}
                exit={{ opacity: 0, transition: tweens.fade }}
                transition={springs.enter}
              >
                <motion.button
                  type="button"
                  aria-pressed={isDone}
                  disabled={!final}
                  onClick={() => toggle(i)}
                  whileTap={final ? { scale: 0.99 } : undefined}
                  transition={springs.press}
                  className={cn(
                    'grid w-full grid-cols-[24px_1fr_auto] items-start gap-x-3 rounded-xl border-0 bg-transparent px-3 py-2.5 text-left transition-colors duration-150',
                    final ? 'cursor-pointer [@media(hover:hover)]:hover:bg-surface-2' : 'cursor-default',
                  )}
                >
                  <Ring index={i} done={isDone} live={live} ghost={!arrived} />
                  <Swap
                    className="pt-0.5"
                    ready={visibleText(str(step.title), titleFinal) !== ''}
                    ghost={
                      <span className="flex flex-col gap-2 pt-1">
                        <Skeleton className="h-3 w-40" />
                        <Skeleton className="h-2.5 w-64" />
                      </span>
                    }
                  >
                    <span
                      className={cn(
                        'block text-[14px] font-[520] leading-5 tracking-[-0.006em] transition-colors duration-200',
                        isDone ? 'text-muted-foreground' : 'text-foreground',
                      )}
                    >
                      <StreamText text={str(step.title)} final={titleFinal} />
                    </span>
                    {str(step.detail) && (
                      <span className="mt-0.5 block text-[13px] leading-[19px] text-muted-foreground">
                        <StreamText text={str(step.detail)} final={final || hasLaterKey(step, 'detail')} />
                      </span>
                    )}
                  </Swap>
                  <span className="tabular whitespace-nowrap pt-[3px] text-right text-[12px] leading-4 text-subtle">
                    {(final || hasLaterKey(step, 'duration')) && str(step.duration)}
                  </span>
                </motion.button>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ol>
    </Frame>
  );
}

function Ring({ index, done, live, ghost }: { index: number; done: boolean; live: boolean; ghost: boolean }) {
  return (
    <span className="relative grid size-6 shrink-0 place-items-center">
      {live && (
        <motion.span
          className="absolute inset-0 rounded-full bg-live motion-reduce:hidden"
          initial={{ scale: 1, opacity: 0.35 }}
          animate={{ scale: 1.6, opacity: 0 }}
          transition={{ duration: 1.2, repeat: Infinity, ease: 'easeOut' }}
        />
      )}
      <motion.span
        className="absolute inset-0 rounded-full"
        initial={false}
        animate={{
          backgroundColor: ghost ? 'var(--ghost)' : 'var(--card)',
          boxShadow: `inset 0 0 0 1.5px ${ghost ? 'transparent' : live ? 'var(--live)' : done ? 'var(--foreground)' : 'var(--border-strong)'}`,
        }}
        transition={springs.micro}
      />
      {/* done: the ring fills from its centre, then the check draws */}
      <motion.span
        aria-hidden
        className="absolute inset-0 rounded-full bg-foreground"
        initial={false}
        animate={{ clipPath: done ? 'circle(75% at 50% 50%)' : 'circle(0% at 50% 50%)' }}
        transition={{ duration: done ? 0.22 : 0.16, ease: easeOut }}
      />
      <AnimatePresence mode="popLayout" initial={false}>
        {done ? (
          <motion.svg
            key="check"
            width={13}
            height={13}
            viewBox="0 0 24 24"
            fill="none"
            stroke="var(--background)"
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="relative"
            aria-hidden
            exit={{ opacity: 0, transition: { duration: 0.1 } }}
          >
            <motion.path
              d="M20 6 9 17l-5-5"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.2, delay: 0.14, ease: easeOut }}
            />
          </motion.svg>
        ) : ghost ? null : (
          <motion.span
            key="n"
            className={cn('tabular relative text-[12px] font-semibold leading-none', live ? 'text-live' : 'text-muted-foreground')}
            initial={{ scale: 0.96, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.1 } }}
            transition={springs.micro}
          >
            {index + 1}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}
