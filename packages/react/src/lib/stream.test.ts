import { parsePartialJson } from 'ai';
import { describe, expect, it } from 'vitest';
import { hasLaterKey, isNum, itemFinal } from './stream';

/**
 * The promise behind "numbers never jitter": stream a payload one character at
 * a time, and every value the rules call final must already equal its final value.
 */
const fixtures: Record<string, unknown> = {
  chart: {
    type: 'line',
    title: 'Electric share of new car sales',
    unit: '%',
    labels: ['2015', '2016', '2017', '2018'],
    series: [
      { name: 'Global', values: [0.7, 1.12, 13.5, 22.0] },
      { name: 'China', values: [1, -2.5, 1234.5678, 1e-3] },
    ],
  },
  stats: {
    title: 'Apollo 11 in numbers',
    stats: [
      { label: 'Distance', value: 384400, unit: 'km', delta: -12.5 },
      { label: 'Crew', value: 3 },
      { label: 'Days', value: 8.14, decimals: 2 },
    ],
  },
  hero: { subject: 'Burj Khalifa', value: 828, unit: 'm', comparison: { label: 'Eiffel Tower', value: 330 }, facts: [{ label: 'Floors', value: '163' }] },
  nested: { matrix: [[1, 22, 333], [4444, 55555]], weights: [5, 4, 3], last: 99 },
};

type Json = unknown;

function checkFinal(partial: Json, final: Json, path: string) {
  if (Array.isArray(partial)) {
    partial.forEach((item, i) => {
      const fin = (final as Json[])[i];
      // While streaming, the array itself is never known to be done.
      if (itemFinal(i, partial.length, false)) expect(item, `${path}[${i}]`).toEqual(fin);
      else checkFinal(item, fin, `${path}[${i}]`);
    });
    return;
  }
  if (partial && typeof partial === 'object') {
    const obj = partial as Record<string, Json>;
    const fin = final as Record<string, Json>;
    for (const key of Object.keys(obj)) {
      const v = obj[key];
      if (isNum(v) && hasLaterKey(obj, key)) expect(v, `${path}.${key}`).toBe(fin[key]);
      else if (v && typeof v === 'object') {
        if (hasLaterKey(obj, key)) expect(v, `${path}.${key}`).toEqual(fin[key]);
        else checkFinal(v, fin[key], `${path}.${key}`);
      }
    }
  }
}

describe('provisional-number rule', () => {
  it.each(Object.entries(fixtures))('%s: values marked final never change', async (_name, fixture) => {
    const json = JSON.stringify(fixture);
    let checked = 0;
    for (let i = 1; i <= json.length; i++) {
      const { value } = await parsePartialJson(json.slice(0, i));
      if (value === undefined || value === null) continue;
      checkFinal(value, fixture, '$');
      checked++;
    }
    expect(checked).toBeGreaterThan(json.length / 2);
  });

  it('a number with no later key is not final', () => {
    expect(hasLaterKey({ value: 8 }, 'value')).toBe(false);
    expect(hasLaterKey({ value: 83, unit: '' }, 'value')).toBe(true);
    expect(hasLaterKey(undefined, 'value')).toBe(false);
  });

  it('only the last array item is provisional while the array streams', () => {
    expect(itemFinal(0, 2, false)).toBe(true);
    expect(itemFinal(1, 2, false)).toBe(false);
    expect(itemFinal(1, 2, true)).toBe(true);
  });
});
