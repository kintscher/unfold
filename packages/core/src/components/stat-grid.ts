import { z } from 'zod';
import { defineComponent } from '../define';

export const statGrid = defineComponent({
  name: 'stat_grid',
  description:
    'Show 2–6 key numbers as animated tiles (count-up values, optional change vs. a period and a sparkline). Use for "key facts/metrics/in numbers" answers.',
  guidance:
    'Prefer human-scale values with a suffix (8.1 with suffix "B") over huge raw numbers. Only add change/trend when you know the real figures.',
  schema: z.object({
    title: z.string().optional().describe('Short heading for the group, max ~6 words.'),
    stats: z
      .array(
        z.object({
          label: z.string().describe('What the number is, sentence case, e.g. "Mission duration".'),
          prefix: z.string().optional().describe('Currency symbol such as "$" only. Omit if none.'),
          suffix: z.string().optional().describe('Unit, e.g. "%", "B", " km", " days". Omit if none.'),
          decimals: z.number().int().optional().describe('Decimal places to show (default 0).'),
          value: z.number().describe('The number itself.'),
          change: z.number().optional().describe('Signed percent change vs. the period, e.g. 12.5 or -3.'),
          changeLabel: z.string().optional().describe('The comparison period, e.g. "vs 2020".'),
          upIsGood: z.boolean().optional().describe('Whether an increase is positive (default true).'),
          trend: z.array(z.number()).optional().describe('Up to 12 historical values, oldest first, ending at the current value.'),
          caption: z.string().optional().describe('One short line of context.'),
        }),
      )
      .describe('2–6 stats.'),
    source: z.string().optional().describe('Data source and year.'),
  }),
});
