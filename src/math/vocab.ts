/**
 * The words for simultaneous equations, and explaining a method with them. The real Criterion C test was one
 * question solved three ways plus an explanation using all the vocabulary.
 */
import { dealt, toProblem, type Item } from '../music/film';
import { toWritten, type Written } from '../music/written';
import { pick, type Diff } from './core';
import { SIM_TOPICS } from './simultaneous';
import type { Problem, Topic } from './topics';

const GROUP = 'Criterion C test prep';
const sub = (s: string) => `<span class="sub">${s}</span>`;

const TERMS: { t: string; d: string; any?: string[] }[] = [
  { t: 'simultaneous equations', d: 'Two or more equations that are true at the same time for the same values of the variables', any: ['simultaneous'] },
  { t: 'solution pair', d: 'The x and y values that make both equations true, written as (x, y)', any: ['solution pair', 'solution', 'ordered pair'] },
  { t: 'variable', d: 'A letter that stands for an unknown number' },
  { t: 'coefficient', d: 'The number multiplied by a letter, such as the 3 in 3x' },
  { t: 'constant', d: 'A number on its own, with no letter attached' },
  { t: 'subject', d: 'The letter that is by itself on one side of an equation' },
  { t: 'substitute', d: 'To replace a letter with a value, or with an expression that is equal to it', any: ['substitut'] },
  { t: 'eliminate', d: 'To remove one letter, by adding two equations so its terms cancel', any: ['eliminat'] },
  { t: 'expand', d: 'To multiply out brackets' },
  { t: 'like terms', d: 'Terms with exactly the same letters and powers, which can be collected together' },
  { t: 'rearrange', d: 'To rewrite an equation in a different but equal form', any: ['rearrang'] },
  { t: 'point of intersection', d: 'The place where two lines cross on a graph', any: ['intersect', 'point of intersection'] },
  { t: 'gradient', d: 'How steep a line is: the change in y for each 1 that x increases', any: ['gradient', 'slope'] },
  { t: 'y-intercept', d: 'Where a line crosses the vertical axis', any: ['y intercept', 'intercept'] },
  { t: 'table of values', d: 'A list of x values with the y value worked out for each one, used to plot a line', any: ['table'] },
  { t: 'parallel', d: 'Lines with the same steepness that never meet, so there is no solution' },
  { t: 'coincident', d: 'Lines that lie exactly on top of each other, so there are infinitely many solutions', any: ['coinciden'] },
];
const others = (t: string, f: 't' | 'd') => TERMS.filter((o) => o.t !== t).map((o) => o[f]);
const ITEMS: Item[] = TERMS.flatMap(({ t, d }) => [
  { q: `What does <b>${t}</b> mean?`, a: d, wrong: others(t, 'd'), why: `${t}: ${d}.` },
  { q: `Which word means: <span class="quote">“${d}”</span>?`, a: t, wrong: others(t, 't'), why: `${t}: ${d}.` },
]);
export const TYPE_IT: Written[] = TERMS.map(({ t, d, any }) => ({
  q: `${d}.${sub('Type the word.')}`,
  points: [{ label: 'the right word', any: any ?? [t] }],
  model: t,
  words: [1, 5],
}));

/* ---------------- explain your method ---------------- */

