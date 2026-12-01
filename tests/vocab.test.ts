import { describe, expect, it } from 'vitest';
import { DIFFS } from '../src/math/core';
import { METHODS, TYPE_IT, explainTask } from '../src/math/vocab';
import { pointsFound, type Written } from '../src/music/written';

const missing = (w: Pick<Written, 'points'>, text: string) => pointsFound(w.points, text).filter((f) => !f.ok).map((f) => f.label);

describe('maths vocabulary', () => {
  it('every model answer uses all its words', () => {
    for (const m of METHODS) expect(missing(m, m.model), m.name).toEqual([]);
    for (const w of TYPE_IT) expect(missing(w, w.model), w.model).toEqual([]);
    for (const d of DIFFS)
      for (let i = 0; i < 50; i++) {
        const w = explainTask(d);
        expect(missing(w, w.model)).toEqual([]);
      }
  });
  it('type-the-word questions do not give the word away', () => {
    for (const w of TYPE_IT) expect(missing(w, w.q.replace(/<[^>]+>/g, ' ')), w.q).toHaveLength(1);
  });
  it('hard explains all three methods', () => {
    expect(explainTask('hard').points.length).toBeGreaterThan(12);
  });
});
