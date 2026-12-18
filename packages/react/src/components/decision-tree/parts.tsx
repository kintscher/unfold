'use client';
import { motion } from 'motion/react';
import { Check, ChevronRight, CircleCheck, OctagonAlert, RotateCcw, Send, TriangleAlert } from 'lucide-react';
import { useEffect, useRef, type ReactNode } from 'react';
import { cn } from '../../lib/cn';
import { enter, springs, tweens } from '../../motion';
import type { Tone, Tree, TreeNode } from './tree-data';

/** Tone → color, icon and words. Warn stays neutral: status colors are only good and bad. */
export const TONE: Record<Tone, { color: string; label: string; Icon: typeof CircleCheck }> = {
  good: { color: 'var(--positive)', label: 'Likely fine', Icon: CircleCheck },
  warn: { color: 'var(--muted-fg)', label: 'Needs a change', Icon: TriangleAlert },
  bad: { color: 'var(--negative)', label: 'Act soon', Icon: OctagonAlert },
};

export function ToneIcon({ tone, size = 14 }: { tone: Tone; size?: number }) {
  const { Icon, color, label } = TONE[tone];
  return <Icon size={size} strokeWidth={1.75} style={{ color }} className="shrink-0" aria-label={label} />;
}

/**
 * Position of each id among the nodes that appeared in the same render.
 * Several nodes landing together (a fast chunk, or a settled tree mounting)
 * draw in one after another; a single new node starts at once.
 */
export function useArrival(ids: readonly string[]): ReadonlyMap<string, number> {
  const seen = useRef<Set<string>>(new Set());
  const fresh = new Map<string, number>();
  for (const id of ids) if (!seen.current.has(id)) fresh.set(id, fresh.size);
  useEffect(() => {
    for (const id of ids) seen.current.add(id);
  });
  return fresh;
}

/** Breadcrumb of the answers taken, plus Start over. */
export function WalkBar({
  tree,
  path,
  onJump,
  hint,
}: {
  tree: Tree;
  path: readonly string[];
  onJump: (id: string) => void;
  hint?: string;
}) {
  const steps = path.slice(1).map((id) => tree.byId.get(id)).filter((n): n is TreeNode => !!n);
  const root = tree.root;
  return (
    <div className="flex min-h-7 items-center justify-between gap-3">
      {steps.length === 0 ? (
        <span className="text-[12px] leading-4 text-subtle">{hint}</span>
      ) : (
        <nav aria-label="Your path" className="flex min-w-0 flex-wrap items-center gap-x-1 gap-y-0.5 text-[12px] leading-4">
          {root && (
            <Crumb onClick={() => onJump(root.id)} muted>
              Start
            </Crumb>
          )}
          {steps.map((n, i) => (
            <span key={n.id} className="flex min-w-0 items-center gap-1">
              <ChevronRight size={12} strokeWidth={1.5} className="shrink-0 text-faint" aria-hidden />
              <Crumb onClick={() => onJump(n.id)} current={i === steps.length - 1}>
                {n.answer || n.text}
              </Crumb>
            </span>
          ))}
        </nav>
      )}
      {steps.length > 0 && root && (
        <Pill onClick={() => onJump(root.id)} small>
          <RotateCcw size={12} strokeWidth={1.75} aria-hidden />
          Start over
        </Pill>
      )}
    </div>
  );
}

function Crumb({ onClick, current = false, muted = false, children }: { onClick: () => void; current?: boolean; muted?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={current ? 'step' : undefined}
      className={cn(
        'max-w-[22ch] cursor-pointer truncate rounded border-0 bg-transparent p-0 text-left text-[12px] leading-4 transition-colors duration-150',
        current ? 'font-[520] text-foreground' : muted ? 'text-subtle' : 'text-muted-foreground',
        '[@media(hover:hover)]:hover:text-foreground',
      )}
    >
      {children}
    </button>
  );
}

/** What the reader landed on: tone, outcome, advice and the send-back. */
export function OutcomeBlock({
  node,
  send,
  sent,
  onSend,
}: {
  node: TreeNode;
  send?: (text: string) => void;
  sent: boolean;
  onSend: () => void;
}) {
  const tone = node.tone ? TONE[node.tone] : undefined;
  return (
    <motion.div {...enter} exit={{ opacity: 0, transition: tweens.fade }} aria-live="polite">
      {tone && (
        <div className="flex items-center gap-1.5 text-[12px] font-[520] leading-4" style={{ color: tone.color }}>
          <tone.Icon size={14} strokeWidth={1.75} aria-hidden />
          {tone.label}
        </div>
      )}
      <p className="m-0 mt-1 text-[15px] font-semibold leading-6 tracking-[-0.015em] text-foreground">{node.text}</p>
      {node.detail && <p className="m-0 mt-0.5 max-w-[62ch] text-[13px] leading-[19px] text-muted-foreground text-pretty">{node.detail}</p>}
      {send && (
        <div className="mt-3 flex">
          <Pill primary disabled={sent} onClick={onSend}>
            {sent ? <Check size={14} strokeWidth={2} aria-hidden /> : <Send size={13} strokeWidth={1.75} aria-hidden />}
            {sent ? 'Sent' : 'Ask what to do next'}
          </Pill>
        </div>
      )}
    </motion.div>
  );
}

export function Pill({
  primary = false,
  small = false,
  disabled = false,
  onClick,
  children,
}: {
  primary?: boolean;
  small?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <motion.button
      type="button"
      disabled={disabled}
      onClick={onClick}
      whileTap={disabled ? undefined : { scale: 0.96 }}
      transition={springs.press}
      className={cn(
        'inline-flex shrink-0 items-center gap-1.5 rounded-lg border-0 font-[520] leading-none transition-[background-color,opacity] duration-150',
        small ? 'h-7 px-2.5 text-[12px]' : 'h-8 px-3 text-[13px]',
        primary ? 'bg-foreground text-background' : 'bg-surface-2 text-foreground [@media(hover:hover)]:hover:bg-ghost',
        disabled ? 'cursor-default opacity-40' : 'cursor-pointer',
      )}
    >
      {children}
    </motion.button>
  );
}
