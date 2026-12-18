'use client';
import { motion, type Variants } from 'motion/react';
import type { SuggestionKind } from '@/lib/prompts';

const spring = { type: 'spring', visualDuration: 0.35, bounce: 0.1 } as const;

/** Tiny monochrome previews of each component type. They play when the row is hovered. */
export function Glyph({ kind }: { kind: SuggestionKind }) {
  return (
    <svg viewBox="0 0 16 16" className="size-4 shrink-0 overflow-visible" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" aria-hidden>
      {kind === 'bars' &&
        [11, 8, 5].map((w, i) => (
          <motion.line
            key={i}
            x1={2}
            y1={4 + i * 4}
            y2={4 + i * 4}
            variants={{ rest: { x2: 2 + w }, hover: { x2: [2, 2 + w], transition: { ...spring, delay: i * 0.05 } } }}
          />
        ))}
      {kind === 'line' && (
        <motion.path
          d="M2 12.5 6 8.5l3 2.5 5-6.5"
          strokeLinejoin="round"
          variants={{ rest: { pathLength: 1 }, hover: { pathLength: [0, 1], transition: { duration: 0.5, ease: [0.65, 0, 0.35, 1] } } }}
        />
      )}
      {kind === 'donut' && (
        <>
          <circle cx={8} cy={8} r={5.5} opacity={0.35} />
          <motion.circle
            cx={8}
            cy={8}
            r={5.5}
            transform="rotate(-90 8 8)"
            variants={{ rest: { pathLength: 0.62 }, hover: { pathLength: [0.05, 0.62], transition: { duration: 0.55, ease: [0.23, 1, 0.32, 1] } } }}
          />
        </>
      )}
      {kind === 'numbers' && (
        <>
          {[3, 8, 13].map((x, i) => (
            <motion.line
              key={i}
              x1={x}
              x2={x}
              y2={13}
              variants={
                {
                  rest: { y1: [9, 5, 7][i] },
                  hover: { y1: [13, [9, 5, 7][i]!], transition: { ...spring, delay: i * 0.06 } },
                } satisfies Variants
              }
            />
          ))}
        </>
      )}
      {kind === 'rail' && (
        <>
          <line x1={4} y1={3} x2={4} y2={13} opacity={0.35} />
          {[3, 8, 13].map((y, i) => (
            <motion.circle
              key={i}
              cx={4}
              cy={y}
              r={1.6}
              fill="currentColor"
              stroke="none"
              variants={{ rest: { scale: 1 }, hover: { scale: [1, 1.5, 1], transition: { duration: 0.35, delay: i * 0.08 } } }}
            />
          ))}
          {[3, 8, 13].map((y, i) => (
            <line key={`t${i}`} x1={8} y1={y} x2={[14, 12, 13][i]} y2={y} opacity={0.6} />
          ))}
        </>
      )}
      {kind === 'compare' && (
        <>
          <rect x={2} y={3} width={12} height={10} rx={2} opacity={0.45} />
          <motion.line x1={8} x2={8} y1={3} y2={13} variants={{ rest: { opacity: 1 }, hover: { opacity: [0, 1], transition: { duration: 0.3 } } }} />
          {[6.5, 9.5].map((y, i) => (
            <motion.line key={i} y1={y} y2={y} x1={4} variants={{ rest: { x2: 6 }, hover: { x2: [4, 6], transition: { ...spring, delay: 0.1 + i * 0.06 } } }} />
          ))}
          <motion.path d="m9.8 8.2 1.2 1.2 2-2.4" strokeLinejoin="round" variants={{ rest: { pathLength: 1 }, hover: { pathLength: [0, 1], transition: { duration: 0.3, delay: 0.2 } } }} />
        </>
      )}
      {kind === 'steps' &&
        [3.5, 8, 12.5].map((y, i) => (
          <g key={i}>
            <motion.circle
              cx={3.5}
              cy={y}
              r={1.8}
              variants={{ rest: { fill: 'rgba(0,0,0,0)' }, hover: { fill: ['rgba(0,0,0,0)', 'currentColor'], transition: { duration: 0.2, delay: i * 0.12 } } }}
            />
            <line x1={7.5} y1={y} x2={[13.5, 12, 13][i]} y2={y} opacity={0.6} />
          </g>
        ))}
      {kind === 'map' && (
        <motion.g variants={{ rest: { y: 0 }, hover: { y: [0, -2.5, 0], transition: { duration: 0.45, ease: [0.23, 1, 0.32, 1] } } }}>
          <path d="M8 14s4.5-4.2 4.5-7.5a4.5 4.5 0 0 0-9 0C3.5 9.8 8 14 8 14z" strokeLinejoin="round" />
          <circle cx={8} cy={6.5} r={1.5} />
        </motion.g>
      )}
      {kind === 'quiz' && (
        <motion.g style={{ originX: '8px', originY: '8px' }} variants={{ rest: { rotate: 0 }, hover: { rotate: [0, -12, 8, 0], transition: { duration: 0.5 } } }}>
          <circle cx={8} cy={8} r={6} opacity={0.45} />
          <path d="M6.3 6.4a1.8 1.8 0 1 1 2.5 1.7c-.5.2-.8.6-.8 1.1v.3" strokeLinejoin="round" />
          <circle cx={8} cy={11.4} r={0.4} fill="currentColor" />
        </motion.g>
      )}
      {kind === 'choices' &&
        [4.5, 11].map((y, i) => (
          <motion.rect
            key={i}
            x={2}
            y={y - 2.2}
            width={12}
            height={4.4}
            rx={2.2}
            variants={{
              rest: { fill: 'rgba(0,0,0,0)', opacity: 1 },
              hover: i === 0 ? { fill: ['rgba(0,0,0,0)', 'currentColor'], transition: { duration: 0.25 } } : { opacity: [1, 0.4], transition: { duration: 0.25 } },
            }}
          />
        ))}
      {kind === 'hero' && (
        <>
          <motion.line x1={2.5} y1={6} y2={6} strokeWidth={3} variants={{ rest: { x2: 13.5 }, hover: { x2: [2.5, 13.5], transition: { ...spring } } }} />
          <motion.line x1={2.5} y1={11.5} y2={11.5} opacity={0.5} variants={{ rest: { x2: 7.5 }, hover: { x2: [2.5, 7.5], transition: { ...spring, delay: 0.08 } } }} />
        </>
      )}
      {kind === 'calculator' &&
        [5, 11].map((y, i) => (
          <g key={y}>
            <line x1={2} y1={y} x2={14} y2={y} opacity={0.35} />
            <motion.line x1={2} y1={y} y2={y} variants={{ rest: { x2: [9, 5][i]! }, hover: { x2: [[4, 11], [10, 5]][i]!, transition: { ...spring, delay: i * 0.06 } } }} />
            <motion.circle
              cy={y}
              r={1.9}
              fill="currentColor"
              stroke="none"
              variants={{ rest: { cx: [9, 5][i]! }, hover: { cx: [[4, 11], [10, 5]][i]!, transition: { ...spring, delay: i * 0.06 } } }}
            />
          </g>
        ))}
      {kind === 'tradeoff' &&
        [5, 11].map((y, i) => (
          <motion.line
            key={y}
            x1={2}
            y1={y}
            y2={y}
            strokeWidth={2.5}
            opacity={i === 0 ? 1 : 0.5}
            variants={{ rest: { x2: [13, 8][i]! }, hover: { x2: [[13, 8], [8, 13]][i]!, transition: { ...spring, delay: 0.05 } } }}
          />
        ))}
      {kind === 'table' && (
        <>
          <line x1={2} y1={3.5} x2={14} y2={3.5} opacity={0.45} />
          {[7, 10, 13].map((y, i) => (
            <g key={y}>
              <line x1={2} y1={y} x2={5.5} y2={y} opacity={0.6} />
              <motion.line
                x1={8}
                y1={y}
                y2={y}
                variants={{ rest: { x2: 8 + [3.5, 6, 2][i]! }, hover: { x2: 8 + [6, 3.5, 2][i]!, transition: { ...spring, delay: i * 0.04 } } }}
              />
            </g>
          ))}
        </>
      )}
      {kind === 'schedule' && (
        <>
          <rect x={2} y={2.5} width={12} height={11} rx={2} opacity={0.45} />
          <line x1={2} y1={5.5} x2={14} y2={5.5} opacity={0.45} />
          {[
            { x: 4, y: 7.5, h: 3 },
            { x: 9.5, y: 9, h: 3 },
          ].map((b, i) => (
            <motion.rect
              key={i}
              x={b.x}
              width={2.5}
              height={b.h}
              rx={0.6}
              fill="currentColor"
              stroke="none"
              variants={{ rest: { y: b.y, opacity: 1 }, hover: { y: [b.y - 2, b.y], opacity: [0, 1], transition: { ...spring, delay: i * 0.08 } } }}
            />
          ))}
        </>
      )}
      {kind === 'tree' && (
        <>
          <circle cx={3} cy={8} r={1.6} fill="currentColor" stroke="none" />
          {[4, 12].map((y, i) => (
            <motion.path
              key={y}
              d={`M4.6 8H7.5Q8.5 8 8.5 ${y < 8 ? 7 : 9}V${y < 8 ? y + 1 : y - 1}Q8.5 ${y} 9.5 ${y}H11.4`}
              strokeLinejoin="round"
              variants={{ rest: { pathLength: 1 }, hover: { pathLength: [0, 1], transition: { duration: 0.3, ease: [0.23, 1, 0.32, 1], delay: i * 0.06 } } }}
            />
          ))}
          {[4, 12].map((y, i) => (
            <motion.circle
              key={y}
              cx={13}
              cy={y}
              r={1.6}
              variants={{ rest: { scale: 1, opacity: 1 }, hover: { scale: [0.6, 1], opacity: [0, 1], transition: { ...spring, delay: 0.22 + i * 0.06 } } }}
            />
          ))}
        </>
      )}
    </svg>
  );
}
