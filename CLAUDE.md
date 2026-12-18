# Unfold: notes for Claude

Animated, streaming-native generative-UI components for LLM chat. Each component is defined once with Zod in `@unfold-ui/core`, exposed to models as an AI SDK tool (`show_<name>`), and rendered from partial props by `@unfold-ui/react`.

## Commands

- `pnpm dev`: playground at http://localhost:3210. Demo mode needs no keys.
- `pnpm typecheck`: runs `tsc --noEmit` in every package.
- `pnpm build`: builds both packages (tsdown, ESM, dist/) and then the playground.
- `pnpm test`: Vitest (stream "never jitter" test, catalog and schema checks, a render crash test for every component). `pnpm test:e2e` clicks every Demo suggestion in a real browser.
- `pnpm check:packages`: builds, packs and checks both packages with publint and attw.
- `pnpm record [clip…]`: records Demo-mode GIFs into `docs/media/` (needs `pnpm dev` running and Google Chrome). `--mp4` records H.264 at 2× instead. Clips are listed in `scripts/record.mjs`.
- `pnpm reel [--stills]`: records the captioned 4:5 launch video (1080×1350) from the scenes in `scripts/reel.mjs`.

## Layout

- `packages/core/src`
  - `define.ts`: `defineComponent`, `DeepPartial`, tool naming.
  - `catalog.ts`: specs → `tools()` and `instructions()`.
  - `components/*`: schemas only, no UI.
- `packages/react/src`
  - `renderer.tsx`: `UnfoldProvider` (with `onSend`), `UnfoldPart` (with `interactive`, `interrupted`), slow-motion replay (`useReplay`), `isUnfoldPart`, `statusOf`.
  - `primitives/`: Frame (the unfold, live tally, settle beat, table and props views, `reserve`), StreamText (word-by-word text), Num (NumberFlow), Skeleton and Swap (ghost slots), Slider, Sparkline, AutoHeight, LiveLabel.
  - `components/`: chart (bars, columns, lines, donut), stat-grid, timeline, compare, hero, steps, choices, quiz, map (MapLibre, lazy-loaded, OpenFreeMap tiles), calculator, tradeoff, table, schedule, decision-tree.
  - `lib/stream.ts`: the "is this field final yet" rules.
  - `motion.ts`: motion tokens.
  - `theme.css`: design tokens. `tailwind.css` is the one-line import for consumers (`@import '@unfold-ui/react/tailwind.css'`); `styles.css` builds a plain-CSS version for apps without Tailwind.
- `apps/playground`: Next.js 16 App Router. `UNFOLD_DEMO_ONLY=1` turns every provider off (the hosted demo).
  - `app/api/chat/route.ts`: `streamText` with the catalog.
  - `lib/demo/`: the scripted LanguageModelV4 (`model.ts`), `define.ts` (`defineScenario`, `textScenario`), and `scenarios/*.ts`, one file per component group, collected in `scenarios.ts` (first match wins).
  - `components/`: the chat UI.

## Rules

- **`docs/DESIGN.md` is binding.** Read it before changing any UI. Use only its tokens (`bg-card`, `text-muted-foreground`, `text-subtle`, `text-faint`, `bg-ghost`, `var(--chart-n)`, `var(--live)` …) and the motion tokens in `motion.ts`. No new colors, fonts, glows or gradients.
- **Streaming correctness:**
  - Props are partial until `status !== 'streaming'`.
  - A number is final only when a later key exists in its object, the next array item has started, or the stream ended (`lib/stream.ts`).
  - Never render provisional numbers.
  - Reserve geometry early; grow in place.
- **Motion:**
  - Springs and ease-out only.
  - Bounce ≤ 0.1 on data.
  - No loops after a component settles.
  - Everything must work under `prefers-reduced-motion`, which `UnfoldProvider` sets via `MotionConfig reducedMotion="user"`.
- **Adding a component:**
  1. Write the schema in `packages/core/src/components/` and add it to `builtinComponents`. Every field gets a `.describe()` (a test checks), and no unions, so every provider's function calling accepts it.
  2. Write the renderer in `packages/react/src/components/`, wrapped in `<Frame>` with a `reserve` estimate, using ghost slots (`Swap`) and `StreamText`, and add it to `builtinRenderers`.
  3. Add a demo scenario with `defineScenario` in `apps/playground/lib/demo/scenarios/`, register it in `scenarios.ts`, and add a suggestion and glyph in `lib/prompts.ts` and `components/glyph.tsx`.
  4. Interactive components call the optional `send(text)` prop; render read-only when it is undefined.
- **Stack versions:** AI SDK v7 (`instructions`, not `system`; `isStepCount`; tool parts are `tool-show_<name>`), Motion 15 (`motion/react`), Tailwind v4, Zod 4, React 19.
- Keep global CSS inside `@layer base`. Unlayered rules beat Tailwind utilities.
