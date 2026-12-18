import {
  convertToModelMessages,
  createUIMessageStreamResponse,
  isStepCount,
  streamText,
  toUIMessageStream,
  type UIMessage,
} from 'ai';
import { catalog } from '@/lib/catalog';
import { getModel, listModels, type ModelId } from '@/lib/models';

export const maxDuration = 30;

/** Longer threads are refused: they are not needed to try Unfold, and they cost tokens. */
const MAX_MESSAGES = 40;

export async function POST(req: Request) {
  const { messages, model = 'demo' }: { messages: UIMessage[]; model?: ModelId } = await req.json();
  if (!Array.isArray(messages) || messages.length === 0) {
    return Response.json({ error: 'No messages.' }, { status: 400 });
  }
  if (messages.length > MAX_MESSAGES) {
    return Response.json({ error: `This conversation is too long (max ${MAX_MESSAGES} messages). Start a new one.` }, { status: 413 });
  }

  const option = listModels().find((m) => m.id === model);
  if (!option?.available) {
    return Response.json({ error: `Model "${model}" is not configured. Add its API key to apps/playground/.env.` }, { status: 400 });
  }

  const result = streamText({
    model: getModel(option.id),
    instructions: catalog.instructions(),
    messages: await convertToModelMessages(messages),
    tools: catalog.tools(),
    stopWhen: isStepCount(4),
  });

  return createUIMessageStreamResponse({
    stream: toUIMessageStream({ stream: result.stream }),
  });
}
