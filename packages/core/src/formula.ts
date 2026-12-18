/**
 * A tiny, safe formula language for model-written math (calculator outputs).
 *
 * Model output is untrusted, so this never touches `eval`, `new Function` or a
 * third-party expression library: a hand-written tokenizer and recursive-descent
 * parser build a small AST, and the evaluator walks it against a plain scope.
 *
 *   numbers      12, 0.5, .5, 1e6, 1_000
 *   identifiers  input and output ids, e.g. monthly, rate_pct
 *   operators    + - * / ^ (also **), unary minus, ( )
 *   comparisons  < <= > >= == != (1 when true, 0 when false), mainly for if()
 *   functions    min max round pow sqrt log abs if floor ceil exp ln log10
 *   constants    pi, e (an id in the scope wins over a constant)
 *
 * Errors never throw out of `evaluateFormula`: an invalid formula, an unknown
 * identifier or a non-finite result all give NaN.
 */

export type FormulaNode =
  | { type: 'num'; value: number }
  | { type: 'id'; name: string }
  | { type: 'neg'; arg: FormulaNode }
  | { type: 'bin'; op: BinaryOp; left: FormulaNode; right: FormulaNode }
  | { type: 'call'; name: FunctionName; args: FormulaNode[] };

type BinaryOp = '+' | '-' | '*' | '/' | '^' | '<' | '<=' | '>' | '>=' | '==' | '!=';
type FunctionName = keyof typeof FUNCTIONS;

/** Whitelisted functions with their allowed argument counts. */
const FUNCTIONS = {
  min: [1, 16],
  max: [1, 16],
  round: [1, 2],
  pow: [2, 2],
  sqrt: [1, 1],
  log: [1, 2],
  ln: [1, 1],
  log10: [1, 1],
  exp: [1, 1],
  abs: [1, 1],
  floor: [1, 1],
  ceil: [1, 1],
  if: [3, 3],
} as const satisfies Record<string, readonly [number, number]>;

const CONSTANTS: Record<string, number> = { pi: Math.PI, e: Math.E };

const MAX_LENGTH = 600;
const MAX_DEPTH = 48;

type Token = { kind: 'num'; value: number } | { kind: 'id'; name: string } | { kind: 'op'; op: string };

class FormulaError extends Error {}

function tokenize(source: string): Token[] {
  const src = source.replace(/[−–]/g, '-').replace(/×/g, '*').replace(/÷/g, '/');
  const tokens: Token[] = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i]!;
    if (c === ' ' || c === '\t' || c === '\n' || c === '\r') {
      i++;
      continue;
    }
    if ((c >= '0' && c <= '9') || (c === '.' && /[0-9]/.test(src[i + 1] ?? ''))) {
      const m = /^(?:\d[\d_]*)?(?:\.\d+)?(?:[eE][+-]?\d+)?/.exec(src.slice(i));
      const text = m?.[0] ?? '';
      if (!text) throw new FormulaError(`Bad number at ${i}`);
      const value = Number(text.replace(/_/g, ''));
      if (!Number.isFinite(value)) throw new FormulaError(`Bad number ${text}`);
      tokens.push({ kind: 'num', value });
      i += text.length;
      continue;
    }
    if (/[A-Za-z_]/.test(c)) {
      const m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(src.slice(i))!;
      tokens.push({ kind: 'id', name: m[0] });
      i += m[0].length;
      continue;
    }
    const two = src.slice(i, i + 2);
    if (two === '**') {
      tokens.push({ kind: 'op', op: '^' });
      i += 2;
      continue;
    }
    if (two === '<=' || two === '>=' || two === '==' || two === '!=') {
      tokens.push({ kind: 'op', op: two });
      i += 2;
      continue;
    }
    if ('+-*/^(),<>'.includes(c)) {
      tokens.push({ kind: 'op', op: c });
      i++;
      continue;
    }
    if (c === '=') {
      // a lone "=" in a comparison almost always means "=="
      tokens.push({ kind: 'op', op: '==' });
      i++;
      continue;
    }
    throw new FormulaError(`Unexpected "${c}" at ${i}`);
  }
  return tokens;
}

