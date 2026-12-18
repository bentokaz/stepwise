/** Progress saved in this browser's localStorage. */
import type { KanaSave } from './kana/memory';
import { DIFFS, type Diff } from './math/core';
import { TOPICS } from './math/topics';

export interface TopicProgress {
  pts: number;
  right: number;
  total: number;
  xp: number;
  best: number;
  done: boolean;
  seen: boolean;
  /** When this lesson was last played (ms). */
  u?: number;
}

/** One browser's contribution to the totals; only that browser changes it. */
export interface Counter {
  seq: number;
  xp: number;
  breaks: number;
}

export interface SaveData {
  topic: string;
  xp: number;
  streak: number;
  best: number;
  sound: boolean;
  /** Success screen id ('tiles', 'shockwave', …). */
  screen?: string;
  /** Rewards unlocked but not yet seen in the Rewards dialog. */
  newRewards?: string[];
  /** Brain breaks banked, seconds of work towards the next one, and game bests. */
  breaks?: number;
  workSec?: number;
  bestStack?: number;
  bestTap?: number;
  /** Bests for the other brain-break games, by game id. */
  bestGames?: Record<string, number>;
  /** Title reward id. */
  title?: string;
  /** Accent colour id. */
  accent?: string;
  /** Lesson groups moved to the archive. */
  archived?: string[];
  /** Code Lab: finished levels, saved code per level, and the last level open. */
  lab?: { done: string[]; code: Record<string, string>; last?: string };
  /** Achievements earned (ids from badges.ts). */
  badges?: string[];
  /** Kana Trainer: what's remembered and how well. */
  kana?: KanaSave;
  /** Sound played for a right answer (reward id). */
  win?: string;
  /** Pip's colour reward id. */
  pip?: string;
  /** Code Lab replay speed (0 slow … 5 fast). */
  labSpeed?: number;
  /** This browser's id, its save count, and when it last saved. */
  dev: string;
  seq: number;
  u: number;
  /** Other browsers' XP and breaks (already included in xp and breaks). */
  others: Record<string, Counter>;
  /** Chosen difficulty per lesson (medium if not set). */
  diff?: Record<string, Diff>;
  /** Notes/Graph/Examples panel minimised. */
  toolsMin?: boolean;
  /** Progress: medium under the lesson id, others under 'id@easy' / 'id@hard'. */
  t: Record<string, TopicProgress>;
}

/** Tests that are over: archived unless the student brings them back. */
const FINISHED = ['Music in Film test prep', 'Criterion C test prep'];

const newId = () => Array.from({ length: 12 }, () => Math.floor(Math.random() * 36).toString(36)).join('');

const KEY = 'stepwise-v1';

const fresh = (): TopicProgress => ({ pts: 0, right: 0, total: 0, xp: 0, best: 0, done: false, seen: false });

function keyFor(id: string, d: Diff): string {
  return d === 'medium' ? id : `${id}@${d}`;
}

function load(): SaveData {
  const base: SaveData = { topic: TOPICS[0].id, xp: 0, streak: 0, best: 0, sound: true, dev: newId(), seq: 0, u: 0, others: {}, t: {} };
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw) as Partial<SaveData>;
      if (s && typeof s === 'object' && s.t) Object.assign(base, s);
    }
  } catch {
    /* private mode or corrupt data: start fresh */
  }
  for (const t of TOPICS) for (const d of DIFFS) base.t[keyFor(t.id, d)] = { ...fresh(), ...base.t[keyFor(t.id, d)] };
  if (!TOPICS.some((t) => t.id === base.topic)) base.topic = TOPICS[0].id;
  base.accent ??= 'lime';
  base.archived ??= [...FINISHED];
  return base;
}

export const S: SaveData = load();

/** Writes the save. `mine` is false when the change came from the cloud, not from this browser. */
export function save(mine = true): void {
  if (mine) {
    S.seq++;
    S.u = Date.now();
  }
  try {
    localStorage.setItem(KEY, JSON.stringify(S));
  } catch {
    /* storage full or blocked */
  }
}

/** The difficulty chosen for a lesson. */
export const diffOf = (id = S.topic): Diff => {
  const d = S.diff?.[id];
  return d && DIFFS.includes(d) ? d : 'medium';
};
export function setDiff(id: string, d: Diff): void {
  S.diff = { ...S.diff, [id]: d };
  save();
}
/** Progress in a lesson at a difficulty (the chosen one by default). */
export const progress = (id = S.topic, d: Diff = diffOf(id)): TopicProgress => S.t[keyFor(id, d)];

/** Keeps two open tabs in step: when another tab saves, take over its data. */
export function followOtherTabs(changed: () => void): void {
  addEventListener('storage', (e) => {
    if (e.key !== KEY || !e.newValue) return;
    try {
      const s = JSON.parse(e.newValue) as SaveData;
      if (s.dev === S.dev && s.seq > S.seq) {
        Object.assign(S, s);
        changed();
      }
    } catch {
      /* half-written value */
    }
  });
}

// keep the browser id from the very first visit
try {
  if (!localStorage.getItem(KEY)?.includes('"dev"')) save(false);
} catch {
  /* storage blocked */
}
