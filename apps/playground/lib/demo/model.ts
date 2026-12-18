import type { LanguageModelV4, LanguageModelV4Prompt, LanguageModelV4StreamPart } from '@ai-sdk/provider';
import { FALLBACK_TEXT, findScenario } from './scenarios';

interface Chunk {
  part: LanguageModelV4StreamPart;
  delay: number;
}

const usage = {
  inputTokens: { total: 0, noCache: 0, cacheRead: undefined, cacheWrite: undefined },
  outputTokens: { total: 0, text: 0, reasoning: undefined },
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function textChunks(id: string, text: string, speed: number): Chunk[] {
  const words = text.match(/\S+\s*/g) ?? [text];
  return [
    { part: { type: 'text-start', id }, delay: 0 },
    ...words.map((w): Chunk => ({ part: { type: 'text-delta', id, delta: w }, delay: 34 / speed })),
    { part: { type: 'text-end', id }, delay: 0 },
  ];
}

/** Splits JSON the way a model streams it: a few characters per token. */
function toolChunks(id: string, toolName: string, input: unknown, speed: number): Chunk[] {
  const json = JSON.stringify(input);
  const sizes = [4, 7, 3, 6, 5, 8, 4, 5, 6, 3];
  const parts: Chunk[] = [{ part: { type: 'tool-input-start', id, toolName }, delay: 260 / speed }];
  for (let i = 0, k = 0; i < json.length; k++) {
    const n = sizes[k % sizes.length]!;
    parts.push({ part: { type: 'tool-input-delta', id, delta: json.slice(i, i + n) }, delay: 30 / speed });
    i += n;
  }
  parts.push({ part: { type: 'tool-input-end', id }, delay: 0 });
  parts.push({ part: { type: 'tool-call', toolCallId: id, toolName, input: json }, delay: 0 });
  return parts;
}

function lastUserText(prompt: LanguageModelV4Prompt): string {
  for (let i = prompt.length - 1; i >= 0; i--) {
    const m = prompt[i]!;
    if (m.role === 'user') {
      return m.content.map((c) => (c.type === 'text' ? c.text : '')).join(' ');
    }
  }
  return '';
}

function toStream(chunks: Chunk[], firstDelay: number): ReadableStream<LanguageModelV4StreamPart> {
  let i = 0;
  return new ReadableStream({
    async pull(controller) {
      if (i >= chunks.length) return controller.close();
      const c = chunks[i++]!;
      await sleep(i === 1 ? firstDelay : c.delay);
      controller.enqueue(c.part);
    },
  });
}

/**
 * A scripted language model so the playground works without API keys.
 * It streams text and tool-call arguments with realistic pacing, so the
 * UI exercises exactly the same code path as a real provider.
 */
export function createDemoModel({ speed = 1 }: { speed?: number } = {}): LanguageModelV4 {
  return {
    specificationVersion: 'v4',
    provider: 'unfold-demo',
    modelId: 'scripted',
    supportedUrls: {},
    async doGenerate() {
      throw new Error('The demo model only supports streaming.');
    },
    async doStream({ prompt }) {
      const afterTool = prompt[prompt.length - 1]?.role === 'tool';
      const scenario = findScenario(lastUserText(prompt));
      const start: Chunk = { part: { type: 'stream-start', warnings: [] }, delay: 0 };

      let chunks: Chunk[];
      if (!scenario) {
        chunks = [start, ...textChunks('t0', FALLBACK_TEXT, speed), finish('stop')];
      } else if (!scenario.call) {
        chunks = [start, ...textChunks('t0', scenario.intro, speed), finish('stop')];
      } else if (afterTool) {
        chunks = [start, ...textChunks('t1', scenario.outro ?? '', speed), finish('stop')];
      } else {
        chunks = [
          start,
          ...textChunks('t0', scenario.intro, speed),
          ...toolChunks(`call_${scenario.id}_${Date.now()}`, scenario.call.tool, scenario.call.input, speed),
          finish('tool-calls'),
        ];
      }
      return { stream: toStream(chunks, (afterTool ? 220 : 520) / speed) };
    },
  };
}

function finish(reason: 'stop' | 'tool-calls'): Chunk {
  return { part: { type: 'finish', finishReason: { unified: reason, raw: undefined }, usage }, delay: 0 };
}

export const demoModel = createDemoModel();
