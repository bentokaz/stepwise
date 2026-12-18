/**
 * Merging saves from several browsers.
 *
 * XP and banked breaks are kept as one counter per browser, and only that browser ever changes its
 * own counter. The total is the sum, so joining separate saves adds them up and syncing again (in any
 * order, any number of times) never counts anything twice.
 * Lessons: mastered anywhere = mastered; best results win; the score comes from whoever played last.
 * Settings come from whichever browser saved last.
 */
import { mergeKana, readKana, type KanaSave } from '../kana/memory';
import type { Counter, SaveData, TopicProgress } from '../state';

export interface CloudDoc {
  v: 1;
  devs: Record<string, Counter>;
  /** Settings and when they were last saved. */
  set: Record<string, unknown> & { u: number };
  t: Record<string, TopicProgress>;
  best: { streak: number; stack: number; tap: number; games: Record<string, number> };
  /** Finished Code Lab levels (kept from every browser). */
  lab: string[];
  /** Achievements earned (kept from every browser). */
  badges: string[];
  /** Kana Trainer progress (per kana, whichever browser practised it last). */
  kana?: KanaSave;
}

const SETTINGS = ['topic', 'streak', 'sound', 'screen', 'title', 'accent', 'toolsMin', 'diff', 'archived', 'newRewards', 'workSec', 'pip', 'win'] as const;

/** Brain-break games where a lower score is better (fewest moves, fastest time). */
export const LOWER_IS_BETTER = new Set(['pairs', 'react']);
const better = (id: string, a: number, b: number) => (LOWER_IS_BETTER.has(id) ? Math.min(a, b) : Math.max(a, b));
function mergeGames(a: Record<string, number>, b: Record<string, number>): Record<string, number> {
  const g = { ...a };
  for (const [id, v] of Object.entries(b)) g[id] = g[id] === undefined ? v : better(id, g[id], v);
  return g;
}

const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const sum = (cs: Record<string, Counter>, k: 'xp' | 'breaks') => Object.values(cs).reduce((n, c) => n + c[k], 0);

/** This browser's save as a document (its own counter is the total minus everyone else's). */
export function toDoc(s: SaveData): CloudDoc {
  const set: CloudDoc['set'] = { u: s.u };
  for (const k of SETTINGS) if (s[k] !== undefined) set[k] = s[k];
  const t: CloudDoc['t'] = {};
  for (const [id, p] of Object.entries(s.t)) if (p.seen || p.total || p.done) t[id] = { ...p };
  return {
    v: 1,
    devs: { ...s.others, [s.dev]: { seq: s.seq, xp: s.xp - sum(s.others, 'xp'), breaks: (s.breaks ?? 0) - sum(s.others, 'breaks') } },
    set,
    t,
    best: { streak: s.best, stack: s.bestStack ?? 0, tap: s.bestTap ?? 0, games: { ...(s.bestGames ?? {}) } },
    lab: [...(s.lab?.done ?? [])],
    badges: [...(s.badges ?? [])],
    ...(s.kana ? { kana: structuredClone(s.kana) } : {}),
  };
}

/** Checks a document from the server; throws if it isn't one. */
export function readDoc(raw: unknown): CloudDoc {
  const d = obj(raw);
  if (d.v !== 1) throw new Error('unknown save format');
  const devs: CloudDoc['devs'] = {};
  for (const [id, c] of Object.entries(obj(d.devs))) {
    const o = obj(c);
    devs[id] = { seq: num(o.seq), xp: num(o.xp), breaks: num(o.breaks) };
  }
  const t: CloudDoc['t'] = {};
  for (const [id, p] of Object.entries(obj(d.t))) {
    const o = obj(p);
    t[id] = {
      pts: num(o.pts),
      right: num(o.right),
      total: num(o.total),
      xp: num(o.xp),
      best: num(o.best),
      done: o.done === true,
      seen: o.seen === true,
      u: num(o.u),
    };
  }
  const b = obj(d.best), set = obj(d.set);
  const games: Record<string, number> = {};
  for (const [id, v] of Object.entries(obj(b.games))) if (typeof v === 'number' && Number.isFinite(v) && v > 0) games[id] = v;
  const lab = Array.isArray(d.lab) ? d.lab.filter((x): x is string => typeof x === 'string') : [];
  const badges = Array.isArray(d.badges) ? d.badges.filter((x): x is string => typeof x === 'string') : [];
  const kana = readKana(d.kana);
  return { ...(kana ? { kana } : {}), v: 1, devs, set: { ...set, u: num(set.u) }, t, best: { streak: num(b.streak), stack: num(b.stack), tap: num(b.tap), games }, lab, badges };
}

