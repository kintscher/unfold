'use client';
import { useChat } from '@ai-sdk/react';
import { builtinRenderers, isUnfoldPart, UnfoldPart, UnfoldProvider } from '@unfold-ui/react';
import { DefaultChatTransport, type UIMessage } from 'ai';
import { AnimatePresence, animate, motion, useIsPresent, useMotionValue, useMotionValueEvent, useSpring } from 'motion/react';
import { ArrowDown, ChevronDown, RotateCcw } from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type RefObject } from 'react';
import { Streamdown } from 'streamdown';
import type { ModelId, ModelOption } from '@/lib/models';
import { SUGGESTIONS } from '@/lib/prompts';
import { Shimmer, TopBar } from './chrome';
import { Composer } from './composer';
import { Glyph } from './glyph';

const enter = { type: 'spring', visualDuration: 0.35, bounce: 0 } as const;
const easeOut = [0.23, 1, 0.32, 1] as const;
const MODEL_KEY = 'unfold-model';

/** Where a sent message's text starts on screen, so the new bubble can fly from there. */
interface Origin {
  text: string;
  x: number;
  y: number;
  t: number;
}
type OriginRef = RefObject<Origin | null>;

export function Chat({ models, demoOnly = false }: { models: ModelOption[]; demoOnly?: boolean }) {
  const [transport] = useState(() => new DefaultChatTransport({ api: '/api/chat' }));
  const { messages, sendMessage, status, stop, error, regenerate, setMessages, clearError } = useChat({ transport });
  const [input, setInput] = useState('');
  const [model, setModel] = useModel(models);
  const busy = status === 'submitted' || status === 'streaming';
  const empty = messages.length === 0;

  const origin = useRef<Origin | null>(null);
  const send = (text: string, from?: { x: number; y: number }) => {
    const t = text.trim();
    if (!t || busy) return;
    clearError();
    origin.current = from ? { text: t, ...from, t: performance.now() } : composerOrigin(t);
    void sendMessage({ text: t }, { body: { model } });
    setInput('');
  };

  // Interactive components (a picked choice, a quiz score) send as the user.
  // If a reply is still streaming, the message waits until it finishes.
  // A send right after a click flies out of the clicked control.
  const pending = useRef<string | null>(null);
  const sendRef = useRef(send);
  sendRef.current = send;
  const lastPress = useLastPress();
  const onComponentSend = useCallback(
    (text: string) => {
      if (busy) pending.current = text;
      else sendRef.current(text, pressOrigin(lastPress.current));
    },
    [busy, lastPress],
  );
  useEffect(() => {
    if (!busy && pending.current) {
      const text = pending.current;
      pending.current = null;
      sendRef.current(text);
    }
  }, [busy]);

  const reset = () => {
    if (busy) void stop();
    setMessages([]);
    clearError();
    setInput('');
  };

  const composer = (
    <Composer
      value={input}
      onChange={setInput}
      onSubmit={() => send(input)}
      onStop={() => void stop()}
      busy={busy}
      models={models}
      model={model}
      onModel={setModel}
      autoFocus
    />
  );

  return (
    <UnfoldProvider components={builtinRenderers} onSend={onComponentSend}>
      <TopBar onHome={reset} />
      {/* The empty state blurs away in place while the thread takes over; the composer
          glides to the dock and the sent text flies into its bubble. */}
      <AnimatePresence mode="popLayout" initial={false}>
        {empty && (
          <motion.div key="empty" className="w-full" exit={{ opacity: 1 }} transition={{ duration: 0.3 }}>
            <Empty composer={composer} onPick={(p) => send(p, pressOrigin(lastPress.current, true))} demo={model === 'demo'} hosted={demoOnly} />
          </motion.div>
        )}
      </AnimatePresence>
      {!empty && (
        <Thread
          messages={messages}
          status={status}
          error={error}
          onRetry={() => void regenerate({ body: { model } })}
          composer={composer}
          demo={model === 'demo'}
          hosted={demoOnly}
          origin={origin}
        />
      )}
    </UnfoldProvider>
  );
}

