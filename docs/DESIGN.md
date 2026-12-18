# Unfold design spec

> One idea, everywhere: **generated UI doesn't fade in, it unfolds.**
> Everything else stays quiet so that one moment is unmistakable.

This spec is binding for every component and for the playground. It distils five research reports (`docs/research/01–05`). Where they disagreed, the decision is recorded here with the reason.

---

## 1. Principles

1. **Neutral chrome, meaningful color.** The chrome is achromatic graphite. Color appears only as data or as the single *live* signal.
2. **The data is the choreography.** Things animate when their data arrives. There are no fake delays and nothing replays once settled.
3. **Reserve, then reveal.** A component claims its final geometry the moment the model picks it. Content grows in place and nothing below jumps.
4. **Numbers are sacred.** They are tabular, typeset and real, and appear only once the field is complete. They never jitter through partial tokens.
5. **Restraint beats effects.** No glass on content, no gradients for decoration, no glow beyond the one live dot, and no sparkles, emoji or purple.
6. **Every state is designed:** waiting, building, settled, stopped, error, empty and reduced motion.

## 2. Signature moment: the unfold

The model picks a component (`tool-input-start`). From there:

| t | What happens |
|---|---|
| 0–90 ms | A 1px `border-strong` **crease** draws from the centre outwards (`tweens.crease`). |
| 60–500 ms | The frame **opens downward from the crease**: clip-path on `tweens.unfold` (440 ms, `easeSheet` [.32,.72,0,1]), a tween rather than a spring from rest, while it tilts from rotateX 8° to 0 (perspective 1000, top origin). Content trails the edge by 10px, like paper. A 32px shadow band (`--crease`) with a 1px `border-strong` edge rides the opening edge and fades over the last 30%. Components pass `reserve`, so the frame opens near its final size and ghost slots are visible inside. |
| streaming | Title and text arrive as whole words (`StreamText`). Items replace their ghost slots in place. Marks grow from their baseline as each data point completes. The **live tally** (amber hairline on the top edge plus a shimmering verb such as "Plotting") runs. |
| settled (once, only if watched) | The amber line fills left to right (260 ms), holds 80 ms, then fades (320 ms). The title widens from 88% to 100% font-stretch (`exhale`, 520 ms): condensed means provisional. The live label blurs out, the actions slide in 30 ms apart and "Built in 1.6s" blurs into the footer. `reserve` is released on the `layout` spring. Then nothing moves. |

Under reduced motion, the unfold becomes a 180ms opacity fade and everything else shows its final state immediately.

## 3. Color

### Decisions
- **Chrome** is cool graphite: hue 265 with chroma ≤ 0.006. Light mode is paper-white, **not cream**. Dark mode is near-black, **not #000**.
- **Primary action** is inverted (white on dark, ink on light), in the Vercel/Linear style. It is not colored.
- **Brand blue** is used only for focus rings, selection and links.
- **Live amber**, the "camera tally light", marks only what is streaming right now. *Decision:* the taste report's amber tally wins over the design-systems report's "brand blue for live", because blue is also data series 1 and live has to read as a different kind of thing from data.
- **Data palette:** the 6-slot OKLCH palette, validated in both modes on adjacent pairs (CVD ΔE ≥ 10.5, normal-vision ΔE ≥ 16, all ≥ 3:1). Single-series charts use slot 1. Donuts have at most 5 slices; the rest fold into "Other". *Decision:* violet is not a brand accent (an AI-slop tell). It stays only as data slot 5.
- **Status:** up/good uses `--positive` and down/bad uses `--negative`. Both always come with an arrow, and neither is ever reused as a series color.