interface Method {
  id: string;
  name: string;
  points: Written['points'];
  model: string;
}
export const METHODS: Method[] = [
  {
    id: 'sim-sub',
    name: 'substitution',
    points: [
      { label: 'subject', any: ['subject'] },
      { label: 'substitute', any: ['substitut'] },
      { label: 'expand (brackets)', any: ['expand', 'bracket'] },
      { label: 'like terms', any: ['like terms', 'like term'] },
      { label: 'variable', any: ['variable'] },
      { label: 'solution pair', any: ['solution pair'] },
      { label: 'check', any: ['check', 'verif'] },
    ],
    model:
      'I make one variable the subject of equation (1), then substitute that expression into equation (2), keeping the brackets. I expand the brackets and collect like terms so there is only one variable left, and solve for it. I substitute that value back into (1) to find the other variable, check in equation (2), and state the solution pair.',
  },
  {
    id: 'sim-elim',
    name: 'elimination',
    points: [
      { label: 'coefficient', any: ['coefficient'] },
      { label: 'same size, opposite in sign', any: ['opposite'] },
      { label: 'multiply', any: ['multipl'] },
      { label: 'eliminate', any: ['eliminat', 'cancel'] },
      { label: 'variable', any: ['variable'] },
      { label: 'substitute', any: ['substitut'] },
      { label: 'solution pair', any: ['solution pair'] },
      { label: 'check', any: ['check', 'verif'] },
    ],
    model:
      'I multiply the equations so that the coefficients of one variable are the same size but opposite in sign. I add the equations, which eliminates that variable, and solve for the one that is left. I substitute its value into equation (1) to find the other variable, check in equation (2), and state the solution pair.',
  },
  {
    id: 'sim-graph',
    name: 'graphing',
    points: [
      { label: 'table of values', any: ['table'] },
      { label: 'substitute', any: ['substitut'] },
      { label: 'plot', any: ['plot'] },
      { label: 'straight line', any: ['line', 'lines'] },
      { label: 'point of intersection', any: ['intersect'] },
      { label: 'solution pair', any: ['solution pair'] },
      { label: 'check', any: ['check', 'verif'] },
    ],
    model:
      'I make a table of values for each equation by substituting x values and working out y. I plot the points and join each set with a straight line. The point of intersection is where both equations are true, so its coordinates are the solution pair. I check it in both equations.',
  },
];

const bank = (ms: Method[]) => {
  const words = [...new Set(ms.flatMap((m) => m.points.map((p) => p.label)))];
  return sub(`Use these words: ${words.join(', ')}.`);
};
/** A written explanation of one method (or, on hard, all three), for a freshly made pair of equations. */
export function explainTask(d: Diff): Written {
  const ms = d === 'hard' ? METHODS : [pick(METHODS)];
  const eqs = SIM_TOPICS.find((t) => t.id === (d === 'hard' ? 'sim-elim' : ms[0].id))!;
  let system = '';
  while (!system) {
    const p = eqs.gen(d === 'hard' ? 'medium' : d);
    system = p.sample || p.q;
  }
  const seen = new Set<string>();
  const points = ms.flatMap((m) => m.points).filter((p) => !seen.has(p.label) && seen.add(p.label));
  const ask = d === 'hard' ? 'Explain how to solve these by <b>substitution, elimination and graphing</b>, using all the vocabulary.' : `Explain every step of solving these by <b>${ms[0].name}</b>.`;
  return {
    q: `<span class="vsys">${system}</span><br>${ask}${d === 'easy' ? bank(ms) : ''}`,
    points,
    model: ms.map((m) => (d === 'hard' ? `${m.name.charAt(0).toUpperCase() + m.name.slice(1)}: ${m.model}` : m.model)).join(' '),
    words: [12, 500],
  };
}

export const VOCAB_TOPICS: Topic[] = [
  {
    id: 'sim-vocab',
    group: GROUP,
    name: 'Vocabulary',
    op: '',
    sample: '<span class="msamp">Coefficient? Subject? Intersection?</span>',
    gen: (d: Diff = 'medium') =>
      dealt<Item | Written>(
        `sim-vocab@${d}`,
        d === 'hard' ? TYPE_IT : ITEMS,
        (x): Problem => ('points' in x ? toWritten(x, 'Type the word. No options this time.') : toProblem(x, 'Choose the best answer.', d === 'easy' ? 2 : 3)),
      ),
  },
  {
    id: 'sim-write',
    group: GROUP,
    name: 'Explain your method',
    op: '',
    sample: '<span class="msamp">Solve it, then explain it with the right words</span>',
    gen: (d: Diff = 'medium') => toWritten(explainTask(d), 'You don’t need to solve it: write the explanation.'),
  },
];
