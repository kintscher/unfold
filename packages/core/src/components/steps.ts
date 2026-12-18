import { z } from 'zod';
import { defineComponent } from '../define';

export const steps = defineComponent({
  name: 'steps',
  description:
    'Show a numbered list of 3–8 steps the user can tick off as they go. Use for how-tos, recipes, setup guides and other procedures.',
  guidance:
    'One action per step, written as an instruction. Put timings in `duration`, not in the title. Do not repeat the steps in text.',
  schema: z.object({
    title: z.string().describe('Short heading, max ~6 words.'),
    subtitle: z.string().optional().describe('One line of context, e.g. what you need.'),
    steps: z
      .array(
        z.object({
          title: z.string().describe('The action, max ~8 words, e.g. "Rinse the filter".'),
          detail: z.string().optional().describe('One or two sentences on how and why.'),
          duration: z.string().optional().describe('Time for this step, e.g. "30 s" or "2 min". Omit if none.'),
        }),
      )
      .describe('3–8 steps in order.'),
    total: z.string().optional().describe('Total time, e.g. "about 4 min".'),
    source: z.string().optional().describe('Where the method comes from, if relevant.'),
  }),
});
