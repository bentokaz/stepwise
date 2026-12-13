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

describe('helpful output messages', () => {
  it('explains printing instead of saying', () => {
    const lv = LEVELS.find((l) => l.id === 'countdown')!;
    const r = checkLevel(lv, 'for i in range(5, 0, -1):\n    move(1)\n    print(i)\nprint("Liftoff!")');
    const fails = r.maps[0].fails.join(' ');
    expect(fails).toContain('extra line');
    expect(fails).toContain('say(…)');
  });
  it('points at the first wrong line', () => {
    const lv = LEVELS.find((l) => l.id === 'countdown')!;
    const r = checkLevel(lv, 'for i in range(5):\n    print(i)\n    move(1)\nsay("Liftoff!")');
    expect(r.maps[0].fails.join(' ')).toContain('line 1 is “0” but should be “5”');
  });
});

describe('harder levels are honest', () => {
  const lv = (id: string) => LEVELS.find((l) => l.id === id)!;
  it('the old maze trick fails on the real mazes', () => {
    expect(checkLevel(lv('bigmaze'), lv('maze').ref!).ok).toBe(false);
  });
  it('max() is banned when finding the biggest', () => {
    const r = checkLevel(lv('biggest'), 'move(max(scan()))');
    expect(r.maps.every((m) => m.ok)).toBe(true);
    expect(r.codeFails.join()).toContain('max()');
    expect(r.ok).toBe(false);
  });
  it('code written for one map fails on the others', () => {
    expect(checkLevel(lv('directions'), 'move()\nmove()\nmove()\nturn_right()\nmove()\nmove()\nturn_left()\nmove()\nmove()').ok).toBe(false);
  });
});

describe('tips for common mistakes', () => {
  it('explains comparing scan() to one word', () => {
    const lv = LEVELS.find((l) => l.id === 'directions')!;
    const r = checkLevel(lv, 'if scan() == "forward":\n    move()\nelif scan() == "right":\n    turn_right()\nelse:\n    turn_left()');
    expect(r.ok).toBe(false);
    expect(r.tips.join()).toContain('whole list');
    expect(r.codeFails.join()).toContain('for loop');
  });
});
