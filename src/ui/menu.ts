/** Lessons page: one card per lesson with a sample question and progress. */
import { GOAL, TOPICS, topicName, xpBase } from '../math/topics';
import { DIFFS, DIFF_NAME, type Diff } from '../math/core';
import { S, diffOf, progress, setDiff } from '../state';
import { $ } from './dom';
import { currentTitle, levelLabel } from './rewards';
import { sfx } from './sound';

export const fmtPts = (p: number): string => (Number.isInteger(p) ? String(p) : p.toFixed(1));
const ticks = (p: number) =>
  [0, 1, 2, 3, 4].map((i) => `<i><b style="width:${Math.max(0, Math.min(1, p - i)) * 100}%"></b></i>`).join('');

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

  const groups = [...new Set(TOPICS.map((t) => t.group))];
  $('#groups').innerHTML = groups
    .map(
      (g) =>
        `<section class="group"><span class="eyebrow">${g}</span><div class="cards">${TOPICS.filter((t) => t.group === g)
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
          .join('')}</div></section>`,
    )
    .join('');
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
    const b = (e.target as Element).closest<HTMLElement>('[data-id]');
    if (b) {
      sfx.tap();
      go(b.dataset.id!);
    }
  });
}
