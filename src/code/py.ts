/**
 * A small Python interpreter for the coding lessons, so code runs in the page with nothing to
 * download. It covers the beginner part of Python 3: print/input, numbers, strings, f-strings,
 * lists, if/elif/else, for/while, functions. Errors use Python's own names and messages, plus a
 * plain-English hint for beginners.
 */

/* ---------------- values ---------------- */

export class Float {
  constructor(public v: number) {}
}
class Tup {
  constructor(public items: V[]) {}
}
class Range {
  constructor(public start: number, public stop: number, public step: number) {}
  get len() {
    const n = Math.ceil((this.stop - this.start) / this.step);
    return Math.max(0, n);
  }
  at(i: number) {
    return this.start + i * this.step;
  }
}
class Fn {
  constructor(public name: string, public params: { name: string; def?: Expr }[], public body: Stmt[]) {}
}
class Builtin {
  constructor(public name: string, public f: (args: V[], kw: Record<string, V>) => V) {}
}
class PyType {
  constructor(public name: string) {}
}
export type V = number | boolean | string | null | Float | V[] | Tup | Range | Fn | Builtin | PyType;

export class PyError extends Error {
  constructor(public type: string, public msg: string, public line = 0) {
    super(`${type}: ${msg}`);
  }
}

/* ---------------- tokens ---------------- */

type Tok = { t: 'num' | 'str' | 'fstr' | 'name' | 'op' | 'nl' | 'indent' | 'dedent' | 'eof'; v: string; line: number; float?: boolean };

const KEYWORDS = new Set('False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield'.split(' '));
const OPS3 = ['//=', '**='];
const OPS2 = ['**', '//', '==', '!=', '<=', '>=', '+=', '-=', '*=', '/=', '%=', '->'];
const OPS1 = '+-*/%<>=()[]{},:.;';

function readString(line: string, i: number, L: number): [string, number] {
  const q = line[i];
  let s = '';
  i++;
  while (i < line.length && line[i] !== q) {
    if (line[i] === '\\' && i + 1 < line.length) {
      const c = line[++i];
      s += c === 'n' ? '\n' : c === 't' ? '\t' : c === '\\' || c === "'" || c === '"' ? c : '\\' + c;
    } else s += line[i];
    i++;
  }
  if (i >= line.length) throw new PyError('SyntaxError', 'unterminated string literal (missing a closing quote)', L);
  return [s, i + 1];
}

export function tokenize(src: string): Tok[] {
  const toks: Tok[] = [];
  const lines = src.replace(/\r\n?/g, '\n').split('\n');
  const indents = [0];
  let depth = 0;
  const push = (t: Tok['t'], v: string, line: number, float?: boolean) => toks.push({ t, v, line, float });
  for (let ln = 0; ln < lines.length; ln++) {
    const line = lines[ln], L = ln + 1;
    let i = 0;
    if (depth === 0) {
      let col = 0;
      while (i < line.length && (line[i] === ' ' || line[i] === '\t')) col += line[i++] === '\t' ? 4 : 1;
      if (i >= line.length || line[i] === '#') continue;
      if (col > indents[indents.length - 1]) {
        indents.push(col);
        push('indent', '', L);
      } else {
        while (col < indents[indents.length - 1]) {
          indents.pop();
          push('dedent', '', L);
        }
        if (col !== indents[indents.length - 1]) throw new PyError('IndentationError', 'unindent does not match any outer indentation level', L);
      }
    }
    const start = toks.length;
    while (i < line.length) {
      const c = line[i];
      if (c === ' ' || c === '\t') {
        i++;
        continue;
      }
      if (c === '#') break;
      if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(line[i + 1] ?? ''))) {
        const m = /^(\d[\d_]*)?(\.\d*)?([eE][+-]?\d+)?/.exec(line.slice(i))!;
        push('num', m[0].replace(/_/g, ''), L, !!(m[2] || m[3]));
        i += m[0].length;
        if (/[A-Za-z_]/.test(line[i] ?? '')) throw new PyError('SyntaxError', 'invalid decimal literal (a name can’t start with a number)', L);
        continue;
      }
      if (/[A-Za-z_]/.test(c)) {
        const m = /^[A-Za-z_]\w*/.exec(line.slice(i))![0];
        if ((m === 'f' || m === 'F') && (line[i + 1] === '"' || line[i + 1] === "'")) {
          const [s, j] = readString(line, i + 1, L);
          push('fstr', s, L);
          i = j;
          continue;
        }
        push('name', m, L);
        i += m.length;
        continue;
      }
      if (c === '"' || c === "'") {
        const [s, j] = readString(line, i, L);
        push('str', s, L);
        i = j;
        continue;
      }
      if ('“”‘’'.includes(c)) throw new PyError('SyntaxError', `invalid character '${c}'. Use straight quotes " or ' instead of curly ones`, L);
      const op = OPS3.find((o) => line.startsWith(o, i)) ?? OPS2.find((o) => line.startsWith(o, i)) ?? (OPS1.includes(c) ? c : '');
      if (!op) throw new PyError('SyntaxError', `invalid character '${c}'`, L);
      if ('([{'.includes(op)) depth++;
      if (')]}'.includes(op)) depth = Math.max(0, depth - 1);
      push('op', op, L);
      i += op.length;
    }
    if (depth === 0 && toks.length > start) push('nl', '', L);
  }
  const last = toks.length ? toks[toks.length - 1].line : 1;
  if (depth > 0) throw new PyError('SyntaxError', "'(' or '[' was never closed", last);
  while (indents.length > 1) {
    indents.pop();
    push('dedent', '', last);
  }
  push('eof', '', last);
  return toks;
}

/* ---------------- syntax tree ---------------- */

type Expr =
  | { k: 'num'; v: V }
  | { k: 'str'; v: string }
  | { k: 'fstr'; parts: (string | { e: Expr; spec: string })[] }
  | { k: 'name'; id: string }
  | { k: 'list'; items: Expr[] }
  | { k: 'tuple'; items: Expr[] }
  | { k: 'bin'; op: string; l: Expr; r: Expr }
  | { k: 'unary'; op: string; e: Expr }
  | { k: 'cmp'; ops: string[]; items: Expr[] }
  | { k: 'bool'; op: 'and' | 'or'; l: Expr; r: Expr }
  | { k: 'not'; e: Expr }
  | { k: 'call'; fn: Expr; args: Expr[]; kw: [string, Expr][] }
  | { k: 'attr'; obj: Expr; name: string }
  | { k: 'index'; obj: Expr; idx: Expr }
  | { k: 'slice'; obj: Expr; lo?: Expr; hi?: Expr; step?: Expr }
  | { k: 'ifexp'; test: Expr; a: Expr; b: Expr };

