import { describe, expect, it } from 'vitest';
import { EASY_WRITTEN, HARD } from '../src/music/film';
import { ESSAYS, RECALL, pointsFound } from '../src/music/written';

describe('written answers', () => {
  const all = [...RECALL, ...ESSAYS, ...Object.entries(HARD).filter(([id]) => id !== 'mus-mix').flatMap(([, ws]) => ws), ...Object.values(EASY_WRITTEN).flat()];
  for (const w of all)
    it(`the model answer covers every key point: ${w.q.replace(/<[^>]+>/g, '').slice(0, 50)}`, () => {
      const found = pointsFound(w.points, w.model);
      expect(found.filter((f) => !f.ok).map((f) => f.label)).toEqual([]);
      const n = w.model.split(/\s+/).length, [lo, hi] = w.words ?? [4, Infinity];
      expect(n).toBeGreaterThanOrEqual(lo);
      expect(n).toBeLessThanOrEqual(hi);
    });

  it('hard vocabulary questions don’t contain their own answer', () => {
    for (const w of HARD['mus-vocab']) expect(pointsFound(w.points, w.q.replace(/<[^>]+>/g, ' '))[0].ok, w.q).toBe(false);
  });

  it('a vague answer does not pass', () => {
    const w = ESSAYS[0];
    expect(pointsFound(w.points, 'The music is scary and good.').every((f) => f.ok)).toBe(false);
  });

  it('matches word starts, ignoring case and punctuation', () => {
    const pts = [{ label: 'synch', any: ['synchron'] }];
    expect(pointsFound(pts, 'It was SYNCHRONISED!')[0].ok).toBe(true);
    expect(pointsFound(pts, 'unsynchronised')[0].ok).toBe(false);
  });
});
