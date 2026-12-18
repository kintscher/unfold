'use client';
import { animate, AnimatePresence, motion, useMotionValue, useReducedMotion, useTransform, type MotionValue, type Variants } from 'motion/react';
import { Braces, Play, Table2 } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { hasLaterKey } from '../lib/stream';
import { springs, tweens } from '../motion';
import { useReplay } from '../renderer';
import type { UnfoldStatus } from '../types';
import { AutoHeight } from './auto-height';
import { LiveLabel, LiveTally } from './live-label';
import { Skeleton } from './skeleton';
import { StreamText, visibleText } from './stream-text';

type View = 'visual' | 'table' | 'props';

export interface FrameProps {
  /** Shimmering verb while building, e.g. "Plotting". */
  verb: string;
  /** Accessible name when there is no title yet. */
  kind: string;
  title?: string;
  subtitle?: string;
  status: UnfoldStatus;
  source?: string;
  /** Raw streamed props, for the inspector. */
  raw: unknown;
  /** Optional accessible data table (charts). */
  table?: ReactNode;
  /** Pass false to hide the title skeleton (title is optional for this component). */
  titleExpected?: boolean;
  /** Content runs edge to edge (e.g. a tile grid), separated from the footer by a hairline. */
  bleed?: boolean;
  /**
   * Min height (px) of the body while streaming, so the frame opens near its final size
   * instead of growing from a strip. Released on the layout spring when it settles.
   */
  reserve?: number;
  children: ReactNode;
}

/** Fold depth while closed. Kept small: a hint of paper, never a 3D trick. */
const TILT = 8;
/** Height of the soft shadow that rides the opening edge. */
const BAND = 32;

/**
 * The shell every Unfold component lives in.
 *
 * It *unfolds*: a hairline crease draws, then the frame opens downward from it like
 * a sheet of paper, with a soft shadow riding the fold edge. While props stream it
 * carries the amber live tally. When it settles, the amber line completes, the title
 * widens from condensed (provisional) to full width (final), and then nothing moves.
 */
