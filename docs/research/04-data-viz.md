# Research: data-viz & component visuals (agent report, 2026-12-18)

Key findings (condensed; full sources inline in the original report):

- Stock shadcn dark `--chart-1` fails contrast on near-black (2.76:1). Use a validated dark palette:
  violet #8f80f2 (brand) · aqua #00a888 · orange #e76624 · blue #338ced · amber #d28e05 — validated on #0f0f11 and #18181b (worst CVD ΔE 12.8, all ≥3:1).
- Text: primary #fafafa, secondary #a1a1aa (6.9:1 on #18181b). Never #71717a for ticks (3.7:1).
- Status: up #34d399, down #fb7185, always with arrow icon; never reused as series colors.
- Premium dashboards are quiet: ~4 hairline gridlines, no axis lines/tick marks, no rotated labels, headline takeaway (Apple WWDC22 "Design an effective chart", Linear 2026 refresh "structure felt not seen").
- Apple HIG: no Liquid Glass in the content layer → no glass on data cards.
- Card: radius 16 outer / 8–10 inner, padding 20, 1px border white/8%, no drop shadow in dark, optional 1px inset top highlight white/5%.
- Chart header: title (13px medium, secondary) → headline value (24–28px semibold, −0.02em) → takeaway line. Plot 180px compact / 320px featured; skeleton/empty/error keep the same height.
- Columns ≤24px, data-end radius 4, square baseline, ≥35% band air; hover dims siblings to 35%.
- Horizontal bars: Tremor BarList pattern — 32px rows, tinted fill (~22%), label inside bar 8px from left, values right-aligned tabular column.
- Line: 2px, round caps, monotone; end dot r4 + 2px surface ring; end label 12px medium; non-hero series #52525b.
- Area: vertical gradient series color → transparent, peak ~0.3 opacity; line on top.
- Donut: ~14px ring at 200px, 2px surface gap, 4px corner radius, ≤5 slices (fold rest into Other), center total 30px semibold + 12px caption.
- Tooltip: rounded-lg, border/50, bg-background, px-2.5 py-1.5, text-xs, shadow-xl, min-w 8rem; 10px swatches; crosshair 1px; full-height hit area.
- Legend only ≥2 series: 8px swatches, 12px text, 16px gap.
- Skeleton: faint gridlines + muted ghost bars white/6%, 8% shimmer sweep L→R; static under reduced motion; aria-busy; ghost bars morph into real bars.
- StatGrid: fixed order label → value → delta+period → sparkline; one card with 1px internal dividers (gap-px bg-border); tile padding 20, min-h 120; label 13px medium #a1a1aa; value 28–32px semibold −0.02em; delta chip 20px tall px-1.5 rounded-md 12px medium, status color @12% bg + arrow; sparkline full width 32px, 1.5px neutral line, last segment + dot in accent, wash 0.2→0.
- Timeline: 1px rail white/10%; 10px nodes (hollow / filled #a1a1aa / accent + 4px halo); date 12px tabular in 72px column; title 14px medium; body 13px secondary ≤2 lines; 20–24px item spacing; highlighted items in soft card (white/3% bg, white/8% border, r10); progress beam on rail driven by stream progress.
- Motion (Emil Kowalski standards): ease-out cubic-bezier(0.23,1,0.32,1); ease-in-out cubic-bezier(0.77,0,0.175,1); springs ≤ bounce 0.2; stagger 30–80ms; never from scale(0) (start 0.96); retargetable transitions; reduced motion keeps opacity only. Chart transitions 300–600ms; value changes 200–400ms.
  - Card: opacity/y8/blur4 → 0, 240ms ease-out.
  - Bars: scale from baseline, 550ms, 40ms stagger; re-tween 300ms on max change; nice domain with headroom.
  - Line: clip-rect reveal while streaming; area fades in 150ms after line; end dot rides leading edge with soft pulse until stream ends.
  - Numbers: NumberFlow (@number-flow/react) digit roll; roll only once the field is complete — partial tokens must not jitter.
  - Donut: slices sweep clockwise from 12 o'clock in sequence, 800ms total.
  - Timeline item: opacity/y6/blur4 220ms; rail extends scaleY; node 0.6→1 spring bounce 0.2.
- Premium: one glow only on hero end dot; gradient area fills; hover dimming; frosted tooltip; shimmer on "Analyzing…" label.
- Avoid: glass on data cards, neon glow everywhere, meaningless multi-hue gradient strokes, 3D/exploded donuts, particles/beams, infinite dashed animations, bouncy springs >0.3, gradient-text numbers, rotating border beams, dashed grid, dual axes, rotated labels, bar shadows, value text in series color, count-ups replaying on re-render, donuts >5 slices.
