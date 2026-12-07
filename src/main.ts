import { findTopic } from './math/topics';
import { S, followOtherTabs } from './state';
import { $ } from './ui/dom';
import { initGraph } from './ui/graph';
import { initMenu, renderMenu } from './ui/menu';
import { initNotepad } from './ui/notepad';
import { initPractice } from './ui/practice';
import { initFeedback } from './ui/feedback';
import { applyAccent, initRewards, toastNew } from './ui/rewards';
import { cloudSoon, initCloud } from './ui/cloud';
import { breakButtonHTML, initBrainBreaks } from './ui/brainbreak';

/* Routing on the URL hash: #lessons (or nothing) is the menu, #<lesson id> is practice. */
type View = 'menu' | 'practice';
let view: View | '' = '';
const menuEl = $('#menu');
const practiceEl = $('#practice');

function show(el: HTMLElement, other: HTMLElement) {
  other.hidden = true;
  el.hidden = false;
  el.style.animation = 'none';
  void el.offsetWidth;
  el.style.animation = '';
}

function route() {
  const id = location.hash.slice(1);
  const t = findTopic(id);
  // leaving a lesson part-way through (back button, browser back, another lesson) asks first
  if (view === 'practice' && id !== S.topic && !practice.canLeave(() => go(id))) {
    history.replaceState(null, '', '#' + S.topic);
    return;
  }
  if (t) {
    if (view === 'practice' && S.topic === id) return;
    view = 'practice';
    practice.active = true;
    show(practiceEl, menuEl);
    practice.open(id);
  } else {
    if (view === 'menu') return;
    view = 'menu';
    practice.active = false;
    renderMenu();
    show(menuEl, practiceEl);
    toastNew();
    cloudSoon();
  }
}

function go(hash: string) {
  if (location.hash.slice(1) !== hash) location.hash = hash; // fires hashchange → route()
  else route();
}

const pad = initNotepad();
const graph = initGraph();
const practice = initPractice(go, pad, graph);
initMenu(go);
initFeedback();
const showBreaks = () => document.querySelectorAll('.bbslot').forEach((el) => (el.innerHTML = breakButtonHTML()));
initBrainBreaks(() => practice.active, showBreaks);
showBreaks();
initRewards(() => {
  if (view === 'menu') renderMenu();
});

/** The save changed from outside this page (cloud, or another tab). */
const saveChanged = () => {
  applyAccent();
  showBreaks();
  if (view === 'menu') renderMenu();
  else practice.refresh();
};
initCloud(saveChanged);
followOtherTabs(saveChanged);

document.addEventListener('click', (e) => {
  const b = (e.target as Element).closest<HTMLElement>('[data-say]');
  if (!b || !('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(b.dataset.say!);
  u.lang = 'ja-JP';
  u.rate = 0.85;
  const v = speechSynthesis.getVoices().find((x) => x.lang.startsWith('ja'));
  if (v) u.voice = v;
  speechSynthesis.speak(u);
});

const redrawCanvases = () => {
  pad.redraw();
  graph.draw();
};
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', redrawCanvases);

addEventListener('hashchange', route);
route();