### Tokens (dark is the default theme)
```
                 dark                          light
background       oklch(0.155 0.004 265)        oklch(0.99 0.002 265)
card             oklch(0.185 0.005 265)        oklch(1 0 0)
surface-2        oklch(0.215 0.005 265)        oklch(0.97 0.003 265)   composer, user bubble, hover
popover          oklch(0.24 0.006 265)         oklch(1 0 0)
foreground       oklch(0.96 0.003 265)         oklch(0.21 0.006 265)
muted-fg         oklch(0.74 0.01 265)          oklch(0.44 0.012 265)   secondary text, ticks
fg-subtle        oklch(0.62 0.012 265)         oklch(0.56 0.012 265)   meta, captions
fg-faint         oklch(0.45 0.01 265)          oklch(0.72 0.01 265)    placeholders, disabled
border           white / 8%                    black / 8%
border-strong    white / 14%                   black / 14%
highlight        white / 7% (inset top 1px)    white / 60%
brand            oklch(0.68 0.17 252)          oklch(0.55 0.18 255)
live             oklch(0.80 0.15 75)           oklch(0.70 0.16 65)
positive         oklch(0.76 0.15 155)          oklch(0.52 0.13 150)
negative         oklch(0.70 0.17 15)           oklch(0.55 0.19 20)
chart-1..6       #3496ef #0eb09e #d28a21       #026fd7 #008f7f #ce7600
                 #e64d76 #906ae5 #37b05d       #d03765 #7544cd #269143
```

## 4. Typography

- **Mona Sans** (OFL, variable `wght` 200–900 and `wdth` 75–125) is used for everything. Its **width axis is the brand motif**: provisional numerals and the wordmark render condensed (`wdth` 80) and settle to normal width when final.
  *Decision:* not Geist (the create-next-app default and on the slop lists), not Inter-only, and not Space Grotesk or Instrument Serif.
- **Martian Mono** (OFL) is used only where the machine literally speaks: the raw-props inspector and code.
- **Scale:**
  - chat body 15px/24px, −0.011em
  - labels 13px/18px
  - micro 12px
  - component title 15px/600, −0.015em
  - KPI value 30px/600, −0.03em
  - empty-state display 44px/600, −0.04em, `text-wrap: balance`
- **Weights:** 400 body, 520 medium, 600 semibold. Never light or thin for UI.
- `font-variant-numeric: tabular-nums` on every number. Use curly quotes and a real ellipsis (…).
- **No** tracked ALL-CAPS eyebrows, **no** mono micro-labels, **no** "A · B · C" meta strings.

## 5. Surfaces, shape and depth

- **Radii (concentric):**
  - 6px for controls
  - 8px for chips, tooltips and swatches
  - 12px for menus
  - 16px for component frames
  - 20px for the user bubble
  - 24px for the composer
- **Frame:**
  - `card` surface, 20px padding
  - a 1px ring border drawn with a box-shadow (no layout shift)
  - an inset 1px top highlight
  - no drop shadow in dark mode; ring plus a 1px 4% shadow in light mode
- **Glass** is only for the floating control layer: composer dock, top bar and popovers. The recipe is `blur(24px) saturate(1.5)` with at least 72% tint and a top highlight. It is **never** on components, and there is a `prefers-reduced-transparency` fallback.
- **No cards inside cards.** Group with spacing and hairline dividers (`gap-px` over `border`).
- **Grain** at 2.5% only on the empty-state hero field, never behind text.
- **Icons:** Lucide at 16px with a **1.5 stroke**, colored `fg-subtle`. Use fewer than you think.

## 6. Motion tokens

