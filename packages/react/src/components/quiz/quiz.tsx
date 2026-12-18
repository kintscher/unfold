'use client';
import type { PartialPropsOf, quiz as quizSpec } from '@unfold-ui/core';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowRight, Check, RotateCcw, Send, X } from 'lucide-react';
import { useState, type KeyboardEvent, type ReactNode } from 'react';
import { cn } from '../../lib/cn';
import { hasLaterKey, isNum, itemFinal, str } from '../../lib/stream';
import { easeOut, enter, springs, tint, tweens } from '../../motion';
import { Frame } from '../../primitives/frame';
import { LiveLabel } from '../../primitives/live-label';
import { Num } from '../../primitives/num';
import { Skeleton } from '../../primitives/skeleton';
import { StreamText } from '../../primitives/stream-text';
import type { UnfoldComponentProps } from '../../types';

type Props = PartialPropsOf<typeof quizSpec>;
type Question = NonNullable<NonNullable<Props['questions']>[number]>;

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

/** Questions slide in from the right with a short blur and leave quickly, so the next one is never kept waiting. */
const slide = {
  initial: { opacity: 0, x: 24, filter: 'blur(4px)' },
  animate: { opacity: 1, x: 0, filter: 'blur(0px)', transitionEnd: { filter: 'none' } },
  exit: { opacity: 0, x: -8, transition: { duration: 0.14, ease: easeOut } },
  transition: springs.enter,
} as const;

function optionsOf(q: Question | undefined): string[] {
  return Array.isArray(q?.options) ? q.options.map((o) => str(o)) : [];
}

/** A question can be graded once it has at least two options and a valid answer index. */
function gradable(q: Question | undefined): boolean {
  const opts = optionsOf(q);
  return opts.length >= 2 && isNum(q?.answer) && q.answer >= 0 && q.answer < opts.length;
}

