import { z } from 'zod';
import { defineComponent } from '../define';

export const schedule = defineComponent({
  name: 'schedule',
  description:
    'Show a plan of 1–7 days as a week calendar with time blocks the user can tick off and add to their calendar. Use for study plans, training weeks, itineraries by day, sprints and routines.',
  guidance:
    'Give blocks 24-hour `start` and `end` times ("19:00") whenever the plan has times, and reuse 2–4 short `kind` labels across blocks. Set `startDate` only when the plan is for real dates (e.g. "next week"). Do not repeat the plan in text.',
  schema: z.object({
    title: z.string().describe('Short heading, max ~6 words, e.g. "System-design prep week".'),
    subtitle: z.string().optional().describe('One line of context, e.g. the constraint the plan works around.'),
    startDate: z
      .string()
      .optional()
      .describe('Date of the first day as YYYY-MM-DD, when the plan is for real dates. Enables "Add to calendar".'),
    days: z
      .array(
        z.object({
          label: z.string().describe('Short day name, e.g. "Mon" or "Day 1".'),
          blocks: z
            .array(
              z.object({
                title: z.string().describe('What to do, max ~5 words, e.g. "Design a URL shortener".'),
                start: z.string().optional().describe('Start time, 24-hour HH:MM, e.g. "19:00".'),
                end: z.string().optional().describe('End time, 24-hour HH:MM, e.g. "20:30".'),
                kind: z.string().optional().describe('Short category reused across blocks, e.g. "Study", "Practice", "Mock".'),
                detail: z.string().optional().describe('One short sentence of specifics.'),
              }),
            )
            .describe('0–5 blocks in time order.'),
        }),
      )
      .describe('1–7 days in order.'),
    note: z.string().optional().describe('One sentence of advice for the whole plan.'),
    source: z.string().optional().describe('Where the plan comes from, if relevant.'),
  }),
});
