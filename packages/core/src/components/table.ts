import { z } from 'zod';
import { defineComponent } from '../define';

export const TABLE_COLUMN_TYPES = ['text', 'number', 'delta', 'tag', 'date'] as const;

export const table = defineComponent({
  name: 'table',
  description:
    'Show a sortable data table: 3–15 rows of the same kind of thing with 2–6 columns, numbers right-aligned, optional inline bars and up/down changes. Use for rankings, lists with several attributes and anything you would otherwise write as a markdown table.',
  guidance:
    'The first column names the row. Cells are strings in column order; write numbers as plain digits with no units or thousands separators ("108.1", "-2.4") and put units in the column `suffix`. Use `bar` on at most one number column. Use a `delta` column for signed changes. Do not repeat the table in text.',
  schema: z.object({
    title: z.string().describe('Short heading, max ~6 words, e.g. "World’s busiest airports, 2024".'),
    subtitle: z.string().optional().describe('One line of context, e.g. the unit or what is measured.'),
    columns: z
      .array(
        z.object({
          label: z.string().describe('Column heading, sentence case, max ~3 words, e.g. "Passengers".'),
          type: z
            .enum(TABLE_COLUMN_TYPES)
            .describe(
              'text: free text. number: a quantity. delta: a signed change, shown with an arrow. tag: a short category shown as a chip. date: a date or year.',
            ),
          prefix: z.string().optional().describe('Number and delta columns: currency symbol such as "$". Omit if none.'),
          suffix: z.string().optional().describe('Number and delta columns: unit after the value, e.g. "M", "%", "km".'),
          decimals: z.number().int().optional().describe('Number and delta columns: decimal places to show.'),
          bar: z.boolean().optional().describe('Number columns only: draw an inline bar scaled to the column maximum.'),
          upIsGood: z.boolean().optional().describe('Delta columns only: false when an increase is bad (prices, emissions). Default true.'),
        }),
      )
      .describe('2–6 columns. The first one is the row name (type text).'),
    rows: z
      .array(z.array(z.string()).describe('One string per column, in column order.'))
      .describe('3–15 rows, in the order you want them shown (usually ranked).'),
    sortBy: z.number().int().optional().describe('Index (0-based) of the column the rows are sorted by, if any.'),
    sortDirection: z.enum(['asc', 'desc']).optional().describe('Direction of `sortBy`. Default: desc for numbers, asc for text.'),
    highlight: z.array(z.number().int()).optional().describe('Indexes (0-based) of rows to emphasise. Usually omit.'),
    source: z.string().optional().describe('Data source and year.'),
  }),
});
