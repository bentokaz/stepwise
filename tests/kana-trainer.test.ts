import { describe, expect, it } from 'vitest';
import { KANA, LOOKALIKE, WORDS, isKana, kana, units } from '../src/kana/data';
import { Placement, Session, checkTyped, checkWord, countKnown, dueIn, freshKana, gradeRight, gradeWrong, isDue, mergeKana, options, readKana, type KanaSave, type Q } from '../src/kana/memory';

const word = (w: string) => WORDS.find((x) => x.w === w) ?? { w, en: '', units: units(w), script: 'kata' as const };

describe('kana data', () => {
  it('has all of both scripts, each with a tip', () => {
    for (const s of ['hira', 'kata']) {
      const xs = KANA.filter((x) => x.script === s);
      expect(['basic', 'daku', 'combo'].map((set) => xs.filter((x) => x.set === set).length)).toEqual([46, 25, 33]);
    }
    expect(new Set(KANA.map((x) => x.k)).size).toBe(KANA.length);
    for (const x of KANA) expect(x.tip.length, x.k).toBeGreaterThan(10);
    for (const [a, bs] of Object.entries(LOOKALIKE)) for (const b of [a, ...bs]) expect(isKana(b), b).toBe(true);
  });
  it('splits every word into kana it knows', () => {
    for (const w of WORDS) for (const u of w.units) expect(isKana(u) || 'っッー'.includes(u), `${w.w}: ${u}`).toBe(true);
  });
});

describe('checking answers', () => {
  it('reads single kana, with other spellings', () => {
    expect(checkTyped('し', 'shi').kind).toBe('right');
    expect(checkTyped('し', ' SI ').kind).toBe('right');
    expect(checkTyped('ン', 'n').kind).toBe('right');
    expect(checkTyped('シ', 'tsu')).toEqual({ kind: 'wrong', as: 'ツ' });
    expect(checkTyped('し', 'shj').kind).toBe('unclear');
    expect(checkTyped('し', 'し').kind).toBe('unclear');
  });
  it('reads words', () => {
    for (const [w, r] of [['がっこう', 'gakkou'], ['コーヒー', 'koohii'], ['コーヒー', 'ko-hi-'], ['でんしゃ', 'densha'], ['さんぽ', 'sampo'], ['こんにちは', 'konnichiwa'], ['マッチ', 'matchi'], ['きって', 'kitte'], ['ちかてつ', 'tikatetu']])
      expect(checkWord(word(w), r).kind, `${w} ${r}`).toBe('right');
    expect(checkWord(word('ねこ'), 'reko')).toEqual({ kind: 'wrong', missed: ['ね'] });
    expect(checkWord(word('ぎゅうにゅう'), 'gyunyu').kind).toBe('unclear');
    expect(checkWord(word('コーヒー'), 'kohi').kind).toBe('unclear');
    expect(checkWord(word('さかな'), 'xxxxxx')).toEqual({ kind: 'wrong', missed: [] });
  });
  it('accepts the plain reading of every word', () => {
    for (const w of WORDS) {
      const r = w.units.map((u, i) => (isKana(u) ? kana(u).r[0] : u === 'ー' ? '-' : kana(w.units[i + 1]).r[0][0])).join('');
      expect(checkWord(w, r).kind, `${w.w} ${r}`).toBe('right');
    }
  });
});

