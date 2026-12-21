# Unfold

<p>
  <a href="https://github.com/kintscher/unfold/actions/workflows/ci.yml"><img src="https://github.com/kintscher/unfold/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <a href="https://www.npmjs.com/package/@unfold-ui/react"><img src="https://img.shields.io/npm/v/@unfold-ui/react?label=%40unfold-ui%2Freact" alt="npm version of @unfold-ui/react" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue" alt="MIT license" /></a>
</p>

**Answers you can see.** Fourteen animated, streaming-native UI components that any LLM can render inside a chat.

<p align="center">
  <img src="docs/media/hero.gif" alt="A map flies Magellan’s route, then a savings calculator builds and a slider changes the result live" width="900" />
</p>

<p align="center">
  <a href="https://unfold.kintscher.ai"><b>Live demo</b></a> ·
  <a href="#quickstart">Quickstart</a> ·
  <a href="#use-it-in-your-app">Use it in your app</a> ·
  <a href="#add-your-own-component-in-about-20-lines">Add a component</a>
</p>

Chatbots still answer in markdown. With Unfold, the model calls a component instead, such as `show_chart`, `show_map` or `show_calculator`, and the component *unfolds* while the arguments stream in:
- the frame opens from a hairline crease
- bars grow as each data point lands
- the map camera flies to every new place
- numbers roll in only once they are final, never as half-streamed digits

Then the answer stays alive: drag a slider, re-weight a decision, walk a tree, tick off a plan. Your picks go back to the model as the next message.