| Token | Value | Use |
|---|---|---|
| `press` | spring `{visualDuration: .12, bounce: 0}`, scale .97 | buttons, chips |
| `micro` | spring `{visualDuration: .2, bounce: .15}` | delta chip, timeline node, swatches |
| `enter` | spring `{visualDuration: .35, bounce: 0}`, from opacity 0 / y 6 / blur 4px | new rows and items |
| `layout` | spring `{visualDuration: .36, bounce: 0}` | the unfold, height growth |
| `data` | spring `{visualDuration: .55, bounce: .1}` | bars, arcs, rescales (retargetable) |
| `count` | NumberFlow spin ~800ms ease-out | KPI and value rolls |
| `draw` | tween .7s `cubic-bezier(.65,0,.35,1)` (sparkline .6s) | line draw-on |
| `fade` | tween .18s `cubic-bezier(.23,1,.32,1)` | opacity and color |
| `word` | 240ms ease-out, opacity plus blur 4px→0, 32ms stagger | streamed prose (Streamdown `blurIn`) |
| StreamText | whole words only, opacity plus blur 3px→0, 200ms ease-out, at most 8 animating at once | text inside components (titles, rows, cells) |
| `crease` / `unfold` | tween 90ms ease-out / tween 440ms `easeSheet`, 60ms delay | the signature moment (section 2) |
| `settleFill` / `settleFade` / `exhale` | 260ms / 320ms after 340ms / 520ms, ease-out | the settle beat (section 2) |
| `swap` | 150ms ease-out with a 2px blur | small status and label crossfades |
| scroll | spring `{visualDuration: .45, bounce: 0}` | all automatic thread scrolling |
| `shimmer` | 1.8s linear sweep | live verb label |

Rules:
- Ease-out or springs only, never ease-in.
- UI motion stays under 300ms; hero data moments may take 0.55–0.8s.
- Bounce is ≤ 0.1 on data and ≤ 0.15 on accents.
- Never animate from `scale(0)`; start at 0.96 or more.
- Animate only transform, opacity, clip-path and short-lived blur, apart from measured heights and bar lengths.
- Settled means still: no loops after the stream ends.
- Under `MotionConfig reducedMotion="user"`, motion becomes opacity only and numbers show final values.

**Ghost slots.** While streaming, a component renders max(items, expected) slots and passes `reserve` to Frame. Item *i* replaces ghost *i* in place through `Swap` (opacity plus a 2→0px blur, 180ms, no y movement). Leftover ghosts collapse only at settle. Never reflow while streaming.

**Numbers.** `Num` rolls like an odometer (NumberFlow `continuous`, upward on the first roll, 900ms). Units ride in its suffix, styled with `[&::part(suffix)]:…` at a smaller size in `muted-fg`. Anything that depends on a number (a delta chip) waits for `onSettled`.

**Lines.** While streaming, x positions assume at least 8 points, so the line grows rightward into reserved space. At settle one `data` spring (no bounce) stretches it to full width. Every point has its own motion values, so retargeting keeps velocity.

## 7. Components

**Shared**
- A header with the title (15px/600) and a subtitle (13px, `muted-fg`). On the right, the live verb while building, or actions (Table, Props) once settled.
- A footer with the source (12px, `fg-subtle`) on the left and "Built in Ns" on the right.
- `aria-busy` while streaming, `role="figure"` with `aria-label`, and a table view for every chart.
- **Provisional rule:** in a streaming array, the last item's numeric fields count as final only once a later key exists in that item or a next item has started. Until then its label is shown and its mark stays at zero.

**Chart**
- **Plot height:** 220px for columns, lines and areas. Bar charts get 32px per row; donuts are 184px.
- **Grid:** about 4 horizontal hairlines (`border`). No axis lines and no tick marks. Ticks are 11px `fg-subtle` tabular and compact (10K). X labels are thinned, never rotated.
- **Horizontal bar** (Tremor BarList style):
  - 32px rows with an 8px gap; the bar is a tint of slot 1 at 22% (the highlighted bar at 44%), 6px radius.
  - The label sits inside the bar, 10px from the left, at 13px. The value sits in a right-aligned tabular column.
  - Hovering dims the other rows to 45%.
- **Column:**
  - Up to 24px wide, with at least 35% of the band left empty.
  - Only the data end is rounded (4px); the baseline end is square.
  - The value label appears only on the highlighted (or maximum) column.
  - Hovering dims siblings to 35% and shows a tooltip.
- **Line and area:**
  - A 2px monotone line with round caps.
  - Area fill is a series-color → transparent gradient peaking at 0.28.
  - New points grow out of the previous last point.
  - **Head dot**: amber while live, with a soft opacity pulse. When settled it becomes the series color with a 2px surface ring, and the end value label appears.
  - A crosshair and tooltip on hover.
  - Non-hero series are neutral (`fg-faint`) whenever a `highlight` names a series.
