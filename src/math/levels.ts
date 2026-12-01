/**
 * Easy and hard versions of the basic lessons (medium lives in topics.ts).
 * Hard adds steps or a new idea rather than only bigger numbers. Answers are still whole numbers from −9 to 9.
 */
import { F, NZ, R, gcd, lcm, pick } from './core';
import { EQ, FR, MINUS as M, N, V, coef, dec, fDec, fH, graphSVG, o, paren, signed } from './html';
import { join } from './simultaneous';
import type { Problem, Step } from './topics';

const VARS = ['x', 'a', 'n', 'm', 'y', 'k', 'p', 't', 'b', 'w'] as const;
const W = (l: string, r: string): Step => ({ l, r });
const St = (why: string, l: string, r: string, op?: string): Step => ({ why, l, r, op });
const solveFor = (v: string, q: string, x: number, work: Step[]): Problem => ({
  inst: `Solve for ${V(v)}.`,
  q,
  lhs: `${V(v)}${EQ}`,
  ans: F(x),
  work,
});
/** "Subtract 5 from both sides." and the operation label, for removing the term +b. */
const undo = (b: number) => `${b > 0 ? 'Subtract' : 'Add'} ${Math.abs(b)} ${b > 0 ? 'from' : 'to'} both sides.`;
const undoOp = (b: number) => `${b > 0 ? M : '+'} ${Math.abs(b)}`;

type Level = { easy: () => Problem; hard: () => Problem };