- **Any model.** Claude, GPT and Gemini work through the [AI SDK](https://ai-sdk.dev). A component is just a Zod schema plus a React renderer.
- **No generated code runs.** The model only fills in a schema. Even the calculator’s formulas go through a small whitelisted parser, never `eval`.
- **Built for the stream.** Every component renders something sensible from the first partial byte: ghost slots hold the layout, and nothing jumps when the last field lands.
- **Accessible.** Keyboard and screen-reader friendly, a data-table view for every chart, light and dark themes, and `prefers-reduced-motion` respected throughout.

## Quickstart

```bash
git clone https://github.com/kintscher/unfold && cd unfold
pnpm install
pnpm dev                 # → http://localhost:3210
```

It opens in **Demo mode**, which plays scripted answers, so you can try every component without a key. To talk to a real model, put any of these keys in `apps/playground/.env`:

```bash
ANTHROPIC_API_KEY=...             # Claude  (default: claude-sonnet-5-5)
OPENAI_API_KEY=...                # GPT     (default: gpt-5.5)
GOOGLE_GENERATIVE_AI_API_KEY=...  # Gemini  (default: gemini-3.5-flash)
```

Needs Node 20.19 or later (24 recommended) and pnpm (`corepack enable` picks the right version).

## Components

| Component | What it does |
|---|---|
| **Chart** | Bar, column, line, area and donut charts, with tooltips, a data-table view and a props inspector. |
| **Stat grid** | 2–6 key numbers with rolling digits, delta chips and sparklines. |
| **Hero** | One big number, with a familiar comparison and a few facts. |
| **Timeline** | Dated events on a rail that draws itself as they stream in. |
| **Table** | Ranked data with inline bars, deltas and tags. Click a column to sort, or a row to ask about it. |
| **Compare** | 2–4 options side by side, with row winners and a recommendation. |
| **Trade-off** | 2–5 options scored on weighted criteria. Drag a weight and the ranking re-sorts live. |
| **Calculator** | What-if sliders with results computed live from the model’s formulas, plus an optional curve. |
| **Map** | Places on a live MapLibre map. The camera follows the stream, and an optional route draws in visiting order. |
| **Schedule** | A plan of up to 7 days as a week calendar. Tick off blocks, or export it to your calendar (.ics). |
| **Decision tree** | A diagnosis you walk by answering questions, with your path as breadcrumbs. |
| **Steps** | A how-to you can tick off, with a progress bar. |
| **Quiz** | One question at a time, with explanations. Your score goes back into the chat. |
| **Choices** | The model asks you to pick, and your pick becomes your next message. |

Every settled component has a ▷ button that **replays its build in slow motion**.

## See them build

<table>
  <tr>
    <td width="50%"><img src="docs/media/calculator.gif" alt="Calculator: savings at 65 recomputed as the monthly-saving slider moves" /><br /><sub><b>Calculator</b>: the model writes the formulas, you move the sliders</sub></td>
    <td width="50%"><img src="docs/media/tradeoff.gif" alt="Trade-off: Zurich, Berlin and Lisbon re-ranked as weights are dragged" /><br /><sub><b>Trade-off</b>: drag what matters to you, the ranking follows</sub></td>
  </tr>
  <tr>
    <td><img src="docs/media/tree.gif" alt="Decision tree: why a monstera’s leaves turn yellow, walked to Root rot" /><br /><sub><b>Decision tree</b>: branches grow as the model thinks, then you walk it</sub></td>
    <td><img src="docs/media/table.gif" alt="Table: the world’s busiest airports, re-sorted by growth" /><br /><sub><b>Table</b>: rows arrive in order, columns sort on click</sub></td>
  </tr>
  <tr>
    <td><img src="docs/media/magellan.gif" alt="Map: Magellan’s voyage drawn across the date line" /><br /><sub><b>Map</b>: the camera flies to each place as it streams in</sub></td>
    <td><img src="docs/media/lisbon.gif" alt="Choices: picking sunset viewpoints in Lisbon, then a map of miradouros" /><br /><sub><b>Choices</b>: your pick becomes the next message</sub></td>
  </tr>
  <tr>
    <td><img src="docs/media/quiz.gif" alt="Quiz: which came first, Oxford University or Tenochtitlan?" /><br /><sub><b>Quiz</b>: answers, explanations, and a score sent back to the chat</sub></td>
    <td><img src="docs/media/schedule.gif" alt="Schedule: a week of system-design interview prep" /><br /><sub><b>Schedule</b>: a week plan you can tick off and export</sub></td>
  </tr>
  <tr>
    <td><img src="docs/media/voyager.gif" alt="Hero: Voyager 1 is 25.9 billion km from Earth" /><br /><sub><b>Hero</b>: one big number with a familiar comparison</sub></td>
    <td><img src="docs/media/context.gif" alt="Chart: LLM context windows from 1K to 10M tokens" /><br /><sub><b>Chart</b>: bars grow as each data point lands</sub></td>
  </tr>
  <tr>
    <td><img src="docs/media/deepmind.gif" alt="Timeline: from AlphaGo to a Nobel Prize" /><br /><sub><b>Timeline</b>: the rail draws itself event by event</sub></td>
    <td><img src="docs/media/lhc.gif" alt="Stat grid: the Large Hadron Collider in numbers" /><br /><sub><b>Stat grid</b>: numbers roll in only once they are final</sub></td>
  </tr>
  <tr>
    <td><img src="docs/media/planets.gif" alt="Compare: Moon, Mars or Venus as a place to live" /><br /><sub><b>Compare</b>: row winners and a recommendation</sub></td>
    <td><img src="docs/media/rubik.gif" alt="Steps: solving a Rubik’s Cube" /><br /><sub><b>Steps</b>: a how-to you can tick off</sub></td>
  </tr>
  <tr>
    <td><img src="docs/media/ev.gif" alt="Chart: EV market share line chart" /><br /><sub><b>Chart</b>: lines grow from the last point as data lands</sub></td>
    <td><img src="docs/media/light.gif" alt="The calculator in light mode" /><br /><sub>Every component has a <b>light mode</b> too</sub></td>
  </tr>
</table>

## Where it fits

Protocols such as [A2UI](https://a2ui.org) and [MCP Apps](https://modelcontextprotocol.io) define *which* UI an agent may send. Frameworks such as CopilotKit and json-render connect agents to *your* components. Unfold is the part they leave to you: a set of finished components designed for the stream itself, each one readable from the first partial byte. Use it on its own with the AI SDK, or as the renderer behind one of those.

## How it works

```
defineComponent (Zod) ──► catalog.tools()        ──► the model streams tool-call arguments
                     └──► catalog.instructions()                │
                                                                ▼
                       <UnfoldPart part={toolPart} />  ◄── partial props (AI SDK UI stream)
```

## Use it in your app

```bash
pnpm add @unfold-ui/core @unfold-ui/react
```

**Server.** Give the model the catalog's tools and instructions:

```ts
import { builtinComponents, createCatalog } from '@unfold-ui/core';
import { streamText } from 'ai';

const catalog = createCatalog(builtinComponents);

const result = streamText({
  model,                                   // any AI SDK model
  instructions: catalog.instructions(),    // when and how to use each component
  tools: catalog.tools(),                  // show_chart, show_map, …
  messages,
});
```

**Client.** Render tool parts with the matching component:

```tsx
import { builtinRenderers, isUnfoldPart, UnfoldPart, UnfoldProvider } from '@unfold-ui/react';

<UnfoldProvider components={builtinRenderers} onSend={(text) => sendMessage({ text })}>
  {message.parts.map((part, i) =>
    isUnfoldPart(part) ? <UnfoldPart key={i} part={part} interrupted={!isStreaming} interactive={isLatest} /> : null,
  )}
</UnfoldProvider>
```

**Styles.** With Tailwind v4, one line brings the design tokens (light and dark) and the components' classes:

```css
@import 'tailwindcss';
@import '@unfold-ui/react/tailwind.css';
```

Without Tailwind, import the precompiled `@unfold-ui/react/styles.css` once instead. The [package README](packages/react/README.md) has a complete Next.js example.

### Add your own component in about 20 lines

```tsx
import { builtinComponents, createCatalog, defineComponent, type PartialPropsOf } from '@unfold-ui/core';
import { builtinRenderers, Frame, hasLaterKey, isNum, Num, Skeleton, UnfoldProvider, type UnfoldComponentProps } from '@unfold-ui/react';
import { z } from 'zod';

// 1. The schema: this is what the model fills in, in this order.
export const weather = defineComponent({
  name: 'weather',
  description: 'Show the current weather for one city.',
  schema: z.object({
    city: z.string().describe('City name, e.g. "Lisbon".'),
    tempC: z.number().describe('Current temperature in °C.'),
    summary: z.string().describe('One short sentence, e.g. "Sunny with a light breeze".'),
  }),
});

// 2. The renderer: props are partial while streaming. A number is final once the next key has started.
export function Weather({ props, status }: UnfoldComponentProps<PartialPropsOf<typeof weather>>) {
  const ready = isNum(props.tempC) && (status !== 'streaming' || hasLaterKey(props, 'tempC'));
  return (
    <Frame verb="Checking" kind="Weather" title={props.city} status={status} raw={props}>
      {ready ? <Num value={props.tempC!} suffix="°C" className="text-5xl font-semibold" /> : <Skeleton className="h-12 w-24" />}
      <p className="text-muted-foreground">{props.summary}</p>
    </Frame>
  );
}

// 3. Register both.
const catalog = createCatalog([...builtinComponents, weather]);                         // server
<UnfoldProvider components={{ ...builtinRenderers, weather: Weather }}>{chat}</UnfoldProvider>;  // client
```

`Frame` gives you the unfold animation, the live signal, the props inspector and slow-motion replay for free.

## Repository

```
packages/core        @unfold-ui/core   – defineComponent, formula parser, catalog → AI SDK tools + instructions
packages/react       @unfold-ui/react  – renderer, Frame, the 14 components, theme and styles
apps/playground      Next.js chat (Demo, Claude, GPT, Gemini)
docs/DESIGN.md       the design spec every pixel follows
scripts/record.mjs   records the README GIFs from Demo mode (pnpm record)
scripts/reel.mjs     records the captioned 4:5 launch video (pnpm reel)
```

```bash
pnpm typecheck        # every package
pnpm test             # streaming, schema and render tests (Vitest)
pnpm test:e2e         # clicks every Demo example in a real browser (Playwright)
pnpm check:packages   # builds, packs and lints both packages (publint, attw)
```

See [CONTRIBUTING.md](CONTRIBUTING.md) to add a component.

## Roadmap

- **A2UI:** export the catalog as an A2UI component catalog, so A2UI agents can render Unfold components.
- **MCP Apps:** serve every component as an MCP App (`ui://` resources), so the same UI renders inside Claude, ChatGPT and any other MCP host.
- More components: code diff, product cards, a live progress tracker.
- A docs site with live examples.

## License

MIT
