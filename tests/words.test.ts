import { describe, expect, it } from 'vitest';
import { checkAlg, type AlgTarget } from '../src/math/algcheck';
import { DIFFS } from '../src/math/core';
import { TOPICS } from '../src/math/topics';

/** The model answer as a student would type it (fraction markup → (a)/(b), minus signs → -). */
const plain = (html: string) =>
  html
    .replace(/<span class="fr"><span class="fn">(.*?)<\/span><span class="fd">(.*?)<\/span><\/span>/g, '($1)/($2)')
    .replace(/<[^>]+>/g, '')
    .replace(/−/g, '-');
const eq = (needs: number[], target: string): AlgTarget => ({ target, letter: 'x', eq: true, needs });
const ex = (target: string): AlgTarget => ({ target, letter: 'x', eq: false, needs: [] });

describe('typed algebra', () => {
  it('accepts any equivalent form of the equation', () => {
    const t = eq([2, 7, 13], '2*(x+7)-13');
    for (const s of ['2(x+7)=13', '13 = 2(x + 7)', '2x+14=13', '4(x+7)=26', '2(n+7)=13', '2(x + 7) − 13 = 0']) expect(checkAlg(s, t), s).toEqual({ ok: true, right: true });
  });
  it('marks a wrong equation wrong, and refuses the solved answer without using a try', () => {
    const t = eq([5, 9], 'x+5-9');
    expect(checkAlg('5x=9', t)).toEqual({ ok: true, right: false });
    expect(checkAlg('x-5=9', t)).toEqual({ ok: true, right: false });
    expect(checkAlg('x=4', t).ok).toBe(false);
    expect(checkAlg('4=x', t).ok).toBe(false);
    expect(checkAlg('3x=12', eq([], '3*x-5-7')).ok).toBe(false);
    expect(checkAlg('5x=9', t)).toEqual({ ok: true, right: false });
    expect(checkAlg('x+5', t).ok).toBe(false);
    expect(checkAlg('x+y=9', t).ok).toBe(false);
    expect(checkAlg('2(x+=9', t).ok).toBe(false);
  });
  it('like terms: any order counts, unsimplified does not', () => {
    const t = ex('(-4)*x+(-5)');
    for (const s of ['-4n-5', '-5-4n', '−4k − 5']) expect(checkAlg(s, t), s).toEqual({ ok: true, right: true });
    expect(checkAlg('n+4-9-5n', t).ok).toBe(false);
    expect(checkAlg('-4(n+1)-1', t).ok).toBe(false);
    expect(checkAlg('-4n+5', t)).toEqual({ ok: true, right: false });
  });
});

describe('word problem lessons', () => {
  for (const id of ['wp-like', 'wp-form'])
    for (const d of DIFFS)
      it(`${id} ${d}: the model answer passes its own check`, () => {
        const t = TOPICS.find((x) => x.id === id)!;
        for (let i = 0; i < 400; i++) {
          const p = t.gen(d);
          if (p.kind === 'choice') {
            expect(p.choices![p.correct!]).toBe(p.model ?? p.choices![p.correct!]);
            continue;
          }
          expect(checkAlg(plain(p.model!), p.alg!), plain(p.model!)).toEqual({ ok: true, right: true });
        }
      });

  it('easy words → equations: exactly one option matches', () => {
    const t = TOPICS.find((x) => x.id === 'wp-form')!;
    for (let i = 0; i < 300; i++) {
      const p = t.gen('easy');
      const target = p.work[1].full!;
      expect(p.choices!.filter((c) => c === target)).toHaveLength(1);
    }
  });

  it('every story answer is the number its working ends on', () => {
    const t = TOPICS.find((x) => x.id === 'wp-solve')!;
    for (const d of DIFFS)
      for (let i = 0; i < 400; i++) {
        const p = t.gen(d);
        const last = p.work[p.work.length - 1].full!.replace('−', '-');
        expect(Number(last), p.q).toBeCloseTo(p.ans.n / p.ans.d, 6);
        expect(p.q).not.toMatch(/NaN|undefined/);
      }
  });
});