/** Text start of the composer's first line (matches its padding: 18px left, 16px top). */
function composerOrigin(text: string): Origin | null {
  const el = document.getElementById('composer-input');
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { text, x: r.left + 18, y: r.top + 16, t: performance.now() };
}

/** The control the user pressed in the last second, as a fly-from point. */
function pressOrigin(press: { el: Element; t: number } | null, card = false): { x: number; y: number } | undefined {
  if (!press || performance.now() - press.t > 1000) return undefined;
  const el = press.el.closest('button') ?? press.el;
  if (!el.isConnected) return undefined;
  const r = el.getBoundingClientRect();
  // Suggestion cards: start at the prompt line; anything else: the control's left edge, centred.
  return card ? { x: r.left + 52, y: r.top + 24 } : { x: r.left + 12, y: r.top + r.height / 2 - 12 };
}

function useLastPress() {
  const last = useRef<{ el: Element; t: number } | null>(null);
  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      if (e.target instanceof Element) last.current = { el: e.target, t: performance.now() };
    };
    document.addEventListener('pointerdown', onDown, true);
    return () => document.removeEventListener('pointerdown', onDown, true);
  }, []);
  return last;
}

/* ------------------------------------------------------------------ empty */

/** Suggestions shown before "More examples": the first row on phones, three rows elsewhere. */
const COLLAPSED = 9;
const COLLAPSED_NARROW = 4;
const leave = (order: number) => ({ opacity: 0, y: -6, filter: 'blur(4px)', transition: { duration: 0.16, ease: easeOut, delay: order * 0.012 } });

function Empty({ composer, onPick, demo, hosted }: { composer: React.ReactNode; onPick: (p: string) => void; demo: boolean; hosted: boolean }) {
  const present = useIsPresent();
  const narrow = useNarrow();
  const [expanded, setExpanded] = useState(false);
  const base = Math.min(SUGGESTIONS.length, narrow ? COLLAPSED_NARROW : COLLAPSED);
  const shown = expanded ? SUGGESTIONS.length : base;
  // While leaving, the composer has already moved to the thread: hold its space.
  const dock = useRef<HTMLDivElement>(null);
  const dockHeight = useRef(0);
  useLayoutEffect(() => {
    if (present && dock.current) dockHeight.current = dock.current.offsetHeight;
  });
  // Exit runs bottom-up, 12ms apart.
  const n = shown + 5;

  return (
    <main className={`grain relative flex min-h-dvh flex-col items-center justify-center px-5 pb-[10vh] pt-20 ${present ? '' : 'pointer-events-none'}`}>
      <motion.div layout="position" transition={enter} className="relative z-[1] flex w-full max-w-[720px] flex-col items-center">
        <motion.h1
          className="headline-unfold m-0 text-center text-[clamp(34px,6vw,48px)] font-semibold leading-[1.05] tracking-[-0.04em] text-foreground"
          exit={leave(n)}
        >
          Answers you can see.
        </motion.h1>
        <motion.p
          className="m-0 mt-4 max-w-[460px] text-center text-[15px] leading-6 text-muted-foreground"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={leave(n - 1)}
          transition={{ ...enter, delay: 0.25 }}
        >
          Ask about anything with numbers or dates in it. The answer builds itself, piece by piece, as it streams.
        </motion.p>
        <motion.div
          ref={dock}
          className="mt-9 w-full max-w-[680px]"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...enter, delay: 0.35 }}
        >
          {present ? composer : <div style={{ height: dockHeight.current }} />}
        </motion.div>
        <ul className="m-0 mt-6 grid w-full list-none grid-cols-1 gap-1 p-0 sm:grid-cols-2 md:grid-cols-3">
            {SUGGESTIONS.slice(0, shown).map((s, i) => (
              <motion.li
                key={s.id}
                initial={{ opacity: 0, y: 6, filter: 'blur(4px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)', transitionEnd: { filter: 'none' } }}
                exit={leave(shown - i + 1)}
                // First paint: a slow cascade after the headline. Revealed later: a quick one.
                transition={{ ...enter, delay: i < base ? 0.45 + i * 0.04 : (i - base) * 0.035 }}
              >
                <motion.button
                  type="button"
                  onClick={() => onPick(s.prompt)}
                  initial="rest"
                  animate="rest"
                  whileHover="hover"
                  whileTap={{ scale: 0.985 }}
                  className="group flex w-full cursor-pointer items-center gap-3 rounded-xl border-0 bg-transparent px-3 py-2.5 text-left transition-colors duration-150 [@media(hover:hover)]:hover:bg-surface-2"
                >
                  <span className="grid size-7 shrink-0 place-items-center rounded-lg text-subtle shadow-[0_0_0_1px_var(--border)] transition-colors duration-150 group-hover:text-foreground">
                    <Glyph kind={s.kind} />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[13px] font-[520] leading-[18px] text-foreground">{s.label}</span>
                    <span className="block truncate text-[12px] leading-4 text-subtle">{s.prompt}</span>
                  </span>
                </motion.button>
              </motion.li>
            ))}
        </ul>
        {SUGGESTIONS.length > base && (
          <motion.button
            type="button"
            onClick={() => setExpanded((e) => !e)}
            aria-expanded={expanded}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={leave(1)}
            transition={{ ...enter, delay: expanded ? 0 : 0.45 + base * 0.04 }}
            whileTap={{ scale: 0.97 }}
            className="mt-2 inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border-0 bg-transparent px-2.5 text-[12px] font-[520] text-subtle transition-colors duration-150 [@media(hover:hover)]:hover:bg-ghost [@media(hover:hover)]:hover:text-foreground"
          >
            {expanded ? 'Fewer examples' : `${SUGGESTIONS.length - base} more examples`}
            <ChevronDown size={14} strokeWidth={1.5} className="transition-transform duration-200" style={{ transform: expanded ? 'rotate(180deg)' : undefined }} />
          </motion.button>
        )}
        {demo && (
          <motion.div exit={leave(0)}>
            <DemoNote className="mt-6" hosted={hosted} />
          </motion.div>
        )}
      </motion.div>
    </main>
  );
}