type Stmt = { line: number } & (
  | { k: 'expr'; e: Expr }
  | { k: 'assign'; targets: Expr[]; v: Expr }
  | { k: 'aug'; op: string; target: Expr; v: Expr }
  | { k: 'if'; arms: [Expr, Stmt[]][]; other?: Stmt[] }
  | { k: 'while'; test: Expr; body: Stmt[] }
  | { k: 'for'; target: Expr; iter: Expr; body: Stmt[] }
  | { k: 'def'; name: string; params: { name: string; def?: Expr }[]; body: Stmt[] }
  | { k: 'return'; v?: Expr }
  | { k: 'break' }
  | { k: 'continue' }
  | { k: 'pass' }
);

const UNSUPPORTED = new Set(['class', 'import', 'from', 'try', 'except', 'finally', 'with', 'lambda', 'global', 'nonlocal', 'yield', 'raise', 'assert', 'del', 'async', 'await']);

class Parser {
  p = 0;
  constructor(public toks: Tok[]) {}
  get cur() {
    return this.toks[this.p];
  }
  at(t: Tok['t'], v?: string, o = 0) {
    const k = this.toks[this.p + o];
    return k.t === t && (v === undefined || k.v === v);
  }
  isOp(v: string) {
    return this.at('op', v);
  }
  isKw(v: string) {
    return this.at('name', v);
  }
  eat(t: Tok['t'], v?: string) {
    if (this.at(t, v)) return this.toks[this.p++];
    return null;
  }
  err(msg: string, line = this.cur.line): never {
    throw new PyError('SyntaxError', msg, line);
  }
  expectOp(v: string, msg: string) {
    if (!this.eat('op', v)) this.err(msg);
  }
  endLine() {
    if (this.eat('nl') || this.at('eof') || this.at('dedent')) return;
    if (this.isOp('=')) this.err("invalid syntax. Maybe you meant '==' instead of '='?");
    this.err('invalid syntax. Perhaps you forgot a comma, a bracket or quotes?');
  }

  program(): Stmt[] {
    const body: Stmt[] = [];
    while (!this.at('eof')) {
      if (this.at('indent')) throw new PyError('IndentationError', 'unexpected indent', this.cur.line);
      if (this.eat('dedent')) continue;
      body.push(this.stmt());
    }
    return body;
  }

  block(what: string, line: number): Stmt[] {
    this.expectOp(':', `expected ':' at the end of the ${what} line`);
    if (!this.eat('nl')) {
      const s = this.simple();
      return [s];
    }
    if (!this.eat('indent')) throw new PyError('IndentationError', `expected an indented block after '${what}' on line ${line}`, this.cur.line);
    const body: Stmt[] = [];
    while (!this.eat('dedent') && !this.at('eof')) body.push(this.stmt());
    return body;
  }

  stmt(): Stmt {
    const line = this.cur.line;
    const w = this.cur.t === 'name' ? this.cur.v : '';
    if (w === 'if') {
      this.p++;
      const arms: [Expr, Stmt[]][] = [[this.cond(), this.block('if', line)]];
      let other: Stmt[] | undefined;
      while (this.isKw('elif')) {
        const l = this.cur.line;
        this.p++;
        arms.push([this.cond(), this.block('elif', l)]);
      }
      if (this.isKw('else')) {
        const l = this.cur.line;
        this.p++;
        other = this.block('else', l);
      }
      return { k: 'if', arms, other, line };
    }
    if (w === 'while') {
      this.p++;
      return { k: 'while', test: this.cond(), body: this.block('while', line), line };
    }
    if (w === 'for') {
      this.p++;
      const target = this.targetList();
      if (!this.eat('name', 'in')) this.err("expected 'in' in the for line, like: for x in range(5):");
      const iter = this.expr();
      return { k: 'for', target, iter, body: this.block('for', line), line };
    }
    if (w === 'def') {
      this.p++;
      const name = this.eat('name');
      if (!name || KEYWORDS.has(name.v)) this.err('expected a function name after def');
      this.expectOp('(', `expected '(' after the function name, like: def ${name!.v}():`);
      const params: { name: string; def?: Expr }[] = [];
      while (!this.isOp(')')) {
        const pn = this.eat('name');
        if (!pn || KEYWORDS.has(pn.v)) this.err('expected a parameter name');
        params.push({ name: pn!.v, def: this.eat('op', '=') ? this.test() : undefined });
        if (!this.eat('op', ',')) break;
      }
      this.expectOp(')', "expected ')' to close the parameter list");
      return { k: 'def', name: name!.v, params, body: this.block('def', line), line };
    }
    if (w === 'elif' || w === 'else') this.err(`'${w}' without a matching 'if'. Check the indentation lines up with the if`);
    if (UNSUPPORTED.has(w)) throw new PyError('SyntaxError', `'${w}' isn’t part of these lessons yet`, line);
    return this.simple();
  }

  /** The condition of an if/while: spot `if x = 5:` early. */
  cond(): Expr {
    const e = this.expr();
    if (this.isOp('=')) this.err("invalid syntax. Maybe you meant '==' instead of '='?");
    return e;
  }

  simple(): Stmt {
    const line = this.cur.line;
    const w = this.cur.t === 'name' ? this.cur.v : '';
    let s: Stmt;
    if (w === 'pass' || w === 'break' || w === 'continue') {
      this.p++;
      s = { k: w, line };
    } else if (w === 'return') {
      this.p++;
      s = { k: 'return', v: this.at('nl') || this.at('eof') ? undefined : this.expr(), line };
    } else {
      const e = this.expr();
      if (e.k === 'name' && e.id === 'print' && (this.at('str') || this.at('fstr') || this.at('name') || this.at('num')))
        this.err("Missing parentheses in call to 'print'. Did you mean print(...)?");
      const aug = ['+=', '-=', '*=', '/=', '//=', '%=', '**='].find((o) => this.isOp(o));
      if (aug) {
        this.p++;
        this.checkTarget(e, line);
        s = { k: 'aug', op: aug.slice(0, -1), target: e, v: this.expr(), line };
      } else if (this.isOp('=')) {
        const targets = [e];
        let v = e;
        while (this.eat('op', '=')) {
          v = this.expr();
          targets.push(v);
        }
        targets.pop();
        targets.forEach((t) => this.checkTarget(t, line));
        s = { k: 'assign', targets, v, line };
      } else s = { k: 'expr', e, line };
    }
    this.endLine();
    return s;
  }

  checkTarget(e: Expr, line: number) {
    if (e.k === 'name' || e.k === 'index') return;
    if (e.k === 'tuple') return e.items.forEach((i) => this.checkTarget(i, line));
    const what = e.k === 'num' || e.k === 'str' || e.k === 'fstr' ? 'literal' : e.k === 'call' ? 'function call' : 'expression';
    throw new PyError('SyntaxError', `cannot assign to ${what} here. The name goes on the left of =, like: x = 5`, line);
  }

  targetList(): Expr {
    const items = [this.postfix()];
    while (this.eat('op', ',')) items.push(this.postfix());
    return items.length > 1 ? { k: 'tuple', items } : items[0];
  }

  expr(): Expr {
    const first = this.test();
    if (!this.isOp(',')) return first;
    const items = [first];
    while (this.eat('op', ',')) {
      if (this.at('nl') || this.isOp('=') || this.isOp(')')) break;
      items.push(this.test());
    }
    return { k: 'tuple', items };
  }

