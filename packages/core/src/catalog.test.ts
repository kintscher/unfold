import { describe, expect, it } from 'vitest';
import { builtinComponents, createCatalog, toolNameOf, type UnfoldToolOutput } from './index';

const catalog = createCatalog(builtinComponents);

describe('createCatalog', () => {
  it('exposes one show_<name> tool per component', () => {
    const tools = catalog.tools();
    expect(Object.keys(tools).sort()).toEqual(builtinComponents.map((c) => `show_${c.name}`).sort());
    for (const c of builtinComponents) expect(toolNameOf(c.name)).toBe(`show_${c.name}`);
  });

  it('looks components up by name', () => {
    for (const c of builtinComponents) expect(catalog.get(c.name)).toBe(c);
    expect(catalog.get('nope')).toBeUndefined();
  });

  it('tools acknowledge the render so the model does not repeat the data', async () => {
    const tools = catalog.tools() as Record<string, { execute?: (input: unknown, opts: unknown) => unknown }>;
    for (const c of builtinComponents) {
      const out = (await tools[`show_${c.name}`]!.execute!({}, { toolCallId: 't', messages: [] })) as UnfoldToolOutput;
      expect(out).toMatchObject({ displayed: true, component: c.name });
      expect(out.note).toMatch(/visible/i);
    }
  });

  it('instructions list every tool with its description and guidance', () => {
    const text = catalog.instructions();
    for (const c of builtinComponents) {
      expect(text).toContain(`\`show_${c.name}\``);
      expect(text).toContain(c.description);
      if (c.guidance) expect(text).toContain(c.guidance);
    }
  });

  it('instructions accept a custom preamble', () => {
    expect(catalog.instructions({ preamble: 'You are Ada.' }).startsWith('You are Ada.')).toBe(true);
  });
});