class Parser {
  private pos = 0;
  private depth = 0;
  private readonly tokens: Token[];
  constructor(tokens: Token[]) {
    this.tokens = tokens;
  }

  parse(): FormulaNode {
    const node = this.comparison();
    if (this.pos < this.tokens.length) throw new FormulaError('Unexpected trailing input');
    return node;
  }

  private peekOp(): string | undefined {
    const t = this.tokens[this.pos];
    return t?.kind === 'op' ? t.op : undefined;
  }

  private expectOp(op: string) {
    if (this.peekOp() !== op) throw new FormulaError(`Expected "${op}"`);
    this.pos++;
  }

  private enter() {
    if (++this.depth > MAX_DEPTH) throw new FormulaError('Formula is nested too deeply');
  }

  private comparison(): FormulaNode {
    const left = this.additive();
    const op = this.peekOp();
    if (op === '<' || op === '<=' || op === '>' || op === '>=' || op === '==' || op === '!=') {
      this.pos++;
      return { type: 'bin', op, left, right: this.additive() };
    }
    return left;
  }

  private additive(): FormulaNode {
    let left = this.term();
    for (let op = this.peekOp(); op === '+' || op === '-'; op = this.peekOp()) {
      this.pos++;
      left = { type: 'bin', op, left, right: this.term() };
    }
    return left;
  }

  private term(): FormulaNode {
    let left = this.unary();
    for (let op = this.peekOp(); op === '*' || op === '/'; op = this.peekOp()) {
      this.pos++;
      left = { type: 'bin', op, left, right: this.unary() };
    }
    return left;
  }

  /** Unary minus binds looser than ^, so -2^2 is -(2^2) as in maths. */
  private unary(): FormulaNode {
    const op = this.peekOp();
    if (op === '-' || op === '+') {
      this.pos++;
      this.enter();
      const arg = this.unary();
      this.depth--;
      return op === '-' ? { type: 'neg', arg } : arg;
    }
    return this.power();
  }

  /** Right-associative: 2^3^2 is 2^(3^2). The exponent may carry its own sign. */
  private power(): FormulaNode {
    const base = this.primary();
    if (this.peekOp() === '^') {
      this.pos++;
      this.enter();
      const exponent = this.unary();
      this.depth--;
      return { type: 'bin', op: '^', left: base, right: exponent };
    }
    return base;
  }

  private primary(): FormulaNode {
    const t = this.tokens[this.pos];
    if (!t) throw new FormulaError('Unexpected end of formula');
    if (t.kind === 'num') {
      this.pos++;
      return { type: 'num', value: t.value };
    }
    if (t.kind === 'id') {
      this.pos++;
      if (this.peekOp() === '(') {
        const name = t.name.toLowerCase();
        if (!Object.prototype.hasOwnProperty.call(FUNCTIONS, name)) throw new FormulaError(`Unknown function "${t.name}"`);
        this.pos++;
        this.enter();
        const args: FormulaNode[] = [];
        if (this.peekOp() !== ')') {
          args.push(this.comparison());
          while (this.peekOp() === ',') {
            this.pos++;
            args.push(this.comparison());
          }
        }
        this.expectOp(')');
        this.depth--;
        const [lo, hi] = FUNCTIONS[name as FunctionName];
        if (args.length < lo || args.length > hi) throw new FormulaError(`${name}() takes ${lo === hi ? lo : `${lo}–${hi}`} arguments`);
        return { type: 'call', name: name as FunctionName, args };
      }
      return { type: 'id', name: t.name };
    }
    if (t.op === '(') {
      this.pos++;
      this.enter();
      const inner = this.comparison();
      this.expectOp(')');
      this.depth--;
      return inner;
    }
    throw new FormulaError(`Unexpected "${t.op}"`);
  }
}

const cache = new Map<string, FormulaNode | null>();

/** Parse a formula into an AST, or null if it isn't valid. Results are cached. */
export function parseFormula(source: string): FormulaNode | null {
  if (typeof source !== 'string' || source.length > MAX_LENGTH) return null;
  const hit = cache.get(source);
  if (hit !== undefined) return hit;
  let node: FormulaNode | null;
  try {
    const tokens = tokenize(source);
    node = tokens.length ? new Parser(tokens).parse() : null;
  } catch {
    node = null;
  }
  if (cache.size > 500) cache.clear();
  cache.set(source, node);
  return node;
}