describe('memory', () => {
  it('spaces reviews out when right and brings them back when wrong', () => {
    const sv = freshKana();
    let now = 1e6;
    const gaps: number[] = [];
    for (let i = 0; i < 7; i++) {
      gradeRight(sv, 'あ', 'type', 3000, now);
      gaps.push(dueIn(sv.c['あ'], now));
      now += gaps[i];
    }
    for (let i = 1; i < gaps.length; i++) expect(gaps[i]).toBeGreaterThan(gaps[i - 1]);
    expect(gaps[6]).toBeGreaterThan(5 * 1440);
    gradeWrong(sv, 'あ', now);
    expect(dueIn(sv.c['あ'], now)).toBeLessThanOrEqual(1440);
  });
  it('offers what you mixed up as an option, never two with the same sound', () => {
    const sv = freshKana();
    gradeWrong(sv, 'ね', 1, 'ま');
    for (let i = 0; i < 20; i++) expect(options(sv, 'ね')).toContain('ま');
    for (const x of KANA) {
      const os = options(sv, x.k);
      expect(os).toHaveLength(4);
      expect(new Set(os.map((o) => kana(o).r[0])).size).toBe(4);
    }
  });
});

/** A pretend student whose real memory follows its own forgetting curve. */
function student(skill: number) {
  const mem = new Map<string, { s: number; t: number }>();
  const left = (m: { s: number; t: number }, now: number) => 1 / (1 + (now - m.t) / 1440 / (9 * m.s));
  return {
    knows: (k: string, now: number) => mem.has(k) && Math.random() < 0.98 * left(mem.get(k)!, now),
    see: (k: string, now: number, ok: boolean) => {
      const m = mem.get(k) ?? { s: 0.002 * skill, t: now };
      mem.set(k, { s: ok ? m.s * (1 + skill * (0.5 + 12 * (1 - left(m, now)))) : Math.max(0.002 * skill, m.s * 0.4), t: now });
    },
  };
}
function study(sv: KanaSave, st: ReturnType<typeof student>, days: number, perDay: number) {
  let asked = 0, right = 0;
  for (let d = 0; d < days; d++) {
    let now = 1e6 + d * 1440;
    for (let r = 0; r < perDay; r++) {
      const ses = new Session(sv);
      let guard = 0;
      while (!ses.over) {
        expect(++guard).toBeLessThan(200);
        const q: Q = ses.next(now);
        now += 0.1;
        if (q.kind === 'teach') {
          st.see(q.k, now, true);
          ses.taught(q.k, false, now);
          continue;
        }
        const ks = q.kind === 'word' ? q.w.units.filter(isKana) : [q.k];
        const bad = ks.filter((k) => !st.knows(k, now));
        const ok = !bad.length || ((q.kind === 'read' || q.kind === 'find') && Math.random() < 1 / q.opts.length);
        ses.answer(q, ok, 3000, now, { missed: bad });
        asked++;
        if (ok) right++;
        for (const k of ks) st.see(k, now, ok || !bad.includes(k));
      }
      now += 5;
    }
  }
  return { met: Object.keys(sv.c).length, rate: right / asked };
}

describe('a round of practice', () => {
  it('teaches the basic hiragana in two weeks, at a success rate that isn’t discouraging', () => {
    const sv: KanaSave = { ...freshKana(), on: ['hira'] };
    const r = study(sv, student(1), 14, 4);
    expect(countKnown(sv, (x) => x.script === 'hira' && x.set === 'basic')).toBeGreaterThanOrEqual(36);
    expect(r.rate).toBeGreaterThan(0.75);
    expect(sv.w).toBeGreaterThan(20);
  });
  it('goes faster for someone who remembers well than for someone who forgets quickly', () => {
    const run = (skill: number) => {
      let sum = 0;
      for (let i = 0; i < 8; i++) sum += study({ ...freshKana(), on: ['hira'] }, student(skill), 2, 4).met;
      return sum / 8;
    };
    expect(run(1.6)).toBeGreaterThan(run(0.25) * 1.2);
  });
  it('puts two mixed-up kana side by side', () => {
    const sv: KanaSave = { ...freshKana(), on: ['kata'] };
    for (const k of ['シ', 'ツ', 'ア', 'イ', 'ウ']) sv.c[k] = [0.5, 1e6, 3, 3, 1];
    const ses = new Session(sv);
    ses.answer({ kind: 'type', k: 'シ' }, false, 3000, 1e6, { as: 'ツ' });
    const seen: Q[] = [];
    for (let i = 0; i < 16; i++) {
      const q = ses.next(1e6);
      seen.push(q);
      if (q.kind === 'teach') ses.taught(q.k, false, 1e6);
      else ses.answer(q, true, 3000, 1e6);
    }
    expect(seen.filter((q) => q.kind === 'find' && q.pair && [...q.opts].sort().join('') === 'シツ')).toHaveLength(2);
    expect(sv.conf).toEqual({}); // told apart, so no longer listed as a mix-up
  });
});

