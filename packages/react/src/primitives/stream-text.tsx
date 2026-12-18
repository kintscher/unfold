'use client';
import { motion, useReducedMotion } from 'motion/react';
import { useLayoutEffect, useRef } from 'react';
import { easeOut } from '../motion';

export interface StreamTextProps {
  /** The (possibly partial) streamed string. */
  text: string;
  /** The string is complete: show its last word too, even without trailing whitespace. */
  final?: boolean;
  className?: string;
}

/** The part of `text` that StreamText shows: complete words only, unless `final`. */
export function visibleText(text: string, final = false): string {
  if (final) return text;
  const m = /\s\S*$/.exec(text);
  return m ? text.slice(0, m.index + 1) : /^\S*$/.test(text) ? '' : text;
}

/** At most this many words animate at once; older words in a large batch appear as they are. */
const MAX_ANIMATING = 8;
const WORD_IN = { duration: 0.2, ease: easeOut } as const;

/**
 * Streamed text that arrives word by word, the same way prose does.
 *
 * A word mounts only once it is complete (followed by whitespace, or `final`),
 * so partial tokens like "Attention Is Al" never show. New words blur in with
 * opacity and blur only, so nothing already on screen shifts.
 */
export function StreamText({ text, final = false, className }: StreamTextProps) {
  const reduce = useReducedMotion();
  const tokens = text.split(/(\s+)/);
  // Words sit at even indices, whitespace at odd ones. Drop a trailing incomplete word.
  const lastWord = tokens.length - 1;
  const visible = !final && tokens[lastWord] !== '' ? tokens.slice(0, lastWord) : tokens;
  const wordCount = Math.ceil(visible.length / 2);

  // How many words were already on screen at the last commit. Written in an effect,
  // only read during render, so double renders agree.
  const shown = useRef(-1);
  useLayoutEffect(() => {
    shown.current = wordCount;
  });
  const before = shown.current;

  if (reduce) return <span className={className}>{visible.join('')}</span>;

  return (
    <span className={className}>
      {visible.map((t, i) => {
        if (i % 2 === 1) return t;
        if (t === '') return null;
        const w = i / 2;
        // On first mount everything already complete shows at once, except the last few.
        const isNew = before < 0 ? w >= wordCount - MAX_ANIMATING && !final : w >= before;
        const animate = isNew && w >= wordCount - MAX_ANIMATING;
        return (
          <motion.span
            key={i}
            initial={animate ? { opacity: 0, filter: 'blur(3px)' } : false}
            animate={{ opacity: 1, filter: 'blur(0px)', transitionEnd: { filter: 'none' } }}
            transition={WORD_IN}
          >
            {t}
          </motion.span>
        );
      })}
    </span>
  );
}
