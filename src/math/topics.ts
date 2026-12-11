/**
 * Lessons and their procedural question generators.
 * Every generator picks numbers so the answer is a whole number from −9 to 9.
 */
import { F, NZ, R, gcd, lcm, pick, type Diff, type Frac } from './core';
import { LEVELS } from './levels';
import { VOCAB_TOPICS } from './vocab';
import { WORD_TOPICS } from './words';
import { JP_TOPICS } from '../japanese/jp';
import type { JpSpec } from '../japanese/kana';
import type { AlgTarget } from './algcheck';
import { EQ, FR, MINUS as M, N, V, coef, dec, fDec, fH, graphSVG, o, paren, signed } from './html';
import { SIM_TOPICS, pairHTML } from './simultaneous';
import { MUSIC_TOPICS } from '../music/film';
import { PY_TOPICS } from '../code/lessons';
import type { CodeSpec } from '../code/check';

/** One equation line in the working: left side, right side, and an optional label such as "(3) {(1) × 5}". */
export interface Row {
  l: string;
  r: string;
  tag?: string;
}

/** One step of working. The first step is the starting point; later steps explain the move in `why`. */
export interface Step {
  l: string;
  r: string;
  why?: string;
  /** Operation applied to both sides, shown under each side. */
  op?: string;
  /** Several equation lines instead of the single l = r line. */
  rows?: Row[];
  /** A centred line of text or maths, such as a check or the solution pair. */
  full?: string;
}

export interface Problem {
  /** Instruction above the question (HTML). */
  inst: string;
  /** The question itself (HTML or SVG). */
  q: string;
  /** Smaller picture for the lesson card, when `q` is too big. */
  sample?: string;
  /** Label before the answer box, such as "x =". Empty for "evaluate" questions. */
  lhs: string;
  ans: Frac;
  /** Show the answer as a decimal instead of a fraction. */
  fmt?: 'dec';
  /** How the answer is entered: one number (default), an (x, y) pair, or picking one option. */
  kind?: 'num' | 'pair' | 'choice' | 'text' | 'alg' | 'jp' | 'code';
  /** Coding answers: write/fix a program, or type what a program prints (see code/check.ts). */
  code?: CodeSpec;
  /** Typed Japanese answers: exact answers or key points (see japanese/kana.ts). */
  jp?: JpSpec;
  /** Typed algebra answers: what the expression or equation must be equivalent to. */
  alg?: AlgTarget;
  /** Written answers: the key points it must mention (any one word in each list counts) and a model answer. */
  points?: { label: string; any: string[] }[];
  model?: string;
  /** Written answers: fewest and most words allowed (4 to any number if not given). */
  words?: [number, number];
  /** Answer for kind 'pair'. */
  pair?: [Frac, Frac];
  /** Options and the correct index for kind 'choice'. */
  choices?: string[];
  correct?: number;
  /**
   * A table-of-values step before the answer: the question holds `input.tc` cells
   * (data-l = table, data-j = column) to fill with `ys`. Once they're right, `inst2` replaces `inst`.
   */
  table?: { xs: number[]; ys: number[][] };
  inst2?: string;
  /** Called once when the student misses this question (so it can come back soon). */
  onMiss?: () => void;
  work: Step[];
}

export interface Topic {
  id: string;
  group: string;
  name: string;
  /** Symbol shown after the name, such as × or ÷. */
  op: string;
  /** Fixed picture for the lesson card (used when making a question would use one up). */
  sample?: string;
  /** Teaching notes shown above the examples (and first, the first time the lesson opens). */
  intro?: string;
  /** A new question at this difficulty (medium if not given). */
  gen(d?: Diff): Problem;
}

const VARS = ['x', 'a', 'n', 'm', 'y', 'k', 'p', 't', 'b', 'w'] as const;
const W = (l: string, r: string): Step => ({ l, r });
const St = (why: string, l: string, r: string, op?: string): Step => ({ why, l, r, op });

export const GOAL = 5;

