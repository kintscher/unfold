# Contributing to Unfold

Thanks for helping. Unfold is small on purpose: every component should feel finished, so a focused pull request beats a big one.

## Setup

You need Node 20.19 or later (24 recommended) and pnpm (`corepack enable` picks the right version).

```bash
pnpm install
pnpm dev          # playground at http://localhost:3210, Demo mode needs no API key
```

To talk to real models, copy `apps/playground/.env.example` to `apps/playground/.env` and add any of the keys.

## Commands

| Command | What it does |
| --- | --- |
| `pnpm dev` | Runs the playground with hot reload against the package sources. |
| `pnpm typecheck` | `tsc --noEmit` in every package. |
| `pnpm test` | Unit tests (Vitest): streaming rules, catalog, schemas, and a render crash test for every component. |
| `pnpm test:e2e` | Clicks every Demo suggestion in a production build of the playground (Playwright). |
| `pnpm build` | Builds the packages with tsdown, then the playground. |
| `pnpm check:packages` | Packs both packages and checks the tarballs with publint and are-the-types-wrong. |
| `pnpm record [clip…]` | Records the README GIFs from Demo mode (needs `pnpm dev` and Google Chrome). |

## Adding a component

1. **Schema.** Write it with Zod in `packages/core/src/components/` and add it to `builtinComponents`. Fields stream in schema order, so put what the reader should see first (title, labels) before the heavy data. Describe every field with `.describe()`: the descriptions are the model's instructions, and a test checks for them.
2. **Renderer.** Write it in `packages/react/src/components/`, wrapped in `<Frame>`, and add it to `builtinRenderers`. Props are partial until the status is no longer `streaming`; use the helpers in `lib/stream.ts` so no number appears before it is final. Pass `reserve` to `<Frame>` so it opens near its final size.
3. **Demo.** Add a scenario with `defineScenario` in `apps/playground/lib/demo/scenarios/`, a suggestion in `lib/prompts.ts`, and a glyph in `components/glyph.tsx`.
4. **Interaction (optional).** Interactive components call the optional `send(text)` prop and render read-only when it is undefined.

`pnpm test` renders every registered component with empty, half-streamed, complete and `null`-filled props, so a new component is covered as soon as it is registered.

## Design rules

[`docs/DESIGN.md`](docs/DESIGN.md) is binding for UI changes: use its tokens and motion springs, no new colors, fonts, glows or gradients, and everything must work with reduced motion. Check dark, light and a 390px-wide window.

## Changesets

If you change `@unfold-ui/core` or `@unfold-ui/react`, add a changeset:

```bash
pnpm changeset
```

Both packages are versioned and released together. Merging the release workflow's "Version packages" pull request stages both packages on npm through trusted publishing. A maintainer then approves them with 2FA, either with `pnpm stage approve` in the repo (one code for both) or on npmjs.com.
