/** The practice screen: question, two tries, scoring, keypad, tools tabs and the "lesson mastered" dialog. */
import { DIFFS, DIFF_NAME, F, feq, pick } from '../math/core';
import { FR, MINUS, o } from '../math/html';
import { clean, parseAnswer } from '../math/parse';
import { GOAL, TOPICS, effortBonus, findTopic, masteryBonus, topicName, xpFor, type Problem } from '../math/topics';
import { S, diffOf, progress, save, setDiff } from '../state';
import { $, $$, reduceMotion, replayClass } from './dom';
import { bigWin, burstAt, confettiRain, floatXP } from './fx';
import { checkUnlocks, currentScreen, levelLabel, type Reward } from './rewards';
import type { Graph } from './graph';
import { fmtPts } from './menu';
import type { Notepad } from './notepad';
import { SPEAKER_OFF, SPEAKER_ON, sfx } from './sound';
import { walkthrough } from './walkthrough';
import { pointsFound } from '../music/written';
import { checkAlg } from '../math/algcheck';
import { checkJp } from '../japanese/kana';
import { recentlyActive } from './brainbreak';
import { checkCode, escHTML as escCode, outBlock } from '../code/check';
import { errorText } from '../code/py';

type Phase = 'ask' | 'solved' | 'revealed';

export interface Practice {
  open(id: string): void;
  /** True while this screen is showing. */
  active: boolean;
  /** Redraws score and XP after the save changed elsewhere. */
  refresh(): void;
  /**
   * Called before leaving the lesson. Returns true if leaving is fine now; otherwise it asks the
   * student to stay and calls `leave` only if they choose to leave (which resets the lesson).
   */
  canLeave(leave: () => void): boolean;
  /** True while a lesson is under way and not yet finished. */
  midLesson(): boolean;
}

