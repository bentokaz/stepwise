/**
 * Word problems test prep (Unit 1: worded questions with linear equations), following the class notes:
 * sketch, "let x be …", write the equation, solve, check, then answer the question in words.
 * Three lessons: combining like terms, turning words into an equation (typed), and solving word problems.
 */
import { F, NZ, R, gcd, lcm, pick, type Diff } from './core';
import { EQ, FR, MINUS as M, N, V, dec, o } from './html';
import { join } from './simultaneous';
import type { Problem, Step, Topic } from './topics';
import { dealt } from '../music/film';

const NAMES = ['Mia', 'Leo', 'Ava', 'Kai', 'Noah', 'Emma', 'Yuki', 'Sam', 'Zara', 'Omar', 'Lily', 'Ben', 'Hana', 'Ravi'];

const GROUP = 'Word problems test prep';
const x = V('x');
const W = (l: string, r: string): Step => ({ l, r });
const St = (why: string, l: string, r: string, op?: string): Step => ({ why, l, r, op });
const Full = (why: string, full: string): Step => ({ l: '', r: '', why, full });
const mq = (s: string) => `<div class="mq">${s}</div>`;
const lin = (a: number, b: number, v = x) => join([[a, v], [b, '']]);

/* ---------------- combining like terms ---------------- */

const LETTERS = ['x', 'n', 'k', 'r', 'p', 'm', 'a', 'b', 'v', 't'];

function likeTerms(d: Diff): Problem {
  const L = pick(LETTERS), v = V(L);
  for (;;) {
    let q = '', work: Step[];
    let p: number, c: number;
    if (d === 'easy') {
      const a = NZ(-12, 12), b = NZ(-12, 12), k = Math.random() < 0.5 ? 0 : NZ(-12, 12);
      [p, c] = [a + b, k];
      q = join([[a, v], [k, ''], [b, v]]);
      work = [W(q, ''), St(`Put the ${v} terms together: ${join([[a, v], [b, v]])}.`, '', lin(p, c, v))];
    } else if (d === 'medium') {
      const a = NZ(-12, 12), b = NZ(-12, 12), k1 = NZ(-12, 12), k2 = NZ(-12, 12);
      [p, c] = [a + b, k1 + k2];
      q = join([[a, v], [k1, ''], [b, v], [k2, '']]);
      work = [
        W(q, ''),
        St(`Group the like terms: the ${v} terms together, the numbers together. Each term keeps the sign in front of it.`, '', join([[a, v], [b, v], [k1, ''], [k2, '']])),
        St('Combine each group.', '', lin(p, c, v)),
      ];
    } else {
      const a = NZ(-9, 9, [0]), b = NZ(-9, 9), k1 = NZ(-9, 9), dd = NZ(-9, 9, [0]), e = NZ(-9, 9), k2 = NZ(-9, 9);
      [p, c] = [a * b + dd * e, a * k1 + dd * k2];
      const br1 = `${a === 1 ? '' : a === -1 ? M : N(a)}(${lin(b, k1, v)})`;
      q = br1 + (dd < 0 ? o(M) : o('+')) + `${Math.abs(dd) === 1 ? '' : Math.abs(dd)}(${lin(e, k2, v)})`;
      work = [
        W(q, ''),
        St(`Expand both brackets. Multiply every term inside by the number in front, sign included.`, '', join([[a * b, v], [a * k1, ''], [dd * e, v], [dd * k2, '']])),
        St(`Group the like terms.`, '', join([[a * b, v], [dd * e, v], [a * k1, ''], [dd * k2, '']])),
        St('Combine each group.', '', lin(p, c, v)),
      ];
    }
    if (p === 0) continue;
    const model = lin(p, c, v);
    return {
      inst: 'Simplify by combining like terms. Type your answer, like 3x − 5.',
      q,
      lhs: '',
      ans: F(0),
      kind: 'alg',
      alg: { target: `${p}*x+(${c})`, letter: L, eq: false, needs: [] },
      model,
      work,
    };
  }
}

/* ---------------- words → equation ---------------- */

interface Form {
  text: string;
  /** Left and right sides in x, for checking. */
  l: string;
  r: string;
  model: string;
  /** Numbers that must appear in a typed answer (so "x = 4" doesn't count as the equation). */
  needs: number[];
  wrong: string[];
  why: string;
}