function useNarrow() {
  return useSyncExternalStore(
    (cb) => {
      const mq = matchMedia('(max-width: 639px)');
      mq.addEventListener('change', cb);
      return () => mq.removeEventListener('change', cb);
    },
    () => matchMedia('(max-width: 639px)').matches,
    () => false,
  );
}

const REPO = process.env.NEXT_PUBLIC_REPO_URL ?? 'https://github.com/kintscher/unfold';

function DemoNote({ className = '', hosted = false }: { className?: string; hosted?: boolean }) {
  return (
    <p className={`m-0 text-center text-[12px] leading-4 text-faint ${className}`}>
      {hosted ? (
        <>
          This demo plays scripted answers.{' '}
          {REPO ? (
            <a href={REPO} target="_blank" rel="noreferrer" className="text-subtle underline decoration-border underline-offset-2 [@media(hover:hover)]:hover:text-foreground">
              Run it locally
            </a>
          ) : (
            'Run it locally'
          )}{' '}
          with your own key to ask anything.
        </>
      ) : (
        'Demo mode plays scripted answers. Add an API key to talk to a real model.'
      )}
    </p>
  );
}

/* ----------------------------------------------------------------- thread */

/** The live visual's top stays at least this far below the top of the scroller while it builds. */
const VISUAL_TOP = 88;
/** Space kept below the end of the conversation for the composer. */
const DOCK = 190;
const scrollSpring = { visualDuration: 0.45, bounce: 0 };