export function Frame({ verb, kind, title, subtitle, status, source, raw, table, titleExpected = true, bleed = false, reserve, children }: FrameProps) {
  const reduce = useReducedMotion() ?? false;
  const streaming = status === 'streaming';
  const [view, setView] = useState<View>('visual');
  const elapsed = useBuildTime(status);
  const replay = useReplay();
  const open = useUnfold(reduce);
  const unfold = useUnfoldStyles(open);
  // Only frames we watched build get the settle beat.
  const settled = status === 'complete' && elapsed !== null;
  const condensed = streaming && !reduce;

  const titleFinal = isFinal(raw, title, streaming);
  const subtitleFinal = isFinal(raw, subtitle, streaming);
  const sourceFinal = isFinal(raw, source, streaming);
  const hasTitle = visibleText(title ?? '', titleFinal).trim().length > 0;
  const hasSubtitle = visibleText(subtitle ?? '', subtitleFinal).trim().length > 0;
  const hasSource = visibleText(source ?? '', sourceFinal).trim().length > 0;
  const statusText =
    status === 'stopped' ? 'Stopped' : status === 'error' ? 'Couldn’t finish' : elapsed !== null ? `Built in ${elapsed.toFixed(1)}s` : null;

  return (
    <motion.figure
      role="figure"
      aria-label={title || kind}
      aria-busy={streaming}
      className="relative m-0 w-full overflow-hidden rounded-2xl bg-card text-foreground shadow-[var(--shadow-frame)]"
      initial={reduce ? { opacity: 0 } : false}
      animate={reduce ? { opacity: 1 } : undefined}
      transition={tweens.fade}
      style={reduce ? undefined : { clipPath: unfold.clipPath, transform: unfold.tilt, transformOrigin: '50% 0%' }}
    >
      {!reduce && (
        <>
          {/* the crease: a hairline that draws from the centre before the frame opens */}
          <motion.div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 z-20 h-px bg-border-strong"
            initial={{ scaleX: 0.6 }}
            animate={{ scaleX: 1 }}
            transition={tweens.crease}
            style={{ opacity: unfold.creaseOpacity }}
          />
          {/* the fold edge: a soft shadow and a 1px edge that ride the opening */}
          <motion.div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 z-10 border-b border-border-strong"
            style={{
              top: unfold.bandTop,
              height: BAND,
              opacity: unfold.bandOpacity,
              background: 'linear-gradient(to bottom, transparent, var(--crease))',
            }}
          />
        </>
      )}

      <AnimatePresence>{streaming && <LiveTally key="tally" />}</AnimatePresence>
      {settled && !reduce && (
        <motion.div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 z-10 h-px origin-left bg-live"
          initial={{ scaleX: 0, opacity: 1 }}
          animate={{ scaleX: 1, opacity: 0 }}
          transition={{ scaleX: tweens.settleFill, opacity: tweens.settleFade }}
        />
      )}

      <motion.div style={reduce ? undefined : { transform: unfold.shift }}>
        <header className="flex items-start justify-between gap-4 px-5 pt-4">
          <div className="min-w-0">
            {/* the title skeleton and the first words share one cell, so they crossfade in place */}
            <div className={cn('grid [&>*]:[grid-area:1/1]', (hasTitle || titleExpected) && 'min-h-6')}>
              <AnimatePresence initial={false}>
                {!hasTitle && titleExpected && (
                  <motion.div key="skeleton" exit={{ opacity: 0 }} transition={tweens.fade}>
                    <Skeleton className="mt-1.5 h-3.5 w-44" />
                  </motion.div>
                )}
              </AnimatePresence>
              {hasTitle && (
                <h3
                  className="m-0 text-[15px] font-semibold leading-6 tracking-[-0.015em]"
                  style={{
                    fontStretch: condensed ? '88%' : '100%',
                    transition: reduce ? undefined : `font-stretch ${tweens.exhale.duration * 1000}ms cubic-bezier(${tweens.exhale.ease.join(',')})`,
                  }}
                >
                  <StreamText text={title ?? ''} final={titleFinal} />
                </h3>
              )}
            </div>
            {hasSubtitle && (
              <p className="m-0 text-[13px] leading-[18px] text-muted-foreground">
                <StreamText text={subtitle ?? ''} final={subtitleFinal} />
              </p>
            )}
          </div>
          {/* live label and actions share one cell, so they crossfade in place */}
          <div className="grid h-6 shrink-0 items-center justify-items-end [&>*]:[grid-area:1/1]">
            <AnimatePresence initial={false}>
              {streaming ? (
                <LiveLabel key="live" verb={verb} />
              ) : (
                <motion.div key="actions" className="-mr-1.5 flex items-center gap-0.5" initial="hidden" animate="show" variants={ACTIONS}>
                  {replay && (
                    <ViewButton
                      label="Replay in slow motion"
                      active={false}
                      onClick={() => {
                        setView('visual');
                        replay.replay();
                      }}
                    >
                      <Play size={14} strokeWidth={1.5} />
                    </ViewButton>
                  )}
                  {table && (
                    <ViewButton label="Data table" active={view === 'table'} onClick={() => setView(view === 'table' ? 'visual' : 'table')}>
                      <Table2 size={15} strokeWidth={1.5} />
                    </ViewButton>
                  )}
                  <ViewButton label="Props" active={view === 'props'} onClick={() => setView(view === 'props' ? 'visual' : 'props')}>
                    <Braces size={15} strokeWidth={1.5} />
                  </ViewButton>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </header>

        <AutoHeight>
          <div
            className={cn('pt-4', view !== 'visual' || !bleed ? 'px-5 pb-5' : '')}
            style={streaming && reserve && view === 'visual' ? { minHeight: reserve } : undefined}
          >
            {view === 'props' ? (
              <pre className="m-0 max-h-80 overflow-auto rounded-lg bg-surface-2 p-3 font-mono text-[11.5px] leading-[18px] text-muted-foreground">
                {JSON.stringify(raw, null, 2)}
              </pre>
            ) : view === 'table' && table ? (
              table
            ) : (
              children
            )}
          </div>
        </AutoHeight>

        {/* Always present, so nothing changes height when the frame settles. */}
        <footer
          className={cn(
            'flex min-h-4 items-center justify-between gap-4 px-5 pb-4 text-[12px] leading-4',
            bleed && view === 'visual' ? 'border-t border-border pt-3' : '-mt-1',
          )}
        >
          <span className="min-w-0 truncate text-subtle">
            {hasSource && (
              <>
                <span className="text-faint">Source </span>
                <StreamText text={source ?? ''} final={sourceFinal} />
              </>
            )}
          </span>
          <span className={cn('tabular grid shrink-0 justify-items-end [&>*]:[grid-area:1/1]', status === 'error' ? 'text-negative' : 'text-faint')}>
            <AnimatePresence initial={false}>
              {statusText && (
                <motion.span
                  key={statusText}
                  initial={{ opacity: 0, filter: 'blur(2px)' }}
                  animate={{ opacity: 1, filter: 'blur(0px)', transitionEnd: { filter: 'none' } }}
                  exit={{ opacity: 0, transition: tweens.swap }}
                  transition={tweens.swap}
                >
                  {statusText}
                </motion.span>
              )}
            </AnimatePresence>
          </span>
        </footer>
      </motion.div>
    </motion.figure>
  );
}

const ACTIONS: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.03 } },
};
const ACTION: Variants = {
  hidden: { opacity: 0, x: 4 },
  show: { opacity: 1, x: 0, transition: springs.enter },
};