/** The basic lessons at medium difficulty; easy and hard are in levels.ts. */
const BASIC: Topic[] = [
  {
    id: 'mul',
    group: 'Equations',
    name: 'One-step equations',
    op: '×',
    gen() {
      const v = pick(VARS), a = NZ(-12, 12, [0, 1, -1]), x = NZ(-9, 9), b = a * x, ans = F(b, a);
      const work = [
        W(`${coef(a)}${V(v)}`, N(b)),
        St(`Divide both sides by ${N(a)} so ${V(v)} is by itself.`, V(v), FR(N(b), N(a)), `÷ ${paren(a)}`),
        St(`Divide.`, V(v), fH(ans)),
      ];
      return { inst: `Solve for ${V(v)}.`, q: `${coef(a)}${V(v)}${EQ}${N(b)}`, lhs: `${V(v)}${EQ}`, ans, work };
    },
  },
  {
    id: 'div',
    group: 'Equations',
    name: 'One-step equations',
    op: '÷',
    gen() {
      const v = pick(VARS);
      let a: number, b: number;
      do {
        a = NZ(-5, 5, [0, 1, -1]);
        b = NZ(-5, 5);
      } while (Math.abs(a * b) > 9);
      return {
        inst: `Solve for ${V(v)}.`,
        q: `${FR(V(v), N(a))}${EQ}${N(b)}`,
        lhs: `${V(v)}${EQ}`,
        ans: F(a * b),
        work: [
          W(FR(V(v), N(a)), N(b)),
          St(`Multiply both sides by ${N(a)} to undo the division.`, V(v), `${paren(b)}${o('·')}${paren(a)}`, `× ${paren(a)}`),
          St(
            `Multiply. ${a < 0 !== b < 0 ? 'The signs are different, so the result is negative.' : 'The signs match, so the result is positive.'}`,
            V(v),
            N(a * b),
          ),
        ],
      };
    },
  },
  {
    id: 'two',
    group: 'Equations',
    name: 'Two-step equations',
    op: '',
    gen() {
      const v = pick(VARS), x = NZ(-9, 9), a = NZ(-9, 9, [0, 1, -1]), b = NZ(-20, 20), c = a * x + b;
      return {
        inst: `Solve for ${V(v)}.`,
        q: `${coef(a)}${V(v)}${signed(b)}${EQ}${N(c)}`,
        lhs: `${V(v)}${EQ}`,
        ans: F(x),
        work: [
          W(`${coef(a)}${V(v)}${signed(b)}`, N(c)),
          St(
            `${b > 0 ? 'Subtract' : 'Add'} ${Math.abs(b)} ${b > 0 ? 'from' : 'to'} both sides to undo the ${b > 0 ? '+' : M}${Math.abs(b)}.`,
            `${coef(a)}${V(v)}`,
            N(c - b),
            `${b > 0 ? M : '+'} ${Math.abs(b)}`,
          ),
          St(`Divide both sides by ${N(a)}.`, V(v), N(x), `÷ ${paren(a)}`),
        ],
      };
    },
  },
  {
    id: 'dist',
    group: 'Equations',
    name: 'Distributive property',
    op: '',
    gen() {
      const v = pick(VARS), a = NZ(-8, 8, [0, 1, -1]), b = NZ(-9, 9), x = NZ(-9, 9), c = a * (x + b), ab = a * b;
      return {
        inst: `Solve for ${V(v)}.`,
        q: `${N(a)}(${V(v)}${signed(b)})${EQ}${N(c)}`,
        lhs: `${V(v)}${EQ}`,
        ans: F(x),
        work: [
          W(`${N(a)}(${V(v)}${signed(b)})`, N(c)),
          St(`Distribute: multiply ${N(a)} by ${V(v)} and by ${N(b)}.`, `${coef(a)}${V(v)}${signed(ab)}`, N(c)),
          St(`${ab > 0 ? 'Subtract' : 'Add'} ${Math.abs(ab)} ${ab > 0 ? 'from' : 'to'} both sides.`, `${coef(a)}${V(v)}`, N(c - ab), `${ab > 0 ? M : '+'} ${Math.abs(ab)}`),
          St(`Divide both sides by ${N(a)}.`, V(v), N(x), `÷ ${paren(a)}`),
        ],
      };
    },
  },
  {
    id: 'int',
    group: 'Number sense',
    name: 'Integer operations',
    op: '',
    gen() {
      let t: number[], ops: string[], s1: number, s2: number;
      do {
        t = [NZ(-15, 15), NZ(-15, 15), NZ(-12, 12)];
        ops = [pick(['+', M]), pick(['+', M])];
        s1 = ops[0] === M ? -t[1] : t[1];
        s2 = ops[1] === M ? -t[2] : t[2];
      } while (t[0] + s1 + s2 === 0 || Math.abs(t[0] + s1 + s2) > 9);
      const mid = t[0] + s1, ans = mid + s2;
      const q = `${N(t[0])}${o(ops[0])}${paren(t[1])}${o(ops[1])}${paren(t[2])}`;
      const work = [W(q, '')];
      if (ops.includes(M)) work.push(St(`Subtracting a number is the same as adding its opposite.`, '', `${N(t[0])}${o('+')}${paren(s1)}${o('+')}${paren(s2)}`));
      work.push(St(`Add the first two: ${N(t[0])} + ${paren(s1)} = ${N(mid)}.`, '', `${N(mid)}${o('+')}${paren(s2)}`));
      work.push(St(`Add the last number.`, '', N(ans)));
      return { inst: `Evaluate.`, q, lhs: '', ans: F(ans), work };
    },
  },
  {
    id: 'frac',
    group: 'Number sense',
    name: 'Adding fractions',
    op: '',
    gen() {
      const D = [2, 3, 4, 5, 6, 8, 10, 12];
      let qd: number, sd: number, p: number, r: number, op: string, L: number, P: number, Q: number, num: number;
      do {
        qd = pick(D);
        sd = pick(D);
        p = R(1, 2 * qd);
        r = R(1, 2 * sd);
        op = pick(['+', '+', M]);
        L = lcm(qd, sd);
        P = (p * L) / qd;
        Q = (r * L) / sd;
        num = op === '+' ? P + Q : P - Q;
      } while (num === 0 || num % L !== 0 || Math.abs(num / L) > 9 || gcd(p, qd) !== 1 || gcd(r, sd) !== 1);
      const ans = F(num, L), q = `${FR(p, qd)}${o(op)}${FR(r, sd)}`;
      const work = [W(q, '')];
      if (qd !== sd) work.push(St(`Rewrite both fractions over ${L}, the least common multiple of ${qd} and ${sd}.`, '', `${FR(P, L)}${o(op)}${FR(Q, L)}`));
      work.push(St(`${op === '+' ? 'Add' : 'Subtract'} the numerators. The denominator stays ${L}.`, '', FR(`${P}${o(op)}${Q}`, L)));
      work.push(St(`Work out the top.`, '', `${num < 0 ? M : ''}${FR(Math.abs(num), L)}`));
      work.push(St(`Divide: ${Math.abs(num)} ÷ ${L} = ${Math.abs(num / L)}.`, '', fH(ans)));
      return { inst: `Evaluate. The answer is a whole number.`, q, lhs: '', ans, work };
    },
  },
  {
    id: 'pct',
    group: 'Number sense',
    name: 'Percent of a number',
    op: '%',
    gen() {
      let p: number, k: number, n: number;
      do {
        p = pick([5, 10, 20, 25, 30, 40, 50, 60, 75, 150]);
        k = R(1, 9);
        n = (k * 100) / p;
      } while (!Number.isInteger(n) || n < 4);
      const ans = F(k), q = `${p}%<span class="mt">of</span>${n}`;
      return {
        inst: `Find the value.`,
        q,
        lhs: '',
        ans,
        fmt: 'dec',
        work: [
          W(q, ''),
          St(`Percent means “out of 100”, so ${p}% = ${dec(p / 100)}. “Of” means multiply.`, '', `${dec(p / 100)}${o('×')}${n}`),
          St(`Multiply.`, '', fDec(ans)),
        ],
      };
    },
  },
  {
    id: 'slope',
    group: 'Graphing',
    name: 'Slope from a graph',
    op: '',
    gen() {
      let x1: number, y1: number, dx: number, dy: number;
      do {
        x1 = R(-5, 4);
        dx = R(1, 3);
        y1 = R(-5, 5);
        dy = NZ(-4, 4) * dx;
      } while (x1 + dx > 5 || y1 + dy > 5 || y1 + dy < -5);
      const x2 = x1 + dx, y2 = y1 + dy, ans = F(dy, dx), m = V('m');
      const work = [
        W(m, FR(`${V('y')}<sub>2</sub>${o(M)}${V('y')}<sub>1</sub>`, `${V('x')}<sub>2</sub>${o(M)}${V('x')}<sub>1</sub>`)),
        St(
          `Use the two marked points (${N(x1)}, ${N(y1)}) and (${N(x2)}, ${N(y2)}). Slope is the change in ${V('y')} over the change in ${V('x')}.`,
          m,
          FR(`${N(y2)}${o(M)}${paren(y1)}`, `${N(x2)}${o(M)}${paren(x1)}`),
        ),
        St(`Rise over run: the line goes ${dy > 0 ? 'up' : 'down'} ${Math.abs(dy)} while it moves right ${dx}.`, m, FR(N(dy), dx)),
        St(`Simplify.`, m, fH(ans)),
      ];
      return {
        inst: `Find the slope of the line.`,
        q: graphSVG(x1, y1, x2, y2),
        sample: graphSVG(x1, y1, x2, y2, true),
        lhs: `${m}${EQ}`,
        ans,
        work,
      };
    },
  },
];