const newer = (a: Counter, b: Counter) => (b.seq > a.seq || (b.seq === a.seq && b.xp > a.xp) ? b : a);

function mergeTopic(a: TopicProgress, b: TopicProgress): TopicProgress {
  const au = a.u ?? 0, bu = b.u ?? 0;
  return {
    pts: au === bu ? Math.max(a.pts, b.pts) : au > bu ? a.pts : b.pts,
    right: Math.max(a.right, b.right),
    total: Math.max(a.total, b.total),
    xp: Math.max(a.xp, b.xp),
    best: Math.max(a.best, b.best),
    done: a.done || b.done,
    seen: a.seen || b.seen,
    u: Math.max(au, bu),
  };
}

export function mergeDocs(a: CloudDoc, b: CloudDoc): CloudDoc {
  const devs = { ...a.devs };
  for (const [id, c] of Object.entries(b.devs)) devs[id] = devs[id] ? newer(devs[id], c) : c;
  const t = { ...a.t };
  const kana = mergeKana(a.kana, b.kana);
  for (const [id, p] of Object.entries(b.t)) t[id] = t[id] ? mergeTopic(t[id], p) : p;
  return {
    v: 1,
    devs,
    set: b.set.u > a.set.u ? b.set : a.set,
    t,
    best: {
      streak: Math.max(a.best.streak, b.best.streak),
      stack: Math.max(a.best.stack, b.best.stack),
      tap: Math.max(a.best.tap, b.best.tap),
      games: mergeGames(a.best.games, b.best.games),
    },
    lab: [...new Set([...a.lab, ...b.lab])],
    badges: [...new Set([...a.badges, ...b.badges])],
    ...(kana ? { kana } : {}),
  };
}

/** Puts a merged document into this browser's save. `known` says whether a lesson id exists in this version. */
export function applyDoc(s: SaveData, doc: CloudDoc, known: (id: string) => boolean): void {
  const { [s.dev]: own, ...others } = doc.devs;
  s.others = others;
  s.xp = sum(doc.devs, 'xp');
  s.breaks = Math.max(0, sum(doc.devs, 'breaks'));
  if (own) s.seq = Math.max(s.seq, own.seq);
  for (const [id, p] of Object.entries(doc.t)) s.t[id] = { ...p };
  s.best = doc.best.streak;
  s.bestStack = doc.best.stack;
  s.bestTap = doc.best.tap;
  s.bestGames = { ...doc.best.games };
  if (doc.badges.length) s.badges = [...new Set([...(s.badges ?? []), ...doc.badges])];
  if (doc.kana) s.kana = mergeKana(s.kana, structuredClone(doc.kana));
  if (doc.lab.length) {
    const ls = (s.lab ??= { done: [], code: {} });
    ls.done = [...new Set([...ls.done, ...doc.lab])];
  }
  if (doc.set.u > s.u) {
    const rec = s as unknown as Record<string, unknown>;
    for (const k of SETTINGS) {
      const v = doc.set[k];
      if (v === undefined || (rec[k] !== undefined && typeof v !== typeof rec[k]) || Array.isArray(v) !== Array.isArray(rec[k] ?? v)) continue;
      if (k === 'topic' && !known(String(v))) continue;
      if ((k === 'archived' || k === 'newRewards') && !Array.isArray(v)) continue;
      rec[k] = v;
    }
    s.u = doc.set.u;
  }
}
