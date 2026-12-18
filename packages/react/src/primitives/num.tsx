'use client';
import NumberFlow, { continuous } from '@number-flow/react';
import { useReducedMotion } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { cn } from '../lib/cn';

export interface NumProps {
  value: number;
  decimals?: number;
  compact?: boolean;
  prefix?: string;
  /**
   * Text after the number, e.g. "%" or " km". It rides inside the roll, so it
   * slides with the digits instead of snapping. Style it from `className` with
   * `[&::part(suffix)]:…` utilities.
   */
  suffix?: string;
  className?: string;
  /** Called once the digits have stopped rolling for the current value (at once under reduced motion). */
  onSettled?: () => void;
}

/**
 * A number that rolls its digits from 0 the first time it appears, passing
 * through the values in between like an odometer, then rolls between values.
 * Only mount it once the value is final.
 */
export function Num({ value, decimals = 0, compact = false, prefix, suffix, className, onSettled }: NumProps) {
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(() => (reduce ? value : 0));
  const rolled = useRef(false);
  const settledFor = useRef<number | null>(null);
  const cb = useRef(onSettled);
  cb.current = onSettled;

  const settle = useCallback((v: number) => {
    if (settledFor.current === v) return;
    settledFor.current = v;
    rolled.current = true;
    cb.current?.();
  }, []);

  // The first roll spins every digit upward; later changes follow their direction.
  const trend = useCallback((oldValue: number, next: number) => (rolled.current ? Math.sign(next - oldValue) : 1), []);

  useEffect(() => {
    if (reduce) {
      setShown(value);
      settle(value);
      return;
    }
    const id = requestAnimationFrame(() => setShown(value));
    // Fallback in case the roll never runs (hidden tab, value unchanged, unsupported browser).
    const t = window.setTimeout(() => settle(value), 1300);
    return () => {
      cancelAnimationFrame(id);
      window.clearTimeout(t);
    };
  }, [value, reduce, settle]);

  return (
    <NumberFlow
      className={cn('tabular', className)}
      value={shown}
      locales="en-US"
      prefix={prefix}
      suffix={suffix}
      format={
        compact && Math.abs(value) >= 10_000
          ? { notation: 'compact', maximumFractionDigits: 1 }
          : { minimumFractionDigits: decimals, maximumFractionDigits: decimals }
      }
      plugins={[continuous]}
      trend={trend}
      spinTiming={{ duration: 900, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' }}
      transformTiming={{ duration: 520, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' }}
      onAnimationsFinish={() => {
        if (shown === value) settle(value);
      }}
      willChange
    />
  );
}
