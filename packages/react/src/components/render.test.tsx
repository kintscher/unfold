import { builtinComponents, toolNameOf } from '@unfold-ui/core';
import { act, cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { z } from 'zod';
import { UnfoldPart, UnfoldProvider } from '../renderer';
import type { ToolPartLike } from '../types';
import { builtinRenderers } from './index';

/**
 * Crash test: every built-in renderer must survive whatever a stream can hand
 * it, from `{}` through half-filled objects to complete props, in every status.
 * Props are generated from each component's JSON Schema, so new components are
 * covered automatically.
 */

type Schema = {
  type?: string | string[];
  properties?: Record<string, Schema>;
  required?: string[];
  items?: Schema;
  enum?: unknown[];
  const?: unknown;
  anyOf?: Schema[];
  oneOf?: Schema[];
  minimum?: number;
  maximum?: number;
  minItems?: number;
};

/** A complete, valid-looking value for a schema. `i` varies strings and numbers between siblings. */
function sample(s: Schema, i = 0, key = ''): unknown {
  if (s.const !== undefined) return s.const;
  if (s.enum) return s.enum[i % s.enum.length];
  const alt = s.anyOf ?? s.oneOf;
  if (alt) return sample(alt.find((a) => a.type !== 'null') ?? alt[0]!, i, key);
  const type = Array.isArray(s.type) ? s.type.find((t) => t !== 'null') : s.type;
  switch (type) {
    case 'object':
      return Object.fromEntries(Object.entries(s.properties ?? {}).map(([k, v]) => [k, sample(v, i, k)]));
    case 'array':
      return Array.from({ length: Math.max(3, s.minItems ?? 0) }, (_, j) => sample(s.items ?? {}, j, key));
    case 'number':
    case 'integer': {
      const lo = s.minimum ?? 0;
      const hi = s.maximum ?? lo + 100;
      return Math.min(hi, lo + ((i * 7 + 3) % Math.max(1, hi - lo + 1)));
    }
    case 'boolean':
      return i % 2 === 0;
    case 'string':
      if (/date/i.test(key)) return `2026-01-${String(10 + i).padStart(2, '0')}`;
      if (/^(start|end|time)$/i.test(key)) return `${String(9 + i).padStart(2, '0')}:00`;
      return `${key || 'Text'} ${i + 1}`;
    default:
      return null;
  }
}

/** Streamed shapes: what a component sees mid-stream. */
function partials(full: Record<string, unknown>): Record<string, unknown>[] {
  const keys = Object.keys(full);
  const out: Record<string, unknown>[] = [{}];
  // Growing prefixes of the keys, with the last key's value cut short.
  for (let n = 1; n <= keys.length; n++) {
    const obj: Record<string, unknown> = {};
    keys.slice(0, n).forEach((k, idx) => {
      const v = full[k];
      const last = idx === n - 1;
      if (!last) obj[k] = v;
      else if (Array.isArray(v)) obj[k] = v.length ? [typeof v[0] === 'object' && v[0] ? {} : v[0]] : [];
      else if (typeof v === 'string') obj[k] = v.slice(0, 3);
      else if (v && typeof v === 'object') obj[k] = {};
      else obj[k] = v;
    });
    out.push(obj);
  }
  return out;
}

const statuses = [
  { state: 'input-streaming', interrupted: false },
  { state: 'input-streaming', interrupted: true },
  { state: 'input-available', interrupted: false },
  { state: 'output-available', interrupted: false },
  { state: 'output-error', interrupted: false },
] as const;

function renderPart(name: string, input: unknown, state: string, interrupted: boolean) {
  const part: ToolPartLike = { type: `tool-${toolNameOf(name)}`, state, input, toolCallId: 'call_1' };
  return render(
    <UnfoldProvider components={builtinRenderers} onSend={() => {}}>
      <UnfoldPart part={part} interrupted={interrupted} interactive />
    </UnfoldProvider>,
  );
}

afterEach(cleanup);

it('every built-in component has a renderer', () => {
  for (const c of builtinComponents) expect(builtinRenderers[c.name], c.name).toBeTypeOf('function');
});

describe.each(builtinComponents.map((c) => [c.name, c] as const))('%s', (name, c) => {
  const full = sample(z.toJSONSchema(c.schema) as Schema) as Record<string, unknown>;

  it('renders every streamed prefix without throwing', async () => {
    for (const props of partials(full)) {
      const { unmount } = renderPart(name, props, 'input-streaming', false);
      await act(async () => {});
      unmount();
    }
  });

  it.each(statuses)('renders complete props as $state (interrupted: $interrupted)', async ({ state, interrupted }) => {
    const { container, unmount } = renderPart(name, full, state, interrupted);
    await act(async () => {});
    expect(container.querySelector('figure')).not.toBeNull();
    unmount();
  });

  // OpenAI's strict structured outputs send null for every optional field the model skips.
  it('survives null fields', async () => {
    const junk = Object.fromEntries(Object.keys(full).map((k) => [k, null]));
    const { unmount } = renderPart(name, junk, 'input-streaming', false);
    await act(async () => {});
    unmount();
  });
});