export const LEVELS: Record<string, Level> = {
  mul: {
    easy() {
      const v = pick(VARS), a = R(2, 5), x = R(1, 9);
      return solveFor(v, `${a}${V(v)}${EQ}${a * x}`, x, [
        W(`${a}${V(v)}`, N(a * x)),
        St(`Divide both sides by ${a} so ${V(v)} is by itself.`, V(v), FR(a * x, a), `÷ ${a}`),
        St('Divide.', V(v), N(x)),
      ]);
    },
    hard() {
      for (;;) {
        const v = pick(VARS), q = R(2, 6), p = NZ(-7, 7, [-1, 0, 1]), j = NZ(-4, 4), x = q * j;
        if (gcd(p, q) !== 1 || Math.abs(x) > 9) continue;
        const b = p * j, l = `${fH(F(p, q))}${V(v)}`;
        return solveFor(v, `${l}${EQ}${N(b)}`, x, [
          W(l, N(b)),
          St(`Multiply both sides by ${q} to clear the fraction.`, `${coef(p)}${V(v)}`, N(b * q), `× ${q}`),
          St(`Divide both sides by ${N(p)}.`, V(v), N(x), `÷ ${paren(p)}`),
        ]);
      }
    },
  },

  div: {
    easy() {
      for (;;) {
        const v = pick(VARS), a = R(2, 4), b = R(1, 4);
        if (a * b > 9) continue;
        return solveFor(v, `${FR(V(v), a)}${EQ}${b}`, a * b, [
          W(FR(V(v), a), N(b)),
          St(`Multiply both sides by ${a} to undo the division.`, V(v), `${b}${o('·')}${a}`, `× ${a}`),
          St('Multiply.', V(v), N(a * b)),
        ]);
      }
    },
    hard() {
      const v = pick(VARS);
      if (Math.random() < 0.5)
        for (;;) {
          const a = NZ(-6, 6, [-1, 0, 1]), b = NZ(-9, 9), k = NZ(-15, 15), x = a * b - k;
          if (x === 0 || Math.abs(x) > 9) continue;
          const top = `${V(v)}${signed(k)}`;
          return solveFor(v, `${FR(top, N(a))}${EQ}${N(b)}`, x, [
            W(FR(top, N(a)), N(b)),
            St(`Multiply both sides by ${N(a)} to undo the division. The whole top is over ${N(a)}, so this comes first.`, top, N(a * b), `× ${paren(a)}`),
            St(undo(k), V(v), N(x), undoOp(k)),
          ]);
        }
      for (;;) {
        const a = R(2, 6), j = NZ(-4, 4), x = a * j, k = NZ(-15, 15);
        if (Math.abs(x) > 9) continue;
        const l = `${N(k)}${o(M)}${FR(V(v), a)}`;
        return solveFor(v, `${l}${EQ}${N(k - j)}`, x, [
          W(l, N(k - j)),
          St(undo(k), `${M}${FR(V(v), a)}`, N(-j), undoOp(k)),
          St(`Multiply both sides by ${N(-a)}. The minus sign in front of the fraction goes too.`, V(v), N(x), `× ${paren(-a)}`),
        ]);
      }
    },
  },

  two: {
    easy() {
      const v = pick(VARS), x = R(1, 9), a = R(2, 5), b = R(1, 10), c = a * x + b;
      return solveFor(v, `${a}${V(v)}${signed(b)}${EQ}${c}`, x, [
        W(`${a}${V(v)}${signed(b)}`, N(c)),
        St(undo(b), `${a}${V(v)}`, N(c - b), undoOp(b)),
        St(`Divide both sides by ${a}.`, V(v), N(x), `÷ ${a}`),
      ]);
    },
    hard() {
      for (;;) {
        const v = pick(VARS), x = NZ(-9, 9), a = NZ(-9, 9), c = NZ(-9, 9), b = NZ(-20, 20);
        const A = a - c, d = A * x + b;
        if (Math.abs(A) < 2 || d === 0 || Math.abs(d) > 60) continue;
        const left = join([[a, V(v)], [b, '']]), right = join([[c, V(v)], [d, '']]);
        return solveFor(v, `${left}${EQ}${right}`, x, [
          W(left, right),
          St(
            `Get every ${V(v)} on the left: ${c > 0 ? 'subtract' : 'add'} ${join([[Math.abs(c), V(v)]])} ${c > 0 ? 'from' : 'to'} both sides.`,
            join([[A, V(v)], [b, '']]),
            N(d),
            `${c > 0 ? M : '+'} ${join([[Math.abs(c), V(v)]])}`,
          ),
          St(undo(b), join([[A, V(v)]]), N(d - b), undoOp(b)),
          St(`Divide both sides by ${N(A)}.`, V(v), N(x), `÷ ${paren(A)}`),
        ]);
      }
    },
  },

  dist: {
    easy() {
      const v = pick(VARS), a = R(2, 5), b = R(1, 6), x = R(1, 9), c = a * (x + b);
      return solveFor(v, `${a}(${V(v)}${signed(b)})${EQ}${c}`, x, [
        W(`${a}(${V(v)}${signed(b)})`, N(c)),
        St(`Distribute: multiply ${a} by ${V(v)} and by ${b}.`, `${a}${V(v)}${signed(a * b)}`, N(c)),
        St(undo(a * b), `${a}${V(v)}`, N(c - a * b), undoOp(a * b)),
        St(`Divide both sides by ${a}.`, V(v), N(x), `÷ ${a}`),
      ]);
    },
    hard() {
      for (;;) {
        const v = pick(VARS), x = NZ(-9, 9);
        const a = NZ(-6, 6, [-1, 0, 1]), p = NZ(-4, 4), b = NZ(-9, 9);
        const c = NZ(-6, 6, [-1, 0, 1]), e = NZ(-9, 9);
        const f = a * (p * x + b) - c * (x + e), A = a * p - c, k = c * e + f;
        if (f === 0 || Math.abs(f) > 40 || Math.abs(A) < 2 || Math.abs(k) > 99) continue;
        const left = `${N(a)}(${join([[p, V(v)], [b, '']])})`;
        const right = join([[c, `(${V(v)}${signed(e)})`], [f, '']]);
        return solveFor(v, `${left}${EQ}${right}`, x, [
          W(left, right),
          St('Expand the brackets on both sides. Watch the signs.', join([[a * p, V(v)], [a * b, '']]), join([[c, V(v)], [c * e, ''], [f, '']])),
          St('Collect the numbers on the right.', join([[a * p, V(v)], [a * b, '']]), join([[c, V(v)], [k, '']])),
          St(
            `Get every ${V(v)} on the left: ${c > 0 ? 'subtract' : 'add'} ${join([[Math.abs(c), V(v)]])} ${c > 0 ? 'from' : 'to'} both sides.`,
            join([[A, V(v)], [a * b, '']]),
            N(k),
            `${c > 0 ? M : '+'} ${join([[Math.abs(c), V(v)]])}`,
          ),
          St(undo(a * b), join([[A, V(v)]]), N(k - a * b), undoOp(a * b)),
          St(`Divide both sides by ${N(A)}.`, V(v), N(x), `÷ ${paren(A)}`),
        ]);
      }
    },
  },

  int: {
    easy() {
      for (;;) {
        const a = NZ(-9, 9), b = NZ(-9, 9), op = pick(['+', M]), s = op === M ? -b : b, ans = a + s;
        if (ans === 0 || Math.abs(ans) > 9) continue;
        const q = `${N(a)}${o(op)}${paren(b)}`;
        const work = [W(q, '')];
        if (op === M) work.push(St('Subtracting a number is the same as adding its opposite.', '', `${N(a)}${o('+')}${paren(s)}`));
        work.push(St('Add.', '', N(ans)));
        return { inst: 'Evaluate.', q, lhs: '', ans: F(ans), work };
      }
    },
    hard() {
      for (;;) {
        const a = NZ(-20, 20), b = NZ(-5, 5, [-1, 0, 1]), c = NZ(-9, 9), d = NZ(-9, 9), e = NZ(-15, 15);
        const op1 = pick(['+', M]), op2 = pick(['+', M]), op3 = pick(['+', M]);
        const sg = (op: string, n: number) => (op === M ? -n : n);
        const inner = c + sg(op2, d), prod = b * inner, mid = a + sg(op1, prod), ans = mid + sg(op3, e);
        if (inner === 0 || Math.abs(inner) > 9 || ans === 0 || Math.abs(ans) > 9) continue;
        const tail = `${o(op3)}${paren(e)}`;
        const q = `${N(a)}${o(op1)}${paren(b)}${o('×')}(${N(c)}${o(op2)}${paren(d)})${tail}`;
        return {
          inst: 'Evaluate. Remember the order of operations.',
          q,
          lhs: '',
          ans: F(ans),
          work: [
            W(q, ''),
            St('Brackets first.', '', `${N(a)}${o(op1)}${paren(b)}${o('×')}${paren(inner)}${tail}`),
            St('Multiply before you add or subtract.', '', `${N(a)}${o(op1)}${paren(prod)}${tail}`),
            St('Work from left to right.', '', `${N(mid)}${tail}`),
            St('Finish the last operation.', '', N(ans)),
          ],
        };
      }
    },
  },

  frac: {
    easy() {
      for (;;) {
        const d = pick([2, 3, 4, 5, 6, 8]), p = R(1, 2 * d), r = R(1, 2 * d);
        if ((p + r) % d || gcd(p, d) !== 1 || gcd(r, d) !== 1) continue;
        const q = `${FR(p, d)}${o('+')}${FR(r, d)}`;
        return {
          inst: 'Evaluate. The answer is a whole number.',
          q,
          lhs: '',
          ans: F(p + r, d),
          work: [
            W(q, ''),
            St(`The denominators match, so add the numerators. The denominator stays ${d}.`, '', FR(p + r, d)),
            St(`Divide: ${p + r} ÷ ${d} = ${(p + r) / d}.`, '', N((p + r) / d)),
          ],
        };
      }
    },
    hard() {
      const D = [2, 3, 4, 6, 8, 12];
      for (;;) {
        const ds = [pick(D), pick(D), pick(D)];
        if (new Set(ds).size < 2) continue;
        const ns = ds.map((d) => R(1, 2 * d));
        if (ns.some((n, i) => gcd(n, ds[i]) !== 1)) continue;
        const ops = [pick(['+', M]), pick(['+', M])];
        const L = ds.reduce(lcm);
        const tops = ns.map((n, i) => (n * L) / ds[i]);
        const num = tops[0] + (ops[0] === M ? -tops[1] : tops[1]) + (ops[1] === M ? -tops[2] : tops[2]);
        if (num === 0 || num % L || Math.abs(num / L) > 9) continue;
        const chain = (ts: (string | number)[]) => `${ts[0]}${o(ops[0])}${ts[1]}${o(ops[1])}${ts[2]}`;
        const q = chain(ns.map((n, i) => FR(n, ds[i])));
        return {
          inst: 'Evaluate. The answer is a whole number.',
          q,
          lhs: '',
          ans: F(num, L),
          work: [
            W(q, ''),
            St(`Rewrite all three over ${L}, the least common multiple of ${ds.join(', ')}.`, '', chain(tops.map((t) => FR(t, L)))),
            St(`Combine the numerators. The denominator stays ${L}.`, '', FR(chain(tops), L)),
            St('Work out the top.', '', `${num < 0 ? M : ''}${FR(Math.abs(num), L)}`),
            St(`Divide: ${Math.abs(num)} ÷ ${L} = ${Math.abs(num / L)}.`, '', N(num / L)),
          ],
        };
      }
    },
  },

  pct: {
    easy() {
      for (;;) {
        const p = pick([10, 20, 25, 50]), k = R(1, 9), n = (k * 100) / p;
        if (n > 90) continue;
        const q = `${p}%<span class="mt">of</span>${n}`, part = 100 / p;
        return {
          inst: 'Find the value.',
          q,
          lhs: '',
          ans: F(k),
          fmt: 'dec',
          work: [
            W(q, ''),
            St(`${p}% is one part out of ${part}, so divide by ${part}.`, '', `${n}${o('÷')}${part}`),
            St('Divide.', '', fDec(F(k))),
          ],
        };
      }
    },
    hard() {
      if (Math.random() < 0.6)
        for (;;) {
          const p = pick([10, 20, 25, 40, 50, 60, 75]), q = pick([10, 20, 25, 40, 50, 60, 75]), n = R(2, 60) * 10;
          const mid = (n * q) / 100, k = (mid * p) / 100;
          if (!Number.isInteger(mid) || !Number.isInteger(k) || k < 1 || k > 9) continue;
          const qh = `${p}%<span class="mt">of</span>${q}%<span class="mt">of</span>${n}`;
          return {
            inst: 'Find the value.',
            q: qh,
            lhs: '',
            ans: F(k),
            fmt: 'dec',
            work: [
              W(qh, ''),
              St(`Start at the end: ${q}% of ${n} is ${dec(q / 100)} × ${n}.`, '', `${p}%<span class="mt">of</span>${mid}`),
              St(`Now ${p}% of ${mid}.`, '', `${dec(p / 100)}${o('×')}${mid}`),
              St('Multiply.', '', fDec(F(k))),
            ],
          };
        }
      for (;;) {
        const x = R(2, 9), p = pick([10, 20, 25, 40, 50, 60, 75, 150]), up = Math.random() < 0.5;
        if (!up && p >= 100) continue;
        const left = up ? 100 + p : 100 - p, v = (x * left) / 100;
        if (!Number.isInteger(v)) continue;
        return {
          inst: 'Find the original number.',
          q: `<div class="mq">A number is <b>${up ? 'increased' : 'decreased'} by ${p}%</b>. The result is <b>${v}</b>.<br>What was the number?</div>`,
          sample: `${up ? '+' : M}${p}%<span class="mt">gives</span>${v}`,
          lhs: '',
          ans: F(x),
          fmt: 'dec',
          work: [
            W(`${left}%<span class="mt">of the number</span>`, N(v)),
            St(
              `${up ? `An increase of ${p}% leaves 100% + ${p}%` : `A decrease of ${p}% leaves 100% ${M} ${p}%`} = ${left}% of the original, and ${left}% = ${dec(left / 100)}.`,
              `${dec(left / 100)}${o('×')}<span class="mt">number</span>`,
              N(v),
            ),
            St(`Divide by ${dec(left / 100)} to get back to the original. Don’t take ${p}% of ${v}: the percent was of the original.`, '<span class="mt">number</span>', fDec(F(x))),
          ],
        };
      }
    },
  },

  slope: {
    easy() {
      for (;;) {
        const x1 = R(-4, 3), dx = R(1, 2), y1 = R(-5, 2), m = R(1, 4), dy = m * dx;
        if (y1 + dy > 5) continue;
        return slopeProblem(x1, y1, dx, dy, false);
      }
    },
    hard() {
      for (;;) {
        const k = R(1, 4), s = pick([1, -1]), j = k <= 2 ? R(1, 2) : 1;
        const x1 = R(-5, 4), y1 = R(-4, 4), dx = k * j, dy = s * j;
        if (x1 + dx > 5 || Math.abs(y1 + dy) > 5) continue;
        return slopeProblem(x1, y1, dx, dy, true);
      }
    },
  },
};

