'use client';
import { motion, useReducedMotion } from 'motion/react';
import { useState } from 'react';
import { cn } from '../../lib/cn';
import { easeOut, springs, tint, tweens } from '../../motion';
import { Skeleton } from '../../primitives/skeleton';
import { TONE, ToneIcon, useArrival } from './parts';
import { ancestry, elbow, layoutTree, type Tree, type TreeNode } from './tree-data';

export const GAP = 28;
export const PITCH = 70;
/** Half the tallest node (answer line + two text lines). Node centres sit on rows PITCH apart. */
const HALF = 31;
/** Edge draws first, then its node lands. */
const EDGE_S = 0.3;
const STAGGER_S = 0.06;

/**
 * The diagram: a left-to-right tidy tree. Every node is a button; clicking one
 * walks to it. The walked path is drawn in `brand`, the next choices stay
 * bright and everything else steps back.
 */
export function TreeView({
  tree,
  colW,
  path,
  onJump,
}: {
  tree: Tree;
  colW: number;
  path: readonly string[];
  onJump: (id: string) => void;
}) {
  const reduce = useReducedMotion();
  const [hovered, setHovered] = useState<string | null>(null);
  const { pos, slots } = layoutTree(tree, colW, GAP, PITCH);
  const arrival = useArrival(tree.order.map((n) => n.id));
  const height = HALF * 2 + (slots - 1) * PITCH;
  const width = (tree.levels - 1) * (colW + GAP) + colW;

  const walking = path.length > 1;
  const onPath = new Set(walking ? path : []);
  const current = tree.byId.get(path[path.length - 1] ?? '');
  const next = new Set(current?.children ?? []);
  const preview = new Set(hovered && !onPath.has(hovered) ? ancestry(tree, hovered) : []);
  const dimmed = (id: string) => walking && !onPath.has(id) && !next.has(id);

  // Path edges are drawn last so the brand line sits on top of shared trunks.
  const edges = tree.order.filter((n) => n.parent).sort((a, b) => Number(onPath.has(a.id)) - Number(onPath.has(b.id)));

  if (!tree.root) return <GhostTree colW={colW} />;

  return (
    <div role="group" aria-label="Decision tree" className="relative" style={{ height: height, width: Math.max(width, colW) }}>
      <svg className="pointer-events-none absolute inset-0 overflow-visible" width="100%" height={height} aria-hidden>
        {edges.map((n) => {
          const p = pos.get(n.parent!);
          const c = pos.get(n.id);
          if (!p || !c) return null;
          const d = elbow(p.x + colW, p.y + HALF, c.x, c.y + HALF);
          const k = arrival.get(n.id);
          const lit = onPath.has(n.id);
          return (
            <motion.path
              key={n.id}
              fill="none"
              strokeWidth={lit ? 2 : 1.5}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="transition-[stroke,opacity,stroke-width] duration-200"
              style={{
                stroke: lit ? 'var(--brand)' : preview.has(n.id) ? 'var(--fg-subtle)' : 'var(--border-strong)',
                opacity: dimmed(n.id) ? 0.35 : 1,
              }}
              initial={{ d, pathLength: reduce ? 1 : 0 }}
              animate={{ d, pathLength: 1 }}
              transition={{
                d: springs.layout,
                pathLength: { duration: EDGE_S, ease: easeOut, delay: (k ?? 0) * STAGGER_S },
              }}
            />
          );
        })}
      </svg>

      {tree.order.map((n) => {
        const at = pos.get(n.id);
        if (!at) return null;
        const k = arrival.get(n.id);
        const delay = k === undefined ? 0 : k * STAGGER_S + (n.parent ? EDGE_S * 0.6 : 0);
        return (
          <motion.div
            key={n.id}
            className="absolute left-0 top-0"
            style={{ width: colW }}
            initial={{ x: at.x, y: at.y + HALF, opacity: 0, scale: reduce ? 1 : 0.96 }}
            animate={{ x: at.x, y: at.y + HALF, opacity: dimmed(n.id) ? 0.35 : 1, scale: 1 }}
            transition={{
              x: springs.layout,
              y: springs.layout,
              opacity: k === undefined ? tweens.fade : { duration: 0.22, ease: easeOut, delay },
              scale: { ...springs.enter, delay },
            }}
          >
            <div className="-translate-y-1/2">
              <NodeButton
                node={n}
                onPath={onPath.has(n.id)}
                current={walking && current?.id === n.id}
                onClick={() => onJump(n.id)}
                onHover={(on) => setHovered(on ? n.id : null)}
              />
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}

function NodeButton({
  node,
  onPath,
  current,
  onClick,
  onHover,
}: {
  node: TreeNode;
  onPath: boolean;
  current: boolean;
  onClick: () => void;
  onHover: (on: boolean) => void;
}) {
  const outcome = node.kind === 'outcome';
  const tone = outcome && node.tone ? node.tone : undefined;
  const fill = current
    ? tint('var(--brand)', 10)
    : tone && tone !== 'warn'
      ? tint(TONE[tone].color, 9)
      : outcome
        ? 'var(--surface-2)'
        : 'var(--card)';
  const label = [node.answer, node.text, tone ? TONE[tone].label : ''].filter(Boolean).join(': ');

  return (
    <motion.button
      type="button"
      onClick={onClick}
      onPointerEnter={() => onHover(true)}
      onPointerLeave={() => onHover(false)}
      aria-label={label}
      aria-current={current ? 'step' : undefined}
      title={node.detail || undefined}
      whileTap={{ scale: 0.98 }}
      transition={springs.press}
      className={cn(
        'group flex w-full cursor-pointer flex-col items-start gap-0.5 rounded-[10px] border-0 px-2.5 py-1.5 text-left',
        'transition-[box-shadow,background-color] duration-200',
        onPath
          ? 'shadow-[0_0_0_1.5px_var(--brand)]'
          : cn(
              outcome ? 'shadow-[0_0_0_1px_var(--border)]' : 'shadow-[0_0_0_1px_var(--border-strong)]',
              '[@media(hover:hover)]:hover:shadow-[0_0_0_1px_var(--fg-faint)]',
            ),
      )}
      style={{ background: fill }}
    >
      {node.answer && <span className="block w-full truncate text-[12px] leading-4 text-subtle">{node.answer}</span>}
      <span className="flex w-full items-start gap-1.5">
        {tone && (
          <span className="mt-px">
            <ToneIcon tone={tone} size={14} />
          </span>
        )}
        <span className="line-clamp-2 min-w-0 text-[13px] font-[520] leading-4 tracking-[-0.006em] text-foreground">{node.text}</span>
      </span>
    </motion.button>
  );
}

/** Holds the shape of a tree until the root question lands. */
function GhostTree({ colW }: { colW: number }) {
  const h = HALF * 2 + PITCH;
  const x1 = colW;
  const x2 = colW + GAP;
  return (
    <div className="relative" style={{ height: h, width: colW * 2 + GAP }} aria-hidden>
      <svg className="absolute inset-0 overflow-visible" width="100%" height={h}>
        {[HALF, HALF + PITCH].map((y) => (
          <path key={y} d={elbow(x1, HALF + PITCH / 2, x2, y)} fill="none" strokeWidth={1.5} style={{ stroke: 'var(--ghost)' }} />
        ))}
      </svg>
      <div className="absolute left-0" style={{ top: HALF + PITCH / 2 - 22, width: colW }}>
        <Skeleton className="h-11 rounded-[10px]" />
      </div>
      {[HALF, HALF + PITCH].map((y) => (
        <div key={y} className="absolute" style={{ top: y - 22, left: x2, width: colW }}>
          <Skeleton className="h-11 rounded-[10px]" />
        </div>
      ))}
    </div>
  );
}