function Thread({
  messages,
  status,
  error,
  onRetry,
  composer,
  demo,
  hosted,
  origin,
}: {
  messages: UIMessage[];
  status: string;
  error: Error | undefined;
  onRetry: () => void;
  composer: React.ReactNode;
  demo: boolean;
  hosted: boolean;
  origin: OriginRef;
}) {
  const scroller = useRef<HTMLElement>(null);
  const [away, setAway] = useState(false);
  const busy = status === 'submitted' || status === 'streaming';

  // Group into turns: each user message plus the replies after it.
  const turns: UIMessage[][] = [];
  for (const m of messages) {
    if (m.role === 'user' || turns.length === 0) turns.push([m]);
    else turns[turns.length - 1]!.push(m);
  }

  const follow = useRef(true);
  const pinTop = useRef(0);
  const end = useRef<HTMLDivElement>(null);

  // All automatic scrolling runs through one spring, so retargeting keeps its velocity
  // and nothing jerks. It writes scrollTop only while we are following.
  const scrollY = useSpring(0, scrollSpring);
  useMotionValueEvent(scrollY, 'change', (v) => {
    const root = scroller.current;
    if (root && follow.current) root.scrollTop = v;
  });
  const scrollTo = useCallback(
    (top: number, instant = false) => {
      const root = scroller.current;
      if (!root) return;
      if (instant) {
        scrollY.jump(top);
        root.scrollTop = top;
      } else {
        if (Math.abs(scrollY.get() - root.scrollTop) > 1) scrollY.jump(root.scrollTop);
        scrollY.set(top);
      }
    },
    [scrollY],
  );

  /** Content offset of an element inside the scroller. */
  const offsetOf = useCallback((el: Element) => {
    const root = scroller.current!;
    return el.getBoundingClientRect().top - root.getBoundingClientRect().top + root.scrollTop;
  }, []);

  /** Scroll position that puts the end of the conversation just above the composer. */
  const endTarget = useCallback(() => {
    const root = scroller.current;
    const marker = end.current;
    if (!root || !marker) return 0;
    return offsetOf(marker) - root.clientHeight + DOCK;
  }, [offsetOf]);

  /** Never scroll the newest visual's top out of view: tall ones run under the composer fade instead. */
  const visualCap = useCallback(() => {
    const root = scroller.current;
    const figures = root?.querySelector('[data-turn]:last-of-type')?.querySelectorAll('figure');
    const last = figures?.[figures.length - 1];
    return last ? offsetOf(last) - VISUAL_TOP : Infinity;
  }, [offsetOf]);

  // Pin on send: bring the newest user message to the top; the reply grows below it.
  const lastUserId = [...messages].reverse().find((m) => m.role === 'user')?.id;
  useLayoutEffect(() => {
    const root = scroller.current;
    const el = lastUserId ? root?.querySelector<HTMLElement>(`[data-msg="${lastUserId}"]`) : null;
    if (!root || !el) return;
    const top = offsetOf(el) - 76;
    pinTop.current = top;
    follow.current = true;
    scrollTo(top, messages.length <= 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastUserId]);

  // Once the reply outgrows the space below the pinned message, keep its end in view
  // (until the user scrolls up), but never past the top of the visual being built.
  // Runs per frame while streaming, and briefly after, so springs settle in view.
  const [tail, setTail] = useState(false);
  useEffect(() => {
    if (busy) return;
    setTail(true);
    const id = setTimeout(() => setTail(false), 1200);
    return () => clearTimeout(id);
  }, [busy]);
  const tracking = busy || tail;
  useEffect(() => {
    const root = scroller.current;
    if (!root || !tracking) return;
    let raf = 0;
    let target = -1;
    const tick = () => {
      if (follow.current) {
        const next = Math.max(pinTop.current, Math.min(endTarget(), visualCap()));
        if (next > root.scrollTop + 1 && Math.abs(next - target) > 0.5) {
          target = next;
          scrollTo(next);
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const stopFollowing = (e: WheelEvent | TouchEvent) => {
      if (!(e instanceof WheelEvent) || e.deltaY < 0) {
        follow.current = false;
        scrollY.stop();
      }
    };
    root.addEventListener('wheel', stopFollowing, { passive: true });
    root.addEventListener('touchmove', stopFollowing, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      root.removeEventListener('wheel', stopFollowing);
      root.removeEventListener('touchmove', stopFollowing);
    };
  }, [tracking, endTarget, visualCap, scrollTo, scrollY]);

  const onScroll = useCallback(() => {
    const el = scroller.current;
    // Show the pill as soon as a line or two is hidden under the composer.
    if (el) setAway(endTarget() - el.scrollTop > 64);
  }, [endTarget]);
  useEffect(onScroll, [messages, onScroll]);

  const last = messages[messages.length - 1];
  const waiting = busy && (!last || last.role === 'user' || !hasVisible(last));

  return (
    <>
      <main ref={scroller} onScroll={onScroll} className="thread-mask h-dvh overflow-y-auto [scrollbar-gutter:stable]">
        <div role="log" aria-busy={busy} className="mx-auto w-full max-w-[760px] px-5 pb-56 pt-20">
          {turns.map((turn, t) => {
            const isLast = t === turns.length - 1;
            return (
              <section
                key={turn[0]!.id}
                data-turn
                className="relative flex flex-col gap-6 pt-9 first:pt-0"
                style={isLast ? { minHeight: 'calc(100dvh - 300px)' } : undefined}
              >
                {turn.map((m, i) =>
                  m.role === 'user' ? (
                    <UserMessage key={m.id} message={m} origin={origin} />
                  ) : hasVisible(m) ? (
                    <AssistantMessage key={m.id} message={m} live={busy && isLast && i === turn.length - 1} latest={isLast && i === turn.length - 1} />
                  ) : null,
                )}
                {/* "Thinking" sits exactly where the first words will land; when they do,
                    it is popped out of the flow and blurs away underneath them. */}
                {isLast && (
                  <AnimatePresence mode="popLayout">
                    {waiting && (
                      <motion.div
                        key="wait"
                        className="h-6 text-[15px] leading-6"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1, transition: { delay: 0.2, duration: 0.18 } }}
                        exit={{ opacity: 0, filter: 'blur(2px)', transition: { duration: 0.12, ease: easeOut } }}
                      >
                        <Shimmer>Thinking</Shimmer>
                      </motion.div>
                    )}
                  </AnimatePresence>
                )}
                {isLast && error && !busy && <ErrorRow error={error} onRetry={onRetry} />}
                {isLast && <div ref={end} aria-hidden className="-mt-6 h-0" />}
              </section>
            );
          })}
        </div>
      </main>

      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20">
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-[calc(100%-28px)] bg-gradient-to-t from-background from-60% to-transparent" />
        <div className="relative mx-auto max-w-[760px] px-5">
          <div className="relative flex justify-center">
            <AnimatePresence>
              {away && (
                <motion.button
                  type="button"
                  aria-label="Scroll to latest"
                  onClick={() => {
                    follow.current = true;
                    scrollTo(endTarget());
                  }}
                  className="glass pointer-events-auto absolute -top-12 grid size-8 cursor-pointer place-items-center rounded-full border-0 text-muted-foreground shadow-[var(--shadow-dock)]"
                  initial={{ opacity: 0, y: 6, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.96 }}
                  transition={{ type: 'spring', visualDuration: 0.2, bounce: 0 }}
                >
                  <ArrowDown size={16} strokeWidth={1.5} />
                </motion.button>
              )}
            </AnimatePresence>
          </div>
          <div className="pointer-events-auto pb-4">{composer}</div>
          {demo && <DemoNote className="-mt-2 pb-3" hosted={hosted} />}
        </div>
      </div>
    </>
  );
}

function hasVisible(m: UIMessage) {
  return m.parts.some((p) => (p.type === 'text' && p.text.trim().length > 0) || isUnfoldPart(p));
}

const fly = { type: 'spring', visualDuration: 0.4, bounce: 0 } as const;

/**
 * A sent message. When it was just sent from the composer (or a choice in a component),
 * its text flies from where it was typed into the bubble, and the bubble fill arrives 120ms later.
 */
function UserMessage({ message, origin }: { message: UIMessage; origin: OriginRef }) {
  const text = message.parts.map((p) => (p.type === 'text' ? p.text : '')).join('');
  const ref = useRef<HTMLDivElement>(null);
  const [from] = useState(() => {
    const o = origin.current;
    return o && o.text === text.trim() && performance.now() - o.t < 1500 && !matchMedia('(prefers-reduced-motion: reduce)').matches ? o : null;
  });
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  useLayoutEffect(() => {
    if (!from || !ref.current) return;
    if (origin.current === from) origin.current = null;
    const r = ref.current.getBoundingClientRect();
    // the bubble's text starts at its padding (16px left, 10px top)
    x.jump(from.x - (r.left + 16));
    y.jump(from.y - (r.top + 10));
    const ax = animate(x, 0, fly);
    const ay = animate(y, 0, fly);
    return () => {
      ax.stop();
      ay.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <motion.div
      ref={ref}
      data-msg={message.id}
      className="relative isolate ml-auto max-w-[78%] whitespace-pre-wrap rounded-[20px] px-4 py-2.5 text-[15px] leading-6 text-foreground"
      style={from ? { x, y } : { transformOrigin: 'bottom right' }}
      {...(from ? {} : { initial: { opacity: 0, y: 8, scale: 0.98 }, animate: { opacity: 1, y: 0, scale: 1 }, transition: enter })}
    >
      <motion.span
        aria-hidden
        className="absolute inset-0 -z-10 rounded-[20px] bg-surface-2"
        initial={from ? { opacity: 0 } : false}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.22, ease: easeOut, delay: 0.12 }}
      />
      {text}
    </motion.div>
  );
}

function AssistantMessage({ message, live, latest }: { message: UIMessage; live: boolean; latest: boolean }) {
  return (
    <div className="flex flex-col gap-5">
      {message.parts.map((part, i) => {
        if (part.type === 'text') {
          if (!part.text.trim()) return null;
          return (
            <Streamdown
              key={i}
              className="prose-unfold"
              mode={live ? 'streaming' : 'static'}
              isAnimating={live && part.state === 'streaming'}
              animated={{ animation: 'blurIn', duration: 240, easing: 'cubic-bezier(0.23, 1, 0.32, 1)', sep: 'word', stagger: 32 }}
            >
              {part.text}
            </Streamdown>
          );
        }
        if (isUnfoldPart(part)) return <UnfoldPart key={part.toolCallId ?? i} part={part} interrupted={!live} interactive={latest} />;
        return null;
      })}
    </div>
  );
}

function ErrorRow({ error, onRetry }: { error: Error; onRetry: () => void }) {
  return (
    <motion.div className="flex items-center gap-3 text-[13px] leading-5" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={enter}>
      <span className="text-negative">{readableError(error)}</span>
      <button type="button" onClick={onRetry} className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-lg border-0 bg-surface-2 px-2.5 text-[12px] font-[520] text-foreground">
        <RotateCcw size={13} strokeWidth={1.75} />
        Retry
      </button>
    </motion.div>
  );
}

function readableError(error: Error): string {
  try {
    const body = JSON.parse(error.message) as { error?: string };
    if (body.error) return body.error;
  } catch {}
  return error.message || 'Something went wrong.';
}

/* ------------------------------------------------------------------ model */

function useModel(models: ModelOption[]) {
  const fallback = (models.find((m) => m.id !== 'demo' && m.available) ?? models[0]!).id;
  const [model, setModel] = useState<ModelId>(fallback);
  useEffect(() => {
    try {
      const saved = localStorage.getItem(MODEL_KEY) as ModelId | null;
      if (saved && models.some((m) => m.id === saved && m.available)) setModel(saved);
    } catch {}
  }, [models]);
  const choose = (m: ModelId) => {
    setModel(m);
    try {
      localStorage.setItem(MODEL_KEY, m);
    } catch {}
  };
  return [model, choose] as const;
}
