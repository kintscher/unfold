'use client';
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react';
import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { cn } from '../lib/cn';
import { springs, tweens } from '../motion';

export interface SliderProps {
  /** Accessible name. */
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange?: (value: number) => void;
  disabled?: boolean;
  /** False while the value is still streaming: the track shows, the thumb waits. */
  showThumb?: boolean;
  /** Spoken value, e.g. "€400" or "High". */
  valueText?: string;
  /** Follow external value changes without the glide (e.g. while another control scrubs it). */
  instant?: boolean;
  className?: string;
}

const THUMB = 18;
const keySpring = { type: 'spring', visualDuration: 0.16, bounce: 0 } as const;

/**
 * A native range input (keyboard, screen readers and a 44px hit target for
 * free) under a quiet custom track. The thumb glides to streamed values on the
 * `data` spring, follows the finger exactly while dragging, and steps on a
 * short spring for keys and discrete sliders.
 */
export function Slider({ label, value, min, max, step = 1, onChange, disabled = false, showThumb = true, valueText, instant = false, className }: SliderProps) {
  const reduce = useReducedMotion();
  const span = max - min;
  const pct = span > 0 ? Math.min(1, Math.max(0, (value - min) / span)) : 0;
  const discrete = span > 0 && step > 0 && span / step <= 10;

  const p = useMotionValue(showThumb ? pct : 0);
  const pos = useTransform(p, (v) => `calc(${v} * (100% - ${THUMB}px) + ${THUMB / 2}px)`);
  const pointer = useRef(false);
  const fromUser = useRef(false);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    const target = showThumb ? pct : 0;
    const user = fromUser.current;
    fromUser.current = false;
    if (reduce || (instant && !discrete) || (user && pointer.current && !discrete)) {
      p.set(target);
      return;
    }
    const controls = animate(p, target, user || instant ? keySpring : springs.data);
    return () => controls.stop();
  }, [pct, showThumb, reduce, discrete, instant, p]);

  useEffect(() => {
    if (!dragging) return;
    const up = () => {
      pointer.current = false;
      setDragging(false);
    };
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  }, [dragging]);

  const interactive = !disabled && !!onChange && showThumb;

  return (
    <div className={cn('relative h-11 touch-pan-y select-none', className)}>
      <input
        type="range"
        aria-label={label}
        aria-valuetext={valueText}
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={!interactive}
        onPointerDown={() => {
          pointer.current = true;
          setDragging(true);
        }}
        onChange={(e: ChangeEvent<HTMLInputElement>) => {
          const v = Number(e.target.value);
          if (!Number.isFinite(v)) return;
          fromUser.current = true;
          onChange?.(v);
        }}
        className="peer absolute inset-0 z-10 m-0 h-full w-full cursor-pointer appearance-none bg-transparent opacity-0 disabled:cursor-default"
      />
      {/* track */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-border-strong" />
      {/* fill */}
      <motion.div
        aria-hidden
        className="pointer-events-none absolute left-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-foreground"
        style={{ width: pos }}
        initial={false}
        animate={{ opacity: showThumb ? 1 : 0 }}
        transition={tweens.fade}
      />
      {/* thumb */}
      <motion.div
        aria-hidden
        className={cn(
          'pointer-events-none absolute top-1/2 -ml-[9px] -mt-[9px] size-[18px] rounded-full bg-foreground',
          'shadow-[0_0_0_3px_var(--card)] transition-shadow duration-150',
          'peer-focus-visible:shadow-[0_0_0_3px_var(--card),0_0_0_5px_var(--brand)]',
        )}
        style={{ left: pos }}
        initial={false}
        animate={{ opacity: showThumb ? 1 : 0, scale: !showThumb ? 0.96 : dragging ? 1.12 : 1 }}
        transition={{ opacity: tweens.fade, scale: springs.press }}
      />
    </div>
  );
}
