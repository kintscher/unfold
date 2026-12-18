import { z } from 'zod';
import { defineComponent } from '../define';

export const decisionTree = defineComponent({
  name: 'decision_tree',
  description:
    'Show a decision tree the user can walk: questions branch on short answers until they reach an outcome. Use for diagnosis and troubleshooting ("Why is…", "What’s wrong with…", "How do I figure out…") and "does this apply to me?" checks, where the right answer depends on a few facts about the user’s situation. To choose between named options on criteria, use a comparison instead.',
  guidance:
    'List `nodes` depth-first: the root question first, then each branch in full before the next, so every node comes after its parent. Every question needs 2–4 children; every branch ends in an outcome. Keep it to 6–15 nodes and at most 3 questions along any path. `answer` is the short reply that leads from the parent to that node (max ~4 words). Do not repeat the tree in text.',
  schema: z.object({
    title: z.string().describe('Short title, max ~6 words.'),
    subtitle: z.string().optional().describe('One short line of context.'),
    nodes: z
      .array(
        z.object({
          id: z.string().describe('Short unique slug, e.g. "soil".'),
          parent: z.string().optional().describe('id of the parent question. Omit only for the root, which comes first.'),
          answer: z.string().optional().describe('The answer to the parent question that leads here, max ~4 words. Omit for the root.'),
          kind: z.enum(['question', 'outcome']).describe('"question" branches further; "outcome" ends the branch.'),
          text: z.string().describe('The question (max ~8 words, ending in "?") or the outcome (max ~4 words).'),
          tone: z
            .enum(['good', 'warn', 'bad'])
            .optional()
            .describe('Outcomes only: good = nothing to worry about, warn = needs a change, bad = act now.'),
          detail: z.string().optional().describe('Outcomes only: one sentence on what to do.'),
        }),
      )
      .describe('6–15 nodes, depth-first, root first.'),
    source: z.string().optional().describe('Source, if the tree follows published guidance.'),
  }),
});
