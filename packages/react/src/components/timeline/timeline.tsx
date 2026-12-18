'use client';
import type { PartialPropsOf, timeline } from '@unfold-ui/core';
import { AnimatePresence, motion } from 'motion/react';
import { cn } from '../../lib/cn';
import { hasLaterKey, itemFinal, str } from '../../lib/stream';
import { enter, springs, tweens } from '../../motion';
import { Frame } from '../../primitives/frame';
import { Skeleton, Swap, swapIn } from '../../primitives/skeleton';
import { StreamText, visibleText } from '../../primitives/stream-text';
import type { UnfoldComponentProps } from '../../types';

type Props = PartialPropsOf<typeof timeline>;
type Event = NonNullable<NonNullable<Props['events']>[number]>;

const GHOSTS = 3;
const HALO = '0 0 0 1.5px var(--chart-1), 0 0 0 5px color-mix(in oklch, var(--chart-1) 22%, transparent)';

/**
 * A rail that draws itself down as events stream in. Ghost rows hold the first
 * slots and each event fills its ghost in place; a slot-1 progress beam follows
 * the newest complete event. At settle, pivotal events get their halo, top to
 * bottom.
 */
export function Timeline({ props, status }: UnfoldComponentProps<Props>) {
  const streaming = status === 'streaming';
  const events = (props.events ?? []).filter((e): e is Event => e != null);
  const done = !streaming || hasLaterKey(props, 'events');
  const slots = done ? events.length : Math.max(events.length, GHOSTS);
  const isFinal = (i: number) => i < events.length && itemFinal(i, events.length, done);
  let rank = 0;

  return (
    <Frame
      verb="Tracing"
      kind="Timeline"
      title={str(props.title)}
      titleExpected={!props.events}
      source={str(props.source)}
      status={status}
      raw={props}
      reserve={36 + Math.max(slots, GHOSTS) * 60}
    >
      <ol className="m-0 list-none p-0">
        <AnimatePresence initial={false}>
          {Array.from({ length: slots }, (_, i) => {
            const e: Event = events[i] ?? {};
            const final = isFinal(i);
            const live = streaming && i < events.length && !final;
            const hl = e.highlight === true;
            const haloDelay = hl ? rank++ * 0.045 : 0;
            const last = i === slots - 1;
            return (
              <motion.li
                key={i}
                className={cn('relative grid grid-cols-[72px_16px_1fr] gap-x-3', !last && 'pb-5')}
                initial={i < GHOSTS ? false : enter.initial}
                animate={enter.animate}
                exit={{ opacity: 0, transition: tweens.fade }}
                transition={springs.enter}
              >
                <div className="tabular pt-0.5 text-[12px] leading-5 text-muted-foreground">
                  <Swap ready={visibleText(str(e.date), final || hasLaterKey(e, 'date')) !== ''} ghost={<Skeleton className="mt-1 h-3 w-10" />}>
                    <StreamText text={str(e.date)} final={final || hasLaterKey(e, 'date')} />
                  </Swap>
                </div>

                {/* rail segment to the next event, with the progress beam over it */}
                <div className="relative flex justify-center">
                  {!last && (
                    <>
                      <motion.span
                        className="absolute left-1/2 w-px -translate-x-1/2 bg-border-strong"
                        style={{ top: 19, bottom: -7, transformOrigin: 'top' }}
                        initial={{ scaleY: 0 }}
                        animate={{ scaleY: 1 }}
                        transition={springs.layout}
                      />
                      <motion.span
                        aria-hidden
                        className="absolute left-1/2 w-px -translate-x-1/2"
                        style={{ top: 19, bottom: -7, transformOrigin: 'top', background: 'var(--chart-1)' }}
                        initial={false}
                        animate={{ scaleY: isFinal(i + 1) ? 1 : 0 }}
                        transition={springs.layout}
                      />
                    </>
                  )}
                  <Node final={final} live={live} highlight={hl} halo={hl && !streaming} haloDelay={haloDelay} />
                </div>

                <div
                  className={cn('min-w-0 transition-[background-color] duration-300', hl && '-mx-3 -mt-1.5 rounded-[10px] px-3 py-1.5')}
                  style={hl ? { background: 'color-mix(in oklch, var(--surface-2) 70%, transparent)' } : undefined}
                >
                  <Swap
                    ready={visibleText(str(e.title), final || hasLaterKey(e, 'title')) !== ''}
                    ghost={
                      <div className="flex flex-col gap-2">
                        <Skeleton className="mt-1 h-3 w-48" />
                        <Skeleton className="h-2.5 w-64" />
                      </div>
                    }
                  >
                    <div className="flex items-baseline gap-2">
                      <span className="text-[14px] font-[520] leading-5 tracking-[-0.006em] text-foreground">
                        <StreamText text={str(e.title)} final={final || hasLaterKey(e, 'title')} />
                      </span>
                      {str(e.tag) && (final || hasLaterKey(e, 'tag')) && (
                        <motion.span
                          className="shrink-0 rounded-md bg-surface-2 px-1.5 py-0.5 text-[11px] leading-3.5 text-muted-foreground"
                          style={hl ? { background: 'var(--card)' } : undefined}
                          {...swapIn}
                        >
                          {str(e.tag)}
                        </motion.span>
                      )}
                    </div>
                    {str(e.description) && (
                      <p className="m-0 mt-0.5 line-clamp-2 text-[13px] leading-[19px] text-muted-foreground">
                        <StreamText text={str(e.description)} final={final || hasLaterKey(e, 'description')} />
                      </p>
                    )}
                  </Swap>
                </div>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ol>
    </Frame>
  );
}

function Node({ final, live, highlight, halo, haloDelay }: { final: boolean; live: boolean; highlight: boolean; halo: boolean; haloDelay: number }) {
  const ring = `0 0 0 1.5px ${live ? 'var(--live)' : highlight && final ? 'var(--chart-1)' : final ? 'var(--muted-fg)' : 'var(--fg-faint)'}`;
  return (
    <span className="relative mt-[6px] grid size-[9px] place-items-center">
      {live && (
        <motion.span
          className="absolute inset-0 rounded-full bg-live motion-reduce:hidden"
          initial={{ scale: 1, opacity: 0.5 }}
          animate={{ scale: 2.6, opacity: 0 }}
          transition={{ duration: 1.2, repeat: Infinity, ease: 'easeOut' }}
        />
      )}
      <motion.span
        className="relative size-[9px] rounded-full"
        initial={false}
        animate={{
          backgroundColor: live ? 'var(--live)' : highlight && final ? 'var(--chart-1)' : final ? 'var(--muted-fg)' : 'var(--card)',
          boxShadow: halo ? HALO : ring,
          scale: halo ? [1, 1.25, 1] : 1,
        }}
        transition={halo ? { ...springs.micro, delay: haloDelay, scale: { duration: 0.32, delay: haloDelay, ease: tweens.fade.ease } } : springs.micro}
      />
    </span>
  );
}