export type FormulaScope = Readonly<Record<string, number>>;

function lookup(scope: FormulaScope, name: string): number {
  if (Object.prototype.hasOwnProperty.call(scope, name)) {
    const v = scope[name];
    return typeof v === 'number' ? v : NaN;
  }
  return Object.prototype.hasOwnProperty.call(CONSTANTS, name) ? CONSTANTS[name]! : NaN;
}

function evalNode(node: FormulaNode, scope: FormulaScope): number {
  switch (node.type) {
    case 'num':
      return node.value;
    case 'id':
      return lookup(scope, node.name);
    case 'neg':
      return -evalNode(node.arg, scope);
    case 'bin': {
      const a = evalNode(node.left, scope);
      const b = evalNode(node.right, scope);
      switch (node.op) {
        case '+':
          return a + b;
        case '-':
          return a - b;
        case '*':
          return a * b;
        case '/':
          return a / b;
        case '^':
          return a ** b;
        case '<':
          return a < b ? 1 : 0;
        case '<=':
          return a <= b ? 1 : 0;
        case '>':
          return a > b ? 1 : 0;
        case '>=':
          return a >= b ? 1 : 0;
        case '==':
          return Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b)) ? 1 : 0;
        case '!=':
          return Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b)) ? 0 : 1;
      }
      return NaN;
    }
    case 'call': {
      if (node.name === 'if') {
        // only the chosen branch is evaluated, so if(rate == 0, …, x / rate) is safe
        const cond = evalNode(node.args[0]!, scope);
        if (Number.isNaN(cond)) return NaN;
        return evalNode(node.args[cond !== 0 ? 1 : 2]!, scope);
      }
      const v = node.args.map((a) => evalNode(a, scope));
      switch (node.name) {
        case 'min':
          return Math.min(...v);
        case 'max':
          return Math.max(...v);
        case 'round': {
          const d = v.length > 1 ? Math.max(-10, Math.min(10, Math.trunc(v[1]!))) : 0;
          const f = 10 ** d;
          return Math.round(v[0]! * f) / f;
        }
        case 'pow':
          return v[0]! ** v[1]!;
        case 'sqrt':
          return Math.sqrt(v[0]!);
        case 'log':
          return v.length > 1 ? Math.log(v[0]!) / Math.log(v[1]!) : Math.log(v[0]!);
        case 'ln':
          return Math.log(v[0]!);
        case 'log10':
          return Math.log10(v[0]!);
        case 'exp':
          return Math.exp(v[0]!);
        case 'abs':
          return Math.abs(v[0]!);
        case 'floor':
          return Math.floor(v[0]!);
        case 'ceil':
          return Math.ceil(v[0]!);
      }
      return NaN;
    }
  }
}

/**
 * Evaluate a formula (source or parsed AST) against a scope of named numbers.
 * Returns NaN for invalid formulas, unknown identifiers and non-finite results.
 */
export function evaluateFormula(formula: string | FormulaNode | null, scope: FormulaScope): number {
  const node = typeof formula === 'string' ? parseFormula(formula) : formula;
  if (!node) return NaN;
  try {
    const v = evalNode(node, scope);
    return Number.isFinite(v) ? v : NaN;
  } catch {
    return NaN;
  }
}

/** Identifiers a formula reads (excluding function names), in first-use order. */
export function formulaIdentifiers(formula: string | FormulaNode | null): string[] {
  const node = typeof formula === 'string' ? parseFormula(formula) : formula;
  const out: string[] = [];
  const walk = (n: FormulaNode) => {
    if (n.type === 'id') {
      if (!out.includes(n.name)) out.push(n.name);
    } else if (n.type === 'neg') walk(n.arg);
    else if (n.type === 'bin') {
      walk(n.left);
      walk(n.right);
    } else if (n.type === 'call') n.args.forEach(walk);
  };
  if (node) walk(node);
  return out;
}
