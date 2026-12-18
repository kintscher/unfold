import { z } from 'zod';
import { defineComponent } from '../define';

export const timeline = defineComponent({
  name: 'timeline',
  description:
    'Show an animated vertical timeline of 3–8 dated events. Use for histories, milestones, roadmaps and step-by-step chronologies.',
  schema: z.object({
    title: z.string().optional().describe('Short heading, max ~6 words.'),
    events: z
      .array(
        z.object({
          date: z.string().describe('Short date label, e.g. "2017", "Jun 2018" or "Day 3".'),
          title: z.string().describe('What happened, max ~8 words.'),
          description: z.string().optional().describe('One sentence of detail.'),
          tag: z.string().optional().describe('Optional one-word category, e.g. "Research".'),
          highlight: z.boolean().optional().describe('Mark the one or two pivotal events.'),
        }),
      )
      .describe('Events in chronological order.'),
    source: z.string().optional().describe('Source for the dates, e.g. "Britannica".'),
  }),
});