  test(): Expr {
    const a = this.or();
    if (this.isKw('if') && !this.at('nl', undefined, 1)) {
      this.p++;
      const t = this.or();
      if (!this.eat('name', 'else')) this.err("expected 'else' in this one-line if");
      return { k: 'ifexp', test: t, a, b: this.test() };
    }
    return a;
  }
  or(): Expr {
    let l = this.and();
    while (this.eat('name', 'or')) l = { k: 'bool', op: 'or', l, r: this.and() };
    return l;
  }
  and(): Expr {
    let l = this.not();
    while (this.eat('name', 'and')) l = { k: 'bool', op: 'and', l, r: this.not() };
    return l;
  }
  not(): Expr {
    if (this.eat('name', 'not')) return { k: 'not', e: this.not() };
    return this.cmp();
  }
  cmp(): Expr {
    const items = [this.arith()];
    const ops: string[] = [];
    for (;;) {
      let op = '';
      if (['==', '!=', '<', '>', '<=', '>='].some((o) => this.isOp(o))) op = this.toks[this.p++].v;
      else if (this.isKw('in')) (this.p++, (op = 'in'));
      else if (this.isKw('not') && this.at('name', 'in', 1)) (this.p += 2, (op = 'not in'));
      else if (this.isKw('is')) {
        this.p++;
        op = this.eat('name', 'not') ? 'is not' : 'is';
      } else break;
      ops.push(op);
      items.push(this.arith());
    }
    return ops.length ? { k: 'cmp', ops, items } : items[0];
  }
  arith(): Expr {
    let l = this.term();
    while (this.isOp('+') || this.isOp('-')) l = { k: 'bin', op: this.toks[this.p++].v, l, r: this.term() };
    return l;
  }
  term(): Expr {
    let l = this.factor();
    while (['*', '/', '//', '%'].some((o) => this.isOp(o))) l = { k: 'bin', op: this.toks[this.p++].v, l, r: this.factor() };
    return l;
  }
  factor(): Expr {
    if (this.isOp('-') || this.isOp('+')) return { k: 'unary', op: this.toks[this.p++].v, e: this.factor() };
    return this.power();
  }
  power(): Expr {
    const base = this.postfix();
    if (this.eat('op', '**')) return { k: 'bin', op: '**', l: base, r: this.factor() };
    return base;
  }
  postfix(): Expr {
    let e = this.atom();
    for (;;) {
      if (this.eat('op', '(')) {
        const args: Expr[] = [];
        const kw: [string, Expr][] = [];
        while (!this.isOp(')')) {
          if (this.at('name') && this.at('op', '=', 1)) {
            const n = this.toks[this.p].v;
            this.p += 2;
            kw.push([n, this.test()]);
          } else {
            if (kw.length) this.err('positional argument follows keyword argument');
            args.push(this.test());
          }
          if (!this.eat('op', ',')) break;
        }
        if (!this.eat('op', ')')) this.err(this.at('nl') || this.at('eof') ? "'(' was never closed" : "invalid syntax. Perhaps you forgot a comma between the things in the brackets?");
        e = { k: 'call', fn: e, args, kw };
      } else if (this.eat('op', '[')) {
        let lo: Expr | undefined, hi: Expr | undefined, step: Expr | undefined;
        if (!this.isOp(':')) lo = this.test();
        if (this.eat('op', ':')) {
          if (!this.isOp(']') && !this.isOp(':')) hi = this.test();
          if (this.eat('op', ':') && !this.isOp(']')) step = this.test();
          e = { k: 'slice', obj: e, lo, hi, step };
        } else e = { k: 'index', obj: e, idx: lo! };
        this.expectOp(']', "expected ']'");
      } else if (this.eat('op', '.')) {
        const n = this.eat('name');
        if (!n) this.err('expected a name after the dot');
        e = { k: 'attr', obj: e, name: n!.v };
      } else return e;
    }
  }
  atom(): Expr {
    const t = this.cur;
    if (t.t === 'num') {
      this.p++;
      return { k: 'num', v: t.float ? new Float(Number(t.v)) : Number(t.v) };
    }
    if (t.t === 'str' || t.t === 'fstr') {
      // adjacent strings join: "a" "b"
      const parts: Expr[] = [];
      while (this.at('str') || this.at('fstr')) {
        const s = this.toks[this.p++];
        parts.push(s.t === 'str' ? { k: 'str', v: s.v } : parseF(s.v, s.line));
      }
      return parts.reduce((a, b) => ({ k: 'bin', op: '+', l: a, r: b }));
    }
    if (t.t === 'name') {
      if (t.v === 'True' || t.v === 'False') return this.p++, { k: 'num', v: t.v === 'True' };
      if (t.v === 'None') return this.p++, { k: 'num', v: null };
      if (KEYWORDS.has(t.v)) this.err(UNSUPPORTED.has(t.v) ? `'${t.v}' isn’t part of these lessons yet` : 'invalid syntax');
      this.p++;
      return { k: 'name', id: t.v };
    }
    if (this.eat('op', '(')) {
      if (this.eat('op', ')')) return { k: 'tuple', items: [] };
      const first = this.test();
      if (this.eat('op', ')')) return first;
      const items = [first];
      while (this.eat('op', ',') && !this.isOp(')')) items.push(this.test());
      this.expectOp(')', "expected ')'");
      return { k: 'tuple', items };
    }
    if (this.eat('op', '[')) {
      const items: Expr[] = [];
      while (!this.isOp(']')) {
        items.push(this.test());
        if (!this.eat('op', ',')) break;
      }
      this.expectOp(']', this.isKw('for') ? 'list comprehensions aren’t part of these lessons yet' : "invalid syntax. Perhaps you forgot a comma between the list items?");
      return { k: 'list', items };
    }
    if (this.isOp('{')) this.err('dictionaries and sets aren’t part of these lessons yet');
    if (t.t === 'nl' || t.t === 'eof') this.err('invalid syntax. This line ends too soon');
    if (t.t === 'indent') throw new PyError('IndentationError', 'unexpected indent', t.line);
    this.err('invalid syntax');
  }
}

function parseF(s: string, line: number): Expr {
  const parts: (string | { e: Expr; spec: string })[] = [];
  let i = 0, lit = '';
  while (i < s.length) {
    const c = s[i];
    if (c === '{' && s[i + 1] === '{') (lit += '{'), (i += 2);
    else if (c === '}' && s[i + 1] === '}') (lit += '}'), (i += 2);
    else if (c === '{') {
      const end = s.indexOf('}', i);
      if (end < 0) throw new PyError('SyntaxError', "f-string: expecting '}'", line);
      let inner = s.slice(i + 1, end), spec = '';
      const colon = inner.search(/:(?=[^)\]]*$)/);
      if (colon >= 0) (spec = inner.slice(colon + 1)), (inner = inner.slice(0, colon));
      if (!inner.trim()) throw new PyError('SyntaxError', 'f-string: empty expression not allowed', line);
      if (lit) parts.push(lit);
      lit = '';
      const toks = tokenize(inner).filter((t) => t.t !== 'nl').map((t) => ({ ...t, line }));
      const p = new Parser(toks);
      const e = p.expr();
      if (!p.at('eof')) throw new PyError('SyntaxError', 'f-string: invalid syntax', line);
      parts.push({ e, spec });
      i = end + 1;
    } else if (c === '}') throw new PyError('SyntaxError', "f-string: single '}' is not allowed", line);
    else (lit += c), i++;
  }
  if (lit) parts.push(lit);
  return { k: 'fstr', parts };
}

