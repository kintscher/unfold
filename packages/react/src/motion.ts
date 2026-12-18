import type { Transition } from 'motion/react';

/** Motion tokens from docs/DESIGN.md §6. Bounce stays ≤ .1 on data, ≤ .15 on accents. */
export const easeOut = [0.23, 1, 0.32, 1] as const;
export const easeInOut = [0.65, 0, 0.35, 1] as const;
/** Fast start, long soft landing: a sheet of paper being opened. Used by the unfold. */
export const easeSheet = [0.32, 0.72, 0, 1] as const;

export const springs = {
  press: { type: 'spring', visualDuration: 0.12, bounce: 0 },
  micro: { type: 'spring', visualDuration: 0.2, bounce: 0.15 },
  enter: { type: 'spring', visualDuration: 0.35, bounce: 0 },
  layout: { type: 'spring', visualDuration: 0.36, bounce: 0 },
  data: { type: 'spring', visualDuration: 0.55, bounce: 0.1 },
} satisfies Record<string, Transition>;

export const tweens = {
  fade: { duration: 0.18, ease: easeOut },
  /** The unfold: the crease draws (90 ms), then the frame opens from it. A tween, not a spring from rest. */
  unfold: { duration: 0.44, ease: easeSheet, delay: 0.06 },
  crease: { duration: 0.09, ease: easeOut },
  /** Settle: the amber line completes left to right, holds, then fades. */
  settleFill: { duration: 0.26, ease: easeOut },
  settleFade: { duration: 0.32, delay: 0.34, ease: easeOut },
  /** Provisional → final: condensed text widens to full width. */
  exhale: { duration: 0.52, ease: easeOut },
  /** Small crossfades with a 2px blur (status text, labels). */
  swap: { duration: 0.15, ease: easeOut },
  draw: { duration: 0.7, ease: easeInOut },
  sparkline: { duration: 0.6, ease: easeInOut },
} satisfies Record<string, Transition>;

/** Entrance for rows/items that arrive while streaming. */
export const enter = {
  initial: { opacity: 0, y: 6, filter: 'blur(4px)' },
  animate: { opacity: 1, y: 0, filter: 'blur(0px)', transitionEnd: { filter: 'none' } },
  transition: springs.enter,
} as const;

export const seriesColor = (i: number) => `var(--chart-${(i % 6) + 1})`;
export const tint = (color: string, pct: number) => `color-mix(in oklch, ${color} ${pct}%, transparent)`;
