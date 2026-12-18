# Research: motion spec (agent report, 2026-12-18)

Verified: Motion 15.0.0 (18 Nov 2026) writes SVG attrs as styles (~20% faster), AnimatePresence makes exiting elements inert, layout/drag load async. Springs: `visualDuration` overrides duration and keeps velocity; `bounce` −1..1 (default 0.25); stiffness/damping/mass override. `stagger(0.04, {from})` in delayChildren.
Unverified/heuristic: chart-specific numbers below are craft heuristics.

Sources: Apple WWDC23 "Animate with springs" (duration+bounce; bounce 0 default, 0.15 brisk, 0.3 bouncy, >0.4 too much; retargeting preserves velocity). Material 3 Expressive tokens (androidx source). Emil Kowalski standards (ease-out cubic-bezier(0.23,1,0.32,1); ease-in-out (0.77,0,0.175,1); never ease-in; UI < 300ms; press scale .97 ~160ms; never from scale(0); ~2px blur hides crossfade seams; stagger 30–80ms ≈300ms total; exits shorter, simultaneous; one entrance per container). Rauno: interruptible, momentum, spatial consistency, less motion for frequent actions. Vercel Web Interface Guidelines: compositor-only props, no `transition: all`, SVG transforms on <g> with transform-box: fill-box, skeletons mirror layout, loader delay 150–300ms and min 300–500ms, tabular-nums. Linear: "Don't compete for attention you haven't earned."

## Motion tokens
| Token | Value | Use |
|---|---|---|
| press | spring {visualDuration .12, bounce 0} + scale .97 | whileTap chips/buttons |
| hover | CSS 150ms ease (color/opacity), gated (hover:hover) and (pointer:fine) | hover |
| micro | spring {visualDuration .2, bounce .15} | delta chip pop, timeline dot, legend swatch |
| enter | spring {visualDuration .35, bounce 0}; from opacity 0, y 8, scale .98, blur 4px | card mount, new rows/items |
| exit | tween .15s ease [.23,1,.32,1]; to opacity 0, scale .98 | removal |
| layout | spring {visualDuration .3, bounce 0} | height growth / reflow |
| data | spring {visualDuration .55, bounce .1} | bar grow, arc sweep, domain rescale (bounce ≤ .15) |
| count | spring {visualDuration .8, bounce 0} | first count-up |
| draw | tween .9s ease [.65,0,.35,1] (sparkline .6s) | line pathLength draw-on |
| fade | tween .18s ease [.23,1,.32,1] | opacity/color, skeleton→content with blur(2px) |
| word | 220ms ease-out CSS, opacity + blur(2px) | streamed prose per word |
| stagger | stagger(0.04), cap 6 items | only for items arriving in the same frame |
| shimmer | 2s linear infinite gradient sweep | "Building…" label |

`<MotionConfig reducedMotion="user">`.

## Recipes
- Shell mounts once (enter); children don't stagger on top. Reserve final plot geometry as soon as the tool name arrives; only unknown-length content animates height.
- Bars: render empty tracks up front; grow with clipPath inset (keeps radius) or scale; new max → all bars retarget on `data` spring; nice domain that only grows. Value label fades in ~150ms after bar starts.
- Line/area: first full render pathLength 0→1 (`draw`); while streaming, append new point at previous point's coords then animate to real position; area reveal in sync; head dot follows last point on `data` spring with soft opacity pulse while streaming.
- Donut: one circle per slice using pathLength/pathOffset; existing arcs shrink on `data` spring as slices arrive; center total via NumberFlow.
- KPI tile: enter; number counts up with `count`; delta chip pops (`micro`, scale .9→1) after number lands; sparkline draws 0.6s then end dot fades in.
- Timeline: rail grows (scaleY origin top) on `layout` spring; dot pops `micro` from .6; card enters from y 8; latest item pulse ring until settled.
- Numbers: first reveal via motion value + animate (no React re-render); in-place updates via NumberFlow (free, trend-aware, Intl, respects reduced motion). Motion's AnimateNumber is paid (Motion+). tabular-nums.

## Streaming patterns
1. Lifecycle: pending (tool name known; shell + shimmer label "Plotting…") → streaming (marks morph in) → settled (shimmer stops; final roll; no confetti).
2. Only show finished numbers: treat the trailing number token / last array element as provisional (label visible, mark at 0) until complete.
3. One update per frame; drive marks with motion values.
4. Retarget, don't restart — springs keep velocity.
5. The data is the stagger: no artificial delays while streaming.
6. History renders static (initial={false}); offer "Replay build".
7. Height: measure with ResizeObserver, spring container height; skip animation until first measure.
8. Scroll: auto-follow only within ~60px of bottom.
9. Text: per-word fade (blur-in only for fast models), never per character; Streamdown `animated`/`isAnimating`; AI SDK smoothStream for pacing.
10. Loader: shimmer on a descriptive verb (not bouncing dots); show after ~200ms, keep ≥400ms.

## Do / Don't
Do: transform/opacity/clip-path/short filter; end blur with filter none; blur ≤4px; SVG transforms on <g> with fill-box; ease-out entrances; exits ~20% faster.
Don't: animate width/height/top/margin (except measured container height); transition: all; ease-in; scale(0); bounce >0.15 on data; looping glow/pulse after settle; re-animating settled content.

## Accessibility
reducedMotion="user" (opacity/color only). Manually: final numbers immediately, draw-on → fade, static label instead of shimmer, word fade without blur. Charts role="img" + aria-label summary + hidden data table; announce completion once via aria-live polite; never announce partials.

## Top 10 motion rules
1 Data drives timing. 2 Springs for retargetable, tweens for one-shots. 3 Bounce 0 default, 0.1 data, 0.15 tiny accents. 4 Each layer enters once. 5 Reserve final geometry; placeholders grow in place. 6 Show numbers only when complete; count up first time, roll after. 7 One render per frame; motion values for live. 8 UI < 300ms; hero data moments 0.6–0.9s. 9 Settled means still. 10 Reduced motion = opacity only.

Open items: useSpring + visualDuration in v15 types; NumberFlow React 19 compat; d-append under v15 style-based SVG writes.
