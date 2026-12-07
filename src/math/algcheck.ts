/**
 * Checks a typed expression or equation against the right one: any equivalent form counts
 * (order, brackets expanded or not, both sides multiplied by the same number).
 */
import { compile } from './expr';

export interface AlgTarget {
  /** The right answer in x: an expression, or for equations "left − right". */
  target: string;
  /** The letter the question uses; any single letter is accepted. */
  letter: string;
  eq: boolean;
  /** Numbers from the sentence (shown in the working; not required in the typed answer). */
  needs: number[];
}

export type AlgResult = { ok: true; right: boolean } | { ok: false; why: string };

const PTS = [-2.3171, 0.7129, 1.9313, 4.4167, 7.2911]; // awkward values, so no answer is ever exactly zero at one
const close = (a: number, b: number) => Math.abs(a - b) <= 1e-7 * Math.max(1, Math.abs(a), Math.abs(b));

/** Top-level terms of an expression, for checking it is fully simplified. */
function terms(s: string): string[] {
  const out: string[] = [];
  let depth = 0, cur = '';
  for (const ch of s) {
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (depth === 0 && (ch === '+' || ch === '-') && cur.trim()) {
      out.push(cur);
      cur = '';
    }
    cur += ch;
  }
  if (cur.trim()) out.push(cur);
  return out;
}

export function checkAlg(raw: string, t: AlgTarget): AlgResult {
  const s = raw.replace(/[−–]/g, '-').replace(/\s+/g, '').toLowerCase();
  if (!s) return { ok: false, why: 'empty' };
  const letters = [...new Set(s.match(/[a-z]/g) ?? [])];
  if (letters.length > 1) return { ok: false, why: 'Use just one letter for the unknown.' };
  const sx = letters.length ? s.split(letters[0]).join('x') : s;
  const sides = sx.split('=');
  if (t.eq && sides.length !== 2) return { ok: false, why: 'An equation needs one = sign, like 2(x + 7) = 13.' };
  if (!t.eq && sides.length !== 1) return { ok: false, why: 'Just the simplified expression, no = sign.' };
  let f: (v: number) => number;
  try {
    const parts = sides.map((p) => compile(p));
    if (parts.some((p) => !p)) return { ok: false, why: 'Something is missing on one side.' };
    f = t.eq ? (v) => parts[0]!(v) - parts[1]!(v) : parts[0]!;
  } catch {
    return { ok: false, why: t.eq ? 'I couldn’t read that. Type it like 2(x + 7) = 13.' : 'I couldn’t read that. Type it like 3x − 5.' };
  }
  const g = compile(t.target)!;
  if (t.eq) {
    // "x = 4" or "3x = 12" is the solution, not the equation from the sentence
    const lone = (q: string) => /^-?\d*\.?\d*\*?x$/.test(q), bare = (q: string) => !q.includes('x');
    // the same equation if one side-difference is a constant multiple of the other
    const ratios = PTS.map((p) => f(p) / g(p));
    const right = ratios.every((r) => Number.isFinite(r) && r !== 0 && close(r, ratios[0]));
    if (right && ((lone(sides[0]) && bare(sides[1])) || (lone(sides[1]) && bare(sides[0]))))
      return { ok: false, why: 'That’s the solution. Write the equation straight from the sentence instead, before solving.' };
    return { ok: true, right };
  }
  const right = PTS.every((p) => close(f(p), g(p)));
  if (right) {
    const ts = terms(sx);
    const xs = ts.filter((q) => q.includes('x')).length, ks = ts.length - xs;
    if (sx.includes('(') || xs > 1 || ks > 1) return { ok: false, why: 'Right value, but it isn’t fully simplified yet: combine the like terms.' };
  }
  return { ok: true, right };
}
