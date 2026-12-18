import { describe, expect, it } from 'vitest';
import { evaluateFormula, formulaIdentifiers, parseFormula } from './formula';

const E = (f: string, scope: Record<string, number> = {}) => evaluateFormula(f, scope);

describe('evaluateFormula', () => {
  it('follows operator precedence and associativity', () => {
    expect(E('1 + 2 * 3')).toBe(7);
    expect(E('(1 + 2) * 3')).toBe(9);
    expect(E('2^3^2')).toBe(512);
    expect(E('-2^2')).toBe(-4);
    expect(E('2^-1')).toBe(0.5);
    expect(E('2**10')).toBe(1024);
  });

  it('reads identifiers from the scope, constants second', () => {
    expect(E('a * b', { a: 3, b: 4 })).toBe(12);
    expect(E('e', { e: 5 })).toBe(5);
    expect(E('round(pi, 4)')).toBe(3.1416);
  });

  it('supports the whitelisted functions', () => {
    expect(E('min(3, 1, 2) + max(4, 9)')).toBe(10);
    expect(E('round(3.14159, 2)')).toBe(3.14);
    expect(E('sqrt(16) + abs(-2)')).toBe(6);
    expect(E('log(8, 2)')).toBeCloseTo(3);
    expect(E('pow(2, 8)')).toBe(256);
  });

  it('evaluates only the chosen if() branch', () => {
    expect(E('if(x > 2, 10, 20)', { x: 3 })).toBe(10);
    expect(E('if(x > 2, 10, 20)', { x: 1 })).toBe(20);
    expect(E('if(r == 0, 5, 10 / r)', { r: 0 })).toBe(5);
    expect(E('if(r = 0, 1, 2)', { r: 0 })).toBe(1);
  });

  it('accepts typographic operators and number formats', () => {
    expect(E('2 × 3 − 1 ÷ 1')).toBe(5);
    expect(E('1_000 * 2')).toBe(2000);
    expect(E('1e3 + .5')).toBe(1000.5);
  });

  it('returns NaN instead of throwing', () => {
    for (const f of ['1 +', '1 2', 'a + zz', '1/0', 'alert(1); 2', 'constructor(1)', 'constructor', '__proto__ + 1']) {
      expect(E(f, { a: 1 })).toBeNaN();
    }
    expect(E('('.repeat(200) + '1' + ')'.repeat(200))).toBeNaN();
    expect(E('1+'.repeat(400) + '1')).toBeNaN();
  });

  it('computes the compound-interest demo', () => {
    const fv = 'if(rate == 0, monthly * 12 * (65 - age), monthly * ((1 + rate / 1200) ^ (12 * (65 - age)) - 1) / (rate / 1200))';
    expect(E(fv, { age: 28, monthly: 400, rate: 6 })).toBeCloseTo((400 * (1.005 ** 444 - 1)) / 0.005, 6);
    expect(E(fv, { age: 28, monthly: 400, rate: 0 })).toBe(177_600);
  });
});

describe('parseFormula / formulaIdentifiers', () => {
  it('returns null for invalid input', () => {
    expect(parseFormula('1 +')).toBeNull();
    expect(parseFormula('')).toBeNull();
  });

  it('lists identifiers in first-use order', () => {
    expect(formulaIdentifiers('if(rate == 0, monthly, monthly * rate) + age')).toEqual(['rate', 'monthly', 'age']);
  });
});
