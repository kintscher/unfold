import type { z } from 'zod';

/**
 * A framework-agnostic description of a UI component the model may render.
 * The same spec powers AI SDK tools, the generated system prompt and
 * (later) MCP App tools — the React side only supplies the visuals.
 */
export interface ComponentSpec<
  TName extends string = string,
  TSchema extends z.ZodType = z.ZodType,
> {
  /** snake_case identifier. The tool the model calls is `show_<name>`. */
  name: TName;
  /** When the model should pick this component. Becomes the tool description. */
  description: string;
  /**
   * Props schema. Field order matters: models usually emit fields in schema
   * order, so put what should appear first (titles, labels) first.
   */
  schema: TSchema;
  /** Optional extra guidance appended to the system prompt. */
  guidance?: string;
}

export function defineComponent<
  const TName extends string,
  TSchema extends z.ZodType,
>(spec: ComponentSpec<TName, TSchema>): ComponentSpec<TName, TSchema> {
  return spec;
}

/** Fully-resolved props of a component spec. */
export type PropsOf<T> = T extends ComponentSpec<string, infer S> ? z.infer<S> : never;

/** Props while the model is still streaming them: everything may be missing. */
export type DeepPartial<T> = T extends readonly (infer U)[]
  ? Array<DeepPartial<U> | undefined>
  : T extends object
    ? { [K in keyof T]?: DeepPartial<T[K]> }
    : T;

export type PartialPropsOf<T> = DeepPartial<PropsOf<T>>;

export const TOOL_PREFIX = 'show_';

export type ToolNameOf<TName extends string> = `${typeof TOOL_PREFIX}${TName}`;

export function toolNameOf<TName extends string>(name: TName): ToolNameOf<TName> {
  return `${TOOL_PREFIX}${name}`;
}

/** Inverse of {@link toolNameOf}; returns undefined for non-Unfold tools. */
export function componentNameOf(toolName: string): string | undefined {
  return toolName.startsWith(TOOL_PREFIX) ? toolName.slice(TOOL_PREFIX.length) : undefined;
}
