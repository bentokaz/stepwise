/** Checking coding answers: run the student's program on each test and compare what it prints. */
import { runPy, type RunResult } from './py';

export interface CodeTest {
  /** What the user types, one entry per input() call. */
  inputs?: string[];
  /** Code run after the student's program (calls to the function they wrote). */
  after?: string;
}

export interface CodeSpec {
  /** 'write': write or fix a program; 'predict': type exactly what the shown program prints. */
  mode: 'write' | 'predict';
  /** Code already in the editor when the question starts. */
  start?: string;
  /** Write mode: tests, the reference solution, and things the code must contain. */
  tests?: CodeTest[];
  ref?: string;
  needs?: { label: string; re: RegExp }[];
  /** Predict mode: what the program prints. */
  out?: string;
}

/** Output compared the forgiving way: trailing spaces and blank lines at the end don't matter. */
export const normOut = (s: string): string =>
  s
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((l) => l.replace(/\s+$/, ''))
    .join('\n')
    .replace(/\n+$/, '');

export type CodeResult =
  | { kind: 'right' }
  | { kind: 'empty' }
  | { kind: 'blank' }
  | { kind: 'error'; test: CodeTest; run: RunResult }
  | { kind: 'wrong'; test: CodeTest; got: string; want: string }
  | { kind: 'needs'; missing: string[] };

const runTest = (src: string, t: CodeTest) => runPy(t.after ? `${src}\n${t.after}` : src, { inputs: t.inputs, prompts: false });

/** What the reference solution prints for each test. */
export const expected = (spec: CodeSpec): string[] => (spec.tests ?? [{}]).map((t) => runTest(spec.ref!, t).out);

export function checkCode(raw: string, spec: CodeSpec): CodeResult {
  if (spec.mode === 'predict') {
    if (!raw.trim()) return { kind: 'empty' };
    return normOut(raw) === normOut(spec.out!) ? { kind: 'right' } : { kind: 'wrong', test: {}, got: raw, want: spec.out! };
  }
  const src = raw.replace(/\t/g, '    ');
  if (!src.trim() || src.trim() === (spec.start ?? '').trim()) return { kind: 'empty' };
  if (src.includes('___')) return { kind: 'blank' };
  const tests = spec.tests ?? [{}];
  const want = expected(spec);
  for (let i = 0; i < tests.length; i++) {
    const r = runTest(src, tests[i]);
    if (r.error) return { kind: 'error', test: tests[i], run: r };
    if (normOut(r.out) !== normOut(want[i])) return { kind: 'wrong', test: tests[i], got: r.out, want: want[i] };
  }
  const code = src.replace(/#.*$/gm, '');
  const missing = (spec.needs ?? []).filter((n) => !n.re.test(code)).map((n) => n.label);
  if (missing.length) return { kind: 'needs', missing };
  return { kind: 'right' };
}

/* ---------------- showing code ---------------- */

const KW = new Set('if elif else for while in def return and or not True False None break continue pass is'.split(' '));
const BI = new Set('print input len range int str float round max min sum abs sorted list type'.split(' '));
export const escHTML = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Light syntax colouring for Python code. */
export function highlight(code: string): string {
  return code.replace(/(#.*$)|([fF]?"(?:[^"\\]|\\.)*"|[fF]?'(?:[^'\\]|\\.)*')|\b(\d+(?:\.\d+)?)\b|\b([A-Za-z_]\w*)\b|([^#"'\w]+)/gm, (m, com, s, num, word, other) => {
    if (com) return `<span class="c-com">${escHTML(com)}</span>`;
    if (s) return `<span class="c-str">${escHTML(s)}</span>`;
    if (num) return `<span class="c-num">${num}</span>`;
    if (word) return KW.has(word) ? `<span class="c-kw">${word}</span>` : BI.has(word) ? `<span class="c-fn">${word}</span>` : word;
    return escHTML(other ?? m);
  });
}

export const codeBlock = (code: string): string => `<pre class="code">${highlight(code)}</pre>`;
export const outBlock = (out: string): string => `<pre class="out">${escHTML(normOut(out)) || '<i>(nothing)</i>'}</pre>`;
