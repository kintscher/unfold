'use client';
import { AnimatePresence, motion } from 'motion/react';
import { Moon, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';
import { GitHub, Mark } from './icons';

const REPO = process.env.NEXT_PUBLIC_REPO_URL ?? 'https://github.com/kintscher/unfold';

export function TopBar({ onHome }: { onHome: () => void }) {
  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-20">
      <div className="absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-background via-background/85 to-transparent" />
      <div className="pointer-events-auto relative mx-auto flex h-14 max-w-[1200px] items-center justify-between px-4">
        <button type="button" onClick={onHome} className="flex cursor-pointer items-center gap-2 rounded-lg border-0 bg-transparent px-1.5 py-1 text-foreground">
          <Mark className="size-[18px]" />
          <span className="text-[15px] font-semibold tracking-[-0.02em]">Unfold</span>
        </button>
        <div className="flex items-center gap-0.5">
          {REPO && (
            <a href={REPO} target="_blank" rel="noreferrer" aria-label="GitHub repository" className="grid size-8 place-items-center rounded-lg text-subtle transition-colors duration-150 [@media(hover:hover)]:hover:bg-ghost [@media(hover:hover)]:hover:text-foreground">
              <GitHub className="size-4" />
            </a>
          )}
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}

function ThemeToggle() {
  const [dark, setDark] = useState(true);
  useEffect(() => setDark(document.documentElement.classList.contains('dark')), []);

  const toggle = () => {
    const next = !dark;
    const apply = () => {
      document.documentElement.classList.toggle('dark', next);
      try {
        localStorage.setItem('unfold-theme', next ? 'dark' : 'light');
      } catch {}
      setDark(next);
    };
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const vt = (document as Document & { startViewTransition?: (cb: () => void) => unknown }).startViewTransition;
    if (vt && !reduce) vt.call(document, apply);
    else apply();
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
      className="relative grid size-8 cursor-pointer place-items-center overflow-hidden rounded-lg border-0 bg-transparent text-subtle transition-colors duration-150 [@media(hover:hover)]:hover:bg-ghost [@media(hover:hover)]:hover:text-foreground"
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={dark ? 'moon' : 'sun'}
          initial={{ rotate: -60, opacity: 0, scale: 0.6 }}
          animate={{ rotate: 0, opacity: 1, scale: 1 }}
          exit={{ rotate: 60, opacity: 0, scale: 0.6 }}
          transition={{ type: 'spring', visualDuration: 0.3, bounce: 0.1 }}
          className="grid place-items-center"
        >
          {dark ? <Moon size={16} strokeWidth={1.5} /> : <Sun size={16} strokeWidth={1.5} />}
        </motion.span>
      </AnimatePresence>
    </button>
  );
}

/** A monochrome shimmer sweeping across a label, used while waiting for the first token. */
export function Shimmer({ children }: { children: string }) {
  return (
    <motion.span
      className="inline-block bg-clip-text text-transparent motion-reduce:text-muted-foreground"
      style={{
        backgroundImage:
          'linear-gradient(90deg, var(--fg-subtle) 0%, var(--fg-subtle) 35%, var(--foreground) 50%, var(--fg-subtle) 65%, var(--fg-subtle) 100%)',
        backgroundSize: '250% 100%',
      }}
      initial={{ backgroundPosition: '100% 0' }}
      animate={{ backgroundPosition: '-150% 0' }}
      transition={{ duration: 1.8, ease: 'linear', repeat: Infinity }}
    >
      {children}
    </motion.span>
  );
}
