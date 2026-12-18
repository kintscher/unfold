'use client';
import { motion } from 'motion/react';
import { tweens } from '../motion';

/** Amber tally dot + a monochrome shimmer verb ("Plotting"). Shown only while streaming. */
export function LiveLabel({ verb }: { verb: string }) {
  return (
    <motion.span
      className="inline-flex items-center gap-2 text-[12px] font-[520] leading-none"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, filter: 'blur(2px)', transition: tweens.swap }}
    >
      <span className="relative flex size-1.5">
        <motion.span
          className="absolute inset-0 rounded-full bg-live motion-reduce:hidden"
          animate={{ opacity: [0.7, 0, 0.7], scale: [1, 2.4, 1] }}
          transition={{ duration: 1.6, repeat: Infinity, ease: 'easeOut' }}
        />
        <span className="relative size-1.5 rounded-full bg-live" />
      </span>
      <motion.span
        className="bg-clip-text text-transparent motion-reduce:text-muted-foreground"
        style={{
          backgroundImage:
            'linear-gradient(90deg, var(--fg-subtle) 0%, var(--fg-subtle) 35%, var(--foreground) 50%, var(--fg-subtle) 65%, var(--fg-subtle) 100%)',
          backgroundSize: '250% 100%',
        }}
        initial={{ backgroundPosition: '100% 0' }}
        animate={{ backgroundPosition: '-150% 0' }}
        transition={{ duration: 1.8, ease: 'linear', repeat: Infinity }}
      >
        {verb}
      </motion.span>
    </motion.span>
  );
}

/** The live tally: an amber hairline with a soft sweep along the frame's top edge. */
export function LiveTally() {
  return (
    <motion.div
      aria-hidden
      className="pointer-events-none absolute inset-x-0 top-0 z-10 h-px overflow-hidden"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: tweens.swap }}
      style={{ background: 'color-mix(in oklch, var(--live) 28%, transparent)' }}
    >
      <motion.div
        className="absolute inset-y-0 w-2/5 motion-reduce:hidden"
        style={{ background: 'linear-gradient(90deg, transparent, var(--live), transparent)' }}
        initial={{ x: '-100%' }}
        animate={{ x: '250%' }}
        transition={{ duration: 1.5, ease: 'linear', repeat: Infinity }}
      />
    </motion.div>
  );
}
