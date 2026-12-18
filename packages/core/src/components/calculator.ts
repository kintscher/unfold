import { z } from 'zod';
import { defineComponent } from '../define';

export const calculator = defineComponent({
  name: 'calculator',
  description:
    'Show an interactive what-if calculator: 1–4 sliders for the assumptions and 1–3 results computed live from formulas, optionally with a curve of how a result changes across one assumption. Use for savings and compound interest, loans and mortgages, break-even, budgets, and any "what if I change X" question with a formula behind it.',
  guidance: [
    'Formulas are plain math over input ids and earlier output ids: + - * / ^ ( ), comparisons, and the functions min, max, round, pow, sqrt, log, abs and if(condition, then, else). No other functions, no units or % signs in formulas, no code.',
    'Percent inputs stay in percent (rate 6 means 6%), so divide by 100 in the formula.',
    'Guard anything that can divide by zero with if(), e.g. if(rate == 0, monthly * months, monthly * ((1 + rate / 1200) ^ months - 1) / (rate / 1200)).',
    'Set value to the user\'s numbers; choose min/max/step so the slider is useful around them.',
  ].join(' '),
  schema: z.object({
    title: z.string().describe('Short heading, max ~6 words, e.g. "Savings at 65".'),
    subtitle: z.string().optional().describe('One line of context, e.g. the starting assumptions.'),
    inputs: z
      .array(
        z.object({
          id: z.string().describe('Short snake_case id used in formulas, e.g. "monthly".'),
          label: z.string().describe('Sentence-case label, e.g. "Monthly saving".'),
          prefix: z.string().optional().describe('Currency symbol such as "€" or "$". Omit if none.'),
          suffix: z.string().optional().describe('Unit after the number, e.g. "%", " years". Omit if none.'),
          min: z.number().describe('Slider minimum.'),
          max: z.number().describe('Slider maximum.'),
          step: z.number().describe('Slider step, e.g. 1, 0.5, 50.'),
          value: z.number().describe('Starting value: the user\'s number, within min..max.'),
        }),
      )
      .describe('1–4 adjustable assumptions, most important first.'),
    outputs: z
      .array(
        z.object({
          id: z.string().describe('Short snake_case id, usable in later formulas, e.g. "balance".'),
          label: z.string().describe('Sentence-case label, e.g. "Balance at 65".'),
          prefix: z.string().optional().describe('Currency symbol, if any.'),
          suffix: z.string().optional().describe('Unit after the number, e.g. "%". Omit if none.'),
          decimals: z.number().int().optional().describe('Decimal places to show (default 0).'),
          primary: z.boolean().optional().describe('True for the one headline result. At most one.'),
          formula: z.string().describe('Math over input ids and earlier output ids, e.g. "balance - monthly * 12 * years".'),
        }),
      )
      .describe('1–3 results, the headline result first.'),
    curve: z
      .object({
        x: z.string().describe('Id of the input to sweep along the x axis.'),
        y: z.array(z.string()).describe('Ids of 1–2 outputs to plot, headline first.'),
      })
      .optional()
      .describe('Optional chart of how results change across one input, the others held at their current values.'),
    note: z.string().optional().describe('One short sentence on the assumptions, e.g. "Monthly compounding, before inflation and fees."'),
    source: z.string().optional().describe('Basis for the formula or numbers, if any.'),
  }),
});
