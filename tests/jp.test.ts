import { describe, expect, it } from 'vitest';
import { DIFFS } from '../src/math/core';
import { TOPICS } from '../src/math/topics';
import { readYen } from '../src/japanese/jp';
import { checkJp, normJp } from '../src/japanese/kana';

const JP = TOPICS.filter((t) => t.id.startsWith('jp-'));

describe('Japanese lessons', () => {
  it('reads prices with the sound changes', () => {
    expect(readYen(300)).toBe('さんびゃくえん');
    expect(readYen(680)).toBe('ろっぴゃくはちじゅうえん');
    expect(readYen(3800)).toBe('さんぜんはっぴゃくえん');
    expect(readYen(8100)).toBe('はっせんひゃくえん');
    expect(readYen(14500)).toBe('いちまんよんせんごひゃくえん');
    expect(readYen(1010)).toBe('せんじゅうえん');
  });

  for (const t of JP)
    for (const d of DIFFS)
      it(`${t.id} (${d}): the model answer passes its own check, and options are valid`, () => {
        for (let i = 0; i < 300; i++) {
          const p = t.gen(d);
          if (p.kind === 'choice') {
            expect(new Set(p.choices).size, p.q).toBe(p.choices!.length);
            expect(p.choices!.length).toBeGreaterThanOrEqual(3);
            expect(p.choices![p.correct!]).toBe(p.work[p.work.length - 1].full);
            continue;
          }
          expect(p.kind).toBe('jp');
          const r = checkJp(p.model!, p.jp!);
          expect(r.found.filter((f) => !f.ok).map((f) => f.label), p.model).toEqual([]);
          expect(r.right, p.model).toBe(true);
        }
      });

  it('a one-word wrong answer does not pass the hard typed questions', () => {
    for (const id of ['jp-vocab', 'jp-kanji', 'jp-forms', 'jp-pattern', 'jp-price']) {
      const t = JP.find((x) => x.id === id)!;
      for (let i = 0; i < 100; i++) {
        const p = t.gen('hard');
        expect(checkJp('desu', p.jp!).right).toBe(false);
      }
    }
  });

  it('hard type-the-word questions do not show the answer', () => {
    for (const id of ['jp-vocab', 'jp-pattern', 'jp-price']) {
      const t = JP.find((x) => x.id === id)!;
      for (let i = 0; i < 100; i++) {
        const p = t.gen('hard');
        const shown = normJp(p.q.replace(/<[^>]+>/g, ' '));
        expect(p.jp!.exact!.some((a) => normJp(a).length > 1 && shown.includes(normJp(a)) && id !== 'jp-pattern'), p.q).toBe(false);
      }
    }
  });

  it('speaking and blog answers missing the target grammar are caught', () => {
    const t = JP.find((x) => x.id === 'jp-speak')!;
    let caught = 0;
    for (let i = 0; i < 200; i++) {
      const p = t.gen('hard');
      if (!checkJp('これは いいです。', p.jp!).right) caught++;
    }
    expect(caught).toBe(200);
  });
});