const FORMS: { level: Diff; make: () => Form }[] = [
  {
    level: 'easy',
    make: () => {
      const a = R(2, 15), b = R(a + 1, 40);
      return { text: `${a} added to a number is ${b}.`, l: `x+${a}`, r: `${b}`, model: `${x}${o('+')}${a}${EQ}${b}`, needs: [a, b], wrong: [`${a}${x}${EQ}${b}`, `${x}${EQ}${a}${o('+')}${b}`, `${x}${o(M)}${a}${EQ}${b}`], why: '“Added to a number” means + the number.' };
    },
  },
  {
    level: 'easy',
    make: () => {
      const a = R(2, 15), b = R(2, 40);
      return { text: `${a} subtracted from a number is equal to ${b}.`, l: `x-${a}`, r: `${b}`, model: `${x}${o(M)}${a}${EQ}${b}`, needs: [a, b], wrong: [`${a}${o(M)}${x}${EQ}${b}`, `${x}${o('+')}${a}${EQ}${b}`, `${a}${x}${EQ}${b}`], why: '“Subtracted from a number” means the number comes first: x − a. The order matters.' };
    },
  },
  {
    level: 'easy',
    make: () => {
      const a = R(2, 9), b = R(1, 12), c = R(1, 50);
      return { text: `${a} times a number, decreased by ${b}, is ${c}.`, l: `${a}x-${b}`, r: `${c}`, model: `${a}${x}${o(M)}${b}${EQ}${c}`, needs: [a, b, c], wrong: [`${a}(${x}${o(M)}${b})${EQ}${c}`, `${b}${o(M)}${a}${x}${EQ}${c}`, `${a}${x}${o('+')}${b}${EQ}${c}`], why: 'Multiply first, then decrease: ax − b.' };
    },
  },
  {
    level: 'easy',
    make: () => {
      const k = pick([2, 3, 4, 5]), b = R(2, 30), name = { 2: 'half', 3: 'a third', 4: 'a quarter', 5: 'a fifth' }[k];
      return { text: `${name!.charAt(0).toUpperCase() + name!.slice(1)} of a number is ${b}.`, l: `x/${k}`, r: `${b}`, model: `${FR(x, k)}${EQ}${b}`, needs: [k, b], wrong: [`${k}${x}${EQ}${b}`, `${FR(k, x)}${EQ}${b}`, `${x}${o(M)}${k}${EQ}${b}`], why: `${name} of a number means divide it by ${k}.` };
    },
  },
  {
    level: 'medium',
    make: () => {
      const a = R(2, 9), b = R(1, 12), c = R(10, 60);
      return { text: `${a} times the sum of a number and ${b} is ${c}.`, l: `${a}(x+${b})`, r: `${c}`, model: `${a}(${x}${o('+')}${b})${EQ}${c}`, needs: [a, b, c], wrong: [`${a}${x}${o('+')}${b}${EQ}${c}`, `${a}${o('+')}${x}${o('+')}${b}${EQ}${c}`, `${x}(${a}${o('+')}${b})${EQ}${c}`], why: '“The sum of a number and b” is one quantity, (x + b), so it needs brackets.' };
    },
  },
  {
    level: 'medium',
    make: () => {
      const a = R(2, 5), b = R(1, 9), c = R(10, 50);
      return { text: `I take a number, add ${b}, then multiply the result by ${a}. I get ${c}.`, l: `${a}(x+${b})`, r: `${c}`, model: `${a}(${x}${o('+')}${b})${EQ}${c}`, needs: [a, b, c], wrong: [`${a}${x}${o('+')}${b}${EQ}${c}`, `${x}${o('+')}${a}${b}${EQ}${c}`, `${a}${x}${EQ}${c}${o('+')}${b}`], why: 'Add first, so (x + b), then multiply the whole thing.' };
    },
  },
  {
    level: 'medium',
    make: () => {
      const b = R(2, 9), k = R(2, 6), c = R(2, 15);
      return { text: `When ${b} is subtracted from a number and the result is divided by ${k}, the answer is ${c}.`, l: `(x-${b})/${k}`, r: `${c}`, model: `${FR(`${x}${o(M)}${b}`, k)}${EQ}${c}`, needs: [b, k, c], wrong: [`${x}${o(M)}${FR(b, k)}${EQ}${c}`, `${FR(x, k)}${o(M)}${b}${EQ}${c}`, `${FR(`${b}${o(M)}${x}`, k)}${EQ}${c}`], why: 'Subtract first, so the whole of (x − b) is divided.' };
    },
  },
  {
    level: 'medium',
    make: () => {
      const a = R(2, 9), b = R(a + 1, 12), c = R(5, 60);
      return { text: `${a} times a number is ${c} less than ${b} times the number.`, l: `${a}x`, r: `${b}x-${c}`, model: `${a}${x}${EQ}${b}${x}${o(M)}${c}`, needs: [a, b, c], wrong: [`${a}${x}${o(M)}${c}${EQ}${b}${x}`, `${a}${x}${EQ}${c}${o(M)}${b}${x}`, `${a}${x}${o('+')}${b}${x}${EQ}${c}`], why: '“c less than bx” means bx − c.' };
    },
  },
  {
    level: 'hard',
    make: () => {
      const a = R(3, 20), b = R(a * 2 + 1, 60);
      return { text: `When a number is added to ${a}, the result is the same as when the number is subtracted from ${b}.`, l: `${a}+x`, r: `${b}-x`, model: `${a}${o('+')}${x}${EQ}${b}${o(M)}${x}`, needs: [a, b], wrong: [`${a}${o('+')}${x}${EQ}${x}${o(M)}${b}`, `${x}${o(M)}${a}${EQ}${b}${o(M)}${x}`, `${a}${x}${EQ}${b}${x}`], why: '“The number subtracted from b” is b − x.' };
    },
  },
  {
    level: 'hard',
    make: () => {
      const a = R(2, 12);
      return { text: `The average of a number and ${a} is one less than the number.`, l: `(x+${a})/2`, r: 'x-1', model: `${FR(`${x}${o('+')}${a}`, 2)}${EQ}${x}${o(M)}1`, needs: [a, 2, 1], wrong: [`${x}${o('+')}${FR(a, 2)}${EQ}${x}${o(M)}1`, `${FR(`${x}${o('+')}${a}`, 2)}${EQ}1${o(M)}${x}`, `${x}${o('+')}${a}${EQ}${x}${o(M)}1`], why: 'The average of two numbers is their sum divided by 2.' };
    },
  },
  {
    level: 'hard',
    make: () => {
      const a = R(2, 9), b = R(2, 12);
      return { text: `When a number is halved and ${a} is added, the result is ${b} more than the original number.`, l: `x/2+${a}`, r: `x+${b}`, model: `${FR(x, 2)}${o('+')}${a}${EQ}${x}${o('+')}${b}`, needs: [a, b, 2], wrong: [`${FR(`${x}${o('+')}${a}`, 2)}${EQ}${x}${o('+')}${b}`, `${FR(x, 2)}${o('+')}${a}${EQ}${b}`, `2${x}${o('+')}${a}${EQ}${x}${o('+')}${b}`], why: 'Halve first, then add: x/2 + a. “b more than the number” is x + b.' };
    },
  },
  {
    level: 'hard',
    make: () => {
      const a = R(20, 45), b = R(10, a - 4);
      return { text: `Class A has ${a} students and class B has ${b}. Some students move from A to B so the classes are equal. Write an equation for x, the number who move.`, l: `${a}-x`, r: `${b}+x`, model: `${a}${o(M)}${x}${EQ}${b}${o('+')}${x}`, needs: [a, b], wrong: [`${a}${o('+')}${x}${EQ}${b}${o(M)}${x}`, `${a}${o(M)}${x}${EQ}${b}`, `${a}${o(M)}${b}${EQ}${x}`], why: 'A loses x students and B gains x, and then they are equal.' };
    },
  },
];

