import { z } from 'zod';
import { defineComponent } from '../define';

export const quiz = defineComponent({
  name: 'quiz',
  description:
    'Show an interactive multiple-choice quiz of 3–6 questions, one at a time, with an explanation after each answer and a final score. Use when the user asks to be quizzed or tested.',
  guidance:
    'Exactly one correct option per question; vary its position. Keep options similar in length. Never reveal the answers in text.',
  schema: z.object({
    title: z.string().describe('Quiz title, max ~6 words.'),
    questions: z
      .array(
        z.object({
          question: z.string().describe('The question, one sentence.'),
          options: z.array(z.string()).describe('2–4 answer options.'),
          answer: z.number().int().describe('0-based index of the correct option.'),
          explanation: z.string().optional().describe('One or two sentences on why that answer is right.'),
        }),
      )
      .describe('3–6 questions.'),
  }),
});