export function parse(src: string): Stmt[] {
  return new Parser(tokenize(src)).program();
}

/* ---------------- running ---------------- */

class BreakSig {}
class ContinueSig {}
class ReturnSig {
  constructor(public v: V) {}
}

export const typeName = (v: V): string =>
  v === null
    ? 'NoneType'
    : typeof v === 'boolean'
      ? 'bool'
      : typeof v === 'number'
        ? 'int'
        : typeof v === 'string'
          ? 'str'
          : v instanceof Float
            ? 'float'
            : Array.isArray(v)
              ? 'list'
              : v instanceof Tup
                ? 'tuple'
                : v instanceof Range
                  ? 'range'
                  : v instanceof Fn
                    ? 'function'
                    : v instanceof PyType
                      ? 'type'
                      : 'builtin_function_or_method';

export function fmtFloat(x: number): string {
  if (Number.isNaN(x)) return 'nan';
  if (!Number.isFinite(x)) return x > 0 ? 'inf' : '-inf';
  if (Number.isInteger(x) && Math.abs(x) < 1e16) return x.toFixed(1);
  const s = String(x);
  return s.replace(/e([+-])(\d)$/, 'e$10$2');
}

export function repr(v: V): string {
  if (typeof v === 'string') return v.includes("'") && !v.includes('"') ? `"${v}"` : `'${v.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n')}'`;
  return str(v);
}
export function str(v: V): string {
  if (v === null) return 'None';
  if (typeof v === 'boolean') return v ? 'True' : 'False';
  if (typeof v === 'number') return String(v);
  if (typeof v === 'string') return v;
  if (v instanceof Float) return fmtFloat(v.v);
  if (Array.isArray(v)) return `[${v.map(repr).join(', ')}]`;
  if (v instanceof Tup) return v.items.length === 1 ? `(${repr(v.items[0])},)` : `(${v.items.map(repr).join(', ')})`;
  if (v instanceof Range) return `range(${v.start}, ${v.stop}${v.step !== 1 ? `, ${v.step}` : ''})`;
  if (v instanceof Fn) return `<function ${v.name}>`;
  if (v instanceof PyType) return `<class '${v.name}'>`;
  return `<built-in function ${(v as Builtin).name}>`;
}

const isNum = (v: V): v is number | boolean | Float => typeof v === 'number' || typeof v === 'boolean' || v instanceof Float;
const nv = (v: number | boolean | Float) => (v instanceof Float ? v.v : Number(v));
const truthy = (v: V): boolean =>
  v === null ? false : typeof v === 'boolean' ? v : typeof v === 'number' ? v !== 0 : v instanceof Float ? v.v !== 0 : typeof v === 'string' ? v.length > 0 : Array.isArray(v) ? v.length > 0 : v instanceof Tup ? v.items.length > 0 : v instanceof Range ? v.len > 0 : true;

function eq(a: V, b: V): boolean {
  if (isNum(a) && isNum(b)) return nv(a) === nv(b);
  if (typeof a === 'string' || typeof b === 'string') return a === b;
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => eq(x, b[i]));
  if (a instanceof Tup && b instanceof Tup) return a.items.length === b.items.length && a.items.every((x, i) => eq(x, b.items[i]));
  return a === b;
}

const toInt = (v: V, what: string): number => {
  if (typeof v === 'number') return v;
  if (typeof v === 'boolean') return Number(v);
  throw new PyError('TypeError', `${what} must be integers, not ${typeName(v)}`);
};

function iterate(v: V): V[] {
  if (Array.isArray(v)) return v;
  if (typeof v === 'string') return [...v];
  if (v instanceof Tup) return v.items;
  if (v instanceof Range) return Array.from({ length: v.len }, (_, i) => v.at(i));
  throw new PyError('TypeError', `'${typeName(v)}' object is not iterable`);
}

function fmtSpec(v: V, spec: string): string {
  if (!spec) return str(v);
  const m = /^([<>^]?)(\d*)(,?)(?:\.(\d+))?([fd%]?)$/.exec(spec);
  if (!m) throw new PyError('ValueError', `Invalid format specifier '${spec}'`);
  const [, align, width, comma, prec, type] = m;
  let s: string;
  if (type === 'f' || (prec && !type)) {
    if (!isNum(v)) throw new PyError('ValueError', `Unknown format code 'f' for object of type '${typeName(v)}'`);
    s = nv(v).toFixed(Number(prec ?? 6));
  } else if (type === '%') {
    if (!isNum(v)) throw new PyError('ValueError', `Unknown format code '%' for object of type '${typeName(v)}'`);
    s = (nv(v) * 100).toFixed(Number(prec ?? 6)) + '%';
  } else s = str(v);
  if (comma) s = s.replace(/^(-?\d+)/, (d) => d.replace(/\B(?=(\d{3})+(?!\d))/g, ','));
  const w = Number(width || 0);
  if (s.length < w) {
    const pad = w - s.length;
    const a = align || (isNum(v) ? '>' : '<');
    s = a === '>' ? ' '.repeat(pad) + s : a === '^' ? ' '.repeat(pad >> 1) + s + ' '.repeat(pad - (pad >> 1)) : s + ' '.repeat(pad);
  }
  return s;
}

function bankersRound(x: number): number {
  const r = Math.round(x);
  return Math.abs(x % 1) === 0.5 && r % 2 !== 0 ? r - 1 : r;
}

export interface RunOptions {
  inputs?: string[];
  /** Print input() prompts (off when checking, so a prompt never makes an answer wrong). */
  prompts?: boolean;
  /** Echo what the user "typed" after the prompt, like a terminal. */
  echo?: boolean;
  maxSteps?: number;
  /** Extra built-in functions (the Code Lab's robot commands). */
  builtins?: Record<string, (args: V[], kw: Record<string, V>) => V>;
  /** Called before each line runs (and each time round a loop), with the variables in scope. */
  onLine?: (line: number, globals: Map<string, V>, locals?: Map<string, V>) => void;
  /** Called with everything the program prints. */
  onWrite?: (s: string) => void;
}
export interface RunResult {
  out: string;
  error?: { type: string; msg: string; line: number; hint: string };
}

