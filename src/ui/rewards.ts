/**
 * What XP is for: levels, and rewards that unlock as your total XP grows
 * (success screens and accent colours). XP is never spent, so unlocks are permanent.
 * Rewards live on the lessons page only: during a lesson nothing here pops up,
 * and new unlocks are announced when the lesson is finished.
 */
import { S, save } from '../state';
import { $ } from './dom';
import { bigWin, type Screen } from './fx';
import { setWin, sfx, type WinSound } from './sound';
import { BADGES, earnBadges, findBadge, hasBadge } from './badges';

export interface Reward {
  id: string;
  kind: 'screen' | 'accent' | 'title' | 'pip' | 'sound';
  name: string;
  /** XP needed (ignored when `need` is set). */
  xp: number;
  /** An achievement that unlocks it instead of XP. */
  need?: string;
  desc: string;
  /** Accent swatch colours [light, dark]; Pip colours use the first. */
  colors?: [string, string];
}

export const REWARDS: Reward[] = [
  { id: 'tiles', kind: 'screen', name: 'Tile flood', xp: 0, desc: 'Square tiles flood out from your answer.' },
  { id: 'shockwave', kind: 'screen', name: 'Shockwave', xp: 75, desc: 'Diamonds burst out in rings.' },
  { id: 'stripes', kind: 'screen', name: 'Stripes', xp: 200, desc: 'Slanted bars sweep across.' },
  { id: 'rain', kind: 'screen', name: 'Block rain', xp: 350, desc: 'Columns drop in and fall away.' },
  { id: 'blinds', kind: 'screen', name: 'Blinds', xp: 550, desc: 'Slats flip open from the middle.' },
  { id: 'curtain', kind: 'screen', name: 'Curtain', xp: 900, desc: 'Two halves meet, then lift away.' },
  { id: 'checker', kind: 'screen', name: 'Checkerboard', xp: 1300, desc: 'Half the squares pop, then the rest.' },
  { id: 'bars', kind: 'screen', name: 'Bars', xp: 1800, desc: 'Bars slide in from both sides.' },
  { id: 'pixels', kind: 'screen', name: 'Pixel dissolve', xp: 2500, desc: 'The screen fizzes in pixel by pixel.' },
  { id: 'wipe', kind: 'screen', name: 'Diagonal wipe', xp: 3500, desc: 'One huge slanted sweep, corner to corner.' },
  { id: 'iris', kind: 'screen', name: 'Iris', xp: 5000, desc: 'A circle opens out from your answer, ringed in colour.' },
  { id: 'spiral', kind: 'screen', name: 'Spiral', xp: 6500, desc: 'Tiles sweep round in a spiral.' },
  { id: 'zipper', kind: 'screen', name: 'Zipper', xp: 8500, desc: 'Teeth close in from the top and bottom.' },
  { id: 'ripple', kind: 'screen', name: 'Ripple', xp: 12000, desc: 'Rings of colour ripple out from your answer.' },
  { id: 'mosaic', kind: 'screen', name: 'Mosaic', xp: 0, need: 'b-hard15', desc: 'Spinning tiles in every shade.' },
  { id: 'fireworks', kind: 'screen', name: 'Fireworks', xp: 0, need: 'b-streak25', desc: 'Bursts of squares go off all over the screen.' },
  { id: 'wave', kind: 'screen', name: 'Wave', xp: 10500, desc: 'A rolling wave rises from below.' },
  { id: 'doors', kind: 'screen', name: 'Four doors', xp: 15000, desc: 'Four panels slam shut, then part.' },
  { id: 'cascade', kind: 'screen', name: 'Cascade', xp: 20000, desc: 'Tiles flip over, one diagonal at a time.' },
  { id: 'brush', kind: 'screen', name: 'Brush strokes', xp: 0, need: 'b-hira', desc: 'Wide strokes, like painting a kana.' },
  { id: 'lime', kind: 'accent', name: 'Lime', xp: 0, desc: 'The original.', colors: ['#D2F26A', '#C9EE5A'] },
  { id: 'sky', kind: 'accent', name: 'Sky', xp: 150, desc: 'A bright, clear blue.', colors: ['#8FD3FF', '#7CC8F8'] },
  { id: 'mint', kind: 'accent', name: 'Mint', xp: 275, desc: 'Fresh and calm.', colors: ['#8EF0C8', '#7AE6BA'] },
  { id: 'coral', kind: 'accent', name: 'Coral', xp: 450, desc: 'Warm and punchy.', colors: ['#FFB199', '#FF9F85'] },
  { id: 'rose', kind: 'accent', name: 'Rose', xp: 650, desc: 'Soft pink.', colors: ['#FFB3D1', '#FF9EC4'] },
  { id: 'violet', kind: 'accent', name: 'Violet', xp: 800, desc: 'For the dedicated.', colors: ['#D3B8FF', '#C4A3FF'] },
  { id: 'gold', kind: 'accent', name: 'Gold', xp: 1500, desc: 'Shiny.', colors: ['#FFD45E', '#FFCB3D'] },
  { id: 'ocean', kind: 'accent', name: 'Ocean', xp: 2100, desc: 'Deep-sea cyan.', colors: ['#6FE3EA', '#5CD9E1'] },
  { id: 'peach', kind: 'accent', name: 'Peach', xp: 2800, desc: 'Soft orange.', colors: ['#FFC98B', '#FFBE75'] },
  { id: 'ruby', kind: 'accent', name: 'Ruby', xp: 4000, desc: 'Bold red.', colors: ['#FF8A98', '#FF7A8A'] },
  { id: 'ice', kind: 'accent', name: 'Ice', xp: 5000, desc: 'Pale and cool.', colors: ['#BFE9FF', '#B0E2FF'] },
  { id: 'platinum', kind: 'accent', name: 'Platinum', xp: 7500, desc: 'For the very few.', colors: ['#E6E9EC', '#DCE1E5'] },
  { id: 'lavender', kind: 'accent', name: 'Lavender', xp: 9000, desc: 'Calm purple-blue.', colors: ['#C9C2FF', '#BBB2FF'] },
  { id: 'lemon', kind: 'accent', name: 'Lemon', xp: 11000, desc: 'Sharp and sunny.', colors: ['#F7EE6B', '#F2E85A'] },
  { id: 'bubblegum', kind: 'accent', name: 'Bubblegum', xp: 14000, desc: 'Loud pink.', colors: ['#FF9FE0', '#FF8CD8'] },
  { id: 'jade', kind: 'accent', name: 'Jade', xp: 18000, desc: 'Deep green stone.', colors: ['#7FE0A8', '#6ED69A'] },
  { id: 'aurora', kind: 'accent', name: 'Aurora', xp: 0, need: 'b-50', desc: 'Northern-lights green.', colors: ['#A6FFDF', '#93F7D3'] },
  { id: 'sunset', kind: 'accent', name: 'Sunset', xp: 0, need: 'b-subjects', desc: 'Orange sky.', colors: ['#FFAE70', '#FFA05C'] },
  { id: 'mango', kind: 'accent', name: 'Mango', xp: 10000, desc: 'Ripe and bright.', colors: ['#FFC247', '#FFB92E'] },
  { id: 'glacier', kind: 'accent', name: 'Glacier', xp: 16000, desc: 'Cold blue-green.', colors: ['#A5EDEE', '#93E4E6'] },
  { id: 'orchid', kind: 'accent', name: 'Orchid', xp: 22000, desc: 'Rich purple-pink.', colors: ['#EBA6FF', '#E394FC'] },
  { id: 'sakura', kind: 'accent', name: 'Sakura', xp: 0, need: 'b-kana10', desc: 'Cherry-blossom pink.', colors: ['#FFC9DC', '#FFB9D1'] },
  { id: 'matcha', kind: 'accent', name: 'Matcha', xp: 0, need: 'b-kata', desc: 'Green tea.', colors: ['#C3DB8B', '#B5D078'] },
  { id: 't-new', kind: 'title', name: 'Newcomer', xp: 0, desc: 'Everyone starts somewhere.' },
  { id: 't-learner', kind: 'title', name: 'Learner', xp: 100, desc: 'Getting going.' },
  { id: 't-focused', kind: 'title', name: 'Locked in', xp: 300, desc: 'Staying on task.' },
  { id: 't-solver', kind: 'title', name: 'Problem solver', xp: 600, desc: 'Nothing gets past you.' },
  { id: 't-scholar', kind: 'title', name: 'Scholar', xp: 1000, desc: 'Serious study.' },
  { id: 't-ace', kind: 'title', name: 'Ace', xp: 1600, desc: 'Right first time.' },
  { id: 't-expert', kind: 'title', name: 'Expert', xp: 2400, desc: 'You know this stuff.' },
  { id: 't-master', kind: 'title', name: 'Master', xp: 3500, desc: 'Lessons fear you.' },
  { id: 't-legend', kind: 'title', name: 'Legend', xp: 5000, desc: 'People talk about you.' },
  { id: 't-grand', kind: 'title', name: 'Grandmaster', xp: 7500, desc: 'Almost the top.' },
  { id: 't-mythic', kind: 'title', name: 'Mythic', xp: 10000, desc: 'Almost nobody gets here.' },
  { id: 't-immortal', kind: 'title', name: 'Immortal', xp: 13000, desc: 'You just keep going.' },
  { id: 't-cosmic', kind: 'title', name: 'Cosmic', xp: 17000, desc: 'Out of this world.' },
  { id: 't-beyond', kind: 'title', name: 'Beyond', xp: 25000, desc: 'Past the top.' },
  { id: 't-coder', kind: 'title', name: 'Coder', xp: 0, need: 'b-lab-all', desc: 'Finished every Code Lab level.' },
  { id: 't-hardcore', kind: 'title', name: 'Hardcore', xp: 0, need: 'b-hard15', desc: 'Hard mode is your normal mode.' },
  { id: 't-untouchable', kind: 'title', name: 'Untouchable', xp: 0, need: 'b-streak50', desc: '50 in a row.' },
  { id: 't-allround', kind: 'title', name: 'Polymath', xp: 0, need: 'b-subjects', desc: 'Good at everything.' },
  { id: 't-veteran', kind: 'title', name: 'Veteran', xp: 11500, desc: 'You’ve seen it all.' },
  { id: 't-titan', kind: 'title', name: 'Titan', xp: 15000, desc: 'Hard to shift.' },
  { id: 't-infinite', kind: 'title', name: 'Infinite', xp: 35000, desc: 'There is no top.' },
  { id: 't-centurion', kind: 'title', name: 'Centurion', xp: 0, need: 'b-100', desc: '100 lessons mastered.' },
  { id: 't-reader', kind: 'title', name: 'Bookworm', xp: 0, need: 'b-words', desc: '100 Japanese words read.' },
  { id: 't-sensei', kind: 'title', name: 'Sensei', xp: 0, need: 'b-kana-all', desc: 'Every kana, known.' },
  { id: 'pip-teal', kind: 'pip', name: 'Classic Pip', xp: 0, desc: 'The original teal.', colors: ['#12a594', '#12a594'] },
  { id: 'pip-blue', kind: 'pip', name: 'Blue Pip', xp: 500, desc: 'Cool blue.', colors: ['#3e63dd', '#3e63dd'] },
  { id: 'pip-red', kind: 'pip', name: 'Red Pip', xp: 1500, desc: 'Fast-looking.', colors: ['#e5484d', '#e5484d'] },
  { id: 'pip-purple', kind: 'pip', name: 'Purple Pip', xp: 3000, desc: 'Royal.', colors: ['#8e4ec6', '#8e4ec6'] },
  { id: 'pip-pink', kind: 'pip', name: 'Pink Pip', xp: 6000, desc: 'Bright pink.', colors: ['#e93d82', '#e93d82'] },
  { id: 'pip-orange', kind: 'pip', name: 'Orange Pip', xp: 12000, desc: 'Safety orange.', colors: ['#f76b15', '#f76b15'] },
  { id: 'pip-gold', kind: 'pip', name: 'Gold Pip', xp: 0, need: 'b-lab-all', desc: 'For finishing every Code Lab level.', colors: ['#f5c518', '#f5c518'] },
  { id: 'pip-ghost', kind: 'pip', name: 'Ghost Pip', xp: 0, need: 'b-hard15', desc: 'Pale and spooky.', colors: ['#e8ecef', '#e8ecef'] },
  { id: 'pip-shadow', kind: 'pip', name: 'Shadow Pip', xp: 0, need: 'b-streak50', desc: 'Dark as night.', colors: ['#2b2f33', '#2b2f33'] },
  { id: 'pip-lime', kind: 'pip', name: 'Lime Pip', xp: 9500, desc: 'Zesty.', colors: ['#a5d62a', '#a5d62a'] },
  { id: 'pip-bronze', kind: 'pip', name: 'Bronze Pip', xp: 16500, desc: 'Solid metal.', colors: ['#b0713a', '#b0713a'] },
  { id: 'pip-sakura', kind: 'pip', name: 'Sakura Pip', xp: 0, need: 'b-hira', desc: 'For reading hiragana.', colors: ['#ffb3cc', '#ffb3cc'] },
  { id: 'pip-ice', kind: 'pip', name: 'Ice Pip', xp: 0, need: 'b-react', desc: 'Lightning-fast and cool.', colors: ['#9bdcf5', '#9bdcf5'] },
  { id: 'win-classic', kind: 'sound', name: 'Classic', xp: 0, desc: 'The original rising notes.' },
  { id: 'win-chime', kind: 'sound', name: 'Chime', xp: 400, desc: 'Two clear notes.' },
  { id: 'win-marimba', kind: 'sound', name: 'Marimba', xp: 1200, desc: 'Soft and woody.' },
  { id: 'win-retro', kind: 'sound', name: 'Retro', xp: 3000, desc: 'Old-computer beeps.' },
  { id: 'win-bells', kind: 'sound', name: 'Bells', xp: 6000, desc: 'Ringing, with a shimmer on top.' },
  { id: 'win-synth', kind: 'sound', name: 'Synth', xp: 10000, desc: 'A buzzy run upwards.' },
  { id: 'win-music', kind: 'sound', name: 'Music box', xp: 13500, desc: 'Small and sparkly.' },
  { id: 'win-koto', kind: 'sound', name: 'Koto', xp: 0, need: 'b-kana10', desc: 'A plucked Japanese scale.' },
  { id: 'win-fanfare', kind: 'sound', name: 'Fanfare', xp: 0, need: 'b-25', desc: 'For 25 lessons mastered.' },
];

