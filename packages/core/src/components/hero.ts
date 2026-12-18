import { z } from 'zod';
import { defineComponent } from '../define';

export const hero = defineComponent({
  name: 'hero',
  description:
    'Show one headline number as a large, animated answer, with optional context, a familiar comparison and a few supporting facts. Use when the answer is a single figure ("How tall…", "How many…", "How far…").',
  guidance:
    'Use a human-scale value with a unit (828 with unit "m", 4.6 with unit "billion years"). Pick a comparison the user knows, in the same unit.',
  schema: z.object({
    subject: z.string().describe('What the number is about, e.g. "Burj Khalifa".'),
    label: z.string().describe('What is measured, sentence case, e.g. "Height".'),
    prefix: z.string().optional().describe('Currency symbol such as "$" only. Omit if none.'),
    unit: z.string().optional().describe('Unit after the number, e.g. "m", "km", "%", "years".'),
    decimals: z.number().int().optional().describe('Decimal places to show (default 0).'),
    value: z.number().describe('The headline number.'),
    context: z.string().optional().describe('One sentence that puts the number in context.'),
    comparison: z
      .object({
        label: z.string().describe('Something familiar, e.g. "Eiffel Tower".'),
        value: z.number().describe('Its value, in the same unit as the headline number.'),
        unit: z.string().optional().describe('Unit, if different wording is needed. Usually omit.'),
      })
      .optional()
      .describe('A familiar reference at the same unit, so the size of the number is felt.'),
    facts: z
      .array(
        z.object({
          label: z.string().describe('Short label, e.g. "Floors".'),
          value: z.string().describe('Short value, e.g. "163".'),
        }),
      )
      .optional()
      .describe('2–4 short supporting facts.'),
    source: z.string().optional().describe('Data source and year.'),
  }),
});