class Interp {
  out = '';
  steps = 0;
  line = 0;
  depth = 0;
  globals = new Map<string, V>();
  builtins = new Map<string, V>();
  inputs: string[];
  constructor(public opt: RunOptions) {
    this.inputs = [...(opt.inputs ?? [])];
    const b = (name: string, f: (args: V[], kw: Record<string, V>) => V) => this.builtins.set(name, new Builtin(name, f));
    const nargs = (name: string, args: V[], lo: number, hi = lo) => {
      if (args.length < lo || args.length > hi)
        throw new PyError('TypeError', `${name}() takes ${lo === hi ? `exactly ${lo}` : `${lo} to ${hi}`} argument${hi === 1 ? '' : 's'} (${args.length} given)`);
    };
    b('print', (args, kw) => {
      const sep = kw.sep === undefined || kw.sep === null ? ' ' : str(kw.sep);
      const end = kw.end === undefined || kw.end === null ? '\n' : str(kw.end);
      this.write(args.map(str).join(sep) + end);
      return null;
    });
    b('input', (args) => {
      nargs('input', args, 0, 1);
      if (args.length && opt.prompts) this.write(str(args[0]));
      if (!this.inputs.length) throw new PyError('EOFError', 'EOF when reading a line');
      const v = this.inputs.shift()!;
      if (opt.echo) this.write(v + '\n');
      return v;
    });
    b('len', (args) => {
      nargs('len', args, 1);
      const v = args[0];
      if (typeof v === 'string' || Array.isArray(v)) return v.length;
      if (v instanceof Tup) return v.items.length;
      if (v instanceof Range) return v.len;
      throw new PyError('TypeError', `object of type '${typeName(v)}' has no len()`);
    });
    b('range', (args) => {
      nargs('range', args, 1, 3);
      const n = args.map((a) => toInt(a, 'range() arguments'));
      const [start, stop, step] = n.length === 1 ? [0, n[0], 1] : [n[0], n[1], n[2] ?? 1];
      if (step === 0) throw new PyError('ValueError', 'range() arg 3 must not be zero');
      return new Range(start, stop, step);
    });
    b('str', (args) => (args.length ? str(args[0]) : ''));
    b('int', (args) => {
      nargs('int', args, 0, 1);
      const v = args.length ? args[0] : 0;
      if (typeof v === 'string') {
        if (!/^\s*[+-]?\d[\d_]*\s*$/.test(v)) throw new PyError('ValueError', `invalid literal for int() with base 10: ${repr(v)}`);
        return parseInt(v.replace(/_/g, ''), 10);
      }
      if (isNum(v)) return Math.trunc(nv(v));
      throw new PyError('TypeError', `int() argument must be a string or a number, not '${typeName(v)}'`);
    });
    b('float', (args) => {
      nargs('float', args, 0, 1);
      const v = args.length ? args[0] : 0;
      if (typeof v === 'string') {
        const t = v.trim().toLowerCase();
        if (t === 'inf' || t === 'infinity') return new Float(Infinity);
        if (!/^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/.test(t)) throw new PyError('ValueError', `could not convert string to float: ${repr(v)}`);
        return new Float(Number(t));
      }
      if (isNum(v)) return new Float(nv(v));
      throw new PyError('TypeError', `float() argument must be a string or a number, not '${typeName(v)}'`);
    });
    b('bool', (args) => (args.length ? truthy(args[0]) : false));
    b('abs', (args) => {
      nargs('abs', args, 1);
      const v = args[0];
      if (v instanceof Float) return new Float(Math.abs(v.v));
      if (isNum(v)) return Math.abs(nv(v));
      throw new PyError('TypeError', `bad operand type for abs(): '${typeName(v)}'`);
    });
    const minmax = (name: string, pick: (c: number) => boolean) => (args: V[]) => {
      const items = args.length === 1 ? iterate(args[0]) : args;
      if (!items.length) throw new PyError('ValueError', `${name}() arg is an empty sequence`);
      return items.reduce((a, b) => (pick(this.compare('<', b, a) ? -1 : this.compare('<', a, b) ? 1 : 0) ? b : a));
    };
    b('max', minmax('max', (c) => c > 0));
    b('min', minmax('min', (c) => c < 0));
    b('sum', (args) => {
      nargs('sum', args, 1, 2);
      return iterate(args[0]).reduce((a, x) => this.binop('+', a, x), args[1] ?? 0);
    });
    b('round', (args) => {
      nargs('round', args, 1, 2);
      const v = args[0];
      if (!isNum(v)) throw new PyError('TypeError', `type ${typeName(v)} doesn't define __round__ method`);
      if (args.length === 1 || args[1] === null) return bankersRound(nv(v));
      const d = toInt(args[1], 'round() digits');
      const r = Number(nv(v).toFixed(Math.max(0, d)));
      return v instanceof Float ? new Float(r) : r;
    });
    b('sorted', (args, kw) => {
      nargs('sorted', args, 1);
      const a = [...iterate(args[0])].sort((x, y) => (this.compare('<', x, y) ? -1 : this.compare('<', y, x) ? 1 : 0));
      return truthy(kw.reverse ?? false) ? a.reverse() : a;
    });
    b('list', (args) => (args.length ? [...iterate(args[0])] : []));
    b('type', (args) => {
      nargs('type', args, 1);
      return new PyType(typeName(args[0]));
    });
    for (const [name, f] of Object.entries(opt.builtins ?? {})) b(name, f);
  }

  write(s: string) {
    this.out += s;
    this.opt.onWrite?.(s);
    if (this.out.length > 20000) throw new PyError('OutputLimit', 'your program printed too much (more than 20,000 characters). Is a loop running too many times?');
  }
  tick() {
    if (++this.steps > (this.opt.maxSteps ?? 200000))
      throw new PyError('Timeout', 'your program ran for too long. A loop might never end: check that its condition eventually becomes False');
  }

  lookup(id: string, locals?: Map<string, V>): V {
    if (locals?.has(id)) return locals.get(id)!;
    if (this.globals.has(id)) return this.globals.get(id)!;
    if (this.builtins.has(id)) return this.builtins.get(id)!;
    throw new PyError('NameError', `name '${id}' is not defined`);
  }

  binop(op: string, a: V, b: V): V {
    if (isNum(a) && isNum(b)) {
      const fl = a instanceof Float || b instanceof Float;
      const x = nv(a), y = nv(b);
      const n = (r: number) => (fl ? new Float(r) : r);
      switch (op) {
        case '+': return n(x + y);
        case '-': return n(x - y);
        case '*': return n(x * y);
        case '/':
          if (y === 0) throw new PyError('ZeroDivisionError', 'division by zero');
          return new Float(x / y);
        case '//':
          if (y === 0) throw new PyError('ZeroDivisionError', fl ? 'float floor division by zero' : 'integer division or modulo by zero');
          return n(Math.floor(x / y));
        case '%':
          if (y === 0) throw new PyError('ZeroDivisionError', fl ? 'float modulo' : 'integer division or modulo by zero');
          return n(((x % y) + y) % y);
        case '**':
          if (x === 0 && y < 0) throw new PyError('ZeroDivisionError', '0.0 cannot be raised to a negative power');
          return fl || y < 0 ? new Float(x ** y) : x ** y;
      }
    }
    if (op === '+') {
      if (typeof a === 'string' && typeof b === 'string') return a + b;
      if (Array.isArray(a) && Array.isArray(b)) return [...a, ...b];
      if (typeof a === 'string') throw new PyError('TypeError', `can only concatenate str (not "${typeName(b)}") to str`);
      if (Array.isArray(a)) throw new PyError('TypeError', `can only concatenate list (not "${typeName(b)}") to list`);
    }
    if (op === '*') {
      const rep = (s: string | V[], k: V): V => {
        if (typeof k !== 'number' && typeof k !== 'boolean') throw new PyError('TypeError', `can't multiply sequence by non-int of type '${typeName(k)}'`);
        const c = Math.max(0, Number(k));
        if (s.length * c > 20000) throw new PyError('OutputLimit', 'that would be far too long');
        return typeof s === 'string' ? s.repeat(c) : Array.from({ length: c }, () => s).flat();
      };
      if (typeof a === 'string' || Array.isArray(a)) return rep(a, b);
      if (typeof b === 'string' || Array.isArray(b)) return rep(b, a);
    }
    throw new PyError('TypeError', `unsupported operand type(s) for ${op}: '${typeName(a)}' and '${typeName(b)}'`);
  }

