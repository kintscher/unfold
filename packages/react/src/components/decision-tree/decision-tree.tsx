'use client';
import type { decisionTree as decisionTreeSpec, PartialPropsOf } from '@unfold-ui/core';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { hasLaterKey, str } from '../../lib/stream';
import { useMeasure } from '../../lib/use-measure';
import { tweens } from '../../motion';
import { Frame } from '../../primitives/frame';
import type { UnfoldComponentProps } from '../../types';
import { OutcomeBlock, WalkBar } from './parts';
import { StepView } from './step-view';
import { ancestry, buildTree, validPath } from './tree-data';
import { GAP, TreeView } from './tree-view';

type Props = PartialPropsOf<typeof decisionTreeSpec>;

/** Narrowest readable column; below it the tree is walked one card at a time. */
const MIN_COL = 128;
const MAX_COL = 184;

/**
 * A decision tree that unfolds branch by branch as the model streams it, then
 * lets the reader walk it: pick answers, watch the path light up, and land on
 * an outcome they can ask about. Walking is local and works in every turn; only
 * the final "ask what to do next" needs `send`.
 */
export function DecisionTree({ props, status, send }: UnfoldComponentProps<Props>) {
  const streaming = status === 'streaming';
  const tree = buildTree(props.nodes as unknown[] | undefined, !streaming || hasLaterKey(props, 'nodes'));
  const [ref, { width }] = useMeasure<HTMLDivElement>();
  const [walk, setWalk] = useState<{ path: string[]; dir: 1 | -1 }>({ path: [], dir: 1 });
  const [sentId, setSentId] = useState<string | null>(null);

  const path = validPath(tree, walk.path);
  const current = tree.byId.get(path[path.length - 1] ?? '');
  const jump = (id: string) => {
    const next = ancestry(tree, id);
    setWalk({ path: next, dir: next.length >= path.length ? 1 : -1 });
  };
  const onSend = () => {
    if (!send || !current || current.kind !== 'outcome' || sentId === current.id) return;
    setSentId(current.id);
    send(`I landed on “${current.text}”. What next?`);
  };

  // Columns are sized for four levels so the layout doesn't reflow as depth grows.
  const cols = Math.max(tree.levels, 4);
  const colW = Math.min(MAX_COL, Math.floor((width - (cols - 1) * GAP) / cols));
  const mode = width === 0 ? null : colW >= MIN_COL ? 'tree' : 'steps';

  return (
    <Frame
      verb="Branching"
      kind="Decision tree"
      title={str(props.title)}
      subtitle={str(props.subtitle)}
      source={str(props.source)}
      status={status}
      raw={props}
      reserve={mode === 'steps' ? 220 : 300}
    >
      <div ref={ref}>
        <AnimatePresence mode="popLayout" initial={false}>
          {mode === 'tree' && (
            <motion.div key="tree" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={tweens.fade}>
              <TreeView tree={tree} colW={colW} path={path} onJump={jump} />
              {tree.root && (!streaming || path.length > 1) && (
                <motion.div
                  className="mt-4 border-t border-border pt-3"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={tweens.fade}
                >
                  <WalkBar tree={tree} path={path} onJump={jump} hint="Pick an answer to follow a branch." />
                  <AnimatePresence mode="popLayout" initial={false}>
                    {current?.kind === 'outcome' && (
                      <div key={current.id} className="mt-2">
                        <OutcomeBlock node={current} send={send} sent={sentId === current.id} onSend={onSend} />
                      </div>
                    )}
                  </AnimatePresence>
                </motion.div>
              )}
            </motion.div>
          )}
          {mode === 'steps' && (
            <motion.div key="steps" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={tweens.fade}>
              <StepView
                tree={tree}
                path={path}
                dir={walk.dir}
                streaming={streaming}
                onJump={jump}
                send={send}
                sent={!!current && sentId === current.id}
                onSend={onSend}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </Frame>
  );
}