export const TOPICS: Topic[] = [
  ...PY_TOPICS,
  ...MUSIC_TOPICS,
  ...JP_TOPICS,
  ...WORD_TOPICS,
  ...VOCAB_TOPICS,
  ...SIM_TOPICS,
  ...BASIC.map((t): Topic => ({ ...t, gen: (d: Diff = 'medium') => (d === 'medium' ? t.gen() : LEVELS[t.id][d]()) })),
];

export const ansHTML = (pr: Problem): string =>
  (pr.kind === 'text' || pr.kind === 'alg' || pr.kind === 'jp' || pr.kind === 'code') && pr.model
    ? pr.model
    : pr.kind === 'pair' && pr.pair
    ? pairHTML(pr.pair)
    : pr.kind === 'choice' && pr.choices
      ? pr.choices[pr.correct ?? 0]
      : pr.fmt === 'dec'
        ? fDec(pr.ans)
        : fH(pr.ans);
export const topicName = (t: Topic): string => t.name + (t.op ? ` (${t.op})` : '');
export const findTopic = (id: string): Topic | undefined => TOPICS.find((t) => t.id === id);

/**
 * XP for a first-try answer in each lesson: harder question types are worth more.
 * Quick multiple choice is cheapest; multi-step working and the graphing lesson
 * (fill tables, plot, read the crossing) are worth the most. Unlisted lessons get 8.
 */