  compare(op: string, a: V, b: V): boolean {
    switch (op) {
      case '==': return eq(a, b);
      case '!=': return !eq(a, b);
      case 'is': return a === b || (a === null && b === null);
      case 'is not': return !(a === b);
      case 'in':
      case 'not in': {
        let r: boolean;
        if (typeof b === 'string') {
          if (typeof a !== 'string') throw new PyError('TypeError', `'in <string>' requires string as left operand, not ${typeName(a)}`);
          r = b.includes(a);
        } else r = iterate(b).some((x) => eq(x, a));
        return op === 'in' ? r : !r;
      }
    }
    let c: number;
    if (isNum(a) && isNum(b)) c = nv(a) - nv(b);
    else if (typeof a === 'string' && typeof b === 'string') c = a < b ? -1 : a > b ? 1 : 0;
    else if (Array.isArray(a) && Array.isArray(b)) {
      let i = 0;
      while (i < a.length && i < b.length && eq(a[i], b[i])) i++;
      c = i < a.length && i < b.length ? (this.compare('<', a[i], b[i]) ? -1 : 1) : a.length - b.length;
    } else throw new PyError('TypeError', `'${op}' not supported between instances of '${typeName(a)}' and '${typeName(b)}'`);
    return op === '<' ? c < 0 : op === '>' ? c > 0 : op === '<=' ? c <= 0 : c >= 0;
  }

  index(obj: V, i: V): V {
    if (typeof obj === 'string' || Array.isArray(obj) || obj instanceof Tup || obj instanceof Range) {
      const kind = typeName(obj);
      if (typeof i !== 'number' && typeof i !== 'boolean') throw new PyError('TypeError', `${kind} indices must be integers or slices, not ${typeName(i)}`);
      const len = obj instanceof Range ? obj.len : obj instanceof Tup ? obj.items.length : obj.length;
      let k = Number(i);
      if (k < 0) k += len;
      if (k < 0 || k >= len) throw new PyError('IndexError', `${kind} index out of range`);
      return obj instanceof Range ? obj.at(k) : obj instanceof Tup ? obj.items[k] : obj[k];
    }
    throw new PyError('TypeError', `'${typeName(obj)}' object is not subscriptable`);
  }

  slice(obj: V, lo: V | undefined, hi: V | undefined, st: V | undefined): V {
    const items = typeof obj === 'string' ? [...obj] : Array.isArray(obj) ? obj : obj instanceof Tup ? obj.items : null;
    if (!items) throw new PyError('TypeError', `'${typeName(obj)}' object is not subscriptable`);
    const len = items.length;
    const step = st === undefined || st === null ? 1 : toInt(st, 'slice indices');
    if (step === 0) throw new PyError('ValueError', 'slice step cannot be zero');
    const norm = (v: V | undefined, def: number) => {
      if (v === undefined || v === null) return def;
      let k = toInt(v, 'slice indices');
      if (k < 0) k += len;
      return step > 0 ? Math.min(Math.max(k, 0), len) : Math.min(Math.max(k, -1), len - 1);
    };
    const a = norm(lo, step > 0 ? 0 : len - 1), b = norm(hi, step > 0 ? len : -1);
    const res: V[] = [];
    for (let k = a; step > 0 ? k < b : k > b; k += step) res.push(items[k]);
    return typeof obj === 'string' ? res.join('') : obj instanceof Tup ? new Tup(res) : res;
  }

  method(obj: V, name: string, args: V[]): V {
    const need = (lo: number, hi = lo) => {
      if (args.length < lo || args.length > hi) throw new PyError('TypeError', `${name}() takes ${lo === hi ? lo : `${lo} to ${hi}`} argument${hi === 1 ? '' : 's'} (${args.length} given)`);
    };
    const s = (v: V, what = 'argument') => {
      if (typeof v !== 'string') throw new PyError('TypeError', `${what} must be str, not ${typeName(v)}`);
      return v;
    };
    if (typeof obj === 'string') {
      switch (name) {
        case 'upper': return need(0), obj.toUpperCase();
        case 'lower': return need(0), obj.toLowerCase();
        case 'title': return need(0), obj.toLowerCase().replace(/(^|[^a-z])([a-z])/g, (_, a, b) => a + b.toUpperCase());
        case 'capitalize': return need(0), obj.charAt(0).toUpperCase() + obj.slice(1).toLowerCase();
        case 'strip': return need(0, 1), args[0] ? obj.replace(new RegExp(`^[${esc(s(args[0]))}]+|[${esc(s(args[0]))}]+$`, 'g'), '') : obj.trim();
        case 'lstrip': return need(0), obj.trimStart();
        case 'rstrip': return need(0), obj.trimEnd();
        case 'replace': return need(2), obj.split(s(args[0])).join(s(args[1]));
        case 'split':
          need(0, 1);
          return args.length && args[0] !== null ? obj.split(s(args[0])) : obj.split(/\s+/).filter(Boolean);
        case 'join': {
          need(1);
          const parts = iterate(args[0]);
          parts.forEach((p, i) => {
            if (typeof p !== 'string') throw new PyError('TypeError', `sequence item ${i}: expected str instance, ${typeName(p)} found`);
          });
          return parts.join(obj);
        }
        case 'count': return need(1), obj.split(s(args[0])).length - 1;
        case 'find': return need(1), obj.indexOf(s(args[0]));
        case 'index': {
          need(1);
          const k = obj.indexOf(s(args[0]));
          if (k < 0) throw new PyError('ValueError', 'substring not found');
          return k;
        }
        case 'startswith': return need(1), obj.startsWith(s(args[0]));
        case 'endswith': return need(1), obj.endsWith(s(args[0]));
        case 'isdigit': return need(0), /^\d+$/.test(obj);
        case 'isalpha': return need(0), /^[A-Za-z]+$/.test(obj);
        case 'isupper': return need(0), /[A-Z]/.test(obj) && obj === obj.toUpperCase();
        case 'islower': return need(0), /[a-z]/.test(obj) && obj === obj.toLowerCase();
      }
    }
    if (Array.isArray(obj)) {
      switch (name) {
        case 'append': return need(1), obj.push(args[0]), null;
        case 'pop': {
          need(0, 1);
          if (!obj.length) throw new PyError('IndexError', 'pop from empty list');
          let k = args.length ? toInt(args[0], 'list indices') : obj.length - 1;
          if (k < 0) k += obj.length;
          if (k < 0 || k >= obj.length) throw new PyError('IndexError', 'pop index out of range');
          return obj.splice(k, 1)[0];
        }
        case 'insert': {
          need(2);
          let k = toInt(args[0], 'list indices');
          if (k < 0) k = Math.max(0, k + obj.length);
          obj.splice(Math.min(k, obj.length), 0, args[1]);
          return null;
        }
        case 'remove': {
          need(1);
          const k = obj.findIndex((x) => eq(x, args[0]));
          if (k < 0) throw new PyError('ValueError', 'list.remove(x): x not in list');
          obj.splice(k, 1);
          return null;
        }
        case 'index': {
          need(1);
          const k = obj.findIndex((x) => eq(x, args[0]));
          if (k < 0) throw new PyError('ValueError', `${repr(args[0])} is not in list`);
          return k;
        }
        case 'count': return need(1), obj.filter((x) => eq(x, args[0])).length;
        case 'sort': {
          need(0);
          obj.sort((x, y) => (this.compare('<', x, y) ? -1 : this.compare('<', y, x) ? 1 : 0));
          return null;
        }
        case 'reverse': return need(0), obj.reverse(), null;
        case 'clear': return need(0), (obj.length = 0), null;
        case 'copy': return need(0), [...obj];
        case 'extend': return need(1), obj.push(...iterate(args[0])), null;
      }
    }
    throw new PyError('AttributeError', `'${typeName(obj)}' object has no attribute '${name}'`);
  }