function slopeProblem(x1: number, y1: number, dx: number, dy: number, perp: boolean): Problem {
  const x2 = x1 + dx, y2 = y1 + dy, m = V('m'), slope = F(dy, dx), ans = perp ? F(-dx, dy) : slope;
  const work = [
    W(m, FR(`${V('y')}<sub>2</sub>${o(M)}${V('y')}<sub>1</sub>`, `${V('x')}<sub>2</sub>${o(M)}${V('x')}<sub>1</sub>`)),
    St(
      `Use the two marked points (${N(x1)}, ${N(y1)}) and (${N(x2)}, ${N(y2)}). Slope is the change in ${V('y')} over the change in ${V('x')}.`,
      m,
      FR(`${N(y2)}${o(M)}${paren(y1)}`, `${N(x2)}${o(M)}${paren(x1)}`),
    ),
    St('Simplify.', m, fH(slope)),
  ];
  if (perp) work.push(St('Perpendicular slopes multiply to −1: flip the fraction and change its sign.', `${m}<sub>⊥</sub>`, fH(ans)));
  return {
    inst: perp ? 'Find the slope of a line <b>perpendicular</b> to this one.' : 'Find the slope of the line.',
    q: graphSVG(x1, y1, x2, y2),
    sample: graphSVG(x1, y1, x2, y2, true),
    lhs: perp ? `${m}<sub>⊥</sub>${EQ}` : `${m}${EQ}`,
    ans,
    work,
  };
}