/** Level from total XP: each level needs 25 more XP than the last (100, 125, 150, …). */
export function level(xp: number): { lvl: number; into: number; need: number } {
  let lvl = 1, need = 100, left = xp;
  while (left >= need) {
    left -= need;
    lvl++;
    need += 25;
  }
  return { lvl, into: left, need };
}

export const unlocked = (r: Reward, xp = S.xp): boolean => (r.need ? hasBadge(r.need) : xp >= r.xp);
const lockText = (r: Reward) => (r.need ? `Unlocks with the achievement “${findBadge(r.need)?.name}”` : `Unlocks at ${r.xp} XP (${r.xp - S.xp} to go)`);

/** The success screen to play (falls back to tiles if the saved one isn't unlocked). */
export function currentScreen(): Screen {
  const r = REWARDS.find((x) => x.kind === 'screen' && x.id === S.screen && unlocked(x));
  return (r?.id ?? 'tiles') as Screen;
}

/** The title shown with your level: the one you picked, or your best unlocked. */
export function currentTitle(): string {
  const titles = REWARDS.filter((r) => r.kind === 'title' && unlocked(r));
  // the one you picked, or else your highest XP title (achievement titles are only ever picked)
  return (titles.find((r) => r.id === S.title) ?? titles.filter((r) => !r.need).sort((a, b) => b.xp - a.xp)[0]).name;
}

