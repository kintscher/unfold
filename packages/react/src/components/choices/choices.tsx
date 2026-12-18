'use client';
import type { choices as choicesSpec, PartialPropsOf } from '@unfold-ui/core';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, Check } from 'lucide-react';
import { useState, type KeyboardEvent } from 'react';
import { cn } from '../../lib/cn';
import { hasLaterKey, itemFinal, str } from '../../lib/stream';
import { enter, springs, tweens } from '../../motion';
import { Frame } from '../../primitives/frame';
import { Skeleton, Swap } from '../../primitives/skeleton';
import { StreamText, visibleText } from '../../primitives/stream-text';
import type { UnfoldComponentProps } from '../../types';

type Props = PartialPropsOf<typeof choicesSpec>;
type Option = NonNullable<NonNullable<Props['options']>[number]>;

const GHOSTS = 3;

/**
 * The model asks, the user picks. The pick is sent back as the user's next
 * message; the chosen row stays marked and the others step back.
 */
export function Choices({ props, status, send }: UnfoldComponentProps<Props>) {
  const streaming = status === 'streaming';
  const options = (props.options ?? []).filter((o): o is Option => o != null);
  const done = !streaming || hasLaterKey(props, 'options');
  const [picked, setPicked] = useState<number | null>(null);

  const canPick = (i: number) => picked === null && !!send && itemFinal(i, options.length, done) && !!str(options[i]?.label);

  const pick = (i: number) => {
    if (!canPick(i)) return;
    const o = options[i]!;
    setPicked(i);
    send!(str(o.prompt) || str(o.label));
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const k = Number(e.key);
    if (Number.isInteger(k) && k >= 1 && k <= options.length && !e.metaKey && !e.ctrlKey && !e.altKey) {
      e.preventDefault();
      pick(k - 1);
    }
  };

  return (
    <Frame verb="Preparing options" kind="Choices" title={str(props.question)} status={status} raw={props} reserve={36 + 3 * 68}>
      <div role="group" aria-label={str(props.question) || 'Options'} className="flex flex-col gap-2" onKeyDown={onKeyDown}>
        {Array.from({ length: done ? options.length : Math.max(options.length, GHOSTS) }, (_, i) => {
          const o: Option = options[i] ?? {};
          const arrived = i < options.length;
          const final = arrived && itemFinal(i, options.length, done);
          const labelFinal = final || hasLaterKey(o, 'label');
          const selected = picked === i;
          const dimmed = picked !== null && !selected;
          const enabled = canPick(i);
          return (
            <motion.div
              key={i}
              initial={i < GHOSTS ? false : enter.initial}
              animate={{ ...enter.animate, opacity: dimmed ? 0.4 : 1 }}
              transition={{ ...springs.enter, opacity: tweens.fade }}
            >
              <motion.button
                type="button"
                disabled={!enabled}
                aria-pressed={selected}
                onClick={() => pick(i)}
                whileTap={enabled ? { scale: 0.985 } : undefined}
                transition={springs.press}
                className={cn(
                  'group flex w-full items-center gap-3 rounded-xl border-0 px-4 py-3 text-left transition-[background-color,box-shadow] duration-200',
                  enabled ? 'cursor-pointer [@media(hover:hover)]:hover:bg-surface-2' : 'cursor-default',
                  selected ? 'shadow-[0_0_0_1.5px_var(--brand)]' : 'bg-transparent shadow-[0_0_0_1px_var(--border)]',
                  enabled && '[@media(hover:hover)]:hover:shadow-[0_0_0_1px_var(--border-strong)]',
                )}
                style={selected ? { background: 'color-mix(in oklch, var(--brand) 8%, transparent)' } : undefined}
              >
                <span
                  className={cn(
                    'tabular grid size-5 shrink-0 place-items-center rounded-md text-[11px] font-[560] leading-none transition-colors duration-200',
                    selected ? 'bg-brand text-background' : arrived ? 'bg-surface-2 text-subtle' : 'bg-ghost',
                  )}
                  aria-hidden
                >
                  {arrived ? i + 1 : null}
                </span>
                <Swap
                  className="min-h-9 flex-1 content-center"
                  ready={visibleText(str(o.label), labelFinal) !== ''}
                  ghost={
                    <span className="flex flex-col gap-2">
                      <Skeleton className="h-3 w-32" />
                      <Skeleton className="h-2.5 w-56" />
                    </span>
                  }
                >
                  <span className="block text-[14px] font-[520] leading-5 tracking-[-0.006em] text-foreground">
                    <StreamText text={str(o.label)} final={labelFinal} />
                  </span>
                  {str(o.description) && (
                    <span className="mt-0.5 block text-[13px] leading-[18px] text-muted-foreground">
                      <StreamText text={str(o.description)} final={final || hasLaterKey(o, 'description')} />
                    </span>
                  )}
                </Swap>
                <span className="grid size-5 shrink-0 place-items-center" aria-hidden>
                  <AnimatePresence mode="popLayout" initial={false}>
                    {selected ? (
                      <motion.span
                        key="check"
                        className="grid place-items-center text-brand"
                        initial={{ scale: 0.5, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={springs.micro}
                      >
                        <Check size={16} strokeWidth={2} />
                      </motion.span>
                    ) : enabled ? (
                      <motion.span
                        key="arrow"
                        className="grid -translate-x-1 place-items-center text-subtle opacity-0 transition-[opacity,translate] duration-200 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100"
                        exit={{ opacity: 0 }}
                      >
                        <ArrowUpRight size={16} strokeWidth={1.5} />
                      </motion.span>
                    ) : null}
                  </AnimatePresence>
                </span>
                {!final && <span className="sr-only">(loading)</span>}
              </motion.button>
            </motion.div>
          );
        })}
      </div>
    </Frame>
  );
}