function ViewButton({ label, active, onClick, children }: { label: string; active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <motion.button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      onClick={onClick}
      variants={ACTION}
      whileTap={{ scale: 0.94 }}
      transition={springs.press}
      className={cn(
        'grid size-7 cursor-pointer place-items-center rounded-md border-0 bg-transparent text-subtle transition-colors duration-150',
        '[@media(hover:hover)]:hover:bg-surface-2 [@media(hover:hover)]:hover:text-foreground',
        active && 'bg-surface-2 text-foreground',
      )}
    >
      {children}
    </motion.button>
  );
}

/**
 * Is a streamed string complete? Frame gets the text, not the key, so it finds the key
 * in the raw props that holds it. Text computed by the component counts as final.
 */
function isFinal(raw: unknown, text: string | undefined, streaming: boolean): boolean {
  if (!streaming || !text || !raw || typeof raw !== 'object') return true;
  const key = Object.keys(raw).find((k) => (raw as Record<string, unknown>)[k] === text);
  return key ? hasLaterKey(raw, key) : true;
}

/** 0 → 1 as the frame opens. Runs once per mount. */
function useUnfold(reduce: boolean): MotionValue<number> {
  const open = useMotionValue(reduce ? 1 : 0);
  useEffect(() => {
    if (reduce) {
      open.jump(1);
      return;
    }
    const controls = animate(open, 1, tweens.unfold);
    return () => controls.stop();
  }, [open, reduce]);
  return open;
}

function useUnfoldStyles(open: MotionValue<number>) {
  return {
    // Reveal downward from a 2px strip at the crease. The -1px outset keeps the frame's
    // 1px ring visible while it opens; 'none' at the end restores its shadow.
    clipPath: useTransform(open, (v) => (v >= 1 ? 'none' : `inset(-1px -1px calc(${((1 - v) * 100).toFixed(3)}% - 1px) -1px round 17px)`)),
    tilt: useTransform(open, (v) => (v >= 1 ? 'none' : `perspective(1000px) rotateX(${((1 - v) * TILT).toFixed(3)}deg)`)),
    // Content trails the edge slightly, like paper being drawn open.
    shift: useTransform(open, (v) => (v >= 1 ? 'none' : `translateY(${((v - 1) * 10).toFixed(2)}px)`)),
    bandTop: useTransform(open, (v) => `calc(${(v * 100).toFixed(3)}% - ${BAND}px)`),
    bandOpacity: useTransform(open, [0, 0.7, 1], [1, 1, 0]),
    creaseOpacity: useTransform(open, [0, 0.4], [1, 0]),
  };
}

/** Seconds from mount to settle, but only if we actually watched it build. */
function useBuildTime(status: UnfoldStatus): number | null {
  const start = useRef<number | null>(null);
  const [elapsed, setElapsed] = useState<number | null>(null);
  useEffect(() => {
    if (status === 'streaming' && start.current === null) start.current = performance.now();
    if (status === 'complete' && start.current !== null && elapsed === null) {
      setElapsed((performance.now() - start.current) / 1000);
    }
  }, [status, elapsed]);
  return elapsed;
}
