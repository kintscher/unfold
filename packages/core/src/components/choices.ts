import { z } from 'zod';
import { defineComponent } from '../define';

export const choices = defineComponent({
  name: 'choices',
  description:
    "Ask the user to pick one of 2–5 options. Their pick is sent back as their next message. Use to clarify an ambiguous request or to offer next steps, then end your turn and wait for the pick.",
  guidance:
    'Keep labels short and distinct. Set `prompt` to the full message the user would send for that option. Do not list the options again in text.',
  schema: z.object({
    question: z.string().describe('The question, max ~10 words.'),
    options: z
      .array(
        z.object({
          label: z.string().describe('Short option label, max ~5 words.'),
          description: z.string().optional().describe('One line explaining the option.'),
          prompt: z.string().optional().describe('The exact message to send if picked. Defaults to the label.'),
        }),
      )
      .describe('2–5 options.'),
  }),
});
