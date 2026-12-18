'use client';
import { animate, motionValue, useReducedMotion, type MotionValue, type Transition } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import type { Point } from './curve';

type Series = Point[];
interface Coord {
  x: MotionValue<number>;
  y: MotionValue<number>;
}

const DEFAULT: Transition = { type: 'spring', visualDuration: 0.4, bounce: 0 };

/**
 * Springs a set of polylines toward new targets, one spring per coordinate.
 * Retargeting keeps each point's velocity, so a line that rescales or stretches
 * mid-flight bends smoothly instead of restarting from rest every time a new
 * value lands. New points grow out of the series' current last point, so a
 * streaming line visibly extends itself.
 */
export function useTweenedPoints(target: Series[], transition: Transition = DEFAULT): Series[] {
  const reduce = useReducedMotion();
  const coords = useRef<Coord[][]>([]);
  const frame = useRef(0);
  const [shown, setShown] = useState<Series[]>(() => target.map((series) => series.map((): Point => series[0] ?? [0, 0])));
  const key = JSON.stringify(target);
  const transitionRef = useRef(transition);
  transitionRef.current = transition;

  useEffect(() => {
    const read = () => coords.current.map((series) => series.map((c): Point => [c.x.get(), c.y.get()]));
    const schedule = () => {
      if (frame.current) return;
      frame.current = requestAnimationFrame(() => {
        frame.current = 0;
        setShown(read());
      });
    };

    const prevAll = coords.current;
    const next = target.map((series, s) => {
      const prev = prevAll[s] ?? [];
      const tail = prev[prev.length - 1];
      return series.map((p, i): Coord => {
        let c = prev[i];
        if (!c) {
          const from: Point = tail ? [tail.x.get(), tail.y.get()] : (series[0] ?? p);
          c = { x: motionValue(from[0]), y: motionValue(from[1]) };
          c.x.on('change', schedule);
          c.y.on('change', schedule);
        }
        if (reduce) {
          c.x.jump(p[0]);
          c.y.jump(p[1]);
        } else {
          animate(c.x, p[0], transitionRef.current);
          animate(c.y, p[1], transitionRef.current);
        }
        return c;
      });
    });
    prevAll.forEach((series, s) =>
      series.slice(next[s]?.length ?? 0).forEach((c) => {
        c.x.destroy();
        c.y.destroy();
      }),
    );
    coords.current = next;
    schedule();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, reduce]);

  useEffect(
    () => () => {
      cancelAnimationFrame(frame.current);
      frame.current = 0;
      coords.current.flat().forEach((c) => {
        c.x.destroy();
        c.y.destroy();
      });
      coords.current = [];
    },
    [],
  );

  return shown;
}