- **Donut:**
  - 184px across with a 16px ring, 2px surface gaps, at most 5 slices.
  - Slices sweep clockwise from 12 o'clock and re-flow on the `data` spring.
  - The centre shows the highlighted slice (or the total), rolling in sync.
  - A legend list on the right (swatch, name, share); hovering it highlights the slice.
- **Tooltip:** `popover` surface, 8px radius, ring border, 12px text, 8px swatches, 150ms fade, no motion when it repositions.
- **Legend:** only for 2 or more series. 8px swatches, 12px `muted-fg` labels, 16px gap.

**StatGrid**
- One frame, 2–3 columns. Each tile draws its own right and bottom hairline (`shadow-[1px_0_0_0_var(--border),0_1px_0_0_var(--border)]`), so empty slots never show as grey blocks.
- Each tile:
  - 20px padding, minimum 112px tall.
  - Fixed order: label (13px `muted-fg`) → value (30px/600, NumberFlow, condensed while provisional) → delta chip and period → sparkline → caption.
- **Delta chip:** 20px tall, 6px radius, 12px/520 text with an arrow, on the status color at 12%. Direction × `upIsGood` decides the color.
- **Sparkline:** full width, 28px tall, 1.5px `fg-faint` line. The last segment and its end dot are slot 1. There is a wash from 0.16 to 0, and it draws over 0.6s after the value lands.

**Timeline**
- Columns: date (72px, 12px tabular `muted-fg`), rail (16px), content.
- The rail is 1px `border-strong`, with a slot-1 **progress beam** filling the rail behind items that have arrived.
- **Nodes** are 9px hollow rings (1.5px `fg-faint`); a node fills `muted-fg` once its item has fully arrived. Highlighted nodes are slot 1 with a 4px halo at 20%.
- **Text:** title 14px/520, description 13px `muted-fg` (2 lines at most), tag as an 8px-radius chip at 11px.
- Highlighted items sit in a soft panel (`surface-2` at 50%, 10px radius).
- Items replace ghost slots in place; the beam follows the newest final node on `layout`. At settle, highlighted halos pop top to bottom, 45ms apart, on `micro`.

**Compare**
- A CSS grid: a sticky criterion column (`bg-card`) plus one column per option, each at least 116px wide. Narrow frames scroll sideways. Rows have hairline dividers.
- One grid from the first frame: ghost columns hold the space and each option header replaces its ghost in place: name 15px/600, tagline 12px `fg-subtle`.
- Rows enter on `enter`: label 13px `muted-fg`, values 13px. A row's winner (`best`) shows a 14px check in `positive` and goes to 520 weight, but only once the row is final.
- When the recommendation is final, its column gets a full-height `surface-2` panel at 60% (10px radius) that grows down from the header (scaleY, `visualDuration .5`, no bounce), and a "Recommended" chip 180ms later on `micro`. Winner checks draw in (pathLength) once their row is final. The reason sits below the grid as a "Why {option}?" callout.

**Hero**
- A single headline number: `Num` at clamp(44px, 11vw, 64px)/600, tracking −0.04em, with the width-axis stretch. The unit sits beside it at 20–26px/520 in `muted-fg`. A 56px skeleton holds the space until the value is final.
- The context sentence is 15px/24px `muted-fg`, at most 56ch.
- **Comparison:** "Compared with {label}" with a rolling ratio ("2.5×", 15px/600) on the right. Below it are two 8px bars, the subject in slot 1 and the comparison neutral (foreground at 14%). One progress value drives both bars (grown with `clip-path`, the second 80ms later) and the ratio, so the ratio counts up as the bars grow.
- Facts sit in a `dl` under a hairline, with vertical dividers: labels 12px `fg-subtle`, values 15px/520.

**Steps**
- Each row has a 24px number ring (1.5px `border-strong`, 12px/600 tabular), a title (14/520), detail (13 `muted-fg`) and a right-aligned duration (12 `fg-subtle`).
- Rows are toggle buttons that keep local state. When done, the ring fills with foreground and shows a check on `micro`, and the title turns muted.
- Once the list is complete, a header reads "N of M done" over a 2px slot-1 progress bar on `data`.
- While streaming, the newest step's ring is amber `live`, and it can't be ticked until it is final.

