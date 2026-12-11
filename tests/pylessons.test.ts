import { describe, expect, it } from 'vitest';
import { DIFFS } from '../src/math/core';
import { PY_TOPICS } from '../src/code/lessons';
import { checkCode } from '../src/code/check';

const RUNS = 300;

describe.each(PY_TOPICS.flatMap((t) => DIFFS.map((d) => [t.id, d, t] as const)))('%s (%s)', (id, d, t) => {
  it('has an intro', () => expect(t.intro).toBeTruthy());

  it('model answers pass their own checks, and the starting code does not', () => {
    for (let i = 0; i < RUNS; i++) {
      const p = t.gen(d);
      if (p.kind === 'choice') continue;
      expect(p.kind).toBe('code');
      const spec = p.code!;
      if (spec.mode === 'predict') {
        expect(spec.out!.length).toBeGreaterThan(0);
        expect(checkCode(spec.out!, spec).kind).toBe('right');
        continue;
      }
      const r = checkCode(spec.ref!, spec);
      expect(r.kind, `${spec.ref}\n${JSON.stringify(r)}`).toBe('right');
      if (d === 'medium' && id !== 'py-debug') expect(spec.start).toContain('___');
      if (spec.start) expect(checkCode(spec.start, spec).kind, spec.start).not.toBe('right');
    }
  });
});

describe('checking code', () => {
  const spec = PY_TOPICS.find((t) => t.id === 'py-input')!;
  it('accepts different correct programs and input prompts', () => {
    for (let i = 0; i < 50; i++) {
      const p = spec.gen('hard');
      if (!p.code!.ref!.includes('Hello, {name}')) continue;
      expect(checkCode('n = input("What is your name? ")\nprint("Hello, " + n + "!")', p.code!).kind).toBe('right');
      expect(checkCode('n = input()\nprint("Hello, " + n)', p.code!).kind).toBe('wrong');
      expect(checkCode('print("Hello, " + nam + "!")', p.code!).kind).toBe('error');
      return;
    }
  });
});
