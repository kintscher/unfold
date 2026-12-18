import { z } from 'zod';
import { defineComponent } from '../define';

export const compare = defineComponent({
  name: 'compare',
  description:
    'Show 2–4 options side by side across a few criteria, marking the winner of each row and optionally recommending one. Use for "X vs Y", "which should I pick" and trade-off questions.',
  guidance:
    'Keep each value to a few words (e.g. "Steep", "Excellent", "~2× faster"). 4–8 criteria. Only set `best` when one option clearly wins the row.',
  schema: z.object({
    title: z.string().describe('Short heading, max ~6 words, e.g. "Python vs Go vs Rust".'),
    subtitle: z.string().optional().describe('One line of context, e.g. the use case being compared for.'),
    options: z
      .array(
        z.object({
          name: z.string().describe('Option name, e.g. "Go".'),
          tagline: z.string().optional().describe('A few words that characterise it, e.g. "Simple and fast".'),
        }),
      )
      .describe('The 2–4 options being compared, in display order.'),
    criteria: z
      .array(
        z.object({
          label: z.string().describe('What is compared, sentence case, e.g. "Learning curve".'),
          values: z.array(z.string()).describe('One short value per option, in option order.'),
          best: z.number().int().optional().describe('Index (0-based) of the option that clearly wins this row. Omit for a tie.'),
        }),
      )
      .describe('4–8 criteria rows.'),
    recommendation: z
      .object({
        option: z.string().describe('Name of the recommended option, exactly as in `options`.'),
        reason: z.string().describe('One sentence on why.'),
      })
      .optional()
      .describe('Your pick for the user, if the question asks for one.'),
    source: z.string().optional().describe('Basis for the comparison, if any.'),
  }),
});
