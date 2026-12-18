/**
 * Achievements: badges for things you do (mastering lessons, hard mode, streaks, Code Lab, game bests),
 * not just XP. Once earned they stay earned. Some rewards are locked behind a badge instead of XP.
 */
import { findTopic } from '../math/topics';
import { LEVELS } from '../lab/levels';
import { countKnown } from '../kana/memory';
import type { Kana } from '../kana/data';
import { S } from '../state';

export interface Badge {
  id: string;
  name: string;
  desc: string;
  /** Progress towards the goal: [have, need]. */
  progress: () => [number, number];
}

const mastered = (suffix?: '@hard') =>
  Object.entries(S.t).filter(([k, p]) => p.done && !!findTopic(k.split('@')[0]) && (suffix ? k.endsWith(suffix) : true)).length;
const groups = () => new Set(Object.entries(S.t).filter(([, p]) => p.done).map(([k]) => findTopic(k.split('@')[0])?.group).filter(Boolean)).size;
const labDone = () => (S.lab?.done ?? []).filter((id) => LEVELS.some((l) => l.id === id && !l.sandbox)).length;
const LAB_TOTAL = LEVELS.filter((l) => !l.sandbox).length;
const game = (id: string) => S.bestGames?.[id] ?? 0;
const kana = (pick?: (x: Kana) => boolean) => countKnown(S.kana, pick);
/** For lower-is-better games: 1 when the best beats the target (and has been played). */
const under = (id: string, target: number): [number, number] => [game(id) > 0 && game(id) <= target ? 1 : 0, 1];

export const BADGES: Badge[] = [
  { id: 'b-first', name: 'First mastery', desc: 'Master your first lesson.', progress: () => [mastered(), 1] },
  { id: 'b-ten', name: 'Ten down', desc: 'Master 10 lessons (any difficulty).', progress: () => [mastered(), 10] },
  { id: 'b-25', name: 'Quarter century', desc: 'Master 25 lessons.', progress: () => [mastered(), 25] },
  { id: 'b-50', name: 'Half century', desc: 'Master 50 lessons.', progress: () => [mastered(), 50] },
  { id: 'b-100', name: 'Centurion', desc: 'Master 100 lessons.', progress: () => [mastered(), 100] },
  { id: 'b-hard5', name: 'Hard hitter', desc: 'Master 5 lessons on Hard.', progress: () => [mastered('@hard'), 5] },
  { id: 'b-hard15', name: 'Hardcore', desc: 'Master 15 lessons on Hard.', progress: () => [mastered('@hard'), 15] },
  { id: 'b-hard40', name: 'Brutal', desc: 'Master 40 lessons on Hard.', progress: () => [mastered('@hard'), 40] },
  { id: 'b-subjects', name: 'All-rounder', desc: 'Master lessons in 5 different sections.', progress: () => [groups(), 5] },
  { id: 'b-streak10', name: 'On fire', desc: 'Get 10 right in a row.', progress: () => [S.best, 10] },
  { id: 'b-streak25', name: 'Unstoppable', desc: 'Get 25 right in a row.', progress: () => [S.best, 25] },
  { id: 'b-streak50', name: 'Untouchable', desc: 'Get 50 right in a row.', progress: () => [S.best, 50] },
  { id: 'b-lab1', name: 'Hello, world', desc: 'Finish your first Code Lab level.', progress: () => [labDone(), 1] },
  { id: 'b-lab-half', name: 'Bug squasher', desc: 'Finish half the Code Lab levels.', progress: () => [labDone(), Math.ceil(LAB_TOTAL / 2)] },
  { id: 'b-lab-all', name: 'Pip’s best friend', desc: 'Finish every Code Lab level.', progress: () => [labDone(), LAB_TOTAL] },
  { id: 'b-kana10', name: 'First strokes', desc: 'Know 10 kana in the Kana Trainer.', progress: () => [kana(), 10] },
  { id: 'b-hira', name: 'Hiragana reader', desc: 'Know all 46 basic hiragana.', progress: () => [kana((x) => x.script === 'hira' && x.set === 'basic'), 46] },
  { id: 'b-kata', name: 'Katakana reader', desc: 'Know all 46 basic katakana.', progress: () => [kana((x) => x.script === 'kata' && x.set === 'basic'), 46] },
  { id: 'b-words', name: 'Bookworm', desc: 'Read 100 words in the Kana Trainer.', progress: () => [S.kana?.w ?? 0, 100] },
  { id: 'b-kana-all', name: 'Kana master', desc: 'Know all 208 kana, in both scripts.', progress: () => [kana(), 208] },
  { id: 'b-xp10k', name: 'Five figures', desc: 'Reach 10,000 XP.', progress: () => [S.xp, 10000] },
  { id: 'b-xp25k', name: 'Dedicated', desc: 'Reach 25,000 XP.', progress: () => [S.xp, 25000] },
  { id: 'b-snake', name: 'Snake charmer', desc: 'Score 40 in Snake.', progress: () => [game('snake'), 40] },
  { id: 'b-dodge', name: 'Slippery', desc: 'Score 500 in Dodge.', progress: () => [game('dodge'), 500] },
  { id: 'b-echo', name: 'Elephant memory', desc: 'Reach 12 in Echo.', progress: () => [game('echo'), 12] },
  { id: 'b-pairs', name: 'Sharp eye', desc: 'Find all pairs in 20 flips or fewer.', progress: () => under('pairs', 20) },
  { id: 'b-react', name: 'Lightning', desc: 'Average under 250 ms in Reaction.', progress: () => under('react', 249) },
  { id: 'b-stack', name: 'Skyscraper', desc: 'Stack 30 blocks.', progress: () => [S.bestStack ?? 0, 30] },
];

export const findBadge = (id: string): Badge | undefined => BADGES.find((b) => b.id === id);
export const hasBadge = (id: string): boolean => (S.badges ?? []).includes(id);

/** Records newly earned badges; returns their ids. */
export function earnBadges(): string[] {
  const have = new Set(S.badges ?? []);
  const fresh = BADGES.filter((b) => !have.has(b.id) && (([a, n]) => a >= n)(b.progress())).map((b) => b.id);
  if (fresh.length) S.badges = [...have, ...fresh];
  return fresh;
}
