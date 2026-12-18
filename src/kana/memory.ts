/**
 * How the Kana Trainer decides what to ask.
 *
 * Every kana has a memory strength `s`: the number of days until you'd have about a 90% chance of
 * still knowing it. A right answer makes it stronger (more if you were about to forget it, if you had
 * to type it, or if you were quick), and a wrong one makes it much weaker. The next question is
 * whatever you're closest to forgetting. New kana only arrive while you're keeping up, real words
 * appear as soon as you can read every kana in them, and kana you mix up are put side by side.
 */
import { KANA, LOOKALIKE, WORDS, isKana, kana, type Kana, type Script, type Word } from './data';

/** [strength in days, last seen (minutes since 1970), times asked, times right, ease] */
export type Card = [s: number, t: number, n: number, right: number, ease: number];
export interface KanaSave {
  c: Record<string, Card>;
  /** How well this person holds on to things compared with the model (1 = as expected). */
  f: number;
  /** Mix-ups: 'シツ' → how many times シ was read as ツ. */
  conf: Record<string, number>;
  /** The last answers (1 right, 0 wrong). */
  acc: number[];
  /** Scripts being practised. */
  on: Script[];
  /** Words read correctly. */
  w: number;
  /** Usual answer time in ms for choosing and typing. */
  ms: [number, number];
  /** When this was last practised (minutes). */
  u: number;
}
export const freshKana = (): KanaSave => ({ c: {}, f: 1, conf: {}, acc: [], on: [], w: 0, ms: [4000, 5000], u: 0 });

const DAY = 1440;
const MIN = 1 / DAY;
/** Below this a kana is still being learned (an hour). */
const WEAK = 60 * MIN;
export const KNOWN = 1;
const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
const round = (x: number) => Number(x.toPrecision(4));

/** The chance you still remember it, 0 to 1 (forgetting is fast at first, then slows down). */
export const recall = (c: Card, now: number): number => 1 / (1 + Math.max(0, now - c[1]) / DAY / (9 * c[0]));
/** Minutes until it's due. */
export const dueIn = (c: Card, now: number): number => c[1] + c[0] * DAY - now;
export const isDue = (c: Card, now: number): boolean => dueIn(c, now) <= 0;

export type Strength = 'new' | 'learning' | 'shaky' | 'good' | 'solid';
export function strength(c: Card | undefined): Strength {
  if (!c) return 'new';
  return c[0] < 0.25 ? 'learning' : c[0] < KNOWN ? 'shaky' : c[0] < 14 ? 'good' : 'solid';
}
export const countKnown = (k: KanaSave | undefined, pick: (x: Kana) => boolean = () => true): number => KANA.filter((x) => pick(x) && (k?.c[x.k]?.[0] ?? 0) >= KNOWN).length;

export type Kind = 'read' | 'find' | 'type' | 'word';
const POWER: Record<Kind, number> = { read: 0.8, find: 0.9, type: 1.4, word: 1.1 };

/** A right answer: how much stronger depends on how close it was to being forgotten. */
export function gradeRight(sv: KanaSave, k: string, kind: Kind, ms: number, now: number): void {
  const c = (sv.c[k] ??= [MIN, now, 0, 0, 1]);
  const R = recall(c, now);
  const usual = sv.ms[kind === 'read' || kind === 'find' ? 0 : 1];
  const speed = kind === 'word' ? 1 : ms < usual * 0.7 ? 1.2 : ms > usual * 2 ? 0.65 : 1;
  const early = c[0] < 0.5;
  // learn this person's own forgetting speed from the reviews that really test it
  if (!early && (kind === 'type' || kind === 'word')) sv.f = round(clamp(sv.f + 0.12 * (1 - R), 0.6, 1.8));
  const gain = POWER[kind] * speed * c[4] * sv.f * (0.35 + 6.5 * (1 - R)) * (early ? 4 : 1);
  sv.c[k] = [round(Math.min(180, c[0] * (1 + Math.min(gain, early ? 30 : 2.5)))), now, c[2] + 1, c[3] + 1, round(Math.min(1.4, c[4] + 0.03))];
}
export function gradeWrong(sv: KanaSave, k: string, now: number, mixedWith?: string): void {
  const c = (sv.c[k] ??= [MIN, now, 0, 0, 1]);
  if (c[0] >= 0.5) sv.f = round(clamp(sv.f - 0.12 * recall(c, now), 0.6, 1.8));
  const s = c[0] < 0.5 ? Math.max(MIN, c[0] * 0.2) : clamp(c[0] * 0.15, 10 * MIN, 1);
  sv.c[k] = [round(s), now, c[2] + 1, c[3], round(Math.max(0.5, c[4] - 0.15))];
  if (mixedWith && mixedWith !== k && isKana(mixedWith)) {
    sv.conf[k + mixedWith] = (sv.conf[k + mixedWith] ?? 0) + 1;
    const o = sv.c[mixedWith];
    if (o) sv.c[mixedWith] = [round(Math.max(MIN, o[0] * 0.7)), o[1], o[2], o[3], o[4]];
  }
}
const accuracy = (sv: KanaSave): number => (sv.acc.length < 5 ? 0.85 : sv.acc.reduce((a, b) => a + b, 0) / sv.acc.length);