describe('someone who gets everything wrong', () => {
  it('isn’t asked the same few kana over and over', () => {
    let again = 0;
    for (let run = 0; run < 30; run++) {
      const sv: KanaSave = { ...freshKana(), on: ['kata'] };
      for (const x of KANA.filter((y) => y.script === 'kata' && y.set === 'basic').slice(0, 20)) sv.c[x.k] = [1, 1e6, 3, 3, 1];
      const ses = new Session(sv), times = new Map<string, number>();
      let last = '', guard = 0;
      while (!ses.over) {
        expect(++guard).toBeLessThan(100);
        const q = ses.next(1e6 + guard);
        if (q.kind === 'teach') {
          if (q.again) again++;
          ses.taught(q.k, false, 1e6 + guard);
          last = '';
          continue;
        }
        const k = q.kind === 'word' ? q.w.w : q.k;
        expect(k).not.toBe(last);
        last = k;
        times.set(k, (times.get(k) ?? 0) + 1);
        ses.answer(q, false, 3000, 1e6 + guard, { as: q.kind === 'find' ? q.opts.find((o) => o !== q.k) : 'ラ', missed: q.kind === 'word' ? q.w.units : [] });
      }
      expect(Math.max(...times.values())).toBeLessThanOrEqual(6);
    }
    expect(again).toBeGreaterThan(0); // shown again after a few misses
  });
});

describe('quick check', () => {
  const run = (knows: (k: string) => boolean) => {
    const sv = freshKana(), p = new Placement(sv, 'hira');
    while (!p.done) p.answer(knows(p.current()), 1e6);
    return { sv, p };
  };
  it('stops early for a beginner', () => {
    const { sv, p } = run(() => false);
    expect(p.asked).toBe(4);
    expect(Object.keys(sv.c)).toHaveLength(0);
  });
  it('skips teaching what you know, and checks the unasked ones soon', () => {
    const first = ['hira-a', 'hira-ka', 'hira-sa'];
    const { sv, p } = run((k) => first.includes(kana(k).row));
    expect(p.asked).toBe(10);
    expect(Object.keys(sv.c).sort()).toEqual(KANA.filter((x) => first.includes(x.row)).map((x) => x.k).sort());
    expect(Object.values(sv.c).filter((c) => isDue(c, 1e6 + 720))).toHaveLength(9);
  });
});

describe('saving', () => {
  it('keeps the latest result for each kana from two browsers, in any order', () => {
    const a: KanaSave = { ...freshKana(), u: 5, on: ['hira'], w: 3 }, b: KanaSave = { ...freshKana(), u: 9, on: ['kata'], w: 1 };
    a.c = { あ: [1, 5, 2, 2, 1], い: [2, 5, 2, 2, 1] };
    b.c = { あ: [0.1, 9, 3, 2, 1], ア: [1, 9, 1, 1, 1] };
    const m = mergeKana(a, b)!;
    expect(m).toEqual(mergeKana(b, a));
    expect(m.c).toEqual({ あ: b.c['あ'], い: a.c['い'], ア: b.c['ア'] });
    expect([m.w, m.on]).toEqual([3, ['kata']]);
    expect(readKana(JSON.parse(JSON.stringify(m)))).toEqual(m);
    expect(readKana({ c: { zz: [1], あ: 'x' } })!.c).toEqual({});
  });
});
