import { anthropic } from '@ai-sdk/anthropic';
import { google } from '@ai-sdk/google';
import { openai } from '@ai-sdk/openai';
import type { LanguageModel } from 'ai';
import { demoModel } from './demo/model';

export type ModelId = 'demo' | 'claude' | 'gpt' | 'gemini';

export interface ModelOption {
  id: ModelId;
  label: string;
  /** Concrete provider model, shown as a hint in the UI. */
  model: string;
  available: boolean;
  /** Env var that enables it. */
  env?: string;
  /** Replaces the "Add … to enable" hint, e.g. on the hosted demo. */
  note?: string;
}

const config = {
  claude: { label: 'Claude', env: 'ANTHROPIC_API_KEY', model: process.env.ANTHROPIC_MODEL ?? 'claude-sonnet-5-5' },
  gpt: { label: 'GPT', env: 'OPENAI_API_KEY', model: process.env.OPENAI_MODEL ?? 'gpt-5.5' },
  gemini: { label: 'Gemini', env: 'GOOGLE_GENERATIVE_AI_API_KEY', model: process.env.GOOGLE_MODEL ?? 'gemini-3.5-flash' },
} as const;

/**
 * Public demo deployments set UNFOLD_DEMO_ONLY=1: only the scripted Demo model is
 * offered, even if a provider key is present, so nobody can spend the owner's credit.
 */
export function isDemoOnly(): boolean {
  return process.env.UNFOLD_DEMO_ONLY === '1';
}

/** Server-only: which models can be used with the current environment. */
export function listModels(): ModelOption[] {
  const demoOnly = isDemoOnly();
  return [
    { id: 'demo', label: 'Demo', model: 'scripted', available: true },
    ...(Object.entries(config) as [Exclude<ModelId, 'demo'>, (typeof config)[keyof typeof config]][]).map(
      ([id, c]) => ({
        id,
        label: c.label,
        model: c.model,
        env: c.env,
        available: !demoOnly && Boolean(process.env[c.env]),
        ...(demoOnly ? { note: 'Run it locally with your own key' } : {}),
      }),
    ),
  ];
}

export function getModel(id: ModelId): LanguageModel {
  switch (id) {
    case 'claude':
      return anthropic(config.claude.model);
    case 'gpt':
      return openai(config.gpt.model);
    case 'gemini':
      return google(config.gemini.model);
    default:
      return demoModel;
  }
}