/** How many half-learned kana you can juggle at once: more when you're getting things right. */
export function juggle(sv: KanaSave): number {
  const a = accuracy(sv);
  return a >= 0.95 ? 7 : a >= 0.88 ? 5 : a >= 0.8 ? 4 : a >= 0.7 ? 3 : a >= 0.6 ? 2 : 1;
}

/* ---------------- checking typed answers ---------------- */

const READINGS = new Set(KANA.flatMap((x) => x.r));
export type Typed = { kind: 'right' } | { kind: 'wrong'; as?: string } | { kind: 'unclear'; why: string };
const LONG: Record<string, string> = { ā: 'aa', â: 'aa', ī: 'ii', î: 'ii', ū: 'uu', û: 'uu', ē: 'ee', ê: 'ee', ō: 'ou', ô: 'ou' };
const tidy = (raw: string) =>
  raw
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[āâīîūûēêōô]/g, (c) => LONG[c])
    .replace(/[\s'’.]/g, '');

/** One typed reading. Anything that isn't a real kana sound is treated as a slip, not a mistake. */
export function checkTyped(k: string, raw: string): Typed {
  const s = tidy(raw);
  if (!s) return { kind: 'unclear', why: 'Type how it sounds in English letters, or press “I don’t know”.' };
  if (/[^a-z]/.test(s)) return { kind: 'unclear', why: 'Type the sound in English letters, like “ka”.' };
  const x = kana(k);
  if (x.r.includes(s)) return { kind: 'right' };
  if (!READINGS.has(s)) return { kind: 'unclear', why: `“${s}” isn’t a kana sound. Check your typing.` };
  const same = KANA.filter((y) => y.script === x.script);
  return { kind: 'wrong', as: (same.find((y) => y.r[0] === s) ?? same.find((y) => y.r.includes(s)))?.k };
}

/** Ways to type unit i of a word. */
function ways(us: string[], i: number): string[] {
  const u = us[i];
  if (u === 'っ' || u === 'ッ') {
    const next = us[i + 1];
    if (!next || !isKana(next)) return [];
    const rs = kana(next).r;
    return [...new Set([...rs.map((r) => r[0]), ...(rs.some((r) => r.startsWith('ch')) ? ['t'] : [])])];
  }
  if (u === 'ー') {
    const p = us[i - 1], v = p && isKana(p) ? kana(p).r[0].slice(-1) : '';
    return [v, v === 'o' ? 'u' : '', '-'].filter(Boolean);
  }
  if (u === 'ん' || u === 'ン') return ['nn', 'n', 'm'];
  // は at the end of こんにちは is said "wa"
  return kana(u).r.concat(u === 'は' && i === us.length - 1 && us.length > 3 ? ['wa'] : []);
}
/** A typed word. Wrong answers say which kana were misread, so only those get weaker. */
export function checkWord(w: Word, raw: string): { kind: 'right' } | { kind: 'wrong'; missed: string[] } | { kind: 'unclear'; why: string } {
  const s = tidy(raw), us = w.units, N = us.length, L = s.length;
  if (!s) return { kind: 'unclear', why: 'Type how the word sounds, or press “I don’t know”.' };
  if (/[^a-z-]/.test(s)) return { kind: 'unclear', why: 'Type the word in English letters, like “neko”.' };
  // the cheapest way to line the letters up with the kana
  const cost = Array.from({ length: N + 1 }, () => new Array<number>(L + 1).fill(Infinity));
  const from = Array.from({ length: N + 1 }, () => new Array<[number, boolean]>(L + 1));
  cost[0][0] = 0;
  for (let i = 0; i < N; i++) {
    const ok = ways(us, i);
    for (let j = 0; j <= L; j++) {
      if (cost[i][j] === Infinity) continue;
      const go = (to: number, c: number, hit: boolean) => {
        if (to > L || cost[i][j] + c >= cost[i + 1][to]) return;
        cost[i + 1][to] = cost[i][j] + c;
        from[i + 1][to] = [j, hit];
      };
      for (const r of ok) if (s.startsWith(r, j)) go(j + r.length, 0, true);
      // leaving out a long vowel is a small slip, not a misread kana
      for (let n = 0; n <= 4; n++) go(j + n, n ? 1 : i && /[ーうい]/.test(us[i]) ? 0.4 : 1.2, false);
    }
  }
  if (cost[N][L] === 0) return { kind: 'right' };
  if (cost[N][L] === Infinity) return { kind: 'wrong', missed: [] };
  const missed: string[] = [];
  let onlyLong = true;
  for (let i = N, j = L; i > 0; i--) {
    const [pj, hit] = from[i][j];
    if (!hit) {
      missed.unshift(us[i - 1]);
      if (pj !== j || i === 1 || !/[ーうい]/.test(us[i - 1])) onlyLong = false;
    }
    j = pj;
  }
  // only a long vowel was left out (kohi for コーヒー): the kana were read, so ask again
  if (onlyLong) return { kind: 'unclear', why: 'Very close. Type every sound, including the long one: that vowel gets typed too.' };
  // mostly wrong means it was a guess: don't blame single kana
  return { kind: 'wrong', missed: missed.length > Math.ceil(N / 2) ? [] : missed.filter(isKana) };
}

/* ---------------- choosing the next question ---------------- */

export type Q =
  | { kind: 'teach'; k: string; again?: boolean }
  | { kind: 'read' | 'find'; k: string; opts: string[]; pair?: boolean }
  | { kind: 'type'; k: string }
  | { kind: 'word'; w: Word };

const shuffle = <T>(a: T[]): T[] => {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
};
const sameSound = (a: string, b: string) => kana(a).r[0] === kana(b).r[0];

/** Wrong options: first what you've mixed it up with, then look-alikes, then others you've met. */
export function options(sv: KanaSave, k: string, n = 4): string[] {
  const x = kana(k);
  const mixed = Object.entries(sv.conf)
    .filter(([p]) => p.startsWith(k) && isKana(p.slice(k.length)))
    .sort((a, b) => b[1] - a[1])
    .map(([p]) => p.slice(k.length));
  const alike = shuffle(LOOKALIKE[k] ?? []).slice(0, 2);
  const peers = shuffle(KANA.filter((y) => y.script === x.script && y.set === x.set).map((y) => y.k));
  const out = [k];
  for (const o of [...mixed.slice(0, 2), ...alike, ...peers.filter((p) => sv.c[p]), ...peers])
    if (out.length < n && kana(o).script === x.script && !out.some((p) => sameSound(p, o))) out.push(o);
  return shuffle(out);
}

export const ROUND = 20;

export class Session {
  /** Questions answered so far (being shown a new kana doesn't count). */
  asked = 0;
  right = 0;
  met: string[] = [];
  missed = new Map<string, number>();
  private queue: { at: number; k: string; q: () => Q }[] = [];
  private recent: string[] = [];
  private words: string[] = [];
  private sinceNew = 99;
  private sinceWord = 0;

  constructor(
    /** Replaced by the page if another tab or the cloud changes the save mid-round. */
    public sv: KanaSave,
    readonly length = ROUND,
  ) {}

  get over(): boolean {
    return this.asked >= this.length;
  }
  private active(): Kana[] {
    return KANA.filter((x) => this.sv.on.includes(x.script));
  }
  private ask(k: string): Q {
    const [s, , , right] = this.sv.c[k] ?? [0, 0, 0, 0];
    // easy recognition first, then recalling it, then mostly typing
    if (s < 3 * MIN || (s < 15 * MIN && right < 3)) return { kind: 'read', k, opts: options(this.sv, k) };
    return Math.random() < (s < 0.25 ? 0.4 : 0.2) ? { kind: 'find', k, opts: options(this.sv, k) } : { kind: 'type', k };
  }
  /** A word you can probably read, preferring one with kana you're closer to forgetting. */
  private word(now: number): Word | undefined {
    const chance = (w: Word) => w.units.reduce((n, u) => n * (isKana(u) ? recall(this.sv.c[u], now) : 1), 1);
    const ok = WORDS.filter((w) => this.sv.on.includes(w.script) && !this.words.includes(w.w) && w.units.every((u) => !isKana(u) || (this.sv.c[u]?.[0] ?? 0) >= WEAK) && chance(w) >= 0.75);
    const score = (w: Word) => {
      const ks = w.units.filter(isKana);
      return ks.reduce((n, k) => n + 1 - recall(this.sv.c[k], now), 0) / ks.length + Math.random() * 0.08 + Math.min(ks.length, 4) * 0.01;
    };
    return ok.map((w) => [w, score(w)] as const).sort((a, b) => b[1] - a[1])[0]?.[0];
  }

  next(now: number): Q {
    const q = this.choose(now);
    this.sinceNew = q.kind === 'teach' ? 0 : this.sinceNew + 1;
    if (q.kind === 'word') {
      this.sinceWord = 0;
      this.words = [...this.words, q.w.w].slice(-25);
    } else {
      this.sinceWord++;
      this.recent = [...this.recent, q.k].slice(-2);
    }
    return q;
  }

  private choose(now: number): Q {
    const sv = this.sv;
    // never the kana just asked (unless it was only being shown)
    const last = this.sinceNew ? this.recent[this.recent.length - 1] : '';
    const i = this.queue.findIndex((x) => x.at <= this.asked && x.k !== last);
    if (i >= 0) return this.queue.splice(i, 1)[0].q();

    const all = this.active();
    const cards = all.filter((x) => sv.c[x.k]);
    const free = cards.filter((x) => !this.recent.includes(x.k) && (this.missed.get(x.k) ?? 0) < 5 && !this.queue.some((y) => y.k === x.k));
    const byRisk = (a: Kana, b: Kana) => recall(sv.c[a.k], now) - recall(sv.c[b.k], now) || sv.c[a.k][0] - sv.c[b.k][0];
    const due = free.filter((x) => isDue(sv.c[x.k], now)).sort(byRisk);
    const weak = cards.filter((x) => sv.c[x.k][0] < WEAK);
    const fresh = all.find((x) => !sv.c[x.k]);

    // new kana: only while you're keeping up, with a few questions in between
    if (fresh && weak.length < juggle(sv) && due.length <= 12 && (this.sinceNew >= 2 || cards.length < 2) && this.asked < this.length - 2) return { kind: 'teach', k: fresh.k };
    const w = this.sinceWord >= 4 || (this.sinceWord >= 1 && !due.length && !weak.length) ? this.word(now) : undefined;
    if (w) return { kind: 'word', w };
    if (due.length) return this.ask(due[0].k);
    // nothing is due: whatever is weakest
    const pool = free.length ? free : cards;
    if (pool.length) return this.ask([...pool].sort(byRisk)[0].k);
    return { kind: 'teach', k: (fresh ?? KANA[0]).k };
  }

  /** A new kana has been shown. `knew` skips the beginner steps: it still gets checked straight away. */
  taught(k: string, knew: boolean, now: number): void {
    // shown again after several misses: its history stays
    if (!this.sv.c[k]) {
      this.sv.c[k] = [knew ? 0.3 : MIN, now, 0, 0, 1];
      this.met.push(k);
    }
    this.queue.push(knew ? { at: this.asked, k, q: () => ({ kind: 'type', k }) } : { at: this.asked + 1, k, q: () => ({ kind: 'read', k, opts: options(this.sv, k) }) });
  }

  /** Marks an answer. `as` is the kana it was mistaken for; `missed` the misread kana in a word. */
  answer(q: Exclude<Q, { kind: 'teach' }>, right: boolean, ms: number, now: number, extra: { as?: string; missed?: string[] } = {}): void {
    const sv = this.sv;
    this.asked++;
    sv.acc = [...sv.acc, right ? 1 : 0].slice(-20);
    sv.u = now;
    if (right) this.right++;
    if (q.kind === 'word') {
      if (right) sv.w++;
      for (const k of new Set(q.w.units.filter(isKana))) {
        if (right) gradeRight(sv, k, 'word', ms, now);
        else if (extra.missed?.includes(k)) this.slip(k, now);
      }
      return;
    }
    if (!right) return this.slip(q.k, now, extra.as, q.kind === 'find' && q.pair);
    // telling a mixed-up pair apart clears one mix-up
    if (q.kind === 'find' && q.pair) {
      const p = q.k + q.opts.find((o) => o !== q.k);
      if (sv.conf[p] > 1) sv.conf[p]--;
      else delete sv.conf[p];
    }
    gradeRight(sv, q.k, q.kind, ms, now);
    // long pauses (a phone call) shouldn't count as your normal speed
    const i = q.kind === 'type' ? 1 : 0;
    if (ms < 20000) sv.ms[i] = Math.round(sv.ms[i] * 0.9 + ms * 0.1);
  }
  private slip(k: string, now: number, as?: string, inPair = false) {
    gradeWrong(this.sv, k, now, as);
    const times = (this.missed.get(k) ?? 0) + 1;
    this.missed.set(k, times);
    // one follow-up per kana at a time, and after a few misses it's left for the next round
    if (times > 4 || this.queue.some((x) => x.k === k)) return;
    if (times === 3) this.queue.push({ at: this.asked + 2, k, q: () => ({ kind: 'teach', k, again: true }) });
    else if (!inPair && as && as !== k && kana(as).script === kana(k).script && !sameSound(as, k)) {
      const side = (x: string) => (): Q => ({ kind: 'find', k: x, opts: shuffle([k, as]), pair: true });
      this.queue.push({ at: this.asked + 2, k, q: side(k) }, { at: this.asked + 5, k: as, q: side(as) });
    } else this.queue.push({ at: this.asked + 3, k, q: () => this.ask(k) });
  }
}

/* ---------------- the quick check: finds where you are ---------------- */

/** Asks two kana from each row; stops once two rows in a row are completely unknown. */
export class Placement {
  private rows: Kana[][];
  private at = 0;
  private picks: Kana[] = [];
  private results: boolean[] = [];
  private blanks = 0;
  done = false;
  asked = 0;

  constructor(
    private sv: KanaSave,
    readonly script: Script,
  ) {
    const all = KANA.filter((x) => x.script === script && !'をヲぢづヂヅ'.includes(x.k));
    const by = (xs: Kana[]) => [...new Set(xs.map((x) => x.row))].map((r) => xs.filter((x) => x.row === r));
    const combos = by(all.filter((x) => x.set === 'combo'));
    this.rows = [...by(all.filter((x) => x.set !== 'combo')), combos.slice(0, 4).flat(), combos.slice(4, 8).flat(), combos.slice(8).flat()];
    this.deal();
  }
  private deal() {
    this.picks = shuffle(this.rows[this.at]).slice(0, 2);
    this.results = [];
  }
  get progress(): number {
    return (this.at + this.results.length / 2) / this.rows.length;
  }
  current(): string {
    return this.picks[this.results.length].k;
  }
  answer(right: boolean, now: number): void {
    this.results.push(right);
    this.asked++;
    if (this.results.length < this.picks.length) return;
    const good = this.results.filter(Boolean).length;
    const set = (k: string, s: number, daysAgo: number) => {
      this.sv.c[k] ??= [s, now - daysAgo * DAY, 1, 1, 1];
    };
    // kana that were answered are trusted; the rest of a known row gets checked soon
    this.picks.forEach((x, i) => this.results[i] && set(x.k, good === 2 ? 4 : 1.5, 0));
    if (good === 2) for (const x of this.rows[this.at]) set(x.k, 1.5, 1.2);
    this.blanks = good ? 0 : this.blanks + 1;
    this.at++;
    if (this.blanks >= 2 || this.at >= this.rows.length) {
      this.done = true;
      this.sv.u = now;
    } else this.deal();
  }
}

/* ---------------- saving ---------------- */

const num = (v: unknown, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
/** Checks kana progress from the cloud; undefined if there isn't any. */
export function readKana(raw: unknown): KanaSave | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const o = raw as Record<string, unknown>, out = freshKana();
  for (const [k, c] of Object.entries((o.c as object) ?? {}))
    if (isKana(k) && Array.isArray(c) && num(c[0]) > 0) out.c[k] = [num(c[0]), num(c[1]), num(c[2]), num(c[3]), clamp(num(c[4], 1), 0.5, 1.4)];
  for (const [k, v] of Object.entries((o.conf as object) ?? {})) if (num(v) > 0) out.conf[k] = num(v);
  out.f = clamp(num(o.f, 1), 0.6, 1.8);
  out.acc = Array.isArray(o.acc) ? o.acc.map((x) => (x ? 1 : 0)).slice(-20) : [];
  out.on = Array.isArray(o.on) ? o.on.filter((x): x is Script => x === 'hira' || x === 'kata') : [];
  out.w = num(o.w);
  if (Array.isArray(o.ms)) out.ms = [clamp(num(o.ms[0], 4000), 500, 20000), clamp(num(o.ms[1], 5000), 500, 20000)];
  out.u = num(o.u);
  return out;
}
/** Two browsers' progress: for each kana, whichever was practised last. */
export function mergeKana(a: KanaSave | undefined, b: KanaSave | undefined): KanaSave | undefined {
  if (!a || !b) return a ?? b;
  const late = b.u > a.u ? b : a;
  const c = { ...a.c };
  for (const [k, v] of Object.entries(b.c)) if (!c[k] || v[1] > c[k][1] || (v[1] === c[k][1] && v[2] > c[k][2])) c[k] = v;
  return { c, f: late.f, conf: late.conf, acc: late.acc, on: late.on, w: Math.max(a.w, b.w), ms: late.ms, u: late.u };
}