function formProblem(d: Diff): Problem {
  const pool = FORMS.filter((f) => (d === 'hard' ? f.level !== 'easy' : f.level === d || (d === 'medium' && f.level === 'easy')));
  // dealt like a shuffled deck so the same sentence pattern doesn't come straight back
  return dealt(`wp-form@${d}`, pool, (form) => formToProblem(form.make(), d));
}

function formToProblem(f: Form, d: Diff): Problem {
  const work: Step[] = [Full('', ''), Full(`${f.why} Read it in order and turn each phrase into maths.`, f.model)];
  if (d === 'easy') {
    const choices = [f.model, ...f.wrong].sort(() => Math.random() - 0.5);
    return { inst: 'Which equation matches the sentence? Let x be the number.', q: mq(f.text), lhs: '', ans: F(0), kind: 'choice', choices, correct: choices.indexOf(f.model), work };
  }
  return {
    inst: 'Write the sentence as an equation. Use x for the number. Don’t solve it.',
    q: mq(f.text),
    lhs: '',
    ans: F(0),
    kind: 'alg',
    alg: { target: `(${f.l})-(${f.r})`, letter: 'x', eq: true, needs: f.needs },
    model: f.model,
    work,
  };
}

/* ---------------- solving word problems ---------------- */

interface Story {
  text: string;
  ask: string;
  ans: number;
  /** Money in dollars: show the answer with 2 decimal places' worth of accuracy. */
  money?: boolean;
  work: Step[];
}
const solveSteps = (pre: Step[], ans: string, check: string): Step[] => [
  Full('', ''),
  ...pre.map((st, i) => (i === 0 && !st.why ? { ...st, why: 'Let ' + x + ' be the number and write the equation.' } : st)), Full('Check it in the story.', check), Full('Answer the question that was asked.', ans)];

function savings(A: string, B: string, a: number, b: number, p: number, q: number, w: number): Story {
  return {
    text: `${A} has $${a} and saves $${p} a week. ${B} has $${b} and saves $${q} a week. After how many weeks will they have the same amount?`,
    ask: 'Weeks',
    ans: w,
    work: solveSteps(
      [
        Full(`Let ${x} be the weeks. Each total is the starting money plus the weekly savings times ${x}.`, `${a}${o('+')}${p}${x}${EQ}${b}${o('+')}${q}${x}`),
        St(`Subtract ${q}${x} from both sides.`, `${a}${o('+')}${p - q === 1 ? '' : p - q}${x}`, N(b), `${M} ${q}${x}`),
        St(`Subtract ${a}.`, `${p - q === 1 ? '' : p - q}${x}`, N(b - a), `${M} ${a}`),
        ...(p - q === 1 ? [] : [St(`Divide by ${p - q}.`, x, N(w), `÷ ${p - q}`)]),
      ],
      N(w),
      `After ${w} weeks: ${A} has $${a + p * w} and ${B} has $${b + q * w} ✓`,
    ),
  };
}

