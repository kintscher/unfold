import { toolNameOf, type ComponentSpec, type PropsOf } from '@unfold-ui/core';

export interface Scenario {
  id: string;
  /** Matched against the latest user message. */
  match: RegExp;
  /** Text before the tool call, or the whole reply when there is no call. */
  intro: string;
  call?: { tool: string; input: unknown };
  /** Text after the tool result. */
  outro?: string;
}

/** A scripted answer that shows one component, with its input type-checked against the schema. */
export function defineScenario<C extends ComponentSpec>(
  component: C,
  s: { id: string; match: RegExp; intro: string; input: PropsOf<C>; outro: string },
): Scenario {
  return { id: s.id, match: s.match, intro: s.intro, call: { tool: toolNameOf(component.name), input: s.input }, outro: s.outro };
}

/** A scripted plain-text reply (e.g. the answer to a quiz score or a choice). */
export function textScenario(s: { id: string; match: RegExp; text: string }): Scenario {
  return { id: s.id, match: s.match, intro: s.text };
}
