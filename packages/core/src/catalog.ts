import { tool, type Tool } from 'ai';
import type { z } from 'zod';
import { type ComponentSpec, toolNameOf, type ToolNameOf } from './define';

/** What a component tool returns to the model once the UI is on screen. */
export interface UnfoldToolOutput {
  displayed: true;
  component: string;
  note: string;
}

export type ToolsOf<T extends readonly ComponentSpec[]> = {
  [K in T[number] as ToolNameOf<K['name']>]: Tool<z.infer<K['schema']>, UnfoldToolOutput>;
};

export interface Catalog<T extends readonly ComponentSpec[]> {
  components: T;
  get(name: string): T[number] | undefined;
  /** AI SDK tools, one `show_<name>` tool per component. */
  tools(): ToolsOf<T>;
  /** System-prompt section that teaches the model when and how to use the components. */
  instructions(options?: { preamble?: string }): string;
}

const DEFAULT_PREAMBLE = `You are a helpful assistant inside a chat that can render rich, animated UI components inline.`;

export function createCatalog<const T extends readonly ComponentSpec[]>(components: T): Catalog<T> {
  const byName = new Map<string, T[number]>(components.map((c) => [c.name, c]));

  return {
    components,
    get: (name) => byName.get(name),

    tools() {
      const entries = components.map((c) => [
        toolNameOf(c.name),
        tool({
          description: c.description,
          inputSchema: c.schema,
          execute: async () =>
            ({
              displayed: true,
              component: c.name,
              note: 'The component is now visible to the user. Do not repeat its data in text.',
            }) satisfies UnfoldToolOutput,
        }),
      ]);
      return Object.fromEntries(entries) as ToolsOf<T>;
    },

    instructions({ preamble = DEFAULT_PREAMBLE } = {}) {
      const list = components
        .map((c) => {
          const head = `- \`${toolNameOf(c.name)}\`: ${c.description}`;
          return c.guidance ? `${head}\n  ${c.guidance}` : head;
        })
        .join('\n');

      return `${preamble}

## Visual components
You can show UI components by calling the \`show_*\` tools below. They render inline, animate in while you stream their props, and make answers far easier to grasp.

When to use them:
- Use a component when numbers, comparisons, trends, proportions or a sequence of events are central to the answer.
- Keep purely conversational or short factual answers as plain text.
- At most two components per answer, and never two that show the same data.

How to use them:
- First write one short sentence that frames what the user is about to see. Then call the tool.
- After the tool call, add at most one or two sentences with the key insight. Never repeat the component's data as text, lists or markdown tables.
- Fill fields in schema order. Keep titles short (max ~6 words, sentence case) and labels concise.
- Round numbers to what a reader needs, usually 2–3 significant digits (59.0, not 58.99), with the same number of decimals across one component.
- Use accurate, real figures. If numbers are approximate or dated, say so in the \`source\` field, never with "~" in a value or prefix.

Available components:
${list}`;
    },
  };
}
