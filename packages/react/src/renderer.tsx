'use client';
import { componentNameOf } from '@unfold-ui/core';
import { parsePartialJson } from 'ai';
import { MotionConfig } from 'motion/react';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { ToolPartLike, UnfoldComponent, UnfoldStatus } from './types';

interface Registry {
  components: Record<string, UnfoldComponent>;
  onSend?: (text: string) => void;
}
const RegistryContext = createContext<Registry | null>(null);

export interface UnfoldProviderProps {
  /** Renderers keyed by component name (e.g. `{ chart: Chart }`). */
  components: Record<string, UnfoldComponent>;
  /** Called when an interactive component sends a message back as the user. */
  onSend?: (text: string) => void;
  children: ReactNode;
}

/** Registers renderers and makes every animation respect `prefers-reduced-motion`. */
export function UnfoldProvider({ components, onSend, children }: UnfoldProviderProps) {
  const value = useMemo(() => ({ components, onSend }), [components, onSend]);
  return (
    <RegistryContext.Provider value={value}>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </RegistryContext.Provider>
  );
}

/** Tool name of an AI SDK tool part (`tool-show_chart` → `show_chart`). */
function toolNameOfPart(part: { type: string }): string | undefined {
  return part.type.startsWith('tool-') ? part.type.slice(5) : undefined;
}

/** True for AI SDK tool parts that belong to an Unfold component. */
export function isUnfoldPart(part: { type: string }): part is ToolPartLike {
  const tool = toolNameOfPart(part);
  return tool !== undefined && componentNameOf(tool) !== undefined;
}

export function statusOf(state: string | undefined, interrupted = false): UnfoldStatus {
  if (state === 'input-streaming') return interrupted ? 'stopped' : 'streaming';
  if (state === 'output-error' || state === 'output-denied') return 'error';
  return 'complete';
}

/* ----------------------------------------------------------------- replay */

interface ReplayApi {
  /** Re-streams the component's final props slowly, so its build can be watched again. */
  replay: () => void;
  replaying: boolean;
}
const ReplayContext = createContext<ReplayApi | null>(null);

/** Replay controls for the component being rendered (used by `Frame`). */
export function useReplay(): ReplayApi | null {
  return useContext(ReplayContext);
}

/** Characters per step and ms per step for the slow-motion replay (~4× slower than a fast model). */
const REPLAY_CHARS = 4;
const REPLAY_STEP_MS = 55;

async function snapshotsOf(final: object): Promise<object[]> {
  const json = JSON.stringify(final);
  const out: object[] = [];
  for (let i = REPLAY_CHARS; i < json.length; i += REPLAY_CHARS) {
    const { value } = await parsePartialJson(json.slice(0, i));
    if (value && typeof value === 'object') out.push(value as object);
  }
  return out;
}

/* --------------------------------------------------------------- renderer */

export interface UnfoldPartProps {
  part: ToolPartLike;
  /** The chat stopped streaming (e.g. the user hit stop): a half-built component settles as "stopped". */
  interrupted?: boolean;
  /** Lets the component send messages back (pass true only for the latest assistant message). */
  interactive?: boolean;
}

/** Renders one streamed tool part with its registered, animated component. */
export function UnfoldPart({ part, interrupted = false, interactive = false }: UnfoldPartProps) {
  const registry = useContext(RegistryContext);
  if (!registry) throw new Error('<UnfoldPart> must be rendered inside <UnfoldProvider>.');
  const name = componentNameOf(toolNameOfPart(part) ?? '');
  const Component = name ? registry.components[name] : undefined;
  const props = useMemo(() => (part.input && typeof part.input === 'object' ? part.input : {}), [part.input]);
  const status = statusOf(part.state, interrupted);

  const [replayProps, setReplayProps] = useState<object | null>(null);
  const [nonce, setNonce] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);

  const replay = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    void snapshotsOf(props).then((frames) => {
      setNonce((n) => n + 1);
      setReplayProps({});
      let i = 0;
      const step = () => {
        if (i >= frames.length) {
          setReplayProps(null);
          return;
        }
        setReplayProps(frames[i++]!);
        timer.current = setTimeout(step, REPLAY_STEP_MS);
      };
      timer.current = setTimeout(step, 420);
    });
  }, [props]);

  const replaying = replayProps !== null;
  const api = useMemo<ReplayApi | null>(() => (status === 'complete' || replaying ? { replay, replaying } : null), [status, replaying, replay]);

  if (!Component) return null;
  return (
    <ReplayContext.Provider value={api}>
      <Component
        key={nonce}
        props={replaying ? replayProps : props}
        status={replaying ? 'streaming' : status}
        send={interactive && !replaying ? registry.onSend : undefined}
      />
    </ReplayContext.Provider>
  );
}