**Choices**
- The question is the frame title. Options are full-width rows (12px radius, 1px ring), each with a 20px number badge, a label (14/520) and a description (13 `muted-fg`). An arrow slides in on hover or focus.
- Number keys 1–5 pick while focus is inside. Rows are read-only when `send` is undefined or the option isn't final yet.

**Quiz**
- Shows one question at a time and slides between them on `enter`.
- **Header:** "Question N of M" with progress dots. The current dot widens to 16px; answered dots turn `positive` or `negative`.
- **Answering:** answer rows carry letter badges.
  - The chosen row gets a `positive` or `negative` tint at 13%, with a check or an X.
  - The correct answer is always revealed (a 6% tint), and the other rows drop to 45%.
  - The explanation follows "Correct." or "Not quite.".
- **Result:** a 64px slot-1 score ring, the score in `Num`, one line of feedback and a per-question review. "Send my score" works once, and only when `send` is defined; "Try again" restarts locally.

**Map**
- **Map area:** 320px, edge to edge in the frame (`bleed`) with hairlines above and below, and a skeleton until the first frame.
- **Tiles:** keyless OpenFreeMap vector styles, `positron` in light mode and `dark` in dark mode, swapped live when the theme changes. MapLibre loads lazily.
- **Controls:** cooperative gestures, no rotation or pitch, and no controls. A compact token-styled attribution sits in the bottom-right corner.
- **Pins:** HTML markers, a 24px slot-1 circle with a white 12px tabular number, a 2px `card` ring and a soft shadow.
  - They drop in on `micro` (y −14 → 0, scale 0.6 → 1) only once their place is final, 70ms apart when several land together.
  - Hovering a pin, or its row in the list, scales it to 1.15.
- **Camera:** one move per new place, 900ms ease-out, or 1600ms for the first move from the world view. One place uses `flyTo` at zoom 13; more use `fitBounds` with 48px padding and max zoom 14. When the frame resizes after settling, it refits unless the reader has panned. Reduced motion, or a settled message, jumps instead of animating.
- **Route:** a 3px slot-1 line over a 7px `card` casing, with round joins, drawn above the basemap's labels so street-name halos can't break it. Each segment draws in about 600ms.
- **List:** a 20px numbered swatch, the name at 14/520, the description at 13 `muted-fg`, and the time right-aligned at 12 tabular `fg-subtle`. Rows and pins highlight each other on hover. If WebGL or the style fails, a quiet note appears and the list stands alone.

**Calculator**
- Two columns from `sm`: sliders on the left, results on the right; results come first on phones.
- Slider rows: label 13px `muted-fg`, value 13px/520 tabular. Track 4px `border-strong` with a `foreground` fill, an 18px `foreground` thumb with a 3px `card` ring, a `brand` focus ring and a 44px hit area. A slider appears once its range is final; the thumb glides to its value on `data`, follows the finger exactly, and steps on a 160ms spring for keys.
- Headline result: `Num` at clamp(30px, 7vw, 40px)/600 with the width stretch. Other results sit in hairline rows at 15px/520. A result shows a ghost until its formula is final, and "–" if it can't be computed. Formulas run through the whitelist evaluator in `@unfold-ui/core` (`formula.ts`), never `eval`.
- Optional curve: 168px, a slot-1 line with a 0.24 wash (a second series is neutral `fg-faint`), current-value hairline and dots. The y axis grows at once and shrinks only below 40% use. Hover shows a tooltip; press-and-drag scrubs the input.
- "Ask about these numbers" sends the current values (only when `send` is defined).

