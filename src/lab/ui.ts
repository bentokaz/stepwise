/**
 * The Code Lab screen. Write a whole program, press Run, and watch Pip carry it out:
 * the current line lights up, variables update, the console fills, and a crash turns its line red.
 * There's no answer reveal: you keep fixing and running until it works.
 */
import { S, save } from '../state';
import { $ } from '../ui/dom';
import { confettiRain, floatXP } from '../ui/fx';
import { checkUnlocks, levelLabel } from '../ui/rewards';
import { sfx } from '../ui/sound';
import { codeKeys } from '../code/editor';
import { escHTML, highlight } from '../code/check';
import { errorText } from '../code/py';
import { COMMANDS, LEVELS, findLevel } from './levels';
import { COLORS, checkLevel, key, parseMap, previewTarget, type Ev, type LabMap, type Level, type MapResult } from './world';

export interface Lab {
  active: boolean;
  open(id?: string): void;
  refresh(): void;
}

const SPEEDS = [900, 520, 300, 150, 60, 15];
const LH = 20; // editor line height
const PAD = 8; // editor padding

const labSave = () => (S.lab ??= { done: [], code: {} });

export function initLab(go: (hash: string) => void): Lab {
  const root = $('#lab');
  root.innerHTML = `
  <header class="bar">
    <button class="back" data-go="lessons" title="All lessons" aria-label="All lessons"><svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="2.5" y="2.5" width="5" height="5"/><rect x="10.5" y="2.5" width="5" height="5"/><rect x="2.5" y="10.5" width="5" height="5"/><rect x="10.5" y="10.5" width="5" height="5"/></svg></button>
    <div class="where"><span class="eyebrow" id="labCh"></span><span class="t" id="labTitle"></span></div>
    <div class="labnav">
      <button class="icon" id="labPrev" title="Previous level" aria-label="Previous level"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M10 3L5 8l5 5"/></svg></button>
      <button class="btn ghost sm" id="labLevels">Levels <span class="tnum" id="labCount"></span></button>
      <button class="icon" id="labNext" title="Next level" aria-label="Next level"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M6 3l5 5-5 5"/></svg></button>
    </div>
    <div class="mini" title="XP"><span class="eyebrow">XP</span><b class="tnum" id="labXp">0</b><span class="lvl tnum" id="labLvl"></span></div>
    <button class="fbtn bbtn" data-break title="Brain breaks: 10 minutes of work earns a 2-minute break"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M2.5 6h9v4a3.5 3.5 0 01-3.5 3.5H6A3.5 3.5 0 012.5 10z"/><path d="M11.5 7h1a1.5 1.5 0 010 3h-1M5 2.5v1.5M8 2.5v1.5"/></svg><span class="bblbl">Break</span> <span class="bbslot"></span></button>
    <button class="fbtn" data-feedback title="Give feedback"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M2 2.5h12v8.5H6.5L3 14v-3H2z"/></svg><span>Feedback</span></button>
  </header>
  <div class="lab">
    <section class="lab-l">
      <div class="lab-goal">
        <div class="lg-goal"><span class="eyebrow">Goal</span><div id="labGoal"></div></div>
        <details class="learn" id="labLearnBox"><summary>How it works</summary><div id="labLearn"></div></details>
        <div class="hints" id="labHints"></div>
      </div>
      <div class="led" id="led">
        <div class="gut" aria-hidden="true"><div id="labGut"></div></div>
        <div class="hl" id="labHl" hidden></div>
        <pre class="hlcode" aria-hidden="true"><div id="labHlCode"></div></pre>
        <textarea id="labCode" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" aria-label="Your Python code"></textarea>
      </div>
      <div class="lab-err" id="labErr" hidden></div>
      <div class="lab-ctl">
        <button class="btn primary" id="labRun">Run ▶</button>
        <button class="btn" id="labStep" title="Run one line at a time">Step ⏭</button>
        <button class="btn ghost" id="labReset" title="Put Pip back at the start">Reset</button>
        <label class="spd" title="Speed"><span>🐢</span><input type="range" min="0" max="5" step="1" id="labSpeed" aria-label="Speed"><span>🐇</span></label>
        <span class="grow"></span>
        <button class="btn ghost sm" id="labHint">Hint</button>
        <button class="btn ghost sm" id="labCmds">Commands</button>
      </div>
    </section>
    <section class="lab-r">
      <div class="maptabs" id="labTabs"></div>
      <div class="stage-wrap"><div class="stage-box" id="stageBox"><svg id="stage" class="stage"></svg><div class="bubble" id="labBubble" hidden></div></div></div>
      <div class="lab-res" id="labRes"></div>
      <div class="lab-io">
        <div class="con"><span class="eyebrow">Console</span><pre id="labCon"></pre></div>
        <div class="vars"><span class="eyebrow">Variables</span><table id="labVars"></table></div>
      </div>
    </section>
  </div>
  <div class="overlay" id="labOverlay" hidden><div class="leave-card lab-pop" role="dialog" aria-label="Levels"><div class="rwd-h"><h2 id="labPopTitle">Levels</h2><button class="icon" data-close aria-label="Close" title="Close"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 3l10 10M13 3L3 13"/></svg></button></div><div id="labPopBody"></div></div></div>`;

  const code = $<HTMLTextAreaElement>('#labCode');
  const stage = $('#stage') as unknown as SVGSVGElement;
  const speed = $<HTMLInputElement>('#labSpeed');
  speed.value = String(S.labSpeed ?? 2);

  let lv: Level = LEVELS[0];
  let maps: LabMap[] = [];
  let cur = 0;
  let results: ReturnType<typeof checkLevel> | null = null;
  let evs: Ev[] = [];
  let evI = 0;
  let timer = 0;
  let playing = false;
  let finished = false;
  let hintsShown = 0;
  let angle = 0;
  let prevVars = new Map<string, string>();
  let failedRuns = 0;

  const delay = () => SPEEDS[+speed.value];

  /* ---------- editor ---------- */
  function renderGutter() {
    const n = Math.max(code.value.split('\n').length, 1);
    $('#labGut').innerHTML = Array.from({ length: n }, (_, i) => `<div>${i + 1}</div>`).join('');
    $('#labGut').style.transform = `translateY(${-code.scrollTop}px)`;
    $('#labHlCode').innerHTML = highlight(code.value) + '\n';
    syncCode();
  }
  function syncCode() {
    $('#labHlCode').style.transform = `translate(${-code.scrollLeft}px, ${-code.scrollTop}px)`;
  }
  function setHL(line: number | null, kind: 'run' | 'err' = 'run') {
    const hl = $('#labHl');
    if (!line) return void (hl.hidden = true);
    hl.hidden = false;
    hl.className = `hl ${kind}`;
    hl.dataset.line = String(line);
    placeHL();
    // keep the running line in view
    const top = PAD + (line - 1) * LH;
    if (top < code.scrollTop || top + LH > code.scrollTop + code.clientHeight) code.scrollTop = top - code.clientHeight / 2;
  }
  function placeHL() {
    const hl = $('#labHl');
    const line = Number(hl.dataset.line || 0);
    hl.style.transform = `translateY(${PAD + (line - 1) * LH - code.scrollTop}px)`;
    $('#labGut').style.transform = `translateY(${-code.scrollTop}px)`;
    syncCode();
  }
  code.addEventListener('scroll', placeHL);
  let saveT = 0;
  code.addEventListener('input', () => {
    renderGutter();
    if (playing || results) stopAndReset();
    clearTimeout(saveT);
    saveT = window.setTimeout(() => {
      labSave().code[lv.id] = code.value;
      save();
    }, 400);
  });
  code.addEventListener('keydown', (e) => codeKeys(e, code, { indent: true, run }));

  /* ---------- stage ---------- */
  const STAR = (cx: number, cy: number) => {
    const p: string[] = [];
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 1.6 : 3.6, a = (Math.PI / 5) * i - Math.PI / 2;
      p.push(`${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`);
    }
    return `<polygon class="star" points="${p.join(' ')}"/>`;
  };
  function drawMap() {
    const m = maps[cur];
    const box = $('#stageBox');
    box.style.setProperty('--ar', String(m.w / m.h));
    stage.setAttribute('viewBox', `-0.5 -0.5 ${m.w * 10 + 1} ${m.h * 10 + 1}`);
    const target = previewTarget(lv, cur);
    let s = '<defs><pattern id="hatch" width="2.5" height="2.5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="2.5" height="2.5" class="hbg"/><line x1="0" y1="0" x2="0" y2="2.5" class="hln"/></pattern></defs>';
    for (let y = 0; y < m.h; y++)
      for (let x = 0; x < m.w; x++) s += `<rect class="${m.walls.has(key(x, y)) ? 'wall' : 'cell'}" x="${x * 10}" y="${y * 10}" width="10" height="10"/>`;
    for (const [c, col] of m.tiles) {
      const [x, y] = c.split(',').map(Number);
      s += `<rect class="tile" x="${x * 10 + 0.4}" y="${y * 10 + 0.4}" width="9.2" height="9.2" style="fill:${COLORS[col]}"/>`;
    }
    if (target) for (const [c, col] of target) {
      const [x, y] = c.split(',').map(Number);
      s += `<rect class="ghost" x="${x * 10 + 1.2}" y="${y * 10 + 1.2}" width="7.6" height="7.6" style="stroke:${COLORS[col]}"/>`;
    }
    s += '<g id="painted"></g>';
    if (m.flag) {
      const [x, y] = m.flag.split(',').map(Number);
      s += `<g class="flag" transform="translate(${x * 10} ${y * 10})"><line x1="3" y1="1.5" x2="3" y2="9" /><path d="M3 1.5h5.2l-1.6 2 1.6 2H3z"/></g>`;
    }
    for (const c of m.stars) {
      const [x, y] = c.split(',').map(Number);
      s += `<g data-star="${c}">${STAR(x * 10 + 5, y * 10 + 5)}</g>`;
    }
    s += `<g id="pip" class="pip"><g class="pipr"><circle r="3.7" class="pb"/><path class="pn" d="M3.2 -1.3 L5 0 L3.2 1.3z"/><circle class="pe" cx="1.3" cy="-1" r="1.25"/><circle class="pp" cx="1.75" cy="-1" r="0.55"/></g></g>`;
    stage.innerHTML = s;
    angle = m.start.dir * 90;
    pipTo(m.start.x, m.start.y, true);
    pipTurn(0, true);
  }
  const pipEl = () => stage.querySelector<SVGGElement>('#pip')!;
  function pipTo(x: number, y: number, instant = false) {
    const p = pipEl();
    p.style.transition = instant ? 'none' : `transform ${Math.min(delay(), 320)}ms ease-in-out`;
    p.style.transform = `translate(${x * 10 + 5}px, ${y * 10 + 5}px)`;
    p.dataset.x = String(x);
    p.dataset.y = String(y);
  }
  function pipTurn(by: number, instant = false) {
    angle += by * 90;
    const r = pipEl().querySelector<SVGGElement>('.pipr')!;
    r.style.transition = instant ? 'none' : `transform ${Math.min(delay(), 260)}ms ease-in-out`;
    r.style.transform = `rotate(${angle}deg)`;
  }
  function bubble(text: string | null) {
    const b = $('#labBubble');
    if (text === null) return void (b.hidden = true);
    const m = maps[cur], p = pipEl();
    b.hidden = false;
    b.textContent = text;
    b.style.left = `${((+p.dataset.x! + 0.5) / m.w) * 100}%`;
    b.style.top = `${(+p.dataset.y! / m.h) * 100}%`;
  }
  function paint(cell: string, color: string) {
    const [x, y] = cell.split(',').map(Number);
    const g = stage.querySelector('#painted')!;
    g.querySelector(`[data-c="${cell}"]`)?.remove();
    g.insertAdjacentHTML('beforeend', `<rect data-c="${cell}" class="paint" x="${x * 10 + 0.6}" y="${y * 10 + 0.6}" width="8.8" height="8.8" fill="${COLORS[color]}"/>`);
  }

  /* ---------- console and variables ---------- */
  function showVars(vars: [string, string][]) {
    const t = $('#labVars');
    if (!vars.length) {
      t.innerHTML = '<tr><td class="none">No variables yet</td></tr>';
    } else
      t.innerHTML = vars
        .map(([k, v]) => `<tr class="${prevVars.get(k) !== v ? 'chg' : ''}"><th>${escHTML(k)}</th><td>${escHTML(v)}</td></tr>`)
        .join('');
    prevVars = new Map(vars);
  }
  const con = $('#labCon');

  /* ---------- running ---------- */
  function resetStage() {
    clearTimeout(timer);
    playing = false;
    finished = false;
    evI = 0;
    prevVars = new Map();
    drawMap();
    bubble(null);
    con.textContent = '';
    showVars([]);
    setHL(null);
    $('#labErr').hidden = true;
    setButtons();
  }
  function stopAndReset() {
    results = null;
    evs = [];
    resetStage();
    renderTabs();
    $('#labRes').innerHTML = '';
  }
  function setButtons() {
    $('#labRun').textContent = playing ? 'Pause ❚❚' : evI > 0 && !finished ? 'Continue ▶' : 'Run ▶';
    code.readOnly = playing;
    $('#led').classList.toggle('running', playing || (evI > 0 && !finished));
  }

  /** Applies one event; returns how long to wait before the next. */
  function apply(e: Ev): number {
    const d = delay();
    switch (e.k) {
      case 'line':
        setHL(e.line);
        showVars(e.vars);
        return d;
      case 'move':
        pipTo(e.x, e.y);
        bubble(null);
        return d;
      case 'turn':
        pipTurn(e.by);
        return d * 0.7;
      case 'paint':
        paint(e.cell, e.color);
        return 0;
      case 'star': {
        const s = stage.querySelector<SVGGElement>(`[data-star="${e.cell}"]`);
        if (s) s.classList.add('got');
        sfx.step();
        return 0;
      }
      case 'say':
        bubble(e.text);
        return d * 1.5;
      case 'out':
        con.textContent += e.text;
        con.scrollTop = con.scrollHeight;
        return 0;
      case 'bump': {
        const p = pipEl();
        p.classList.remove('bump');
        void p.getBoundingClientRect();
        p.classList.add('bump');
        sfx.bad();
        return d;
      }
    }
  }

  function prepare(): boolean {
    if (results) return true;
    const src = code.value.replace(/\t/g, '    ');
    if (!src.trim()) {
      $('#labRes').innerHTML = `<div class="msg nudge"><span>Write some code first, then press Run.</span></div>`;
      return false;
    }
    results = checkLevel(lv, src);
    evs = results.maps[cur].trace.evs;
    resetStage();
    renderTabs();
    $('#labRes').innerHTML = '';
    return true;
  }

  function tick() {
    if (!playing) return;
    if (evI >= evs.length) return finish();
    const w = apply(evs[evI++]);
    timer = window.setTimeout(tick, w);
  }
  function run() {
    if (playing) {
      playing = false;
      clearTimeout(timer);
      return setButtons();
    }
    if (finished) {
      // run again from the start
      results = null;
    }
    if (!prepare()) return;
    playing = true;
    setButtons();
    tick();
  }
  function step() {
    if (finished) results = null;
    if (!prepare()) return;
    playing = false;
    clearTimeout(timer);
    while (evI < evs.length) {
      const e = evs[evI++];
      apply(e);
      if (e.k === 'line') break;
    }
    if (evI >= evs.length) finish();
    else setButtons();
  }

  function finish() {
    playing = false;
    finished = true;
    const r = results!.maps[cur];
    const t = r.trace;
    if (t.cut) {
      // too long to replay: jump to the end state
      drawMap();
      for (const [c, col] of t.world.painted) paint(c, col);
      for (const c of t.world.got) stage.querySelector(`[data-star="${c}"]`)?.classList.add('got');
      angle = t.world.dir * 90;
      pipTo(t.world.x, t.world.y, true);
      pipTurn(0, true);
      bubble(t.world.said);
      con.textContent = t.out;
    }
    if (t.error) {
      setHL(t.error.line, 'err');
      const line = code.value.split('\n')[t.error.line - 1];
      $('#labErr').hidden = false;
      $('#labErr').innerHTML = `<b>${escHTML(errorText(t.error))}</b>${line?.trim() ? `<pre class="code">${highlight(line)}</pre>` : ''}${t.error.hint ? `<span>${escHTML(t.error.hint)}</span>` : ''}`;
      sfx.bad();
    } else setHL(null);
    setButtons();
    renderTabs();
    showResult();
  }

  function showResult() {
    const res = results!;
    const r = res.maps[cur];
    const el = $('#labRes');
    if (lv.sandbox) {
      el.innerHTML = r.trace.error ? '' : `<div class="msg good"><span><b>Done.</b> ${r.trace.cut ? 'That was a long one, so it skipped to the end.' : 'Change something and run it again.'}</span></div>`;
      return;
    }
    const list = (items: string[]) => `<ul class="fails">${items.map((f) => `<li>${f}</li>`).join('')}</ul>`;
    if (res.ok) {
      const first = !labSave().done.includes(lv.id);
      const nextLv = LEVELS[LEVELS.indexOf(lv) + 1];
      el.innerHTML = `<div class="msg good win"><div><b>Level complete!</b>${first && lv.xp ? ` <span class="sub">+${lv.xp} XP</span>` : ''}${
        lv.maps.length > 1 ? ` <span class="sub">Works on all ${lv.maps.length} maps.</span>` : ''
      }</div>${nextLv ? `<button class="btn primary sm" id="labGoNext">Next level →</button>` : ''}</div>`;
      $('#labGoNext')?.addEventListener('click', () => go(`lab/${nextLv.id}`));
      if (first) {
        labSave().done.push(lv.id);
        const before = S.xp;
        S.xp += lv.xp;
        checkUnlocks(before, S.xp);
        save();
        floatXP(lv.xp, $('#labXp'));
        renderHead();
      }
      sfx.done();
      confettiRain();
      failedRuns = 0;
      return;
    }
    failedRuns++;
    const parts: string[] = [];
    if (r.trace.error) {
      const t = r.target, p = r.trace.world.painted;
      const paintOk = !!t && t.size === p.size && [...t].every(([c, col]) => p.get(c) === col);
      parts.push(
        paintOk
          ? `<b>So close! The painting is perfect</b>, but then Pip crashed on line ${r.trace.error.line}. The program has to finish without crashing. What is Pip trying to do after the last square?`
          : `<b>Your program crashed on line ${r.trace.error.line}.</b> Fix that line and run it again.`,
      );
    }
    else if (r.fails.length) parts.push(`<b>Not yet.</b>${list(r.fails)}`);
    else if (lv.maps.length > 1 && !res.maps.every((m) => m.ok)) {
      const bad = res.maps.map((m, i) => (m.ok ? 0 : i + 1)).filter(Boolean);
      parts.push(`<b>Map ${cur + 1} works!</b> But not map ${bad.join(' or ')}. Click ${bad.length > 1 ? 'one' : 'it'} above to watch what happens. `);
    }
    const allMapsOk = res.maps.every((m) => m.ok);
    if (!r.trace.error && res.codeFails.length)
      parts.push(
        `${allMapsOk ? `<b>Your program works${lv.maps.length > 1 ? ` on all ${lv.maps.length} maps` : ''}!</b> But this level is practising something, so there’s one more thing to do:` : '<div class="sub">Also:</div>'}${list(res.codeFails)}`,
      );
    if (!r.trace.error && lv.needOut && r.want && r.fails.some((f) => /console/i.test(f)))
      parts.push(`<div class="pycmp"><div><span class="eyebrow">Your console</span><pre class="out">${escHTML(r.trace.out.trimEnd()) || '<i>(nothing)</i>'}</pre></div><div><span class="eyebrow">It should show</span><pre class="out">${escHTML(r.want.out.trimEnd())}</pre></div></div>`);
    if (res.tips.length) parts.push(res.tips.map((t) => `<div class="tip">💡 ${t}</div>`).join(''));
    if (failedRuns >= 2 && hintsShown < lv.hints.length) parts.push('<div class="sub" style="margin-top:4px">Stuck? Try a hint, or press Step to go one line at a time.</div>');
    el.innerHTML = `<div class="msg retry"><div>${parts.join('')}</div></div>`;
  }

  /* ---------- tabs, header, hints ---------- */
  function renderTabs() {
    const t = $('#labTabs');
    const scanChip = lv.data ? `<span class="scan">scan() gives <code>${escHTML(JSON.stringify(lv.data[cur]).replace(/,/g, ', '))}</code></span>` : '';
    if (lv.maps.length < 2) return void (t.innerHTML = scanChip);
    t.innerHTML = lv.maps
      .map((_, i) => {
        const m: MapResult | undefined = results?.maps[i];
        const st = !m || !finished ? '' : m.ok ? 'ok' : 'bad';
        return `<button class="mtab ${st}" data-map="${i}" aria-pressed="${i === cur}">Map ${i + 1}${st === 'ok' ? ' ✓' : st === 'bad' ? ' ✗' : ''}</button>`;
      })
      .join('') + scanChip;
  }
  $('#labTabs').addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('[data-map]');
    if (!b) return;
    cur = +b.dataset.map!;
    const had = !!results && finished;
    if (had) {
      evs = results!.maps[cur].trace.evs;
      resetStage();
      renderTabs();
      $('#labRes').innerHTML = '';
      playing = true;
      setButtons();
      tick();
    } else stopAndReset();
  });

  function renderHead() {
    $('#labXp').textContent = String(S.xp);
    $('#labLvl').textContent = levelLabel();
    const done = labSave().done.length;
    $('#labCount').textContent = `${done}/${LEVELS.filter((l) => !l.sandbox).length}`;
    const i = LEVELS.indexOf(lv);
    $<HTMLButtonElement>('#labPrev').disabled = i === 0;
    $<HTMLButtonElement>('#labNext').disabled = i === LEVELS.length - 1;
  }
  function renderHints() {
    $('#labHints').innerHTML = lv.hints
      .slice(0, hintsShown)
      .map((h, i) => `<div class="hint"><span class="eyebrow">Hint ${i + 1}</span> ${h}</div>`)
      .join('');
    const b = $<HTMLButtonElement>('#labHint');
    b.disabled = hintsShown >= lv.hints.length;
    b.textContent = hintsShown >= lv.hints.length ? 'No more hints' : `Hint ${hintsShown + 1}/${lv.hints.length}`;
  }
  $('#labHint').onclick = () => {
    hintsShown++;
    renderHints();
    sfx.tap();
  };

  /* ---------- levels and commands panels ---------- */
  const overlay = $('#labOverlay');
  function popup(title: string, html: string) {
    $('#labPopTitle').textContent = title;
    $('#labPopBody').innerHTML = html;
    overlay.hidden = false;
  }
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay || (e.target as Element).closest('[data-close]')) overlay.hidden = true;
    const b = (e.target as Element).closest<HTMLElement>('[data-lv]');
    if (b) {
      overlay.hidden = true;
      go(`lab/${b.dataset.lv}`);
    }
  });
  $('#labLevels').onclick = () => {
    const done = labSave().done;
    const chapters = [...new Set(LEVELS.map((l) => l.chapter))];
    popup(
      'Levels',
      chapters
        .map(
          (c) =>
            `<div class="lvch"><span class="eyebrow">${c}</span><div class="lvrow">${LEVELS.filter((l) => l.chapter === c)
              .map((l) => `<button class="lvb${done.includes(l.id) ? ' done' : ''}${l === lv ? ' cur' : ''}" data-lv="${l.id}">${done.includes(l.id) ? '✓ ' : ''}${l.title}</button>`)
              .join('')}</div></div>`,
        )
        .join(''),
    );
  };
  $('#labCmds').onclick = () =>
    popup(
      'Commands',
      `<table class="cmds">${COMMANDS.map(([c, what, block]) => `<tr><td><code>${escHTML(c)}</code></td><td>${what}</td><td>${block}</td></tr>`).join('')}</table>`,
    );
  $('#labPrev').onclick = () => go(`lab/${LEVELS[LEVELS.indexOf(lv) - 1].id}`);
  $('#labNext').onclick = () => go(`lab/${LEVELS[LEVELS.indexOf(lv) + 1].id}`);
  $('#labRun').onclick = run;
  $('#labStep').onclick = step;
  $('#labReset').onclick = () => {
    stopAndReset();
    sfx.tap();
  };
  speed.oninput = () => {
    S.labSpeed = +speed.value;
    save();
  };
  root.querySelector<HTMLElement>('[data-go]')!.onclick = () => go('lessons');

  function open(id?: string) {
    const ls = labSave();
    lv = findLevel(id ?? '') ?? findLevel(ls.last ?? '') ?? LEVELS.find((l) => !ls.done.includes(l.id)) ?? LEVELS[0];
    ls.last = lv.id;
    save();
    maps = lv.maps.map((m) => parseMap(m, lv.dir ?? 0));
    cur = 0;
    hintsShown = 0;
    failedRuns = 0;
    $('#labCh').textContent = `Code Lab · ${lv.chapter}`;
    $('#labTitle').textContent = lv.title;
    $('#labGoal').innerHTML = lv.goal + (lv.maxLines ? ` <span class="sub">(${lv.maxLines} lines max)</span>` : '');
    $('#labLearn').innerHTML = lv.learn;
    $<HTMLDetailsElement>('#labLearnBox').open = !ls.done.includes(lv.id);
    code.value = ls.code[lv.id] ?? lv.starter ?? '';
    renderGutter();
    renderHints();
    renderHead();
    stopAndReset();
    if (matchMedia('(hover:hover)').matches) setTimeout(() => code.focus({ preventScroll: true }), 50);
  }

  const api: Lab = {
    active: false,
    open,
    refresh: renderHead,
  };
  return api;
}