export function initPractice(go: (hash: string) => void, pad: Notepad, graph: Graph): Practice {
  const inp = $<HTMLInputElement>('#inp');
  const field = $('#field');
  const fb = $('#fb');
  const submit = $<HTMLButtonElement>('#submit');
  const prob = $('#prob');
  const qwrap = $('#qwrap');
  const overlay = $('#done');

  let P: Problem | null = null;
  let attempt = 1;
  let phase: Phase = 'ask';
  let qnum = 0;
  let lastWrong = '';
  const api: Practice = { open, active: false, refresh: () => renderStats(false), canLeave, midLesson };
  /** Questions answered since this lesson was opened, and rewards unlocked meanwhile. */
  let answered = 0;
  let lessonUnlocks: Reward[] = [];
  let lessonBonus = 0;
  /** Seconds of active work on the current question (input in the last 15 s, tab visible, no break open). */
  let activeSec = 0;
  setInterval(() => {
    if (api.active && phase === 'ask' && document.getElementById('bb')!.hidden && recentlyActive(15000)) activeSec++;
  }, 1000);

  const topic = () => findTopic(S.topic)!;

  /* ---------- header ---------- */
  function renderHead() {
    const t = topic();
    $('#grp').textContent = t.group;
    $('#tname').textContent = topicName(t);
    const chip = $('#dchip');
    chip.textContent = DIFF_NAME[diffOf()];
    chip.className = `dchip ${diffOf()}`;
    renderStats(false);
  }
  function setNum(sel: string, v: number, animate: boolean) {
    const el = $(sel);
    if (el.textContent === String(v)) return;
    el.textContent = String(v);
    if (animate && !reduceMotion())
      el.animate([{ transform: 'translateY(45%)', opacity: 0 }, { transform: 'none', opacity: 1 }], {
        duration: 380,
        easing: 'cubic-bezier(.2,.8,.2,1)',
      });
  }
  function renderStats(animate: boolean) {
    const s = progress();
    $('#scoreTxt').textContent = `${fmtPts(s.pts)}/${GOAL}`;
    const segs = $('#segs');
    if (!segs.children.length) segs.innerHTML = '<i><b></b></i>'.repeat(GOAL);
    [...segs.children].forEach((seg, i) => {
      const w = Math.max(0, Math.min(1, s.pts - i)) * 100;
      const b = seg.firstElementChild as HTMLElement;
      const old = parseFloat(b.style.width) || 0;
      if (!animate) b.style.transition = 'none';
      b.style.width = w + '%';
      if (!animate) {
        void b.offsetWidth;
        b.style.transition = '';
      }
      if (animate && w > old && !reduceMotion()) replayClass(seg, 'pop');
    });
    setNum('#streak', S.streak, animate);
    setNum('#xp', S.xp, animate);
    $('#lvl').textContent = levelLabel();
    $('#dia').classList.toggle('dim', S.streak < 2);
  }

  /* ---------- questions ---------- */
  function setPips(state?: 'ok' | 'out') {
    const ps = $$('#pips i');
    ps.forEach((p, i) => {
      p.className = '';
      if (i < attempt - 1) p.classList.add('used');
    });
    if (state === 'ok') ps[attempt - 1].classList.add('ok');
    if (state === 'out') ps.forEach((p) => p.classList.add('used'));
    $('#attTxt').textContent = phase === 'ask' ? `Attempt ${attempt} of 2` : state === 'ok' ? 'Solved' : 'Out of tries';
  }

  /* answer modes: one number, an (x, y) pair, or tapping one option */
  const pairEl = $('#pair');
  const px = $<HTMLInputElement>('#px');
  const py = $<HTMLInputElement>('#py');
  const choicesEl = $('#choices');
  const kbtn = $('#kbtn');
  let activeInput: HTMLInputElement = inp;
  for (const el of [inp, px, py]) el.addEventListener('focus', () => (activeInput = el));
  /** Table-of-values questions start on the tables; the answer comes after. */
  let stage: 'table' | 'plot' | 'answer' = 'answer';
  let cells: HTMLInputElement[] = [];
  const txt = $<HTMLTextAreaElement>('#txt');
  let lastFound: { label: string; ok: boolean }[] = [];
  const mode = () => (stage !== 'answer' ? stage : (P?.kind ?? 'num'));
  const tableBox = () => $('#qmath').querySelector<HTMLElement>('.tside') ?? field;
  /** The element that shakes, glows and bursts for the current answer mode. */
  const answerBox = () => (mode() === 'pair' ? pairEl : mode() === 'table' ? tableBox() : mode() === 'text' || mode() === 'jp' || mode() === 'code' ? txt : field);
  /** Extra feedback for a wrong coding answer (what it printed vs what it should print). */
  let codeWrong = '';

  /** Shows the answer controls for the current mode. */
  function showAnswerRow() {
    const m = mode();
    $('#lhs').hidden = !P!.lhs || m !== 'num';
    field.hidden = m !== 'num' && m !== 'alg';
    inp.placeholder = m === 'alg' ? (P!.alg!.eq ? 'e.g. 2(x + 7) = 13' : 'e.g. 3x − 5') : '';
    pairEl.hidden = m !== 'pair';
    choicesEl.hidden = m !== 'choice';
    txt.hidden = m !== 'text' && m !== 'jp' && m !== 'code';
    const mac = /Mac|iPhone|iPad/.test(navigator.platform);
    txt.placeholder =
      m === 'jp'
        ? 'Japanese or romaji, e.g. takai desu'
        : m === 'code'
          ? P!.code!.mode === 'predict'
            ? 'Type exactly what it prints'
            : matchMedia('(hover:hover)').matches
              ? `Your Python here (${mac ? '⌘' : 'Ctrl'}+Enter runs it)`
              : 'Your Python here'
          : 'Write your answer. Enter to submit, Shift+Enter for a new line.';
    txt.classList.toggle('jpin', m === 'jp');
    txt.classList.toggle('codein', m === 'code');
    txt.spellcheck = m !== 'code';
    for (const a of ['autocapitalize', 'autocorrect', 'autocomplete']) m === 'code' ? txt.setAttribute(a, 'off') : txt.removeAttribute(a);
    kbtn.hidden = m === 'choice' || m === 'plot' || m === 'text' || m === 'alg' || m === 'jp' || m === 'code';
    if (m === 'choice' || m === 'plot' || m === 'text' || m === 'alg' || m === 'jp' || m === 'code') keypad.hidden = true;
    submit.hidden = m === 'choice' || m === 'plot';
    choicesEl.classList.remove('done');
    if (m === 'choice') renderChoices();
  }

  /** Fills every table cell with the right value (marking ones the student got wrong), then plots. */
  function fillTables() {
    for (const c of cells) {
      const want = P!.table!.ys[+c.dataset.l!][+c.dataset.j!];
      if (!c.classList.contains('ok')) {
        c.value = String(want).replace('-', MINUS);
        c.className = 'tc fix';
      }
      c.disabled = true;
    }
  }
  const plot = () => $('#qmath').querySelector('.tq')?.classList.add('plotted');

  function wireCells() {
    cells = [...$('#qmath').querySelectorAll<HTMLInputElement>('input.tc')];
    cells.forEach((c, i) => {
      c.addEventListener('focus', () => (activeInput = c));
      c.addEventListener('input', () => c.classList.remove('bad'));
      c.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' || e.isComposing || e.keyCode === 229) return;
        e.preventDefault();
        const next = cells.slice(i + 1).concat(cells.slice(0, i)).find((o) => !o.disabled && !o.value.trim());
        if (next) next.focus();
        else check();
      });
    });
  }

  /** Checks the tables: null after a hint (no try used), otherwise whether every cell is right. */
  function readTables(): { right: boolean; shown: string } | null {
    const open = cells.filter((c) => !c.disabled);
    const empty = open.find((c) => !c.value.trim());
    if (empty) {
      empty.focus();
      replayClass(tableBox(), 'shake');
      msg('nudge', `<span>Fill in every ${'<i class="mv">y</i>'} value first. That didn’t use a try.</span>`);
      return null;
    }
    const parsed = open.map((c) => parseAnswer(c.value.replace(MINUS, '-')));
    if (parsed.some((p) => !p.ok)) {
      msg('nudge', FORMAT_HELP);
      return null;
    }
    let right = true;
    open.forEach((c, i) => {
      const p = parsed[i];
      const ok = p.ok && feq(p.f, F(P!.table!.ys[+c.dataset.l!][+c.dataset.j!]));
      c.classList.toggle('ok', ok);
      c.classList.toggle('bad', !ok);
      if (ok) c.disabled = true;
      else right = false;
    });
    const rows = [0, 1].map((l) =>
      cells
        .filter((c) => +c.dataset.l! === l)
        .map((c) => escapeHTML(clean(c.value)).replace(/-/g, MINUS))
        .join(', '),
    );
    return { right, shown: `(1) ${rows[0]} &nbsp;(2) ${rows[1]}` };
  }

  /* ---------- step 2 of 3: tap the grid to plot each table point ---------- */
  const SVGNS = 'http://www.w3.org/2000/svg';
  let plotSvg: SVGSVGElement | null = null;
  let ghost: SVGGElement | null = null;

  /** Distinct table points still to plot. */
  const plotPoints = () => [...new Set([...(plotSvg?.querySelectorAll<SVGCircleElement>('.plot circle') ?? [])].map((c) => c.dataset.p!))];
  const plottedCount = () => plotPoints().filter((p) => plotSvg!.querySelector(`.plot circle.on[data-p="${p}"]`)).length;

  function plotMsg(extra = '') {
    const total = plotPoints().length;
    msg(
      extra ? 'retry' : 'good',
      `<div>${extra || `<b>Tables right.</b>`} <span class="sub">Tap the grid (or press and slide on a touchscreen) to plot each point from your tables. ${plottedCount()} of ${total} plotted.</span></div><button class="linkbtn" id="autoPlot">Plot them for me</button>`,
    );
    $('#autoPlot').onclick = () => {
      plot();
      plotDone();
    };
  }

  /** Grid coordinates (snapped to whole numbers) under a pointer, lifted `lift` px above it for fingers. */
  function gridPoint(e: PointerEvent, lift = 0): [number, number] | null {
    const m = plotSvg!.getScreenCTM();
    if (!m) return null;
    const p = new DOMPoint(e.clientX, e.clientY - lift).matrixTransform(m.inverse());
    const x = Math.round(p.x), y = Math.round(-p.y);
    return Math.abs(x) <= 8 && Math.abs(y) <= 8 ? [x, y] : null;
  }
  const fmtPt = ([x, y]: [number, number]) => `(${String(x).replace('-', MINUS)}, ${String(y).replace('-', MINUS)})`;

  function startPlot() {
    stage = 'plot';
    plotSvg = $('#qmath').querySelector<SVGSVGElement>('.tq svg');
    const tq = $('#qmath').querySelector('.tq')!;
    tq.classList.add('plotting');
    $('#inst').innerHTML = 'Step 2 of 3: plot the points from both tables.';
    showAnswerRow();
    plotMsg();
    ghost = document.createElementNS(SVGNS, 'g') as unknown as SVGGElement;
    ghost.setAttribute('class', 'ghost');
    ghost.innerHTML = `<circle r=".34"/><text text-anchor="middle"></text>`;
    ghost.style.display = 'none';
    plotSvg!.appendChild(ghost);
    /** Touch and pen: press, slide, release. The ring floats above the finger with its coordinates. */
    let dragging = false;
    let at: [number, number] | null = null;
    const lift = (e: PointerEvent) => (e.pointerType === 'mouse' ? 0 : 44);
    const showGhost = (g: [number, number] | null) => {
      at = g;
      ghost!.style.display = g ? '' : 'none';
      if (!g) return;
      ghost!.setAttribute('transform', `translate(${g[0]} ${-g[1]})`);
      const t = ghost!.querySelector('text')!;
      t.textContent = fmtPt(g);
      t.setAttribute('y', g[1] > 6 ? '1.45' : '-.75');
    };
    plotSvg!.onpointermove = (e) => {
      if (e.pointerType === 'mouse' || dragging) showGhost(gridPoint(e, lift(e)));
    };
    plotSvg!.onpointerleave = () => {
      if (!dragging) showGhost(null);
    };
    plotSvg!.onpointerdown = (e) => {
      if (stage !== 'plot') return;
      e.preventDefault();
      if (e.pointerType === 'mouse') {
        const g = gridPoint(e);
        if (g) place(g);
        return;
      }
      dragging = true;
      showGhost(gridPoint(e, lift(e)));
      try {
        plotSvg!.setPointerCapture(e.pointerId);
      } catch {
        /* pointer already gone */
      }
    };
    plotSvg!.onpointerup = plotSvg!.onpointercancel = (e) => {
      if (!dragging) return;
      dragging = false;
      const g = at;
      showGhost(null);
      if (g && e.type === 'pointerup' && stage === 'plot') place(g);
    };
  }

  function place(g: [number, number]) {
    {
      const key = `${g[0]},${g[1]}`;
      const hits = [...plotSvg!.querySelectorAll<SVGCircleElement>(`.plot circle[data-p="${key}"]`)];
      if (!hits.length) {
        sfx.bad();
        const x = document.createElementNS(SVGNS, 'text');
        x.setAttribute('class', 'miss');
        x.setAttribute('x', String(g[0]));
        x.setAttribute('y', String(-g[1] + 0.3));
        x.setAttribute('text-anchor', 'middle');
        x.textContent = '×';
        plotSvg!.appendChild(x);
        setTimeout(() => x.remove(), 700);
        plotMsg(`<b>${fmtPt(g)} isn’t in either table.</b>`);
        return;
      }
      if (hits.every((h) => h.classList.contains('on'))) return;
      sfx.tap();
      hits.forEach((h) => h.classList.add('on'));
      // a line is drawn once all of its points are plotted
      for (const l of [0, 1]) {
        const cls = l ? 'pt2' : 'pt1';
        const all = [...plotSvg!.querySelectorAll(`.plot circle.${cls}`)];
        if (all.every((c) => c.classList.contains('on'))) plotSvg!.querySelector(`.plot line[data-l="${l}"]`)?.classList.add('on');
      }
      if (plottedCount() === plotPoints().length) setTimeout(plotDone, reduceMotion() ? 0 : 650);
      else plotMsg();
    }
  }

  function stopPlotting() {
    if (!plotSvg) return;
    plotSvg.onpointermove = plotSvg.onpointerdown = plotSvg.onpointerleave = plotSvg.onpointerup = plotSvg.onpointercancel = null;
    ghost?.remove();
    $('#qmath').querySelector('.tq')?.classList.remove('plotting');
    plotSvg = null;
  }

  function plotDone() {
    if (stage !== 'plot') return;
    stopPlotting();
    stage = 'answer';
    sfx.tap();
    $('#inst').innerHTML = P!.inst2 ?? P!.inst;
    submit.textContent = 'Submit';
    showAnswerRow();
    msg('good', `<div><b>Both lines drawn.</b> <span class="sub">Now read the graph.</span></div>`);
    activeInput = px;
    if (mode() === 'pair' && matchMedia('(hover:hover)').matches) px.focus({ preventScroll: true });
  }

  function tablesDone() {
    startPlot();
  }

  function renderChoices() {
    choicesEl.innerHTML = (P!.choices ?? [])
      .map((c, i) => `<button type="button" class="choice" data-i="${i}"><b>${'ABCD'[i]}</b><span>${c}</span></button>`)
      .join('');
  }

  /** Shrinks the question until it fits its space (long expressions, long written prompts, small screens). */
  const stageEl = prob.querySelector<HTMLElement>('.stage')!;
  function fitQ() {
    const q = $('#qmath');
    if (q.querySelector('svg,.exq')) return; // these size themselves
    const el = q.querySelector<HTMLElement>('.mq') ?? q;
    el.style.fontSize = '';
    let size = parseFloat(getComputedStyle(el).fontSize);
    while (size > 11 && (el.offsetWidth > stageEl.clientWidth || el.scrollWidth > stageEl.clientWidth || el.scrollHeight > stageEl.clientHeight)) {
      size -= 1;
      el.style.fontSize = size + 'px';
    }
  }
  new ResizeObserver(fitQ).observe(stageEl);

  function newQ(first = false) {
    const load = () => {
      let np: Problem;
      do np = topic().gen(diffOf());
      while (P && np.q === P.q);
      P = np;
      attempt = 1;
      phase = 'ask';
      qnum++;
      lastWrong = '';
      activeSec = 0;
      stopPlotting();
      stage = P.table ? 'table' : 'answer';
      const m = mode();
      $('#inst').innerHTML = P.inst;
      $('#qmath').style.fontSize = '';
      $('#qmath').innerHTML = P.q;
      wireCells();
      // "explain the step": keep the highlighted step in view
      requestAnimationFrame(() => {
        const ex = $('#qmath').querySelector<HTMLElement>('.exq');
        if (ex) ex.scrollTop = ex.scrollHeight;
      });
      $('#lhs').innerHTML = P.lhs;
      $('#qn').textContent = `Question ${qnum}`;
      for (const el of [inp, px, py, txt]) {
        el.value = '';
        el.disabled = false;
      }
      txt.className = 'txt';
      field.className = 'field';
      pairEl.className = 'pair';
      codeWrong = '';
      showAnswerRow();
      if (m === 'code') txt.value = P.code!.start ?? '';
      sizeEditor();
      updPreview();
      fb.innerHTML = '';
      prob.classList.remove('solving');
      fitQ();
      setPips();
      submit.textContent = m === 'table' ? 'Check tables' : m === 'code' ? (P.code!.mode === 'write' ? 'Run ▶' : 'Check') : 'Submit';
      submit.className = 'btn primary submit';
      if ($<HTMLInputElement>('#autoclear').checked && !first) pad.clear();
      activeInput = m === 'pair' ? px : m === 'table' ? cells[0] : inp;
      if ((m === 'text' || m === 'jp' || m === 'code') && matchMedia('(hover:hover)').matches)
        setTimeout(() => {
          txt.focus({ preventScroll: true });
          const blank = txt.value.indexOf('___');
          if (blank >= 0) txt.setSelectionRange(blank, blank + 3);
          else txt.setSelectionRange(txt.value.length, txt.value.length);
        }, 50);
      if (m !== 'choice' && matchMedia('(hover:hover)').matches) activeInput.focus({ preventScroll: true });
      qwrap.classList.remove('slide-out');
      if (!first && !reduceMotion()) {
        qwrap.classList.add('slide-in');
        setTimeout(() => qwrap.classList.remove('slide-in'), 400);
      }
    };
    if (first || reduceMotion()) return load();
    qwrap.classList.add('slide-out');
    setTimeout(load, 190);
  }

  function updPreview() {
    const p = parseAnswer(inp.value), pv = $('#preview');
    if (p.ok && p.kind === 'frac') {
      const a = p.num!, b = p.den!;
      pv.innerHTML = `${o('=')}${a * b < 0 ? MINUS : ''}${FR(Math.abs(a), Math.abs(b))}`;
      pv.classList.add('on');
    } else pv.classList.remove('on');
  }
  inp.addEventListener('input', () => {
    updPreview();
    field.classList.remove('bad');
  });
  for (const el of [px, py]) el.addEventListener('input', () => pairEl.classList.remove('bad'));

  const msg = (kind: string, html: string) => (fb.innerHTML = `<div class="msg ${kind}">${html}</div>`);
  const escapeHTML = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
  const FORMAT_HELP = `<span>Enter a number like <b>7</b>, <b>−3</b>, <b>0.25</b> or <b>5/8</b>. That didn’t use a try.</span>`;

  const findPoints = (text: string) => pointsFound(P!.points!, text);
  const checklist = (found: { label: string; ok: boolean }[]) =>
    `<ul class="chk">${found.map((f) => `<li class="${f.ok ? 'ok' : 'no'}">${f.ok ? '✓' : '✗'} ${f.label}</li>`).join('')}</ul>`;

  /** Reads the typed answer: whether it's right and how to show it, or null after showing a hint (no try used). */
  function readTyped(): { right: boolean; shown: string } | null {
    if (mode() === 'code') {
      const raw = txt.value;
      const spec = P!.code!;
      const r = checkCode(raw, spec);
      const shown = spec.mode === 'predict' ? outBlock(raw) : `<pre class="code">${escCode(raw.trim().split('\n').slice(0, 6).join('\n'))}</pre>`;
      const nudge = (html: string) => {
        txt.focus();
        replayClass(txt, 'shake');
        msg('nudge', `<div>${html} <span class="sub">That didn’t use a try.</span></div>`);
        return null;
      };
      const inputsHTML = (t: { inputs?: string[] }) =>
        t.inputs?.length ? ` <span class="sub">(when the user types ${t.inputs.map((i) => `<kbd>${escCode(i)}</kbd>`).join(' then ')})</span>` : '';
      switch (r.kind) {
        case 'empty':
          return nudge(spec.mode === 'predict' ? 'Type what the program prints first.' : 'Write some code first.');
        case 'blank':
          return nudge('Replace the <b>___</b> with your code first.');
        case 'error': {
          const e = r.run.error!;
          const line = raw.replace(/\t/g, '    ').split('\n')[e.line - 1];
          return nudge(
            `<b>Your code stopped with an error.</b>${inputsHTML(r.test)}<code class="pyerrline">${escCode(errorText(e))}</code>${line?.trim() ? `<pre class="code errl">${escCode(line)}</pre>` : ''}${e.hint ? `<span class="hint">${escCode(e.hint)}</span>` : ''}`,
          );
        }
        case 'needs':
          codeWrong = `<div class="pycmp">It prints the right thing, but the task also says your code should:<ul class="chk">${r.missing.map((m) => `<li class="no">✗ ${m}</li>`).join('')}</ul></div>`;
          return { right: false, shown };
        case 'wrong':
          codeWrong =
            spec.mode === 'predict'
              ? ''
              : `<div class="pycmp"><div><span class="eyebrow">Your program printed</span>${inputsHTML(r.test)}${outBlock(r.got)}</div><div><span class="eyebrow">It should print</span>${outBlock(r.want)}</div></div>`;
          return { right: false, shown };
        case 'right':
          return { right: true, shown };
      }
    }
    if (mode() === 'jp') {
      const raw = txt.value.trim();
      if (!raw) {
        txt.focus();
        replayClass(txt, 'shake');
        return null;
      }
      const r = checkJp(raw, P!.jp!);
      lastFound = r.found;
      return { right: r.right, shown: escapeHTML(raw.length > 140 ? raw.slice(0, 140) + '…' : raw) };
    }
    if (mode() === 'text') {
      const raw = txt.value.trim();
      const n = raw ? raw.split(/\s+/).length : 0;
      const [lo, hi] = P!.words ?? [4, Infinity];
      if (n < lo || n > hi) {
        txt.focus();
        replayClass(txt, 'shake');
        const why = n > hi ? `Keep it to ${hi} words or fewer.` : lo <= 2 ? 'Type your answer first.' : `Write at least ${lo} words.`;
        msg('nudge', `<span>${why} That didn’t use a try.</span>`);
        return null;
      }
      const found = findPoints(raw);
      lastFound = found;
      return { right: found.every((f) => f.ok), shown: escapeHTML(raw.length > 140 ? raw.slice(0, 140) + '…' : raw) };
    }
    if (mode() === 'pair') {
      const rx = px.value.trim(), ry = py.value.trim();
      if (!rx || !ry) {
        (rx ? py : px).focus();
        replayClass(pairEl, 'shake');
        return null;
      }
      const a = parseAnswer(rx), b = parseAnswer(ry);
      if (!a.ok || !b.ok) {
        msg('nudge', FORMAT_HELP);
        return null;
      }
      const [wx, wy] = P!.pair!;
      const right = feq(a.f, wx) && feq(b.f, wy);
      if (right && !(a.simplified && b.simplified)) {
        msg('nudge', `<span>Right values, but simplify them fully first. That didn’t use a try.</span>`);
        return null;
      }
      return { right, shown: escapeHTML(`x = ${clean(rx)}, y = ${clean(ry)}`).replace(/-/g, MINUS) };
    }
    const raw = inp.value.trim();
    if (mode() === 'alg') {
      if (!raw) {
        inp.focus();
        replayClass(field, 'shake');
        return null;
      }
      const r = checkAlg(raw, P!.alg!);
      if (!r.ok) {
        msg('nudge', `<span>${escapeHTML(r.why)} That didn’t use a try.</span>`);
        return null;
      }
      return { right: r.right, shown: escapeHTML(raw).replace(/-/g, MINUS) };
    }
    if (!raw) {
      inp.focus();
      replayClass(field, 'shake');
      return null;
    }
    const p = parseAnswer(raw);
    if (!p.ok) {
      msg('nudge', p.reason === 'zero' ? `<span>A fraction can’t have 0 on the bottom. That didn’t use a try.</span>` : FORMAT_HELP);
      return null;
    }
    if (feq(p.f, P!.ans) && !p.simplified) {
      msg('nudge', `<span>Right value, but simplify it fully first. That didn’t use a try.</span>`);
      return null;
    }
    return { right: feq(p.f, P!.ans), shown: escapeHTML(clean(raw)).replace(/-/g, MINUS) };
  }

  function lockInputs() {
    for (const el of [inp, px, py, txt, ...cells]) el.disabled = true;
    choicesEl.querySelectorAll<HTMLButtonElement>('.choice').forEach((b) => (b.disabled = true));
    choicesEl.classList.add('done');
  }

  function check() {
    if (!P) return;
    if (phase !== 'ask') return newQ();
    if (mode() === 'choice' || mode() === 'plot') return;
    if (mode() === 'table') {
      const t = readTables();
      if (!t) return;
      if (t.right) return tablesDone();
      return onWrong(t.shown);
    }
    const res = readTyped();
    if (!res) return;
    if (res.right) onRight(answerBox());
    else onWrong(res.shown);
  }

  function onRight(box: HTMLElement) {
    const s = progress();
    phase = 'solved';
    s.total++;
    s.right++;
    S.streak++;
    S.best = Math.max(S.best, S.streak);
    s.best = Math.max(s.best, S.streak);
    const firstTry = attempt === 1;
    const d = diffOf();
    const effort = effortBonus(S.topic, activeSec, d);
    const gain = xpFor(S.topic, firstTry, S.streak, d) + effort;
    const xpBefore = S.xp;
    S.xp += gain;
    s.xp += gain;
    lessonUnlocks.push(...checkUnlocks(xpBefore, S.xp));
    answered++;
    s.u = Date.now();
    const before = s.pts;
    s.pts = Math.min(GOAL, s.pts + (firstTry ? 1 : 0.5));
    box.classList.remove('bad');
    box.classList.add('ok');
    lockInputs();
    setPips('ok');
    sfx.win();
    if (reduceMotion()) {
      burstAt(box);
      floatXP(gain, $('#xp'));
    } else bigWin(box, gain, S.streak, firstTry, currentScreen());
    msg(
      'good',
      `<div><b>${firstTry ? pick(['Correct.', 'Nailed it.', 'Clean.', 'That’s it.']) : 'Correct on the second try.'}</b> <span class="sub">+${gain} XP${effort ? ` (incl. +${effort} for effort)` : ''}${S.streak > 1 ? ` · ${S.streak} in a row` : ''}</span></div><button class="linkbtn" id="seeW">See the working</button>`,
    );
    $('#seeW').onclick = () => {
      fb.innerHTML = '';
      prob.classList.add('solving');
      fb.appendChild(walkthrough(P!, { mode: 'solution', all: true }));
    };
    submit.hidden = false;
    toNext();
    renderStats(true);
    save();
    if (before < GOAL && s.pts >= GOAL && !s.done) {
      s.done = true;
      // mastery bonus lands the total on a round number
      const bonus = masteryBonus(S.xp);
      const b4 = S.xp;
      S.xp += bonus;
      s.xp += bonus;
      lessonBonus = bonus;
      lessonUnlocks.push(...checkUnlocks(b4, S.xp));
      save();
      setTimeout(showDone, reduceMotion() ? 600 : 1500);
    }
  }

  function onWrong(shownHTML: string, box: HTMLElement = answerBox()) {
    const s = progress();
    sfx.bad();
    replayClass(box, 'shake');
    box.classList.add('bad');
    lastWrong = shownHTML;
    if (attempt === 1) {
      P!.onMiss?.();
      attempt = 2;
      setPips();
      msg(
        'retry',
        mode() === 'choice'
          ? `<span><b>Not that one.</b> One more try.</span>`
          : mode() === 'table'
            ? `<span><b>Some values are off.</b> Fix the red cells. One more try.</span>`
            : mode() === 'alg'
              ? (P!.alg!.eq ? '<span><b>Not quite.</b> One more try. Read the sentence again in order: what happens to the number first?</span>' : '<span><b>Not quite.</b> One more try. Check the sign in front of each term.</span>')
              : mode() === 'code'
              ? `<div><b>Not quite.</b> One more try.${codeWrong || (P!.code!.mode === 'predict' ? ' Go through it one line at a time, like the computer does.' : '')}</div>`
              : mode() === 'jp'
              ? lastFound.length
                ? `<div><b>Almost.</b> Something’s missing. Add it and try again.${checklist(lastFound)}</div>`
                : `<span><b>Not quite.</b> One more try. Check the ending carefully.</span>`
              : mode() === 'text'
              ? `<div><b>Almost.</b> Your answer is missing some key points. Add them and try again.${checklist(lastFound)}</div>`
              : `<span><b>Not quite.</b> One more try. Check your signs and your arithmetic.</span>`,
      );
      if (mode() === 'text' || mode() === 'jp' || mode() === 'code') txt.focus();
      if (mode() === 'num') inp.select();
      if (mode() === 'pair') px.select();
      if (mode() === 'table') cells.find((c) => c.classList.contains('bad'))?.select();
    } else {
      phase = 'revealed';
      s.total++;
      answered++;
      S.streak = 0;
      // missing a question after both tries costs a point
      s.u = Date.now();
      const lost = Math.min(1, s.pts);
      s.pts = Math.max(0, s.pts - 1);
      if (lost) floatXP(-lost, $('#scoreTxt'), `−${lost === 1 ? 1 : lost} point`);
      if (P!.table) {
        fillTables();
        plot();
      }
      lockInputs();
      if (mode() === 'choice') choicesEl.querySelector(`[data-i="${P!.correct}"]`)?.classList.add('answer');
      setPips('out');
      fb.innerHTML = '';
      prob.classList.add('solving');
      fb.appendChild(walkthrough(P!, { mode: 'reveal', auto: true, wrongHTML: lastWrong }));
      submit.hidden = false;
      toNext();
      renderStats(true);
      save();
    }
  }

  choicesEl.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>('.choice');
    if (!b || b.disabled || !P || phase !== 'ask') return;
    const i = Number(b.dataset.i);
    if (i === P.correct) onRight(b);
    else {
      b.disabled = true;
      onWrong(P.choices![i], b);
    }
  });

  function toNext() {
    submit.textContent = 'Next →';
    submit.className = 'btn go submit';
    submit.focus({ preventScroll: true });
  }

  submit.onclick = check;
  txt.addEventListener('keydown', (e) => {
    // Enter while choosing kanji with a Japanese keyboard confirms the word: don't submit
    if (e.isComposing || e.keyCode === 229) return;
    if (mode() === 'code') return codeKey(e);
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      check();
    }
  });
  txt.addEventListener('input', () => {
    txt.classList.remove('bad');
    sizeEditor();
  });
  /** The code editor grows with the program (6 to 14 lines); fitQ then makes the question fit what's left. */
  function sizeEditor() {
    if (mode() !== 'code') return void (txt.style.height = '');
    const lines = txt.value.split('\n').length;
    const h = `${Math.min(14, Math.max(P!.code!.mode === 'predict' ? 4 : 6, lines + 1)) * 20 + 18}px`;
    if (txt.style.height !== h) {
      txt.style.height = h;
      fitQ();
    }
  }

  /** A small code editor: Enter keeps the indent (and adds one after a colon), Tab indents, Ctrl/⌘+Enter runs. */
  function codeKey(e: KeyboardEvent) {
    const v = txt.value, a = txt.selectionStart, b = txt.selectionEnd;
    const lineStart = v.lastIndexOf('\n', a - 1) + 1;
    const put = (text: string, from = a, to = b, caret = from + text.length) => {
      txt.setRangeText(text, from, to, 'end');
      txt.setSelectionRange(caret, caret);
      txt.dispatchEvent(new Event('input'));
    };
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      return check();
    }
    if (e.key === 'Enter' && !e.shiftKey && P!.code!.mode === 'write') {
      e.preventDefault();
      const line = v.slice(lineStart, a);
      const indent = /^ */.exec(line)![0] + (/:\s*$/.test(line) ? '    ' : '');
      return put('\n' + indent);
    }
    if (e.key === 'Tab' && !e.altKey && !e.ctrlKey && !e.metaKey && P!.code!.mode === 'write') {
      e.preventDefault();
      if (e.shiftKey) {
        const n = /^ {1,4}/.exec(v.slice(lineStart))?.[0].length ?? 0;
        if (n) put('', lineStart, lineStart + n, Math.max(lineStart, a - n));
        return;
      }
      return put('    ');
    }
    if (e.key === 'Backspace' && a === b && a > lineStart && /^ +$/.test(v.slice(lineStart, a))) {
      e.preventDefault();
      const n = (a - lineStart) % 4 || 4;
      return put('', a - n, a);
    }
  }
  for (const el of [inp, px, py])
    el.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      if (el === px && !py.value.trim() && phase === 'ask') return py.focus();
      check();
    });
  document.addEventListener('keydown', (e) => {
    if (api.active && e.key === 'Enter' && phase !== 'ask' && !(e.target as Element).matches('textarea,input,button') && overlay.hidden) {
      e.preventDefault();
      newQ();
    }
  });
  $('#skipBtn').onclick = () => newQ();
  $('#exBtn').onclick = () => {
    showTab('ex');
    renderExample();
  };

  /* ---------- keypad ---------- */
  const KEYS = ['7', '8', '9', '4', '5', '6', '⌫', 'Clear', '1', '2', '3', '0', '.', '−', '/', 'Enter'];
  const keypad = $('#keypad');
  keypad.innerHTML = KEYS.map(
    (k) => `<button class="${k === 'Enter' ? 'ent' : /[⌫a-z]/.test(k) ? 'fn' : ''}" data-k="${k}">${k === '/' ? 'a/b' : k}</button>`,
  ).join('');
  keypad.addEventListener('click', (e) => {
    const k = (e.target as Element).closest<HTMLElement>('button')?.dataset.k;
    const el = activeInput;
    if (!k || (el.disabled && k !== 'Enter')) return;
    sfx.tap();
    if (k === 'Enter') return check();
    if (k === 'Clear') el.value = '';
    else if (k === '⌫') el.value = el.value.slice(0, -1);
    else el.value += k === '−' ? '-' : k;
    el.dispatchEvent(new Event('input'));
  });
  $('#kbtn').onclick = (e) => {
    const show = keypad.hidden;
    keypad.hidden = !show;
    (e.currentTarget as HTMLElement).setAttribute('aria-pressed', String(show));
  };

  /* ---------- tools tabs ---------- */
  function showTab(id: string) {
    $$('.tab').forEach((t) => t.setAttribute('aria-selected', String(t.dataset.tab === id)));
    for (const k of ['note', 'graph', 'ex']) $('#pane-' + k).hidden = k !== id;
    if (id === 'note') pad.resize();
    if (id === 'graph') graph.resize();
  }
  /* minimise the tools panel (remembered) */
  const work = $('.work');
  const minBtn = $('#toolsMin');
  function setToolsMin(min: boolean) {
    S.toolsMin = min;
    work.classList.toggle('min', min);
    minBtn.title = min ? 'Show panel' : 'Minimise panel';
    minBtn.setAttribute('aria-label', minBtn.title);
    minBtn.setAttribute('aria-expanded', String(!min));
    save();
    requestAnimationFrame(() => {
      pad.resize();
      graph.resize();
    });
  }
  setToolsMin(!!S.toolsMin);
  minBtn.onclick = () => setToolsMin(!S.toolsMin);
  $$('.tab').forEach(
    (t) =>
      (t.onclick = () => {
        if (S.toolsMin) setToolsMin(false);
        showTab(t.dataset.tab!);
        if (t.dataset.tab === 'ex') renderExample();
      }),
  );
  function renderExample() {
    const t = topic(), e = t.gen(diffOf()), ex = $('#ex');
    ex.innerHTML = `${t.intro ? `<div class="intro"><span class="eyebrow">How it works</span>${t.intro}</div>` : ''}<div class="ex-q"><div class="qm">${e.table ? e.sample : e.q}</div><div class="inx"><span class="eyebrow">Example</span><br>${e.inst}</div><button class="btn ghost sm" id="anotherEx">New example</button></div>`;
    ex.appendChild(walkthrough(e, { mode: 'example' }));
    $('#anotherEx').onclick = renderExample;
  }

  /* ---------- sound + navigation ---------- */
  const soundBtn = $('#soundBtn');
  const showSound = () => {
    soundBtn.innerHTML = S.sound ? SPEAKER_ON : SPEAKER_OFF;
    soundBtn.title = S.sound ? 'Sound on' : 'Sound off';
  };
  showSound();
  soundBtn.onclick = () => {
    S.sound = !S.sound;
    showSound();
    save();
    sfx.tap();
  };
  $('#back').onclick = () => {
    if (canLeave(() => go('lessons'))) go('lessons');
  };

  /* ---------- lesson mastered ---------- */
  function showDone() {
    const s = progress();
    $('#doneTitle').textContent = `${topicName(topic())} · ${DIFF_NAME[diffOf()]}`;
    const up = DIFFS[DIFFS.indexOf(diffOf()) + 1];
    $('#nextTopic').textContent = up ? `Try ${DIFF_NAME[up].toLowerCase()} →` : 'Next lesson →';
    $('#dAcc').textContent = Math.round((s.right / s.total) * 100) + '%';
    $('#dStreak').textContent = String(s.best);
    $('#dXp').textContent = String(s.xp);
    $('#dBonus').innerHTML = lessonBonus ? `Mastery bonus <b>+${lessonBonus} XP</b>: you’re on a round <b>${S.xp} XP</b>. Good place for a break.` : '';
    $('#dBonus').hidden = !lessonBonus;
    lessonBonus = 0;
    renderStats(true);
    const dNew = $('#dNew');
    dNew.hidden = !lessonUnlocks.length;
    dNew.innerHTML = lessonUnlocks.length
      ? `<b>New reward${lessonUnlocks.length > 1 ? 's' : ''} unlocked:</b> ${lessonUnlocks.map((r) => r.name).join(', ')}. Open Rewards from the lessons page to use ${lessonUnlocks.length > 1 ? 'them' : 'it'}.`
      : '';
    lessonUnlocks = [];
    overlay.hidden = false;
    sfx.done();
    confettiRain();
    $('#nextTopic').focus();
  }
  $('#keepGoing').onclick = () => {
    overlay.hidden = true;
    newQ();
  };
  $('#toMenu').onclick = () => {
    overlay.hidden = true;
    go('lessons');
  };
  $('#nextTopic').onclick = () => {
    overlay.hidden = true;
    const up = DIFFS[DIFFS.indexOf(diffOf()) + 1];
    if (up) {
      setDiff(S.topic, up);
      return open(S.topic);
    }
    const i = TOPICS.findIndex((t) => t.id === S.topic);
    go(TOPICS[(i + 1) % TOPICS.length].id);
  };

  /* ---------- stay in the lesson until it's finished ---------- */
  function midLesson() {
    return api.active && answered > 0 && !progress().done;
  }
  const leaveBox = $('#leave');
  let onLeave: (() => void) | null = null;
  function canLeave(leave: () => void): boolean {
    if (!midLesson()) return true;
    const s = progress();
    $('#leaveText').innerHTML = `You're on <b>${fmtPts(s.pts)}/${GOAL}</b> in <b>${topicName(topic())} (${DIFF_NAME[diffOf()]})</b>. ${
      GOAL - s.pts <= 2 ? 'You’re nearly there. ' : ''
    }${s.pts > 0 ? 'If you leave now, this lesson’s score goes back to 0.' : 'Finish it now while it’s fresh.'}`;
    onLeave = leave;
    leaveBox.hidden = false;
    $('#leaveStay').focus();
    return false;
  }
  const stay = () => {
    leaveBox.hidden = true;
    onLeave = null;
    sfx.tap();
  };
  $('#leaveStay').onclick = stay;
  leaveBox.addEventListener('click', (e) => {
    if (e.target === leaveBox) stay();
  });
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !leaveBox.hidden) stay();
  });
  $('#leaveAnyway').onclick = () => {
    const s = progress();
    s.pts = 0;
    s.u = Date.now();
    answered = 0;
    save();
    leaveBox.hidden = true;
    const f = onLeave;
    onLeave = null;
    f?.();
  };
  // closing or reloading the tab mid-lesson asks first (the browser shows its own message)
  addEventListener('beforeunload', (e) => {
    if (midLesson()) e.preventDefault();
  });

  function open(id: string) {
    answered = 0;
    lessonUnlocks = [];
    S.topic = id;
    progress(id).seen = true;
    save();
    qnum = 0;
    P = null;
    renderHead();
    newQ(true);
    renderExample();
    // a coding lesson opens on its notes the first time, so you learn before you're asked
    const t = topic();
    if (t.intro && !progress(id).total) {
      if (S.toolsMin) setToolsMin(false);
      showTab('ex');
    }
    requestAnimationFrame(() => {
      pad.resize();
      graph.resize();
    });
  }

  return api;
}