/** Applies the equipped accent colour to the page. */
export function applyAccent(): void {
  const r = REWARDS.find((x) => x.id === S.accent && x.kind === 'accent' && unlocked(x));
  const root = document.documentElement.style;
  if (!r || r.id === 'lime') {
    applyPip();
    for (const p of ['--lime', '--lime-soft', '--on-lime']) root.removeProperty(p);
    return;
  }
  const dark =
    document.documentElement.dataset.theme === 'dark' ||
    (document.documentElement.dataset.theme !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
  applyPip();
  const c = r.colors![dark ? 1 : 0];
  root.setProperty('--lime', c);
  root.setProperty('--lime-soft', `color-mix(in srgb, ${c} ${dark ? 18 : 35}%, var(--surface))`);
  root.setProperty('--on-lime', '#131a1a');
}

const currentSound = (): WinSound => (REWARDS.find((x) => x.kind === 'sound' && x.id === S.win && unlocked(x))?.id ?? 'win-classic') as WinSound;

/** Pip's colour in the Code Lab, and the right-answer sound. */
function applyPip(): void {
  setWin(currentSound());
  const r = REWARDS.find((x) => x.id === S.pip && x.kind === 'pip' && unlocked(x));
  if (r && r.id !== 'pip-teal') document.documentElement.style.setProperty('--pip', r.colors![0]);
  else document.documentElement.style.removeProperty('--pip');
}

/** Records rewards newly unlocked by going from `before` to `after` XP; they're announced after the lesson. */
export function checkUnlocks(before: number, after: number): Reward[] {
  const fresh = REWARDS.filter((r) => !r.need && r.xp > before && r.xp <= after);
  if (fresh.length) {
    S.newRewards = [...new Set([...(S.newRewards ?? []), ...fresh.map((r) => r.id)])];
    save();
  }
  return fresh;
}

/** Records achievements earned since last time, and the rewards they unlock. */
export function checkBadges(): void {
  const fresh = earnBadges();
  if (!fresh.length) return;
  const gifts = REWARDS.filter((r) => r.need && fresh.includes(r.need)).map((r) => r.id);
  S.newRewards = [...new Set([...(S.newRewards ?? []), ...fresh, ...gifts])];
  save();
}

/** Unlocks (and achievements) not yet seen in the Rewards dialog. */
export const newRewards = (): { name: string }[] =>
  (S.newRewards ?? []).map((id) => REWARDS.find((r) => r.id === id) ?? findBadge(id)).filter((x): x is NonNullable<typeof x> => !!x);

/** Lessons page: a corner note about unseen unlocks. */
export function toastNew(): void {
  checkBadges();
  const rs = newRewards();
  document.querySelectorAll('.toast').forEach((t) => t.remove());
  if (!rs.length) return;
  const t = document.createElement('button');
  t.className = 'toast';
  t.innerHTML = `<span class="eyebrow">New reward${rs.length > 1 ? 's' : ''} unlocked</span><b>${rs.map((r) => r.name).join(', ')}</b><span class="sub">Tap to open Rewards.</span>`;
  t.onclick = () => {
    t.remove();
    openRewards();
  };
  document.body.appendChild(t);
  t.animate([{ transform: 'translateY(20px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, delay: 300, fill: 'both' });
  setTimeout(() => t.remove(), 9000);
}

/** Header chip: "Lv 3". */
export function levelLabel(): string {
  return `Lv ${level(S.xp).lvl}`;
}

let onChange: () => void = () => {};
export function initRewards(changed: () => void): void {
  onChange = changed;
  applyAccent();
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyAccent);
  document.addEventListener('click', (e) => {
    if ((e.target as Element).closest('[data-rewards]')) {
      sfx.tap();
      openRewards();
    }
  });
  $('#rwd').addEventListener('click', (e) => {
    const el = e.target as Element;
    if (el === $('#rwd') || el.closest('[data-close]')) return closeRewards();
    const b = el.closest<HTMLElement>('[data-rid]');
    const tb = el.closest<HTMLElement>('[data-rtab]');
    if (tb) {
      tab = tb.dataset.rtab as Tab;
      sfx.tap();
      renderRewards();
      $<HTMLElement>(`#rwd [data-rtab="${tab}"]`).focus();
      return;
    }
    if (!b) return;
    const r = REWARDS.find((x) => x.id === b.dataset.rid)!;
    if (!unlocked(r)) return;
    if (el.closest('[data-preview]')) {
      if (r.kind === 'sound') return sfx.win(r.id as WinSound);
      sfx.win();
      bigWin(el.closest('.rcard')!, 10, 2, true, r.id as Screen);
      return;
    }
    if (!el.closest('[data-use]')) return;
    if (r.kind === 'screen') S.screen = r.id;
    else if (r.kind === 'title') S.title = r.id;
    else if (r.kind === 'pip') S.pip = r.id;
    else if (r.kind === 'sound') S.win = r.id;
    else S.accent = r.id;
    save();
    applyAccent();
    if (r.kind === 'sound') sfx.win();
    else sfx.tap();
    renderRewards();
    onChange();
  });
  $('#rwd').addEventListener('keydown', (e) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!step || !(e.target as Element).closest('[data-rtab]')) return;
    e.preventDefault();
    const i = TABS.findIndex(([id]) => id === tab);
    $<HTMLElement>(`#rwd [data-rtab="${TABS[(i + step + TABS.length) % TABS.length][0]}"]`).click();
  });
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !$('#rwd').hidden) closeRewards();
  });
}

