# @unfold-ui/react

Animated, streaming-native React components for LLM chat. The model calls a tool, and the answer builds itself while it streams: charts grow point by point, pins drop on a live map, numbers roll in only once they are final.

![Unfold components building while the answer streams](https://raw.githubusercontent.com/kintscher/unfold/main/docs/media/hero.gif)

**[Live demo](https://unfold.kintscher.ai)** · [GitHub](https://github.com/kintscher/unfold) · works with Claude, GPT, Gemini and any [AI SDK](https://ai-sdk.dev) provider.

## Five-minute integration (Next.js + AI SDK 7)

**1. Install.** React 19, `ai` 7 and `zod` 4 are peer dependencies, so most AI SDK apps already have them.

```bash
pnpm add @unfold-ui/core @unfold-ui/react
```

**2. Server.** Give the model the components as tools, plus instructions on when to use them.

```ts
// app/api/chat/route.ts
import { builtinComponents, createCatalog } from '@unfold-ui/core';
import { convertToModelMessages, isStepCount, streamText, toUIMessageStream, createUIMessageStreamResponse, type UIMessage } from 'ai';

const catalog = createCatalog(builtinComponents);

export async function POST(req: Request) {
  const { messages }: { messages: UIMessage[] } = await req.json();
  const result = streamText({
    model, // any AI SDK model
    instructions: catalog.instructions(), // or append catalog.instructions({ preamble: '' }) to your own prompt
    tools: catalog.tools(),
    stopWhen: isStepCount(4),
    messages: await convertToModelMessages(messages),
  });
  return createUIMessageStreamResponse({ stream: toUIMessageStream({ stream: result.stream }) });
}
```

**3. Client.** Render tool parts with `UnfoldPart`, inside one `UnfoldProvider`.

```tsx
'use client';
import { useChat } from '@ai-sdk/react';
import { builtinRenderers, isUnfoldPart, UnfoldPart, UnfoldProvider } from '@unfold-ui/react';

export function Chat() {
  const { messages, sendMessage, status } = useChat();
  return (
    <UnfoldProvider components={builtinRenderers} onSend={(text) => sendMessage({ text })}>
      {messages.map((m, mi) =>
        m.parts.map((p, i) =>
          isUnfoldPart(p) ? (
            <UnfoldPart
              key={`${m.id}-${i}`}
              part={p}
              interrupted={status !== 'streaming' && status !== 'submitted'}
              interactive={mi === messages.length - 1} // quizzes and choices answer only in the latest turn
            />
          ) : p.type === 'text' ? (
            <p key={`${m.id}-${i}`}>{p.text}</p>
          ) : null,
        ),
      )}
    </UnfoldProvider>
  );
}
```

**4. Styles.** With Tailwind CSS v4, one line after Tailwind. It brings the design tokens and lets Tailwind find the components' classes:

```css
@import 'tailwindcss';
@import '@unfold-ui/react/tailwind.css';
```

Without Tailwind, import the precompiled stylesheet once instead (no reset included):

```ts
import '@unfold-ui/react/styles.css';
```

**5. Dark mode.** Add the `dark` class to `<html>`. Without it the light theme applies.

For the look of the demo, use [Mona Sans](https://github.com/github/mona-sans) (with its width axis) as your sans font and [Martian Mono](https://github.com/evilmartians/mono) as `--font-mono`.

## Components

`chart` · `stat_grid` · `timeline` · `compare` · `steps` · `map` · `quiz` · `choices` · `hero` · `calculator` · `tradeoff` · `table` · `schedule` · `decision_tree`

Each one is a Zod schema in [`@unfold-ui/core`](https://www.npmjs.com/package/@unfold-ui/core) and a renderer here. Pass a subset to `createCatalog` and `UnfoldProvider` if you only want some, or add your own: see [Add your own component](https://github.com/kintscher/unfold#add-your-own-component-in-about-20-lines) in the main README.

## What you get

- **Streaming-correct.** Components render from partial props. A number appears only once it is final, so values never jitter through partial tokens.
- **No generated code runs.** The model fills typed props; nothing it writes is evaluated.
- **Motion with manners.** Springs, no loops after settling, and `prefers-reduced-motion` respected everywhere.
- **Interactive.** Sliders, weights, trees, quizzes and choices can send the reader’s state back into the chat through `onSend`.
- **Inspectable.** Every component has a props view, charts have an accessible data table, and finished components can replay their build in slow motion.

## License

MIT
