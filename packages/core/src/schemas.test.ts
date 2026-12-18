import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { builtinComponents } from './index';

/**
 * Schema health checks for every built-in component. No snapshots on purpose:
 * these assert the properties that matter to model providers.
 */
describe.each(builtinComponents.map((c) => [c.name, c] as const))('%s', (name, c) => {
  it('has a snake_case name that makes a valid tool name', () => {
    expect(name).toMatch(/^[a-z][a-z0-9_]*$/);
    expect(`show_${name}`.length).toBeLessThanOrEqual(64);
  });

  it('describes itself to the model', () => {
    expect(c.description.trim().length).toBeGreaterThan(20);
  });

  it('converts to a JSON Schema object', () => {
    const json = z.toJSONSchema(c.schema) as { type?: string; properties?: Record<string, unknown>; anyOf?: unknown };
    expect(json.type).toBe('object');
    expect(json.anyOf).toBeUndefined();
    expect(Object.keys(json.properties ?? {}).length).toBeGreaterThan(0);
  });

  it('documents every top-level field', () => {
    const json = z.toJSONSchema(c.schema) as { properties: Record<string, { description?: string }> };
    for (const [key, prop] of Object.entries(json.properties)) {
      expect(prop.description, `${name}.${key} has no .describe()`).toBeTruthy();
    }
  });
});

it('component names are unique', () => {
  const names = builtinComponents.map((c) => c.name);
  expect(new Set(names).size).toBe(names.length);
});