/** One question at a time, instant feedback, then a score the user can send back. */
export function Quiz({ props, status, send }: UnfoldComponentProps<Props>) {
  const streaming = status === 'streaming';
  const done = !streaming || hasLaterKey(props, 'questions');
  const raw = (props.questions ?? []).filter((q): q is Question => q != null);
  // Once the stream has ended, drop any question that never finished arriving.
  const questions = done ? raw.filter(gradable) : raw;
  const n = questions.length;
  const title = str(props.title);

  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [finished, setFinished] = useState(false);
  const [sent, setSent] = useState(false);

  const isReady = (i: number) => itemFinal(i, n, done) && gradable(questions[i]);
  const q = questions[index];
  const chosen = answers[index];
  const answered = chosen !== undefined;
  const score = questions.reduce((s, qq, i) => s + (answers[i] === qq.answer ? 1 : 0), 0);
  const last = done && index === n - 1;

  const choose = (o: number) => {
    if (answered || !isReady(index)) return;
    setAnswers((a) => ({ ...a, [index]: o }));
  };
  const next = () => {
    if (last) setFinished(true);
    else if (isReady(index + 1)) setIndex(index + 1);
  };
  const restart = () => {
    setAnswers({});
    setIndex(0);
    setFinished(false);
  };
  const sendScore = () => {
    if (!send || sent) return;
    setSent(true);
    send(title ? `I scored ${score} out of ${n} on your quiz “${title}”.` : `I scored ${score} out of ${n} on your quiz.`);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (finished || e.metaKey || e.ctrlKey || e.altKey) return;
    const k = Number(e.key);
    if (Number.isInteger(k) && k >= 1 && k <= optionsOf(q).length && !answered) {
      e.preventDefault();
      choose(k - 1);
    }
  };

  return (
    <Frame verb="Writing questions" kind="Quiz" title={title} status={status} raw={props} reserve={36 + 220}>
      <div onKeyDown={onKeyDown}>
        {n === 0 ? (
          <QuizSkeleton />
        ) : (
          <AnimatePresence mode="wait" initial={false}>
            {finished ? (
              <Result
                key="result"
                score={score}
                n={n}
                questions={questions}
                answers={answers}
                canSend={!!send && !sent}
                sent={sent}
                onSend={sendScore}
                onRestart={restart}
              />
            ) : (
              <motion.div key={index} {...slide}>
                {/* header: position + progress dots */}
                <div className="mb-3 flex h-4 items-center justify-between">
                  <span className="tabular text-[12px] leading-4 text-subtle">
                    Question {index + 1}
                    {done ? ` of ${n}` : ''}
                  </span>
                  <span className="flex items-center gap-1" aria-hidden>
                    {questions.map((qq, i) => {
                      const a = answers[i];
                      const color =
                        a === undefined ? (i === index ? 'var(--foreground)' : 'var(--border-strong)') : a === qq.answer ? 'var(--positive)' : 'var(--negative)';
                      return (
                        <motion.span
                          key={i}
                          className="h-1.5 rounded-full"
                          initial={{ width: 6, opacity: 0 }}
                          animate={{ width: i === index ? 16 : 6, opacity: 1, backgroundColor: color }}
                          transition={springs.micro}
                        />
                      );
                    })}
                  </span>
                </div>

                <p className="m-0 text-[16px] font-[560] leading-6 tracking-[-0.011em] text-foreground">
                  <StreamText text={str(q?.question)} final={isReady(index) || hasLaterKey(q, 'question')} />
                  {'\u00a0'}
                </p>

                <div role="group" aria-label="Answers" className="mt-4 flex flex-col gap-2">
                  {optionsOf(q).map((label, o) => (
                    <AnswerButton
                      key={o}
                      letter={LETTERS[o] ?? String(o + 1)}
                      label={label}
                      labelFinal={isReady(index) || o < optionsOf(q).length - 1 || hasLaterKey(q, 'options')}
                      disabled={answered || !isReady(index)}
                      state={
                        !answered ? 'idle' : o === q?.answer ? (o === chosen ? 'correct' : 'reveal') : o === chosen ? 'wrong' : 'muted'
                      }
                      onClick={() => choose(o)}
                    />
                  ))}
                  {optionsOf(q).length === 0 && [0, 1, 2].map((i) => <Skeleton key={i} className="h-11 w-full rounded-xl" />)}
                </div>

                <AnimatePresence initial={false}>
                  {answered && (
                    <motion.div
                      key="after"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={springs.enter}
                      className="mt-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-3"
                    >
                      <p className="m-0 min-w-0 max-w-[52ch] flex-1 text-[13px] leading-[19px] text-muted-foreground">
                        <span className={cn('font-[560]', chosen === q?.answer ? 'text-positive' : 'text-negative')}>
                          {chosen === q?.answer ? 'Correct. ' : 'Not quite. '}
                        </span>
                        <StreamText text={str(q?.explanation)} final={isReady(index) || hasLaterKey(q, 'explanation')} />
                      </p>
                      <div className="flex h-8 shrink-0 items-center">
                        <AnimatePresence mode="wait" initial={false}>
                          {last || isReady(index + 1) ? (
                            <Pill key="next" primary onClick={next}>
                              {last ? 'See score' : 'Next'}
                              <ArrowRight size={14} strokeWidth={1.75} aria-hidden />
                            </Pill>
                          ) : streaming ? (
                            <LiveLabel key="loading" verb="Loading next question" />
                          ) : null}
                        </AnimatePresence>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </div>
    </Frame>
  );
}

type AnswerState = 'idle' | 'correct' | 'wrong' | 'reveal' | 'muted';

function AnswerButton({
  letter,
  label,
  labelFinal,
  disabled,
  state,
  onClick,
}: {
  letter: string;
  label: string;
  labelFinal: boolean;
  disabled: boolean;
  state: AnswerState;
  onClick: () => void;
}) {
  const tone = state === 'correct' || state === 'reveal' ? 'var(--positive)' : state === 'wrong' ? 'var(--negative)' : null;
  const fill = state === 'correct' ? tint('var(--positive)', 13) : state === 'wrong' ? tint('var(--negative)', 13) : state === 'reveal' ? tint('var(--positive)', 6) : undefined;
  const interactive = state === 'idle' && !disabled;
  return (
    <motion.button
      type="button"
      disabled={disabled}
      onClick={onClick}
      whileTap={interactive ? { scale: 0.985 } : undefined}
      {...enter}
      animate={{ ...enter.animate, opacity: state === 'muted' ? 0.45 : 1 }}
      transition={{ ...springs.enter, scale: springs.press, opacity: tweens.fade }}
      className={cn(
        'relative flex min-h-11 w-full items-center gap-3 overflow-hidden rounded-xl border-0 bg-transparent px-3 py-2.5 text-left transition-[background-color,box-shadow] duration-200',
        interactive ? 'cursor-pointer [@media(hover:hover)]:hover:bg-surface-2 [@media(hover:hover)]:hover:shadow-[0_0_0_1px_var(--border-strong)]' : 'cursor-default',
      )}
      style={{ boxShadow: `0 0 0 ${tone ? 1.5 : 1}px ${tone ? tint(tone, state === 'reveal' ? 55 : 70) : 'var(--border)'}` }}
    >
      {/* the answer tint sweeps in from the left */}
      <AnimatePresence initial={false}>
        {fill && (
          <motion.span
            key={state}
            aria-hidden
            className="pointer-events-none absolute inset-0"
            style={{ background: fill }}
            initial={{ clipPath: 'inset(0 100% 0 0)' }}
            animate={{ clipPath: 'inset(0 0% 0 0)' }}
            exit={{ opacity: 0, transition: tweens.fade }}
            transition={{ duration: 0.24, ease: easeOut }}
          />
        )}
      </AnimatePresence>
      <span
        className="tabular relative grid size-5 shrink-0 place-items-center rounded-md text-[11px] font-[560] leading-none transition-colors duration-200"
        style={{ background: tone ?? 'var(--surface-2)', color: tone ? 'var(--card)' : 'var(--fg-subtle)' }}
        aria-hidden
      >
        <AnimatePresence mode="popLayout" initial={false}>
          {state === 'correct' || state === 'reveal' ? (
            <motion.span key="ok" initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={springs.micro} className="grid place-items-center">
              <Check size={12} strokeWidth={3} />
            </motion.span>
          ) : state === 'wrong' ? (
            <motion.span key="no" initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={springs.micro} className="grid place-items-center">
              <X size={12} strokeWidth={3} />
            </motion.span>
          ) : (
            <motion.span key="letter">{letter}</motion.span>
          )}
        </AnimatePresence>
      </span>
      <span className="relative min-w-0 flex-1 text-[14px] leading-5 text-foreground">
        <StreamText text={label} final={labelFinal} />
        {'\u00a0'}
      </span>
      {state !== 'idle' && state !== 'muted' && (
        <span className="sr-only">{state === 'wrong' ? '(your answer, incorrect)' : state === 'correct' ? '(your answer, correct)' : '(correct answer)'}</span>
      )}
    </motion.button>
  );
}

function Result({
  score,
  n,
  questions,
  answers,
  canSend,
  sent,
  onSend,
  onRestart,
}: {
  score: number;
  n: number;
  questions: Question[];
  answers: Record<number, number>;
  canSend: boolean;
  sent: boolean;
  onSend: () => void;
  onRestart: () => void;
}) {
  const reduce = useReducedMotion();
  const ratio = n ? score / n : 0;
  const feedback =
    ratio === 1 ? 'Perfect score. You know your stuff.' : ratio >= 0.8 ? 'Great work, nearly flawless.' : ratio >= 0.5 ? 'Solid. A few worth another look.' : 'A tough one. Want another go?';
  const R = 26;
  const C = 2 * Math.PI * R;

  return (
    <motion.div {...slide}>
      <div className="flex items-center gap-4">
        <svg width={64} height={64} viewBox="0 0 64 64" className="shrink-0 -rotate-90" aria-hidden>
          <circle cx={32} cy={32} r={R} fill="none" stroke="var(--ghost)" strokeWidth={5} />
          <motion.circle
            cx={32}
            cy={32}
            r={R}
            fill="none"
            stroke="var(--chart-1)"
            strokeWidth={5}
            strokeLinecap="round"
            strokeDasharray={C}
            initial={{ strokeDashoffset: reduce ? C * (1 - ratio) : C }}
            animate={{ strokeDashoffset: C * (1 - ratio) }}
            transition={{ ...springs.data, delay: 0.15 }}
          />
        </svg>
        <div className="min-w-0">
          <div className="flex items-baseline gap-1" aria-label={`${score} out of ${n}`}>
            <Num value={score} className="unfold-stretch text-[30px] font-semibold leading-9 tracking-[-0.03em] text-foreground" />
            <span className="text-[17px] font-[520] leading-none text-muted-foreground">/ {n}</span>
          </div>
          <p className="m-0 mt-0.5 text-[13px] leading-[18px] text-muted-foreground">{feedback}</p>
        </div>
      </div>

      <ul className="m-0 mt-4 flex list-none flex-col gap-1.5 border-t border-border p-0 pt-4">
        {questions.map((q, i) => {
          const right = answers[i] === q.answer;
          return (
            <motion.li key={i} className="flex items-start gap-2.5 text-[13px] leading-[18px]" {...enter} transition={{ ...springs.enter, delay: 0.05 * i }}>
              <span className="mt-px grid size-4 shrink-0 place-items-center rounded-full" style={{ background: tint(right ? 'var(--positive)' : 'var(--negative)', 16), color: right ? 'var(--positive)' : 'var(--negative)' }}>
                {right ? <Check size={10} strokeWidth={3} aria-label="correct" /> : <X size={10} strokeWidth={3} aria-label="incorrect" />}
              </span>
              <span className="min-w-0 truncate text-muted-foreground">{str(q.question)}</span>
            </motion.li>
          );
        })}
      </ul>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <Pill primary disabled={!canSend} onClick={onSend}>
          {sent ? <Check size={14} strokeWidth={2} aria-hidden /> : <Send size={13} strokeWidth={1.75} aria-hidden />}
          {sent ? 'Score sent' : 'Send my score'}
        </Pill>
        <Pill onClick={onRestart}>
          <RotateCcw size={13} strokeWidth={1.75} aria-hidden />
          Try again
        </Pill>
      </div>
    </motion.div>
  );
}

function Pill({ primary = false, disabled = false, onClick, children }: { primary?: boolean; disabled?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <motion.button
      type="button"
      disabled={disabled}
      onClick={onClick}
      whileTap={disabled ? undefined : { scale: 0.96 }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: tweens.fade }}
      transition={springs.press}
      className={cn(
        'inline-flex h-8 items-center gap-1.5 rounded-lg border-0 px-3 text-[13px] font-[520] leading-none transition-[background-color,opacity] duration-150',
        primary ? 'bg-foreground text-background' : 'bg-surface-2 text-foreground [@media(hover:hover)]:hover:bg-ghost',
        disabled ? 'cursor-default opacity-40' : 'cursor-pointer',
      )}
    >
      {children}
    </motion.button>
  );
}

function QuizSkeleton() {
  return (
    <div>
      <div className="mb-3 flex h-4 items-center justify-between">
        <Skeleton className="h-2.5 w-20" />
        <Skeleton className="h-1.5 w-16 rounded-full" />
      </div>
      <Skeleton className="h-4 w-3/4" />
      <div className="mt-4 flex flex-col gap-2">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-11 w-full rounded-xl" />
        ))}
      </div>
    </div>
  );
}