function closeRewards() {
  $('#rwd').hidden = true;
  fresh = new Set();
  onChange();
}

export function openRewards(): void {
  checkBadges();
  // opening the dialog counts as seeing the new unlocks
  fresh = new Set(S.newRewards ?? []);
  renderRewards();
  S.newRewards = [];
  save();
  document.querySelectorAll('.toast').forEach((t) => t.remove());
  $('#rwd').hidden = false;
  $<HTMLElement>('#rwd [data-close]').focus();
}

type Tab = 'badge' | Reward['kind'];
const TABS: [Tab, string][] = [
  ['badge', 'Achievements'],
  ['screen', 'Success screens'],
  ['accent', 'Colours'],
  ['title', 'Titles'],
  ['sound', 'Sounds'],
  ['pip', 'Pip'],
];
const ABOUT: Record<Tab, string> = {
  badge: 'Earned by doing things. Some unlock a reward in another tab.',
  screen: 'Plays when you get an answer right.',
  accent: 'The highlight colour used all over Stepwise.',
  title: 'Shown next to your level.',
  sound: 'Plays when you get an answer right. Make sure your sound is on.',
  pip: 'The colour of the robot in the Code Lab.',
};
let tab: Tab = 'badge';
/** New unlocks, marked until the dialog closes. */
let fresh = new Set<string>();

