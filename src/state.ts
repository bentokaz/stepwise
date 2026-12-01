/** Progress saved in this browser's localStorage. */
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
  /** Title reward id. */
  title?: string;
  /** Accent colour id. */
  accent?: string;
  /** Chosen difficulty per lesson (medium if not set). */
  diff?: Record<string, Diff>;
  /** Notes/Graph/Examples panel minimised. */
  toolsMin?: boolean;
  /** Progress: medium under the lesson id, others under 'id@easy' / 'id@hard'. */
  t: Record<string, TopicProgress>;
}

const KEY = 'stepwise-v1';

const fresh = (): TopicProgress => ({ pts: 0, right: 0, total: 0, xp: 0, best: 0, done: false, seen: false });

function keyFor(id: string, d: Diff): string {
  return d === 'medium' ? id : `${id}@${d}`;
}

function load(): SaveData {
  const base: SaveData = { topic: TOPICS[0].id, xp: 0, streak: 0, best: 0, sound: true, t: {} };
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
  return base;
}

export const S: SaveData = load();

export function save(): void {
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
