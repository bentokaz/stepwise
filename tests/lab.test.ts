import { describe, expect, it } from 'vitest';
import { LEVELS } from '../src/lab/levels';
import { checkLevel, parseMap, runLab } from '../src/lab/world';

describe.each(LEVELS.map((l) => [l.id, l] as const))('level %s', (_id, lv) => {
  it('the reference solution passes on every map', () => {
    if (lv.sandbox) return;
    const r = checkLevel(lv, lv.ref!);
    expect(r.codeFails).toEqual([]);
    for (const m of r.maps) expect(m.fails, JSON.stringify(m.trace.error)).toEqual([]);
    expect(r.ok).toBe(true);
  });
  it('an empty program does not pass', () => {
    if (lv.sandbox) return;
    expect(checkLevel(lv, lv.starter ?? '').ok).toBe(false);
  });
});

describe('Pip', () => {
  const map = parseMap(['S..#', '....']);
  it('records lines, moves and variables', () => {
    const t = runLab('x = 1\nmove(2)\nx += 1', map);
    expect(t.error).toBeUndefined();
    expect(t.evs.filter((e) => e.k === 'line').map((e) => (e as { line: number }).line)).toEqual([1, 2, 3]);
    expect(t.evs.filter((e) => e.k === 'move')).toHaveLength(2);
    const last = t.evs.filter((e) => e.k === 'line').pop() as { vars: [string, string][] };
    expect(last.vars).toEqual([['x', '1']]);
  });
  it('crashes into walls on the right line', () => {
    const t = runLab('move(1)\nmove(5)', map);
    expect(t.error).toMatchObject({ type: 'Crash', line: 2 });
    expect(t.world.x).toBe(2);
    expect(t.evs.some((e) => e.k === 'bump')).toBe(true);
  });
  it('senses walls and paints', () => {
    const t = runLab('pen_down()\nwhile not wall_ahead():\n    move()\nset_color("red")\nturn_right()\nmove()', map);
    expect(t.error).toBeUndefined();
    expect([...t.world.painted]).toEqual([['0,0', 'blue'], ['1,0', 'blue'], ['2,0', 'red'], ['2,1', 'red']]);
  });
  it('stops a loop that never ends', () => {
    expect(runLab('while True:\n    turn_right()', map).error?.type).toBe('Timeout');
  });
});
