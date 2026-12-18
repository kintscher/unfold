import { z } from 'zod';
import { defineComponent } from '../define';

export const CHART_TYPES = ['bar', 'column', 'line', 'area', 'donut'] as const;

export const chart = defineComponent({
  name: 'chart',
  description:
    'Show an animated chart. Use "bar" (horizontal) to rank or compare categories, "column" for a few categories or time buckets, "line"/"area" for change over time, "donut" for parts of a whole (max 5 slices; group the rest as "Other").',
  guidance:
    'Each data point has one value per series, in series order. Use 1 series unless comparing groups (max 4). Do not mix units in one chart.',
  schema: z.object({
    title: z.string().describe('Short chart title, max ~6 words.'),
    subtitle: z.string().optional().describe('One line of context, e.g. unit, region or period.'),
    type: z.enum(CHART_TYPES).describe('Chart type: see the component description.'),
    prefix: z.string().optional().describe('Currency symbol such as "$" only. Omit if none.'),
    suffix: z.string().optional().describe('Value suffix such as "%", "M" or " km". Omit if none.'),
    series: z
      .array(z.object({ name: z.string().describe('Series name, e.g. "Population".') }))
      .describe('Names of the data series. Usually exactly one.'),
    data: z
      .array(
        z.object({
          label: z.string().describe('Category or x-axis label, e.g. "Germany" or "2021".'),
          values: z.array(z.number()).describe('One number per series, in series order.'),
        }),
      )
      .describe('Data points in display order (chronological for line/area/column over time).'),
    highlight: z.string().optional().describe('Label of the one data point the story is about.'),
    source: z.string().optional().describe('Data source and year, e.g. "Eurostat, 2024".'),
  }),
});
