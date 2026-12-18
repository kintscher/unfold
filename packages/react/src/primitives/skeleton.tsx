'use client';
import { AnimatePresence, motion } from 'motion/react';
import type { CSSProperties, ReactNode } from 'react';
import { cn } from '../lib/cn';
import { easeOut, tweens } from '../motion';

/** A ghost block with a faint 8% sweep. Static under reduced motion. */
export function Skeleton({ className, style }: { className?: string; style?: CSSProperties }) {
  return (
    <div className={cn('relative overflow-hidden rounded-md bg-ghost', className)} style={style} aria-hidden>
      <motion.div
        className="absolute inset-y-0 w-1/2 motion-reduce:hidden"
        style={{ background: 'linear-gradient(90deg, transparent, oklch(1 0 0 / 0.08), transparent)' }}
        initial={{ x: '-100%' }}
        animate={{ x: '200%' }}
        transition={{ duration: 1.6, ease: 'linear', repeat: Infinity }}
      />
    </div>
  );
}

/** How streamed content replaces its ghost: in place, opacity plus a short blur, no movement. */
export const swapIn = {
  initial: { opacity: 0, filter: 'blur(2px)' },
  animate: { opacity: 1, filter: 'blur(0px)', transitionEnd: { filter: 'none' } },
  transition: { duration: 0.18, ease: easeOut },
} as const;

/**
 * A ghost slot. It shows `ghost` until `ready`, then crossfades to its content
 * in the same place (opacity and blur 2→0px over 180ms, no movement), so
 * streamed items fill reserved space instead of pushing the layout around.
 */
export function Swap({
  ready,
  ghost,
  children,
  className,
  delay = 0,
}: {
  ready: boolean;
  ghost: ReactNode;
  children: ReactNode;
  className?: string;
  /** Seconds to wait before the content fades in, for staggering items that land in the same frame. */
  delay?: number;
}) {
  return (
    <div className={cn('grid min-w-0', className)}>
      <AnimatePresence initial={false}>
        {!ready && (
          <motion.div key="ghost" className="min-w-0 [grid-area:1/1]" exit={{ opacity: 0 }} transition={tweens.fade} aria-hidden>
            {ghost}
          </motion.div>
        )}
      </AnimatePresence>
      {ready && (
        <motion.div key="content" className="min-w-0 [grid-area:1/1]" {...swapIn} transition={{ ...swapIn.transition, delay }}>
          {children}
        </motion.div>
      )}
    </div>
  );
}
