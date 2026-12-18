import { z } from 'zod';
import { defineComponent } from '../define';

export const tradeoff = defineComponent({
  name: 'tradeoff',
  description:
    'Show a weighted decision: 2–5 options scored 0–10 on 3–6 criteria, each criterion with an importance weight the user can drag. Options are ranked live by weighted score, so the user can see which choice wins for their own priorities. Use for personal decisions with trade-offs: which city, job offer, laptop, school or plan to pick.',
  guidance:
    'Use at most 6 criteria; merge minor ones. Score honestly from general knowledge, where 10 is best for the user (so a low cost of living scores high). Weights run 1–5 and reflect what the question implies matters most (3 when unsure). Use show_compare instead when the values are descriptive text rather than scores.',
  schema: z.object({
    title: z.string().describe('Short heading, max ~6 words, e.g. "Zurich, Berlin or Lisbon?".'),
    subtitle: z.string().optional().describe('One line of context, e.g. who the decision is for.'),
    options: z
      .array(
        z.object({
          name: z.string().describe('Option name, e.g. "Berlin".'),
          tagline: z.string().optional().describe('A few words that characterise it, e.g. "Startup capital".'),
        }),
      )
      .describe('The 2–5 options, in display order.'),
    criteria: z
      .array(
        z.object({
          label: z.string().describe('What is scored, sentence case, e.g. "Cost of living".'),
          weight: z.number().int().describe('Importance from 1 (minor) to 5 (critical).'),
          scores: z.array(z.number()).describe('One score from 0 to 10 per option, in option order; 10 is best for the user.'),
          note: z.string().optional().describe('A few words of context, e.g. "Zurich rents are 2× Berlin".'),
        }),
      )
      .describe('3–6 criteria, never more than 6 (each gets its own color).'),
    pick: z
      .object({
        option: z.string().describe('Name of your recommended option, exactly as in `options`.'),
        reason: z.string().describe('One sentence on why, and what would change the answer.'),
      })
      .optional()
      .describe('Your pick with the default weights.'),
    source: z.string().optional().describe('Basis for the scores, if any.'),
  }),
});
