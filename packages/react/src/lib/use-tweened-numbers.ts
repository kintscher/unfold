'use client';
import { animate, motionValue, useReducedMotion, type MotionValue, type Transition } from 'motion/react';
import { useEffect, useRef, useState } from 'react';

const DEFAULT: Transition = { type: 'spring', visualDuration: 0.55, bounce: 0 };

/**
 * Springs an array of numbers toward new targets, one spring per entry, so an
 * interrupted animation keeps its velocity instead of restarting from rest.
 * New entries start from `seed(i, current)` (e.g. the previous slice's end, so
 * a new donut slice sweeps out of its neighbour).
 */
export function useTweenedNumbers(
  target: number[],
  seed: (i: number, current: number[]) => number,
  transition: Transition = DEFAULT,
): number[] {
  const reduce = useReducedMotion();
  const values = useRef<MotionValue<number>[]>([]);
  const frame = useRef(0);
  const [shown, setShown] = useState<number[]>(() => target.map((_, i) => seed(i, [])));
  const key = target.join(',');
  const transitionRef = useRef(transition);
  transitionRef.current = transition;
  const seedRef = useRef(seed);
  seedRef.current = seed;

  useEffect(() => {
    const read = () => values.current.map((v) => v.get());
    const schedule = () => {
      if (frame.current) return;
      frame.current = requestAnimationFrame(() => {
        frame.current = 0;
        setShown(read());
      });
    };
    const prev = values.current;
    const current = read();
    const next = target.map((v, i) => {
      let mv = prev[i];
      if (!mv) {
        mv = motionValue(seedRef.current(i, current));
        mv.on('change', schedule);
      }
      if (reduce) mv.jump(v);
      else animate(mv, v, transitionRef.current);
      return mv;
    });
    prev.slice(next.length).forEach((mv) => mv.destroy());
    values.current = next;
    schedule();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, reduce]);

  useEffect(
    () => () => {
      cancelAnimationFrame(frame.current);
      frame.current = 0;
      values.current.forEach((mv) => mv.destroy());
      values.current = [];
    },
    [],
  );

  return shown;
}