**Trade-off**
- Leaderboard rows: name 14px/520 (600 for the leader), tagline 12px `fg-subtle`, score `Num` at 15px/600. The 10px bar has one segment per criterion in fixed chart slots with 2px gaps; past six, criteria fold to neutral.
- Score = Σ(weight × score) / Σweight. Rows re-rank on `layout` as criteria stream in and when weights change, so the lead can change mid-stream. The leader gets a 60% `surface-2` panel and a "Best fit" chip, both shared-layout.
- Criteria sit in a two-column grid below a hairline: swatch, label, weight word (Ignore to Critical), optional note, and a 0–5 slider. Hovering or focusing a criterion dims the other segments to 35%.
- The pick shows as a "Why {option}?" callout. "Decide with my weights" sends the weights (only when `send` is defined).

**Table**
- Bleeds to the frame edges, with 40px rows and hairline dividers. The first column is 13px/520 and sticky on `card`; other text is `muted-fg`.
- Number and delta cells are right-aligned, tabular, and roll in with `Num` once final. Delta cells carry a `positive`/`negative` arrow, where direction × `upIsGood` decides the color. Tags are 8px-radius `surface-2` chips at 11px.
- Bar columns: a 6px slot-1 bar scaled to the column maximum on `data`, with the value on its right; it rescales when a bigger value arrives.
- Headers are 12px/520 `fg-subtle`; the sorted header is `foreground` with a 12px arrow. A settled table sorts on header click (animated reorder on `layout`, `aria-sort`, keyboard). Highlighted rows are `surface-2` at 70% with a semibold name.
- Rows are buttons only when `send` is defined ("Tell me more about …"). Hover shows `surface-2`; the picked row shows a brand check.

**Schedule**
- A 2.75rem hour axis (11px `fg-subtle`, every 2h past 8h) plus up to seven day columns: label 12px/520, date 11px `fg-subtle`. Day columns fill left to right into reserved slots.
- The grid holds a fixed 468px height and zooms its hours to fit the earliest and latest block (`layout` spring). Hairlines mark the hours.
- Blocks are 6px-radius, an opaque 17% kind tint over `card` with a 2px kind-colored left edge. They show the title (12px/520), the time when there is room, and detail when taller. Ticked blocks drop to 7% with a check. Untimed blocks go in an "Any" row.
- The legend adds an 8px swatch per new kind, in fixed chart-color order. A toolbar shows "N of M done" and "Add to calendar", which downloads an RFC 5545 .ics (floating local times) when the schedule has a `startDate` and timed blocks.
- Below 600px, or with no times at all, days stack into an agenda with 16px tick rings.

**Decision tree**
- A left-to-right tidy tree: leaves take rows 70px apart in depth-first order, and a question sits midway between its first and last child. Columns are sized for four levels (128–184px, 28px gaps), so nothing reflows as depth grows; frames too narrow for that get step mode.
- Nodes are 10px-radius buttons with the answer (12px `fg-subtle`, one line) above the text (13px/520, two lines at most). Questions are `card` with a 1px `border-strong` ring; outcomes are `surface-2`, tinted 9% with `positive` or `negative` plus a 14px tone icon and an aria label (warn stays neutral).
- Connectors are 1.5px `border-strong` elbows with 10px corners through a shared trunk.
- While streaming, a node appears only once final and its parent exists. Its connector draws in (0.3s ease-out), then the node fades and scales 0.96→1, and ancestors re-centre on `layout`. Nodes that land together are staggered 60ms.
- Walking works locally in every turn: the path is a 2px `brand` line and its nodes get a 1.5px `brand` ring; the current node is tinted `brand` at 10%; off-path nodes drop to 35% except the next choices; hovering previews the path in `fg-subtle`.
- Below the tree, under a hairline: a breadcrumb with "Start over" and the outcome (tone label, 15px/600 text, 13px advice). "Ask what to do next" sends `I landed on “…”. What next?`, only when `send` is defined.
- Step mode: the current question at 15px/520, answers as 12px-radius rows with a chevron, and a 20px slide with blur between steps.

## 7b. Interaction and replay