  call(fn: V, args: V[], kw: Record<string, V>): V {
    if (fn instanceof Builtin) return fn.f(args, kw);
    if (fn instanceof PyType) return (this.builtins.get(fn.name) as Builtin | undefined)?.f(args, kw) ?? null;
    if (!(fn instanceof Fn)) throw new PyError('TypeError', `'${typeName(fn)}' object is not callable`);
    const locals = new Map<string, V>();
    const ps = fn.params;
    if (args.length > ps.length)
      throw new PyError('TypeError', `${fn.name}() takes ${ps.length} positional argument${ps.length === 1 ? '' : 's'} but ${args.length} ${args.length === 1 ? 'was' : 'were'} given`);
    ps.forEach((p, i) => {
      if (i < args.length) locals.set(p.name, args[i]);
    });
    for (const [k, v] of Object.entries(kw)) {
      if (!ps.some((p) => p.name === k)) throw new PyError('TypeError', `${fn.name}() got an unexpected keyword argument '${k}'`);
      locals.set(k, v);
    }
    const missing = ps.filter((p) => !locals.has(p.name) && !p.def);
    if (missing.length)
      throw new PyError('TypeError', `${fn.name}() missing ${missing.length} required positional argument${missing.length === 1 ? '' : 's'}: ${missing.map((p) => `'${p.name}'`).join(' and ')}`);
    for (const p of ps) if (!locals.has(p.name)) locals.set(p.name, this.eval(p.def!));
    if (++this.depth > 150) throw new PyError('RecursionError', 'maximum recursion depth exceeded');
    const line = this.line;
    try {
      this.run(fn.body, locals);
      return null;
    } catch (e) {
      if (e instanceof ReturnSig) return e.v;
      throw e;
    } finally {
      this.depth--;
      this.line = line;
    }
  }

  eval(e: Expr, L?: Map<string, V>): V {
    switch (e.k) {
      case 'num': return e.v;
      case 'str': return e.v;
      case 'fstr': return e.parts.map((p) => (typeof p === 'string' ? p : fmtSpec(this.eval(p.e, L), p.spec))).join('');
      case 'name': return this.lookup(e.id, L);
      case 'list': return e.items.map((i) => this.eval(i, L));
      case 'tuple': return new Tup(e.items.map((i) => this.eval(i, L)));
      case 'bin': return this.binop(e.op, this.eval(e.l, L), this.eval(e.r, L));
      case 'unary': {
        const v = this.eval(e.e, L);
        if (!isNum(v)) throw new PyError('TypeError', `bad operand type for unary ${e.op}: '${typeName(v)}'`);
        if (e.op === '+') return v instanceof Float ? v : Number(v);
        return v instanceof Float ? new Float(-v.v) : -Number(v) + 0;
      }
      case 'cmp': {
        let a = this.eval(e.items[0], L);
        for (let i = 0; i < e.ops.length; i++) {
          const b = this.eval(e.items[i + 1], L);
          if (!this.compare(e.ops[i], a, b)) return false;
          a = b;
        }
        return true;
      }
      case 'bool': {
        const a = this.eval(e.l, L);
        return e.op === 'and' ? (truthy(a) ? this.eval(e.r, L) : a) : truthy(a) ? a : this.eval(e.r, L);
      }
      case 'not': return !truthy(this.eval(e.e, L));
      case 'ifexp': return truthy(this.eval(e.test, L)) ? this.eval(e.a, L) : this.eval(e.b, L);
      case 'attr': {
        const o = this.eval(e.obj, L);
        throw new PyError('AttributeError', `'${typeName(o)}' object has no attribute '${e.name}'. (Methods need brackets, like .${e.name}())`);
      }
      case 'index': return this.index(this.eval(e.obj, L), this.eval(e.idx, L));
      case 'slice':
        return this.slice(this.eval(e.obj, L), e.lo && this.eval(e.lo, L), e.hi && this.eval(e.hi, L), e.step && this.eval(e.step, L));
      case 'call': {
        const args = e.args.map((a) => this.eval(a, L));
        const kw: Record<string, V> = {};
        for (const [k, v] of e.kw) kw[k] = this.eval(v, L);
        if (e.fn.k === 'attr') return this.method(this.eval(e.fn.obj, L), e.fn.name, args);
        return this.call(this.eval(e.fn, L), args, kw);
      }
    }
  }

  assign(t: Expr, v: V, L?: Map<string, V>) {
    if (t.k === 'name') return void (L ?? this.globals).set(t.id, v);
    if (t.k === 'index') {
      const obj = this.eval(t.obj, L), i = this.eval(t.idx, L);
      if (!Array.isArray(obj)) throw new PyError('TypeError', `'${typeName(obj)}' object does not support item assignment`);
      if (typeof i !== 'number' && typeof i !== 'boolean') throw new PyError('TypeError', `list indices must be integers or slices, not ${typeName(i)}`);
      let k = Number(i);
      if (k < 0) k += obj.length;
      if (k < 0 || k >= obj.length) throw new PyError('IndexError', 'list assignment index out of range');
      obj[k] = v;
      return;
    }
    if (t.k === 'tuple') {
      const items = iterate(v);
      if (items.length !== t.items.length)
        throw new PyError('ValueError', items.length > t.items.length ? `too many values to unpack (expected ${t.items.length})` : `not enough values to unpack (expected ${t.items.length}, got ${items.length})`);
      t.items.forEach((x, i) => this.assign(x, items[i], L));
    }
  }