export const XP_BASE: Record<string, number> = {
  'mus-vocab': 5,
  'mus-mood': 5,
  'mus-func': 6,
  'mus-hist': 6,
  'mus-write': 7,
  'mus-mix': 6,
  'mus-recall': 12,
  'mus-essay': 15,
  mul: 6,
  div: 6,
  int: 7,
  frac: 9,
  pct: 9,
  two: 10,
  dist: 11,
  slope: 12,
  'py-print': 6,
  'py-vars': 7,
  'py-input': 8,
  'py-if': 9,
  'py-loops': 10,
  'py-lists': 10,
  'py-func': 12,
  'py-debug': 10,
  'jp-blog': 15,
  'jp-speak': 14,
  'jp-pattern': 7,
  'jp-forms': 7,
  'jp-vocab': 5,
  'jp-kanji': 5,
  'jp-price': 7,
  'wp-like': 7,
  'wp-form': 10,
  'wp-solve': 18,
  'sim-vocab': 5,
  'sim-write': 15,
  'sim-mult': 8,
  'sim-explain': 9,
  'sim-sub': 18,
  'sim-elim': 20,
  'sim-graph': 25,
};
/** Harder difficulties multiply the lesson's base XP. */
export const XP_MULT: Record<Diff, number> = { easy: 0.6, medium: 1, hard: 2 };
export const xpBase = (id: string, d: Diff = 'medium'): number => Math.max(1, Math.round((XP_BASE[id] ?? 8) * XP_MULT[d]));

/** XP for a correct answer: the lesson's base, a streak bonus on first tries, half on a second try. */
export function xpFor(id: string, firstTry: boolean, streak: number, d: Diff = 'medium'): number {
  const b = xpBase(id, d);
  return firstTry ? b + Math.min(streak - 1, 5) * Math.ceil(b / 5) : Math.ceil(b / 2);
}

/** Bonus for mastering a lesson: tops your total up to the next multiple of 50, a good place to stop. */
export const masteryBonus = (xp: number): number => 50 - (xp % 50);

/**
 * Effort bonus: time spent actively working on a question (typing, notes, trying answers)
 * earns extra XP. The first 20 seconds are free; after that +1 XP per 15 active seconds,
 * capped at the lesson's base XP so the most it can do is double a question's value.
 */
export const effortBonus = (id: string, activeSec: number, d: Diff = 'medium'): number =>
  Math.min(xpBase(id, d), Math.floor(Math.max(0, activeSec - 20) / 15));
