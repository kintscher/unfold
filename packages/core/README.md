# @unfold-ui/core

Define generative-UI components once with Zod, and give them to any LLM as [AI SDK](https://ai-sdk.dev) tools, with generated instructions on when to use them. Framework-agnostic: no React in here.

Pair it with [`@unfold-ui/react`](https://www.npmjs.com/package/@unfold-ui/react) for the animated renderers. **[Live demo](https://unfold.kintscher.ai)** · [GitHub](https://github.com/kintscher/unfold)

```bash
pnpm add @unfold-ui/core # peers: ai@7, zod@4
```

```ts
import { builtinComponents, createCatalog } from '@unfold-ui/core';
import { streamText } from 'ai';

const catalog = createCatalog(builtinComponents);

streamText({
  model,
  instructions: catalog.instructions(), // system prompt section for the components
  tools: catalog.tools(), // one `show_<name>` tool per component
  messages,
});
```

## Your own component

```ts
import { builtinComponents, createCatalog, defineComponent } from '@unfold-ui/core';
import { z } from 'zod';

export const weather = defineComponent({
  name: 'weather', // the model calls show_weather
  description: 'Show current weather for one city.',
  guidance: 'Use Celsius.',
  schema: z.object({
    city: z.string().describe('City name.'),
    tempC: z.number().describe('Temperature in °C.'),
  }),
});

const catalog = createCatalog([...builtinComponents, weather]);
```

Fields stream in schema order, so put what the reader should see first before the heavy data, and describe every field: the descriptions are the model's instructions.

## API

- `defineComponent({ name, description, guidance?, schema })`: a component spec.
- `createCatalog(components)`: `tools()`, `instructions({ preamble? })`, `get(name)`.
- `builtinComponents`, and each built-in spec by name (`chart`, `map`, `quiz`, …).
- Types: `PropsOf<typeof spec>`, `PartialPropsOf<typeof spec>` (what a renderer sees mid-stream), `UnfoldToolOutput`.

## License

MIT
