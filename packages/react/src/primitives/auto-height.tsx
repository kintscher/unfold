'use client';
import { motion } from 'motion/react';
import type { ReactNode } from 'react';
import { useMeasure } from '../lib/use-measure';
import { springs } from '../motion';

/** Springs its height to the content's measured height, so streamed rows never jolt the page. */
export function AutoHeight({ children, className }: { children: ReactNode; className?: string }) {
  const [ref, { height }] = useMeasure<HTMLDivElement>();
  return (
    <motion.div
      className={className}
      initial={false}
      animate={{ height: height || 'auto' }}
      transition={springs.layout}
      style={{ overflow: 'hidden' }}
    >
      <div ref={ref}>{children}</div>
    </motion.div>
  );
}
