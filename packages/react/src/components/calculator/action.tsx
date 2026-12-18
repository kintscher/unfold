'use client';
import { motion } from 'motion/react';
import { Check, Send } from 'lucide-react';
import { cn } from '../../lib/cn';
import { springs, tweens } from '../../motion';

/** The one "talk back" button of an interactive component. Sends once, then confirms. */
export function SendAction({ label, sentLabel, sent, onClick }: { label: string; sentLabel: string; sent: boolean; onClick: () => void }) {
  return (
    <motion.button
      type="button"
      disabled={sent}
      onClick={onClick}
      whileTap={sent ? undefined : { scale: 0.96 }}
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ ...springs.enter, scale: springs.press, opacity: tweens.fade }}
      className={cn(
        'inline-flex h-8 items-center gap-1.5 rounded-lg border-0 bg-foreground px-3 text-[13px] font-[520] leading-none text-background transition-opacity duration-150',
        sent ? 'cursor-default opacity-40' : 'cursor-pointer',
      )}
    >
      {sent ? <Check size={14} strokeWidth={2} aria-hidden /> : <Send size={13} strokeWidth={1.75} aria-hidden />}
      {sent ? sentLabel : label}
    </motion.button>
  );
}

/** "€", "400", "%" → "€400%"; word units get a space: "12 years". */
export function affix(text: string, prefix?: string, suffix?: string): string {
  const s = suffix ?? '';
  const spaced = s && /^[A-Za-z]/.test(s) ? ` ${s}` : s;
  return `${prefix ?? ''}${text}${spaced}`;
}

/** Decimal places implied by a slider step (0.5 → 1, 0.25 → 2). */
export function stepDecimals(step: number): number {
  if (!Number.isFinite(step) || Number.isInteger(step)) return 0;
  const s = String(step);
  const i = s.indexOf('.');
  return i < 0 ? 0 : Math.min(3, s.length - i - 1);
}
