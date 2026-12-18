'use client';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ChevronRight } from 'lucide-react';
import { cn } from '../../lib/cn';
import { easeOut, enter, springs } from '../../motion';
import { Skeleton } from '../../primitives/skeleton';
import { OutcomeBlock, WalkBar } from './parts';
import type { Tree, TreeNode } from './tree-data';

/**
 * Narrow frames walk the tree one card at a time: the current question with
 * its answers, a breadcrumb of the path so far, and the outcome at the end.
 */
export function StepView({
  tree,
  path,
  dir,
  streaming,
  onJump,
  send,
  sent,
  onSend,
}: {
  tree: Tree;
  path: readonly string[];
  /** 1 when the last move went deeper, -1 when it went back. */
  dir: 1 | -1;
  streaming: boolean;
  onJump: (id: string) => void;
  send?: (text: string) => void;
  sent: boolean;
  onSend: () => void;
}) {
  const reduce = useReducedMotion();
  const current = tree.byId.get(path[path.length - 1] ?? '');

  if (!current) {
    return (
      <div aria-hidden>
        <Skeleton className="h-4 w-56" />
        <div className="mt-4 flex flex-col gap-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex h-12 items-center rounded-xl px-4 shadow-[0_0_0_1px_var(--border)]">
              <Skeleton className="h-3 w-36" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  const kids = current.children.map((id) => tree.byId.get(id)).filter((n): n is TreeNode => !!n);
  const x = reduce ? 0 : 20 * dir;

  return (
    <div>
      {path.length > 1 && (
        <div className="mb-3">
          <WalkBar tree={tree} path={path} onJump={onJump} />
        </div>
      )}
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.div
          key={current.id}
          initial={{ opacity: 0, x, filter: 'blur(4px)' }}
          animate={{ opacity: 1, x: 0, filter: 'blur(0px)', transitionEnd: { filter: 'none' } }}
          exit={{ opacity: 0, x: -x, transition: { duration: 0.14, ease: easeOut } }}
          transition={springs.enter}
        >
          {current.kind === 'outcome' ? (
            <OutcomeBlock node={current} send={send} sent={sent} onSend={onSend} />
          ) : (
            <>
              <p className="m-0 text-[15px] font-[520] leading-6 tracking-[-0.011em] text-foreground text-balance">{current.text}</p>
              <div role="group" aria-label={current.text} className="mt-3 flex flex-col gap-2">
                {kids.map((k) => (
                  <motion.button
                    key={k.id}
                    type="button"
                    onClick={() => onJump(k.id)}
                    {...enter}
                    whileTap={{ scale: 0.985 }}
                    className={cn(
                      'group flex w-full cursor-pointer items-center gap-3 rounded-xl border-0 bg-transparent px-4 py-3 text-left',
                      'shadow-[0_0_0_1px_var(--border)] transition-[background-color,box-shadow] duration-200',
                      '[@media(hover:hover)]:hover:bg-surface-2 [@media(hover:hover)]:hover:shadow-[0_0_0_1px_var(--border-strong)]',
                    )}
                  >
                    <span className="min-w-0 flex-1 text-[14px] font-[520] leading-5 tracking-[-0.006em] text-foreground">
                      {k.answer || k.text}
                    </span>
                    <ChevronRight
                      size={16}
                      strokeWidth={1.5}
                      className="shrink-0 text-subtle transition-transform duration-200 [@media(hover:hover)]:group-hover:translate-x-0.5"
                      aria-hidden
                    />
                  </motion.button>
                ))}
                {!streaming && current.id === tree.root?.id && (
                  <p className="m-0 mt-1 text-[12px] leading-4 text-subtle">
                    {tree.order.filter((n) => n.kind === 'outcome').length} possible outcomes
                  </p>
                )}
                {kids.length === 0 && streaming && (
                  <div className="flex h-12 items-center rounded-xl px-4 shadow-[0_0_0_1px_var(--border)]" aria-hidden>
                    <Skeleton className="h-3 w-36" />
                  </div>
                )}
              </div>
            </>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