- **Talking back.** Interactive components (Choices, Quiz, Table, Calculator, Trade-off, Decision tree) call `send(text)` to post a message as the user. `send` exists only on the latest assistant message and never during a replay. Without it, controls render read-only and keep any pick already made. If a reply is still streaming, the message waits and goes out when it ends.
- **Local interaction** that changes nothing in the conversation (ticking off Steps, hovering a chart) works in every turn.
- **Replay in slow motion.** Every settled component has a ▷ action that re-streams its final props about 4× slower (4 characters every 55 ms) through the exact same code path, so the build can be watched again or recorded.
- **Selected state:** a `brand` ring plus a check icon. Unselected siblings fade to 40% and disable. Result colors follow status tokens: `positive` for correct, `negative` for wrong, always with an icon.

## 8. Chat playground

- **Column** is 760px. Assistant messages have no bubble and no avatar. User messages are a right-aligned bubble (`surface-2`, 20px radius, max 78% width, 16/10 padding). Turns are 36px apart.
- **Text:** Streamdown with `blurIn` per word. Markdown headings are at most 18px/600. Paragraphs use `text-wrap: pretty`. Text inside components uses `StreamText`.
- **Scroll:**
  - On send, the new user message pins to the top, with a min-height spacer on the last turn.
  - All automatic scrolling runs through one spring (0.45s, no bounce). While a visual builds, its top never scrolls above 88px from the top; overflow runs under the composer fade.
  - There is no autoscroll fighting the reader; a floating "scroll to latest" button appears after 64px of hidden content.
  - Sent text flies from where it came from (the composer, a suggestion card or a component control) into its bubble (spring 0.4s); the bubble fill follows 120ms later.
  - The thread has `role="log"` and edge-fade masks.
- **Waiting:** a monochrome shimmer "Thinking" label appears after 200ms in the reply slot and blurs out under the first words, on the same baseline. No dots, orbs or spinning logos.
- **Composer:**
  - A floating glass dock with a 24px radius and two rows: the textarea (15px) on top; the model picker (left) and primary button (right) below.
  - The primary button is a 36px circle that morphs between send (arrow) and stop (12px rounded square), with a 150ms scale and crossfade.
  - On focus, the ring brightens to `border-strong`. No glow.
- **Model picker:** a pill showing the current model that opens a popover. Unconfigured models are listed with the env var to set, not hidden. On the hosted demo (`UNFOLD_DEMO_ONLY=1`) they read "Run it locally with your own key" instead.
- **Empty state:**
  - Headline: "Answers you can see." It unfolds on load from `wdth` 75 to 100.
  - One line of real copy, then the composer, then nine suggestions (four on phones) and an "N more examples" disclosure that cascades in the rest. Each suggestion is a quiet card with a tiny monochrome glyph of its component type that animates on hover.
  - On the first send, the empty state blurs away bottom-up, 12ms apart, while the composer glides to the dock.
  - No greeting and no emoji chips.
- **Top bar:** the "Unfold" wordmark, a theme toggle and a GitHub link. Glass over a fade.
- **Details:**
  - `color-scheme` and the `theme-color` meta tag.
  - Brand-tinted `::selection`.
  - Thin scrollbars with `scrollbar-gutter: stable`.
  - `:focus-visible` as a 2px ring with a 2px offset.
  - Hover is gated to `(hover:hover)`.
  - `prefers-reduced-transparency` and `prefers-contrast` fallbacks.

## 9. Copy

- Write like a person, with specific verbs: "Plotting", "Counting", "Tracing", "Built in 1.6s", "Stop", "Scroll to latest".
- None of: Empower, Unlock, Seamless, "10,000+", "Welcome to…", → after links.

## 10. Banned in code

`transition-all` · `indigo-*`/`violet-*`/`purple-*` utilities in chrome · gradient text · `shadow-lg`/`shadow-xl` on content · `rounded-full` pill badges above headlines · emoji · ✨ · Geist · Inter-only · glass on component frames · pure `#000` or `#fff` text and backgrounds · bounce > 0.15 · animating from `scale(0)` · looping animations after settle.

## 11. Judgment pass before shipping

Take a screenshot, remove one element, then ask: *could a stranger tell which product this is?*