  run(body: Stmt[], L?: Map<string, V>) {
    for (const s of body) {
      this.line = s.line;
      this.tick();
      this.opt.onLine?.(s.line, this.globals, L);
      switch (s.k) {
        case 'expr':
          this.eval(s.e, L);
          break;
        case 'assign': {
          const v = this.eval(s.v, L);
          for (const t of s.targets) this.assign(t, v, L);
          break;
        }
        case 'aug': {
          const cur = this.eval(s.target, L);
          this.assign(s.target, this.binop(s.op, cur, this.eval(s.v, L)), L);
          break;
        }
        case 'if': {
          const arm = s.arms.find(([c]) => truthy(this.eval(c, L)));
          if (arm) this.run(arm[1], L);
          else if (s.other) this.run(s.other, L);
          break;
        }
        case 'while':
          while (truthy(this.eval(s.test, L))) {
            this.line = s.line;
            this.tick();
            this.opt.onLine?.(s.line, this.globals, L);
            try {
              this.run(s.body, L);
            } catch (e) {
              if (e instanceof BreakSig) break;
              if (!(e instanceof ContinueSig)) throw e;
            }
          }
          break;
        case 'for': {
          const it = this.eval(s.iter, L);
          const n = it instanceof Range ? it.len : -1;
          const items = it instanceof Range ? null : iterate(it);
          for (let i = 0; it instanceof Range ? i < n : i < items!.length; i++) {
            this.line = s.line;
            this.tick();
            this.opt.onLine?.(s.line, this.globals, L);
            this.assign(s.target, it instanceof Range ? it.at(i) : items![i], L);
            try {
              this.run(s.body, L);
            } catch (e) {
              if (e instanceof BreakSig) break;
              if (!(e instanceof ContinueSig)) throw e;
            }
          }
          break;
        }
        case 'def':
          (L ?? this.globals).set(s.name, new Fn(s.name, s.params, s.body));
          break;
        case 'return':
          if (!L) throw new PyError('SyntaxError', "'return' outside function");
          throw new ReturnSig(s.v ? this.eval(s.v, L) : null);
        case 'break':
          throw new BreakSig();
        case 'continue':
          throw new ContinueSig();
        case 'pass':
          break;
      }
    }
  }
}

const esc = (s: string) => s.replace(/[\\\]^-]/g, '\\$&');

/** Plain-English help for each kind of error. */
export function hintFor(type: string, msg: string): string {
  if (type === 'NameError') {
    const name = /'(.+)'/.exec(msg)?.[1] ?? '';
    if (name === '___') return 'Replace the ___ with your own code.';
    if (/^(Print|Input|Len|Range|Str|Int|If|For|While|Def|True|False|None)$/i.test(name) && name !== name.toLowerCase() && !['True', 'False', 'None'].includes(name))
      return `Python cares about capitals: write ${name.toLowerCase()}, not ${name}.`;
    if (['true', 'false', 'none'].includes(name)) return `Write ${name[0].toUpperCase() + name.slice(1)} with a capital letter.`;
    return `Python doesn’t know “${name}”. Check the spelling (capitals count), make sure you created it on an earlier line, and put quotes around it if it’s meant to be text.`;
  }
  if (type === 'TypeError' && /concatenate str/.test(msg))
    return 'One side is text and the other is a number. If the text came from input(), wrap it in int(…) to make it a number. To stick a number onto text, use str(…) or an f-string.';
  if (type === 'TypeError' && /'(int|float)' and 'str'|'str' and '(int|float)'/.test(msg)) return 'One side is text and the other is a number. input() always gives text: wrap it in int(…) to get a number.';
  if (type === 'TypeError' && /not supported between instances of 'str' and 'int'|'int' and 'str'/.test(msg)) return 'You’re comparing text with a number. If it came from input(), wrap it in int(…).';
  if (type === 'TypeError' && /positional argument|required positional/.test(msg)) return 'The number of values in the brackets doesn’t match the function’s parameters.';
  if (type === 'TypeError' && /not callable/.test(msg)) return 'You put brackets after something that isn’t a function. Did you use a variable name that’s the same as a function, or forget a * for multiply?';
  if (type === 'IndexError') return 'Positions start at 0, so the last item in a list of 3 is at position 2 (or −1).';
  if (type === 'ZeroDivisionError') return 'Dividing by zero isn’t allowed. Check what the bottom number is at this point.';
  if (type === 'ValueError' && /int\(\)/.test(msg)) return 'int() can only turn whole-number text like "42" into a number.';
  if (type === 'IndentationError') return 'Lines inside an if, for, while or def must be indented (4 spaces), and lines in the same block must line up exactly.';
  if (type === 'SyntaxError' && /':'/.test(msg)) return 'Lines that start with if, elif, else, for, while and def end with a colon :';
  if (type === 'SyntaxError' && /quote/.test(msg)) return 'Text needs a quote mark at the start and the end, like "hello".';
  if (type === 'SyntaxError' && /never closed/.test(msg)) return 'Count your brackets: every ( needs a ) and every [ needs a ].';
  if (type === 'SyntaxError') return 'Python couldn’t read this line. Check for missing brackets, quotes, commas or a colon.';
  if (type === 'EOFError') return 'Your program asked for input() more times than the test gives it.';
  if (type === 'AttributeError') return 'That method doesn’t exist for this type of value. Check the spelling.';
  if (type === 'Crash') return 'Watch Pip run to see where it went wrong. Count the squares again, or check which way Pip is facing before it moves.';
  if (type === 'Timeout') return 'In a while loop, make sure something inside the loop changes so the condition becomes False.';
  return '';
}

/** Runs a program and returns what it printed, plus the error if it stopped with one. */
export function runPy(src: string, opt: RunOptions = {}): RunResult {
  const it = new Interp({ prompts: true, ...opt });
  try {
    const prog = parse(src);
    it.run(prog);
    return { out: it.out };
  } catch (e) {
    if (e instanceof PyError) return { out: it.out, error: { type: e.type, msg: e.msg, line: e.line || it.line, hint: hintFor(e.type, e.msg) } };
    if (e instanceof BreakSig || e instanceof ContinueSig) return { out: it.out, error: { type: 'SyntaxError', msg: "'break' or 'continue' outside a loop", line: it.line, hint: '' } };
    if (e instanceof RangeError) return { out: it.out, error: { type: 'RecursionError', msg: 'maximum recursion depth exceeded', line: it.line, hint: '' } };
    throw e;
  }
}

/** Python-style error text, like the last line of a real traceback. */
export const errorText = (e: NonNullable<RunResult['error']>): string => `${e.line ? `Line ${e.line}: ` : ''}${e.type}: ${e.msg}`;
