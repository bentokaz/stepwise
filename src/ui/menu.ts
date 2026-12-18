/** Lessons page: one card per lesson with a sample question and progress. */
import { GOAL, TOPICS, topicName, xpBase } from '../math/topics';
import { DIFFS, DIFF_NAME, type Diff } from '../math/core';
import { S, diffOf, progress, save, setDiff } from '../state';
import { $ } from './dom';
import { currentTitle, levelLabel } from './rewards';
import { sfx } from './sound';
import { LEVELS } from '../lab/levels';
import { KANA } from '../kana/data';
import { countKnown } from '../kana/memory';
import { kanaDue } from '../kana/ui';

const LAB_COUNT = LEVELS.filter((l) => !l.sandbox).length;

export const fmtPts = (p: number): string => (Number.isInteger(p) ? String(p) : p.toFixed(1));
const ticks = (p: number) =>
  [0, 1, 2, 3, 4].map((i) => `<i><b style="width:${Math.max(0, Math.min(1, p - i)) * 100}%"></b></i>`).join('');

let archOpen = false;

export function renderMenu(): void {
  $('#mXp').textContent = String(S.xp);
  $('#mLvl').textContent = `${levelLabel()} · ${currentTitle()}`;
  $('#mBest').textContent = String(S.best);
  $('#mDone').textContent = `${TOPICS.reduce((n, t) => n + DIFFS.filter((d) => progress(t.id, d).done).length, 0)}/${TOPICS.length * DIFFS.length}`;

  const last = TOPICS.find((t) => t.id === S.topic)!, ls = progress(last.id);
  $('#contSlot').innerHTML =
    ls.seen && !ls.done
      ? `<button class="cont" data-id="${last.id}"><span class="eyebrow" style="color:var(--on-dark)">Continue</span><span class="nm">${topicName(last)} · ${DIFF_NAME[diffOf(last.id)]}</span><span class="tnum" style="font-family:var(--mono);font-size:12px">${fmtPts(ls.pts)}/${GOAL}</span><span class="go">Resume →</span></button>`
      : '';

  const isOld = (g: string) => (S.archived ?? []).includes(g);
  const groups = [...new Set(TOPICS.map((t) => t.group))];
  const section = (g: string) =>
        `<section class="group"><div class="gh"><span class="eyebrow">${g}</span><button type="button" class="linkbtn" data-arch="${g}">${isOld(g) ? 'Bring back' : 'Archive'}</button></div><div class="cards">${TOPICS.filter((t) => t.group === g)
          .map((t) => {
            const d = diffOf(t.id), s = progress(t.id);
            const sample = () => {
              if (t.sample) return t.sample;
              const e = t.gen(d);
              return e.sample || e.q;
            };
            const picker = DIFFS.map(
              (x) =>
                `<button type="button" data-set="${t.id}" data-diff="${x}" aria-pressed="${x === d}" title="${DIFF_NAME[x]}: ${xpBase(t.id, x)} XP per question">${DIFF_NAME[x]}${progress(t.id, x).done ? ' <span class="dk" aria-label="mastered">✓</span>' : ''}</button>`,
            ).join('');
            return `<div class="card${s.done ? ' mastered' : ''}"><button class="cmain" data-id="${t.id}">
              <div class="ct"><span class="nm">${t.name}${t.op ? ` <span style="font-family:var(--math);font-weight:400">(${t.op})</span>` : ''}</span><svg class="arr" width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 9h12M10 4l5 5-5 5"/></svg></div>
              <div class="sample"><span>${sample()}</span></div>
              <div class="cf"><span class="ticks">${ticks(s.pts)}</span><span class="xpv" title="XP per question">${xpBase(t.id, d)} XP</span><span class="st tnum">${s.done ? 'Mastered' : s.pts ? `${fmtPts(s.pts)}/${GOAL}` : 'Start'}</span></div></button>
              <div class="dpick" role="group" aria-label="Difficulty for ${t.name}">${picker}</div></div>`;
          })
          .join('')}</div></section>`;
  const old = groups.filter(isOld);
  const labDone = S.lab?.done.length ?? 0;
  const labCard = `<section class="group"><div class="gh"><span class="eyebrow">Learn to code</span></div><button class="labcard" data-lab>
    <svg class="labpip" viewBox="-6 -6 12 12" aria-hidden="true"><circle r="3.7" fill="var(--pip,var(--teal))"/><path d="M3.2 -1.3 L5 0 L3.2 1.3z" fill="var(--pip,var(--teal))"/><circle cx="1.3" cy="-1" r="1.25" fill="#fff"/><circle cx="1.75" cy="-1" r="0.55" fill="#111"/></svg>
    <span class="lct"><b>Code Lab</b><span>Write real Python and watch Pip the robot run it, line by line. Fix your bugs until it works.</span></span>
    <span class="lcs tnum">${labDone ? `${labDone}/${LAB_COUNT} levels` : 'Start →'}</span></button></section>`;
  const kn = S.kana, kdue = kanaDue(), kOn = KANA.filter((x) => kn?.on.includes(x.script)).length;
  const kanaCard = `<section class="group"><div class="gh"><span class="eyebrow">Learn to read Japanese</span></div><button class="labcard" data-kana>
    <span class="kanapic jp" aria-hidden="true">あ</span>
    <span class="lct"><b>Kana Trainer</b><span>Learn hiragana and katakana. It works out what you remember and brings each one back just before you’d forget it.</span></span>
    <span class="lcs tnum">${kn && kOn ? (kdue ? `${kdue} to review` : `${countKnown(kn, (x) => kn.on.includes(x.script))}/${kOn} known`) : 'Start →'}</span></button></section>`;
  $('#groups').innerHTML =
    labCard +
    kanaCard +
    groups.filter((g) => !isOld(g)).map(section).join('') +
    (old.length
      ? `<details class="arch"${archOpen ? ' open' : ''}><summary>Archive <span class="tnum">${old.length}</span><span class="sub">Finished tests. You can still practise them.</span></summary><div class="archin">${old.map(section).join('')}</div></details>`
      : '');
  const det = document.querySelector<HTMLDetailsElement>('.arch');
  if (det) det.ontoggle = () => (archOpen = det.open);
}

export function initMenu(go: (hash: string) => void): void {
  $('#menu').addEventListener('click', (e) => {
    const p = (e.target as Element).closest<HTMLElement>('[data-set]');
    if (p) {
      const { set, diff } = p.dataset;
      setDiff(set!, diff as Diff);
      sfx.tap();
      renderMenu();
      document.querySelector<HTMLElement>(`[data-set="${set}"][data-diff="${diff}"]`)?.focus({ preventScroll: true });
      return;
    }
    if ((e.target as Element).closest('[data-lab]')) return go('lab');
    if ((e.target as Element).closest('[data-kana]')) return go('kana');
    const ar = (e.target as Element).closest<HTMLElement>('[data-arch]');
    if (ar) {
      const g = ar.dataset.arch!, list = S.archived ?? [];
      S.archived = list.includes(g) ? list.filter((x) => x !== g) : [...list, g];
      save();
      sfx.tap();
      renderMenu();
      return;
    }
    const b = (e.target as Element).closest<HTMLElement>('[data-id]');
    if (b) {
      sfx.tap();
      go(b.dataset.id!);
    }
  });
}