const STORIES: Record<Diff, (() => Story)[]> = {
  easy: [
    () => {
      const a = R(2, 6), n = R(2, 20), b = R(1, 20), c = a * n + b;
      return {
        text: `I think of a number, multiply it by ${a}, then add ${b}. The result is ${c}.`,
        ask: 'The number',
        ans: n,
        work: solveSteps(
          [W(`${a}${x}${o('+')}${b}`, N(c)), St(`Subtract ${b} from both sides.`, `${a}${x}`, N(c - b), `${M} ${b}`), St(`Divide both sides by ${a}.`, x, N(n), `÷ ${a}`)],
          N(n),
          `${a} × ${n} + ${b} = ${c} ✓`,
        ),
      };
    },
    () => {
      const k = R(3, 8), e = R(1, 4), r = R(2, 9), t = k * (e + r);
      return {
        text: `A packet of sweets is shared equally among ${k} friends. One of them eats ${e} and has ${r} left. How many sweets were in the packet?`,
        ask: 'Sweets in the packet',
        ans: t,
        work: solveSteps(
          [Full(`Let ${x} be the number of sweets. Each friend gets ${FR(x, k)}, which is ${e} eaten plus ${r} left.`, `${FR(x, k)}${EQ}${e}${o('+')}${r}`), St(`Multiply both sides by ${k}.`, x, N(t), `× ${k}`)],
          N(t),
          `${t} ÷ ${k} = ${e + r} = ${e} + ${r} ✓`,
        ),
      };
    },
    () => {
      const w = R(3, 20), dd = R(2, 10), P = 4 * w + 2 * dd;
      return {
        text: `The length of a rectangle is ${dd} cm longer than its width. The perimeter is ${P} cm. Find the width.`,
        ask: 'Width (cm)',
        ans: w,
        work: solveSteps(
          [
            Full(`Sketch it. Let the width be ${x}, so the length is ${x} + ${dd}. Perimeter = all four sides.`, `${x}${o('+')}(${x}${o('+')}${dd})${o('+')}${x}${o('+')}(${x}${o('+')}${dd})${EQ}${P}`),
            St('Collect like terms.', `4${x}${o('+')}${2 * dd}`, N(P)),
            St(`Subtract ${2 * dd} from both sides.`, `4${x}`, N(P - 2 * dd), `${M} ${2 * dd}`),
            St('Divide both sides by 4.', x, N(w), '÷ 4'),
          ],
          N(w),
          `${w} + ${w + dd} + ${w} + ${w + dd} = ${P} ✓`,
        ),
      };
    },
    () => {
      const V0 = 2 * R(10, 70), b = (180 - V0) / 2;
      return {
        text: `An isosceles triangle has two equal base angles. The other angle is ${V0}°. Find one base angle.`,
        ask: 'Base angle (°)',
        ans: b,
        work: solveSteps(
          [Full(`Angles in a triangle add to 180°. Let each base angle be ${x}.`, `${x}${o('+')}${x}${o('+')}${V0}${EQ}180`), St('Collect like terms.', `2${x}${o('+')}${V0}`, '180'), St(`Subtract ${V0}.`, `2${x}`, N(180 - V0), `${M} ${V0}`), St('Divide by 2.', x, N(b), '÷ 2')],
          N(b),
          `${b} + ${b} + ${V0} = 180 ✓`,
        ),
      };
    },
    () => {
      const s = R(5, 40), dd = R(2, 20), S = 2 * s + dd;
      return {
        text: `One number is ${dd} more than another. Their sum is ${S}. Find the smaller number.`,
        ask: 'The smaller number',
        ans: s,
        work: solveSteps(
          [Full(`Let the smaller number be ${x}. The other is ${x} + ${dd}.`, `${x}${o('+')}${x}${o('+')}${dd}${EQ}${S}`), St('Collect like terms.', `2${x}${o('+')}${dd}`, N(S)), St(`Subtract ${dd}.`, `2${x}`, N(S - dd), `${M} ${dd}`), St('Divide by 2.', x, N(s), '÷ 2')],
          N(s),
          `${s} + ${s + dd} = ${S} ✓`,
        ),
      };
    },
  ],
  medium: [
    () => {
      const kind = pick(['', 'even', 'odd'] as const), n = pick([2, 3]), step = kind ? 2 : 1;
      let a = R(3, 40);
      if (kind === 'even' && a % 2) a++;
      if (kind === 'odd' && a % 2 === 0) a++;
      const terms = Array.from({ length: n }, (_, i) => a + i * step), S = terms.reduce((s, t) => s + t, 0);
      const k = (n * (n - 1) * step) / 2;
      const lhs = terms.map((_, i) => (i ? `(${x}${o('+')}${i * step})` : x)).join(o('+'));
      return {
        text: `The sum of ${n === 2 ? 'two' : 'three'} consecutive ${kind ? kind + ' ' : ''}numbers is ${S}. Find the smallest.`,
        ask: 'The smallest number',
        ans: a,
        work: solveSteps(
          [
            Full(`Let the smallest be ${x}. Consecutive ${kind ? kind + ' numbers go up in 2s' : 'numbers go up in 1s'}.`, `${lhs}${EQ}${S}`),
            St('Collect like terms.', `${n}${x}${o('+')}${k}`, N(S)),
            St(`Subtract ${k}.`, `${n}${x}`, N(S - k), `${M} ${k}`),
            St(`Divide by ${n}.`, x, N(a), `÷ ${n}`),
          ],
          N(a),
          `${terms.join(' + ')} = ${S} ✓`,
        ),
      };
    },
    () => {
      const y = R(3, 20), dd = R(2, 10), n = R(2, 15), S = 2 * y + dd + 2 * n;
      return {
        text: `Mia is ${dd} years older than her brother. In ${n} years, the sum of their ages will be ${S}. How old is her brother now?`,
        ask: 'Brother’s age now',
        ans: y,
        work: solveSteps(
          [
            Full(`Let the brother be ${x} now, so Mia is ${x} + ${dd}. In ${n} years, add ${n} to both.`, `(${x}${o('+')}${n})${o('+')}(${x}${o('+')}${dd + n})${EQ}${S}`),
            St('Collect like terms.', `2${x}${o('+')}${dd + 2 * n}`, N(S)),
            St(`Subtract ${dd + 2 * n}.`, `2${x}`, N(2 * y), `${M} ${dd + 2 * n}`),
            St('Divide by 2.', x, N(y), '÷ 2'),
          ],
          N(y),
          `In ${n} years: ${y + n} + ${y + dd + n} = ${S} ✓`,
        ),
      };
    },
    () => {
      const s = R(5, 15), k = R(2, 4), b = R(1, 9), Fa = k * s + b;
      return {
        text: `Leo’s father is ${Fa}. He is ${b} years older than ${k} times Leo’s age. How old is Leo?`,
        ask: 'Leo’s age',
        ans: s,
        work: solveSteps(
          [Full(`Let Leo be ${x}. “${b} older than ${k} times Leo” is ${k}${x} + ${b}.`, `${k}${x}${o('+')}${b}${EQ}${Fa}`), St(`Subtract ${b}.`, `${k}${x}`, N(Fa - b), `${M} ${b}`), St(`Divide by ${k}.`, x, N(s), `÷ ${k}`)],
          N(s),
          `${k} × ${s} + ${b} = ${Fa} ✓`,
        ),
      };
    },
    () => {
      const m = R(2, 9), B = R(15, 30), A = B + 2 * m;
      return {
        text: `Class A has ${A} students and class B has ${B}. Some students move from A to B so the classes are the same size. How many move?`,
        ask: 'Students who move',
        ans: m,
        work: solveSteps(
          [Full(`Let ${x} students move. A loses them, B gains them.`, `${A}${o(M)}${x}${EQ}${B}${o('+')}${x}`), St(`Add ${x} to both sides.`, N(A), `${B}${o('+')}2${x}`), St(`Subtract ${B}.`, N(A - B), `2${x}`), St('Divide by 2.', N(m), x)],
          N(m),
          `${A} − ${m} = ${A - m} and ${B} + ${m} = ${B + m} ✓`,
        ),
      };
    },
    () => {
      const dd = 2 * R(5, 40), s = (180 - dd) / 2, big = Math.random() < 0.5;
      return {
        text: `Two angles are supplementary (they add to 180°). The larger is ${dd}° more than the smaller. Find the ${big ? 'larger' : 'smaller'} angle.`,
        ask: `${big ? 'Larger' : 'Smaller'} angle (°)`,
        ans: big ? s + dd : s,
        work: solveSteps(
          [Full(`Let the smaller angle be ${x}. The larger is ${x} + ${dd}.`, `${x}${o('+')}${x}${o('+')}${dd}${EQ}180`), St('Collect like terms.', `2${x}${o('+')}${dd}`, '180'), St(`Subtract ${dd}.`, `2${x}`, N(180 - dd), `${M} ${dd}`), St('Divide by 2.', x, N(s), '÷ 2'), ...(big ? [Full(`The larger angle is ${x} + ${dd}.`, `${s} + ${dd} = ${s + dd}`)] : [])],
          N(big ? s + dd : s),
          `${s} + ${s + dd} = 180 ✓`,
        ),
      };
    },
    () => {
      const e = 5 * R(6, 18), dd = 5 * R(2, 8), a = R(3, 9), b = R(3, 9), T = a * (e + dd) + b * e;
      return {
        text: `A pencil costs ${dd} cents more than an eraser. ${a} pencils and ${b} erasers cost $${(T / 100).toFixed(2)} altogether. How much does one eraser cost, in cents?`,
        ask: 'Eraser (cents)',
        ans: e,
        work: solveSteps(
          [
            Full(`Work in cents: $${(T / 100).toFixed(2)} = ${T} cents. Let an eraser cost ${x}; a pencil costs ${x} + ${dd}.`, `${a}(${x}${o('+')}${dd})${o('+')}${b}${x}${EQ}${T}`),
            St('Expand the bracket.', `${a}${x}${o('+')}${a * dd}${o('+')}${b}${x}`, N(T)),
            St('Collect like terms.', `${a + b}${x}${o('+')}${a * dd}`, N(T)),
            St(`Subtract ${a * dd}.`, `${a + b}${x}`, N(T - a * dd), `${M} ${a * dd}`),
            St(`Divide by ${a + b}.`, x, N(e), `÷ ${a + b}`),
          ],
          N(e),
          `${a} × ${e + dd} + ${b} × ${e} = ${T} cents ✓`,
        ),
      };
    },
    () => {
      const w = R(3, 25), k = R(2, 3), P = 2 * (k * w + w);
      return {
        text: `A rectangle is ${k === 2 ? 'twice' : 'three times'} as long as it is wide. Its perimeter is ${P} m. Find the width.`,
        ask: 'Width (m)',
        ans: w,
        work: solveSteps(
          [Full(`Sketch it. Let the width be ${x}; the length is ${k}${x}.`, `${x}${o('+')}${k}${x}${o('+')}${x}${o('+')}${k}${x}${EQ}${P}`), St('Collect like terms.', `${2 * k + 2}${x}`, N(P)), St(`Divide by ${2 * k + 2}.`, x, N(w), `÷ ${2 * k + 2}`)],
          N(w),
          `${w} + ${k * w} + ${w} + ${k * w} = ${P} ✓`,
        ),
      };
    },
    () => {
      const p = pick([10, 20, 25, 40, 50]), orig = pick([20, 40, 60, 80, 100, 120, 160, 200]), C = (orig * (100 - p)) / 100;
      const item = pick(['jacket', 'pair of shoes', 'game', 'skateboard', 'backpack']);
      return {
        text: `In a sale, a ${item} has ${p}% off. The sale price is $${C}. What was the original price?`,
        ask: 'Original price ($)',
        ans: orig,
        work: solveSteps(
          [
            Full(`Let the original price be ${x}. ${p}% off leaves ${100 - p}% of the price, which is ${(100 - p) / 100}${x}.`, `${(100 - p) / 100}${x}${EQ}${C}`),
            St(`Divide both sides by ${(100 - p) / 100}.`, x, N(orig), `÷ ${(100 - p) / 100}`),
          ],
          N(orig),
          `${p}% of $${orig} is $${orig - C}, and $${orig} − $${orig - C} = $${C} ✓`,
        ),
      };
    },
    () => {
      const [A, B] = [pick(NAMES), pick(NAMES)].sort();
      if (A === B) return STORIES.medium[0]();
      const a = R(10, 60), b = a + R(15, 60), pq = R(5, 12), qq = R(2, pq - 1), w = (b - a) / (pq - qq);
      if (!Number.isInteger(w)) {
        const w2 = R(3, 12), b2 = a + (pq - qq) * w2;
        return savings(A, B, a, b2, pq, qq, w2);
      }
      return savings(A, B, a, b, pq, qq, w);
    },
    () => {
      const t = R(2, 9), a = R(40, 90), b = R(40, 90), D = (a + b) * t;
      const [P, Q] = pick([['Town A', 'Town B'], ['the school', 'the park'], ['Osaka', 'Kyoto']]);
      return {
        text: `Two cyclists start at the same time from ${P} and ${Q}, ${D} km apart, and ride towards each other. One rides at ${a} km/h and the other at ${b} km/h. After how many hours do they meet?`,
        ask: 'Hours',
        ans: t,
        work: solveSteps(
          [
            Full(`Let ${x} be the hours. Distance = speed × time, and together they cover all ${D} km.`, `${a}${x}${o('+')}${b}${x}${EQ}${D}`),
            St('Collect like terms.', `${a + b}${x}`, N(D)),
            St(`Divide by ${a + b}.`, x, N(t), `÷ ${a + b}`),
          ],
          N(t),
          `${a} × ${t} + ${b} × ${t} = ${a * t} + ${b * t} = ${D} km ✓`,
        ),
      };
    },
    () => {
      for (;;) {
        const s = R(4, 15), dd = R(1, 9), b = R(1, 9), P = s + (2 * s - dd) + (s + b);
        if (b === dd || 2 * s - dd < 2 || 2 * s <= dd + b) continue;
        const shortest = Math.min(s, 2 * s - dd, s + b);
        return {
          text: `A triangle’s sides are x, 2x − ${dd} and x + ${b} cm long. Its perimeter is ${P} cm. Find the length of the shortest side.`,
          ask: 'Shortest side (cm)',
          ans: shortest,
          work: solveSteps(
            [
              Full('Add the three sides and set the total equal to the perimeter.', `${x}${o('+')}(2${x}${o(M)}${dd})${o('+')}(${x}${o('+')}${b})${EQ}${P}`),
              St('Collect like terms.', `4${x}${o(b > dd ? '+' : M)}${Math.abs(b - dd)}`, N(P)),
              St(`${b > dd ? 'Subtract' : 'Add'} ${Math.abs(b - dd)}.`, `4${x}`, N(4 * s), `${b > dd ? M : '+'} ${Math.abs(b - dd)}`),
              St('Divide by 4.', x, N(s), '÷ 4'),
              Full('Work out all three sides and pick the shortest.', `${s}, ${2 * s - dd}, ${s + b}`),
            ],
            N(shortest),
            `${s} + ${2 * s - dd} + ${s + b} = ${P} ✓`,
          ),
        };
      }
    },
  ],
  hard: [
    () => {
      for (;;) {
        const [p, q, r, s] = pick([
          [4, 5, 3, 4],
          [2, 3, 1, 2],
          [3, 4, 2, 3],
          [1, 2, 1, 3],
          [3, 5, 1, 2],
          [5, 6, 3, 4],
        ]);
        const L = lcm(q, s), n = L * R(2, 12), dd = (n * p) / q - (n * r) / s;
        if (!Number.isInteger(dd) || dd <= 0) continue;
        const A = (L * p) / q, B = (L * r) / s;
        return {
          text: `${p}/${q} of a number is more than ${r}/${s} of the number by ${dd}. Find the number.`,
          ask: 'The number',
          ans: n,
          work: solveSteps(
            [
              Full(`Let the number be ${x}. “More than … by ${dd}” means the difference is ${dd}.`, `${FR(p, q)}${x}${o(M)}${FR(r, s)}${x}${EQ}${dd}`),
              St(`Multiply every term by ${L} to clear the fractions.`, `${A}${x}${o(M)}${B}${x}`, N(dd * L), `× ${L}`),
              St('Collect like terms.', `${A - B === 1 ? '' : A - B}${x}`, N(dd * L)),
              ...(A - B === 1 ? [] : [St(`Divide by ${A - B}.`, x, N(n), `÷ ${A - B}`)]),
            ],
            N(n),
            `${p}/${q} of ${n} = ${(n * p) / q}, ${r}/${s} of ${n} = ${(n * r) / s}, difference ${dd} ✓`,
          ),
        };
      }
    },
    () => {
      const P = pick([100, 50, 20]), Q = pick([25, 10, 5].filter((q) => q < P)), a = R(5, 40), b = R(5, 40), n = a + b, T = a * P + b * Q;
      return {
        text: `$${T} is given out as ${n} prizes. Each prize is either $${P} or $${Q}. How many $${P} prizes are there?`,
        ask: `$${P} prizes`,
        ans: a,
        work: solveSteps(
          [
            Full(`Let ${x} be the number of $${P} prizes. The rest, ${n} − ${x}, are $${Q} prizes.`, `${P}${x}${o('+')}${Q}(${n}${o(M)}${x})${EQ}${T}`),
            St('Expand the bracket.', `${P}${x}${o('+')}${Q * n}${o(M)}${Q}${x}`, N(T)),
            St('Collect like terms.', `${P - Q}${x}${o('+')}${Q * n}`, N(T)),
            St(`Subtract ${Q * n}.`, `${P - Q}${x}`, N(T - Q * n), `${M} ${Q * n}`),
            St(`Divide by ${P - Q}.`, x, N(a), `÷ ${P - Q}`),
          ],
          N(a),
          `${a} × $${P} + ${b} × $${Q} = $${T}, and ${a} + ${b} = ${n} ✓`,
        ),
      };
    },
    () => {
      for (;;) {
        const a = R(8, 16), k = R(2, 3), b = R(4, 14), n = R(4, 10), j = k + 1, c = j * (a + n) - (k * a + b + n);
        if (c <= 0 || c > 40) continue;
        return {
          text: `My mother is ${b} years more than ${k === 2 ? 'twice' : 'three times'} my age. In ${n} years, she will be ${c} years less than ${j === 3 ? 'three' : 'four'} times my age then. How old am I now?`,
          ask: 'My age now',
          ans: a,
          work: solveSteps(
            [
              Full(`Let my age be ${x}. Mother is ${k}${x} + ${b}. In ${n} years: me ${x} + ${n}, mother ${k}${x} + ${b + n}.`, `${k}${x}${o('+')}${b + n}${EQ}${j}(${x}${o('+')}${n})${o(M)}${c}`),
              St('Expand the bracket and collect the numbers.', `${k}${x}${o('+')}${b + n}`, `${j}${x}${o('+')}${j * n - c}`),
              St(`Subtract ${k}${x} from both sides.`, N(b + n), `${x}${o('+')}${j * n - c}`, `${M} ${k}${x}`),
              St(`Subtract ${j * n - c}.`, N(a), x),
            ],
            N(a),
            `Now: me ${a}, mother ${k * a + b}. In ${n} years: ${a + n} and ${k * a + b + n} = ${j} × ${a + n} − ${c} ✓`,
          ),
        };
      }
    },
    () => {
      const f = R(4, 6), xh = R(140, 170), known = Array.from({ length: f - 2 }, () => R(140, 175));
      const rem = (2 * xh + known.reduce((s, h) => s + h, 0)) % f;
      known[0] += rem ? f - rem : 0;
      const sum = known.reduce((s, h) => s + h, 0), avg = (2 * xh + sum) / f;
      return {
        text: `The average height of ${f} friends is ${avg} cm. ${known.length === 2 ? 'Two of them are' : known.length + ' of them are'} ${known.join(' cm, ')} cm. The other two are the same height. How tall are they?`,
        ask: 'Height (cm)',
        ans: xh,
        work: solveSteps(
          [
            Full(`Let each of the other two be ${x}. Average = total ÷ number of people.`, `${FR(`2${x}${o('+')}${known.join(o('+'))}`, f)}${EQ}${avg}`),
            St(`Multiply both sides by ${f}.`, `2${x}${o('+')}${sum}`, N(avg * f), `× ${f}`),
            St(`Subtract ${sum}.`, `2${x}`, N(2 * xh), `${M} ${sum}`),
            St('Divide by 2.', x, N(xh), '÷ 2'),
          ],
          N(xh),
          `(${xh} + ${xh} + ${known.join(' + ')}) ÷ ${f} = ${avg} ✓`,
        ),
      };
    },
    () => {
      for (;;) {
        const k = R(3, 9), Nt = pick([20, 50, 100]), meal = (Nt * k) / (k + 1);
        if (!Number.isInteger(meal * 100)) continue;
        return {
          text: `A family pays for dinner with a $${Nt} note. Their change is ${k === 3 ? 'one third' : `one ${['', '', '', '', 'quarter', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth'][k]}`} of the cost of the meal. How much did the meal cost, in dollars?`,
          ask: 'Meal ($)',
          ans: meal,
          money: true,
          work: solveSteps(
            [
              Full(`Let the meal cost ${x}. Change = ${Nt} − ${x}, and that equals ${FR(1, k)} of ${x}.`, `${Nt}${o(M)}${x}${EQ}${FR(x, k)}`),
              St(`Multiply every term by ${k}.`, `${Nt * k}${o(M)}${k}${x}`, x, `× ${k}`),
              St(`Add ${k}${x} to both sides.`, N(Nt * k), `${k + 1}${x}`),
              St(`Divide by ${k + 1}.`, dec(meal), x, `÷ ${k + 1}`),
            ],
            dec(meal),
            `Change = ${Nt} − ${dec(meal)} = ${dec(Nt - meal)}, and ${dec(meal)} ÷ ${k} = ${dec(meal / k)} ✓`,
          ),
        };
      }
    },
    () => {
      const B = R(4, 20), dd = R(2, 6), g = R(1, 4), A = 2 * g * B + g * (dd + g);
      return {
        text: `A rectangle is ${dd} cm longer than it is wide. If the length and the width each increase by ${g} cm, the area increases by ${A} cm². Find the width.`,
        ask: 'Width (cm)',
        ans: B,
        work: solveSteps(
          [
            Full(`Let the width be ${x}; the length is ${x} + ${dd}. New sides: ${x} + ${g} and ${x} + ${dd + g}. New area − old area = ${A}.`, `(${x}${o('+')}${g})(${x}${o('+')}${dd + g})${o(M)}${x}(${x}${o('+')}${dd})${EQ}${A}`),
            St(`Expand both. The ${x}² terms cancel.`, `${x}²${o('+')}${dd + 2 * g}${x}${o('+')}${g * (dd + g)}${o(M)}${x}²${o(M)}${dd}${x}`, N(A)),
            St('Collect like terms.', `${2 * g === 1 ? '' : 2 * g}${x}${o('+')}${g * (dd + g)}`, N(A)),
            St(`Subtract ${g * (dd + g)}.`, `${2 * g}${x}`, N(A - g * (dd + g)), `${M} ${g * (dd + g)}`),
            St(`Divide by ${2 * g}.`, x, N(B), `÷ ${2 * g}`),
          ],
          N(B),
          `Old area ${B} × ${B + dd} = ${B * (B + dd)}, new ${B + g} × ${B + dd + g} = ${(B + g) * (B + dd + g)}, difference ${A} ✓`,
        ),
      };
    },
    () => {
      for (;;) {
        const a = R(2, 9), b = R(2, 9), t = R(2, 8);
        if (a >= b || gcd(a, b) !== 1) continue;
        const Nn = (a + b) * t;
        return {
          text: `Split ${Nn} into two parts so that ${FR(1, a)} of the smaller part equals ${FR(1, b)} of the larger. Find the smaller part.`,
          ask: 'Smaller part',
          ans: a * t,
          work: solveSteps(
            [
              Full(`Let the smaller part be ${x}; the larger is ${Nn} − ${x}.`, `${FR(x, a)}${EQ}${FR(`${Nn}${o(M)}${x}`, b)}`),
              St(`Multiply both sides by ${a * b} (cross-multiply).`, `${b}${x}`, `${a}(${Nn}${o(M)}${x})`, `× ${a * b}`),
              St('Expand.', `${b}${x}`, `${a * Nn}${o(M)}${a}${x}`),
              St(`Add ${a}${x} to both sides.`, `${a + b}${x}`, N(a * Nn)),
              St(`Divide by ${a + b}.`, x, N(a * t), `÷ ${a + b}`),
            ],
            N(a * t),
            `${a * t} ÷ ${a} = ${t} and ${b * t} ÷ ${b} = ${t} ✓`,
          ),
        };
      }
    },
    () => {
      for (;;) {
        const h1 = R(20, 40), r1 = R(3, 6), r2 = r1 - R(1, 2), t = R(2, 6), h2 = h1 - (r1 - r2) * t;
        if (r2 < 1 || h2 <= 5 || h1 - r1 * t <= 0) continue;
        return {
          text: `A red candle is ${h1} cm tall and burns ${r1} cm every hour. A blue candle is ${h2} cm tall and burns ${r2} cm every hour. Both are lit at the same time. After how many hours are they the same height?`,
          ask: 'Hours',
          ans: t,
          work: solveSteps(
            [
              Full(`Let ${x} be the hours. Each candle’s height is its start height minus what has burned.`, `${h1}${o(M)}${r1}${x}${EQ}${h2}${o(M)}${r2}${x}`),
              St(`Add ${r1}${x} to both sides.`, N(h1), `${h2}${o('+')}${r1 - r2 === 1 ? '' : r1 - r2}${x}`, `+ ${r1}${x}`),
              St(`Subtract ${h2}.`, N(h1 - h2), `${r1 - r2 === 1 ? '' : r1 - r2}${x}`, `${M} ${h2}`),
              ...(r1 - r2 === 1 ? [] : [St(`Divide by ${r1 - r2}.`, N(t), x, `÷ ${r1 - r2}`)]),
            ],
            N(t),
            `After ${t} hours: ${h1} − ${r1 * t} = ${h1 - r1 * t} and ${h2} − ${r2 * t} = ${h2 - r2 * t} ✓`,
          ),
        };
      }
    },
    () => {
      for (;;) {
        const [pp, qq] = pick([[40, 25], [30, 20], [50, 40], [60, 40], [36, 24], [45, 30]]), L = R(2, 12) * 5, add = (L * (pp - qq)) / qq, juice = (pp * L) / 100;
        if (!Number.isInteger(add) || !Number.isInteger(juice) || add > 60) continue;
        return {
          text: `A jug holds ${L} litres of drink that is ${pp}% juice. How many litres of water must be added to make it ${qq}% juice?`,
          ask: 'Litres of water',
          ans: add,
          work: solveSteps(
            [
              Full(`Let ${x} be the litres of water. The juice stays the same: ${pp}% of ${L} = ${juice} litres. After adding water, that is ${qq}% of ${L} + ${x}.`, `${FR(qq, 100)}(${L}${o('+')}${x})${EQ}${juice}`),
              St('Multiply both sides by 100.', `${qq}(${L}${o('+')}${x})`, N(juice * 100), '× 100'),
              St('Expand the bracket.', `${qq * L}${o('+')}${qq}${x}`, N(juice * 100)),
              St(`Subtract ${qq * L}.`, `${qq}${x}`, N(juice * 100 - qq * L), `${M} ${qq * L}`),
              St(`Divide by ${qq}.`, x, N(add), `÷ ${qq}`),
            ],
            N(add),
            `${juice} L of juice in ${L + add} L: ${juice} ÷ ${L + add} = ${qq}% ✓`,
          ),
        };
      }
    },
    () => {
      const name = pick(NAMES), m = R(2, 9), n = R(2, 12), age = n + 2 * m;
      return {
        text: `In ${n} years, ${name} will be twice as old as ${name} was ${m} years ago. How old is ${name} now?`,
        ask: 'Age now',
        ans: age,
        work: solveSteps(
          [
            Full(`Let ${x} be the age now. In ${n} years: ${x} + ${n}. ${m} years ago: ${x} − ${m}.`, `${x}${o('+')}${n}${EQ}2(${x}${o(M)}${m})`),
            St('Expand the bracket.', `${x}${o('+')}${n}`, `2${x}${o(M)}${2 * m}`),
            St(`Subtract ${x} from both sides.`, N(n), `${x}${o(M)}${2 * m}`, `${M} ${x}`),
            St(`Add ${2 * m}.`, N(age), x, `+ ${2 * m}`),
          ],
          N(age),
          `In ${n} years: ${age + n}. ${m} years ago: ${age - m}, and 2 × ${age - m} = ${2 * (age - m)} ✓`,
        ),
      };
    },
    () => {
      for (;;) {
        const A = pick([12, 14, 15, 16, 18, 20]), K = pick([6, 7, 8, 9, 10].filter((k) => k < A)), a = R(20, 90), k = R(20, 120), n = a + k, T = A * a + K * k;
        const where = pick(['a concert', 'the zoo', 'a football match', 'the cinema']);
        return {
          text: `Tickets for ${where} cost $${A} for adults and $${K} for children. ${n} tickets were sold for $${T} in total. How many adult tickets were sold?`,
          ask: 'Adult tickets',
          ans: a,
          work: solveSteps(
            [
              Full(`Let ${x} be the adult tickets. The other ${n} − ${x} are child tickets.`, `${A}${x}${o('+')}${K}(${n}${o(M)}${x})${EQ}${T}`),
              St('Expand the bracket.', `${A}${x}${o('+')}${K * n}${o(M)}${K}${x}`, N(T)),
              St('Collect like terms.', `${A - K}${x}${o('+')}${K * n}`, N(T)),
              St(`Subtract ${K * n}.`, `${A - K}${x}`, N(T - K * n), `${M} ${K * n}`),
              St(`Divide by ${A - K}.`, x, N(a), `÷ ${A - K}`),
            ],
            N(a),
            `${a} × $${A} + ${k} × $${K} = $${A * a} + $${K * k} = $${T} ✓`,
          ),
        };
      }
    },
    () => {
      for (;;) {
        const v1 = R(40, 70), v2 = v1 + R(10, 30), gap = R(1, 3), t = R(1, 6);
        if ((v1 * gap) % (v2 - v1) !== 0) continue;
        const T = (v1 * gap) / (v2 - v1);
        if (T < 1 || T > 10) continue;
        const name = pick(NAMES);
        void t;
        return {
          text: `${name} leaves home driving at ${v1} km/h. ${gap} hour${gap > 1 ? 's' : ''} later, a friend leaves from the same place on the same road at ${v2} km/h. How many hours after the friend leaves does the friend catch up?`,
          ask: 'Hours',
          ans: T,
          work: solveSteps(
            [
              Full(`Let ${x} be the friend’s hours. ${name} has driven ${x} + ${gap} hours. They have gone the same distance when they meet.`, `${v2}${x}${EQ}${v1}(${x}${o('+')}${gap})`),
              St('Expand the bracket.', `${v2}${x}`, `${v1}${x}${o('+')}${v1 * gap}`),
              St(`Subtract ${v1}${x}.`, `${v2 - v1}${x}`, N(v1 * gap), `${M} ${v1}${x}`),
              St(`Divide by ${v2 - v1}.`, x, N(T), `÷ ${v2 - v1}`),
            ],
            N(T),
            `Friend: ${v2} × ${T} = ${v2 * T} km. ${name}: ${v1} × ${T + gap} = ${v1 * (T + gap)} km ✓`,
          ),
        };
      }
    },
  ],
};

function storyProblem(d: Diff): Problem {
  const pool = d === 'medium' ? [...STORIES.medium, ...STORIES.easy.slice(0, 2)] : d === 'hard' ? [...STORIES.hard, ...STORIES.medium.slice(-4)] : STORIES[d];
  // dealt like a shuffled deck, so the same kind of story doesn't come round again until the others have
  return dealt(`wp-solve@${d}`, pool, (make) => storyToProblem(make()));
}

function storyToProblem(s: Story): Problem {
  return {
    inst: 'Let x be the unknown, write an equation, solve it. Then type the answer.',
    q: mq(s.text),
    sample: '<span class="msamp">Ages, rectangles, prizes, consecutive numbers…</span>',
    lhs: `<span class="mt">${s.ask}</span>${EQ}`,
    ans: F(Math.round(s.ans * 100), 100),
    fmt: s.money ? 'dec' : undefined,
    work: s.work,
  };
}

export const WORD_TOPICS: Topic[] = [
  { id: 'wp-like', group: GROUP, name: 'Combining like terms', op: '', gen: (d: Diff = 'medium') => likeTerms(d) },
  { id: 'wp-form', group: GROUP, name: 'Words → equations', op: '', sample: '<span class="msamp">“5 times a number, decreased by 2, is 4”</span>', gen: (d: Diff = 'medium') => formProblem(d) },
  { id: 'wp-solve', group: GROUP, name: 'Solve word problems', op: '', sample: '<span class="msamp">Ages, rectangles, prizes, consecutive numbers…</span>', gen: (d: Diff = 'medium') => storyProblem(d) },
];
