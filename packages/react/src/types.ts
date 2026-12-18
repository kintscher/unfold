import type { ComponentType } from 'react';

/** `stopped`: the user aborted the stream before the component finished. */
export type UnfoldStatus = 'streaming' | 'complete' | 'stopped' | 'error';

export interface UnfoldComponentProps<P> {
  /** Props as streamed so far. While streaming, any field may be missing or partial. */
  props: P;
  status: UnfoldStatus;
  /**
   * Sends a message back into the chat as the user (e.g. a picked choice or a quiz score).
   * Undefined when the component is not interactive, such as in older turns or during a replay.
   */
  send?: (text: string) => void;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type UnfoldComponent<P = any> = ComponentType<UnfoldComponentProps<P>>;

/** The subset of an AI SDK tool UI part that Unfold needs. */
export interface ToolPartLike {
  type: string;
  state?: string;
  input?: unknown;
  toolCallId?: string;
  errorText?: string;
}
