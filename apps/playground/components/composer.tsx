'use client';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUp, Check, ChevronDown } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import type { ModelId, ModelOption } from '@/lib/models';

const press = { type: 'spring', visualDuration: 0.12, bounce: 0 } as const;
const swap = { duration: 0.15, ease: [0.23, 1, 0.32, 1] } as const;

export interface ComposerProps {
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  onStop: () => void;
  busy: boolean;
  models: ModelOption[];
  model: ModelId;
  onModel: (m: ModelId) => void;
  autoFocus?: boolean;
}

export function Composer({ value, onChange, onSubmit, onStop, busy, models, model, onModel, autoFocus }: ComposerProps) {
  const ref = useRef<HTMLTextAreaElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = '0px';
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, [value]);

  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    if (!busy && value.trim()) onSubmit();
  };
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) submit(e);
  };

  return (
    <motion.form
      layoutId="composer"
      transition={{ type: 'spring', visualDuration: 0.45, bounce: 0 }}
      onSubmit={submit}
      className="glass group/composer w-full shadow-[var(--shadow-dock)] transition-shadow duration-200 focus-within:shadow-[inset_0_1px_0_oklch(1_0_0/0.07),0_0_0_1px_var(--border-strong),0_16px_40px_-16px_oklch(0_0_0/0.5)]"
      style={{ borderRadius: 24 }}
    >
      <label htmlFor="composer-input" className="sr-only">
        Message
      </label>
      <textarea
        id="composer-input"
        ref={ref}
        rows={1}
        autoFocus={autoFocus}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKeyDown}
        placeholder="Ask anything with numbers in it…"
        className="block max-h-[200px] w-full resize-none border-0 bg-transparent px-4.5 pt-4 pb-1 text-[15px] leading-6 tracking-[-0.011em] text-foreground outline-none placeholder:text-faint focus-visible:shadow-none"
      />
      <div className="flex items-center justify-between px-2.5 pb-2.5 pt-1.5">
        <ModelPicker models={models} model={model} onModel={onModel} />
        <motion.button
          type={busy ? 'button' : 'submit'}
          onClick={busy ? onStop : undefined}
          disabled={!busy && !value.trim()}
          aria-label={busy ? 'Stop' : 'Send'}
          whileTap={{ scale: 0.92 }}
          transition={press}
          className="relative grid size-9 cursor-pointer place-items-center overflow-hidden rounded-full border-0 bg-foreground text-background transition-opacity duration-150 disabled:cursor-default disabled:opacity-25"
        >
          <AnimatePresence mode="popLayout" initial={false}>
            {busy ? (
              <motion.span key="stop" className="block size-3 rounded-[3px] bg-current" initial={{ scale: 0.5, opacity: 0, filter: 'blur(2px)' }} animate={{ scale: 1, opacity: 1, filter: 'blur(0px)' }} exit={{ scale: 0.5, opacity: 0, filter: 'blur(2px)' }} transition={swap} />
            ) : (
              <motion.span key="send" className="grid place-items-center" initial={{ scale: 0.5, opacity: 0, filter: 'blur(2px)' }} animate={{ scale: 1, opacity: 1, filter: 'blur(0px)' }} exit={{ scale: 0.5, opacity: 0, filter: 'blur(2px)' }} transition={swap}>
                <ArrowUp size={18} strokeWidth={2} />
              </motion.span>
            )}
          </AnimatePresence>
        </motion.button>
      </div>
    </motion.form>
  );
}

function ModelPicker({ models, model, onModel }: { models: ModelOption[]; model: ModelId; onModel: (m: ModelId) => void }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const current = models.find((m) => m.id === model) ?? models[0]!;

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: globalThis.KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={root} className="relative">
      <motion.button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        whileTap={{ scale: 0.97 }}
        transition={press}
        className="flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border-0 bg-transparent pl-2 pr-1.5 text-[13px] font-[520] text-muted-foreground transition-colors duration-150 [@media(hover:hover)]:hover:bg-ghost [@media(hover:hover)]:hover:text-foreground"
      >
        {current.label}
        <ChevronDown size={14} strokeWidth={1.5} className="transition-transform duration-200" style={{ transform: open ? 'rotate(180deg)' : undefined }} />
      </motion.button>
      <AnimatePresence>
        {open && (
          <motion.ul
            role="listbox"
            aria-label="Model"
            className="absolute bottom-full left-0 z-30 mb-2 w-72 list-none rounded-xl bg-popover p-1 shadow-[var(--shadow-popover)]"
            style={{ transformOrigin: 'bottom left' }}
            initial={{ opacity: 0, scale: 0.96, y: 4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, transition: { duration: 0.12 } }}
            transition={{ type: 'spring', visualDuration: 0.2, bounce: 0 }}
          >
            {models.map((m) => (
              <li key={m.id}>
                <button
                  type="button"
                  role="option"
                  aria-selected={m.id === model}
                  disabled={!m.available}
                  onClick={() => {
                    onModel(m.id);
                    setOpen(false);
                  }}
                  className="flex w-full cursor-pointer items-center gap-3 rounded-lg border-0 bg-transparent px-2.5 py-2 text-left transition-colors duration-100 disabled:cursor-default [&:not(:disabled)]:hover:bg-ghost"
                >
                  <span className="min-w-0 flex-1">
                    <span className={`block text-[13px] font-[520] leading-[18px] ${m.available ? 'text-foreground' : 'text-faint'}`}>{m.label}</span>
                    <span className={`block text-[12px] leading-4 text-subtle ${m.available ? 'truncate' : ''}`}>
                      {m.id === 'demo' ? 'Scripted answers, no key needed' : m.available ? m.model : (m.note ?? <>Add <code className="font-mono text-[11px]">{m.env}</code> to enable</>)}
                    </span>
                  </span>
                  {m.id === model && <Check size={15} strokeWidth={1.75} className="shrink-0 text-foreground" />}
                </button>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
