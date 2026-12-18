'use client';
import { useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';

/**
 * Eases a list of numbers (pixel coordinates) toward their targets with a
 * critically damped follow. Retargeting mid-flight keeps moving from wherever
 * it is, so dragging a slider morphs the curve continuously instead of
 * restarting a tween on every input event. A change in length jumps.
 */
export function useSmoothed(target: readonly number[], tau = 0.075): number[] {
  const reduce = useReducedMotion();
  const [shown, setShown] = useState<number[]>(() => [...target]);
  const current = useRef<number[]>([...target]);
  const goal = useRef<number[]>([...target]);
  const frame = useRef<number | null>(null);
  const key = target.join(',');

  useEffect(() => {
    goal.current = [...target];
    if (reduce || current.current.length !== target.length) {
      if (frame.current !== null) cancelAnimationFrame(frame.current);
      frame.current = null;
      current.current = [...target];
      setShown(current.current);
      return;
    }
    if (frame.current !== null) return; // the running loop picks up the new goal
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      const k = 1 - Math.exp(-dt / tau);
      let moving = false;
      const next = current.current.map((v, i) => {
        const g = goal.current[i] ?? v;
        const d = g - v;
        if (Math.abs(d) <= 0.05) return g;
        moving = true;
        return v + d * k;
      });
      current.current = next;
      setShown(next);
      frame.current = moving ? requestAnimationFrame(tick) : null;
    };
    frame.current = requestAnimationFrame(tick);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, reduce, tau]);

  useEffect(
    () => () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current);
      frame.current = null;
    },
    [],
  );

  return shown;
}