function renderRewards() {
  const { lvl, into, need } = level(S.xp);
  const next = REWARDS.filter((r) => !r.need && !unlocked(r)).sort((a, b) => a.xp - b.xp)[0];
  const earned = BADGES.filter((b) => hasBadge(b.id)).length;
  const badge = (b: (typeof BADGES)[number]) => {
    const got = hasBadge(b.id);
    const [have, need] = b.progress();
    const gifts = REWARDS.filter((r) => r.need === b.id).map((r) => r.name);
    return `<div class="rcard badge${got ? '' : ' locked'}${fresh.has(b.id) ? ' fresh' : ''}" data-bid="${b.id}">
      <i class="rbadge">${got ? '★' : '☆'}</i><div class="rtx"><b>${b.name}</b><span>${b.desc}${gifts.length ? ` Unlocks: ${gifts.join(', ')}.` : ''}</span>
      ${got ? '' : `<div class="rbar sm"><i style="width:${Math.min(100, (have / need) * 100)}%"></i></div><span class="tnum">${Math.min(have, need)}/${need}</span>`}</div></div>`;
  };
  const card = (r: Reward) => {
    const open = unlocked(r);
    const on =
      r.kind === 'screen'
        ? currentScreen() === r.id
        : r.kind === 'title'
          ? currentTitle() === r.name
          : r.kind === 'pip'
            ? (REWARDS.find((x) => x.id === S.pip && unlocked(x))?.id ?? 'pip-teal') === r.id
            : r.kind === 'sound'
              ? currentSound() === r.id
              : (S.accent ?? 'lime') === r.id;
    const sw =
      r.kind === 'accent'
        ? `<i class="rsw" style="background:${r.colors![0]}"></i>`
        : r.kind === 'title'
          ? `<i class="rtt">Aa</i>`
          : r.kind === 'pip'
            ? `<svg class="rpip" viewBox="-6 -6 12 12"><circle r="3.7" fill="${r.colors![0]}" stroke="#111" stroke-width=".35"/><path d="M3.2 -1.3 L5 0 L3.2 1.3z" fill="${r.colors![0]}" stroke="#111" stroke-width=".35"/><circle cx="1.3" cy="-1" r="1.25" fill="#fff"/><circle cx="1.75" cy="-1" r=".55" fill="#111"/></svg>`
            : r.kind === 'sound'
              ? `<i class="rtt">♪</i>`
              : `<i class="rsc rsc-${r.id}"></i>`;
    return `<div class="rcard${open ? '' : ' locked'}${on ? ' on' : ''}${fresh.has(r.id) ? ' fresh' : ''}" data-rid="${r.id}">
      ${sw}<div class="rtx"><b>${r.name}</b><span>${open ? r.desc : lockText(r)}</span></div>
      <div class="rbt">${
        open
          ? `${r.kind === 'screen' || r.kind === 'sound' ? `<button class="btn ghost sm" data-preview>${r.kind === 'sound' ? 'Play' : 'Preview'}</button>` : ''}<button class="btn ${on ? 'primary' : 'ghost'} sm" data-use ${on ? 'disabled' : ''}>${on ? 'Using' : 'Use'}</button>`
          : `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="7" width="10" height="7"/><path d="M5 7V5a3 3 0 016 0v2"/></svg>`
      }</div></div>`;
  };
  $('#rwdBody').innerHTML = `
    <div class="rlvl"><div><span class="eyebrow">Level</span><b class="tnum">${lvl}</b><span class="rtitle">${currentTitle()}</span></div>
      <div class="rbar"><i style="width:${(into / need) * 100}%"></i></div>
      <span class="tnum">${into}/${need} XP to level ${lvl + 1}</span></div>
    <p class="rnote">You have <b class="tnum">${S.xp} XP</b>. XP is never spent: rewards unlock as your total grows.${
      next ? ` Next unlock: <b>${next.name}</b> at ${next.xp} XP.` : ' Everything is unlocked.'
    }</p>
    <div class="rtabs" role="tablist" aria-label="Kinds of reward">${TABS.map(([id, name]) => {
      const all = id === 'badge' ? BADGES : REWARDS.filter((r) => r.kind === id);
      const have = id === 'badge' ? earned : REWARDS.filter((r) => r.kind === id && unlocked(r)).length;
      return `<button role="tab" aria-selected="${id === tab}" tabindex="${id === tab ? 0 : -1}" data-rtab="${id}">${name} <span class="tnum">${have}/${all.length}</span>${all.some((x) => fresh.has(x.id)) ? '<i class="rnew" title="New"></i>' : ''}</button>`;
    }).join('')}</div>
    <p class="rnote">${ABOUT[tab]}</p>
    <div class="rgrid" role="tabpanel">${
      tab === 'badge'
        ? [...BADGES].sort((a, b) => +hasBadge(b.id) - +hasBadge(a.id)).map(badge).join('')
        : REWARDS.filter((r) => r.kind === tab)
            .sort((a, b) => +!!a.need - +!!b.need || a.xp - b.xp)
            .map(card)
            .join('')
    }</div>`;
}
