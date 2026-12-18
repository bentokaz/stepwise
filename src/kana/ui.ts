/**
 * The Kana Trainer page: a chart of what you know, short rounds that the memory model (memory.ts)
 * fills with whatever you need most, and a quick check that finds your level.
 */
import { S, save } from '../state';
import { $, reduceMotion } from '../ui/dom';
import { burstAt, floatXP } from '../ui/fx';
import { checkUnlocks, levelLabel } from '../ui/rewards';
import { sfx } from '../ui/sound';
import { KANA, SCRIPT_NAME, WORDS, kana, pairTip, type Kana, type Script } from './data';
import { Placement, Session, checkTyped, checkWord, countKnown, dueIn, freshKana, isDue, recall, strength, type KanaSave, type Kind, type Q, type Strength, type Typed } from './memory';

export interface KanaPage {
  open(): void;
  active: boolean;
  refresh(): void;
}

const XP: Record<Kind, number> = { read: 2, find: 2, type: 3, word: 5 };
const ROUND_BONUS = 10;
const STRENGTH_NAME: Record<Strength, string> = { new: 'Not started', learning: 'Learning', shaky: 'Getting there', good: 'Known', solid: 'Solid' };

/** Minutes since 1970, kept short so saves stay small. */
const now = () => Math.round(Date.now() / 600) / 100;
const sv = (): KanaSave => (S.kana ??= freshKana());
/** How many kana are ready for review (for the lessons page). */
export const kanaDue = (): number => {
  const k = S.kana, t = now();
  return k ? KANA.filter((x) => k.on.includes(x.script) && k.c[x.k] && isDue(k.c[x.k], t)).length : 0;
};

const SPEAK = '<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 7h3l4-3v10l-4-3H3z"/><path d="M12.5 6.5a3.5 3.5 0 010 5"/></svg>';
const say = (s: string) => `<button class="icon" data-say="${s}" title="Hear it" aria-label="Hear ${s}">${SPEAK}</button>`;
const when = (min: number) => (min <= 0 ? 'now' : min < 90 ? `in ${Math.max(1, Math.round(min))} min` : min < 2160 ? `in ${Math.round(min / 60)} hours` : `in ${Math.round(min / 1440)} days`);

export function initKana(go: (hash: string) => void): KanaPage {
  const root = $('#kana');
  root.innerHTML = `
  <header class="bar">
    <button class="back" id="knBack" title="All lessons" aria-label="All lessons"><svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="2.5" y="2.5" width="5" height="5"/><rect x="10.5" y="2.5" width="5" height="5"/><rect x="2.5" y="10.5" width="5" height="5"/><rect x="10.5" y="10.5" width="5" height="5"/></svg></button>
    <div class="where"><span class="eyebrow">Japanese</span><span class="t">Kana Trainer</span></div>
    <span class="grow"></span>
    <div class="mini" title="XP"><span class="eyebrow">XP</span><b class="tnum" id="knXp">0</b><span class="lvl tnum" id="knLvl"></span></div>
    <button class="fbtn bbtn" data-break title="Brain breaks: 25 minutes of work earns a 5-minute break"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M2.5 6h9v4a3.5 3.5 0 01-3.5 3.5H6A3.5 3.5 0 012.5 10z"/><path d="M11.5 7h1a1.5 1.5 0 010 3h-1M5 2.5v1.5M8 2.5v1.5"/></svg><span class="bblbl">Break</span> <span class="bbslot"></span></button>
    <button class="fbtn" data-feedback title="Give feedback"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M2 2.5h12v8.5H6.5L3 14v-3H2z"/></svg><span>Feedback</span></button>
  </header>
  <div class="kn"><div class="kn-in" id="knBody"></div></div>`;
  const body = $('#knBody');

  type View = 'home' | 'pick' | 'check' | 'round' | 'sum';
  let view: View = 'home';
  let chart: Script = 'hira';
  let chosen = '';
  let ses: Session | undefined;
  let q: Q | undefined;
  let place: Placement | undefined;
  let toCheck: Script[] = [];
  /** Waiting for Next after an answer. */
  let shown = false;
  let askedAt = 0;
  let gained = 0;
  let timer = 0;
  const api: KanaPage = { open, active: false, refresh };

  const stats = () => {
    $('#knXp').textContent = String(S.xp);
    $('#knLvl').textContent = levelLabel();
  };
  function addXP(n: number, at: Element) {
    const before = S.xp;
    S.xp += n;
    gained += n;
    checkUnlocks(before, S.xp);
    stats();
    floatXP(n, at);
  }

  /* ---------- home: the chart ---------- */
  function home() {
    view = 'home';
    ses = undefined;
    place = undefined;
    const k = sv();
    if (!k.on.length) return pick();
    if (!k.on.includes(chart)) chart = k.on[0];
    const t = now();
    const due = kanaDue();
    const left = KANA.filter((x) => k.on.includes(x.script) && !k.c[x.k]).length;
    const soonest = Math.min(...KANA.filter((x) => k.on.includes(x.script) && k.c[x.k]).map((x) => dueIn(k.c[x.k], t)));
    const line = due
      ? `<b>${due} kana</b> ${due === 1 ? 'is' : 'are'} ready for review.${left ? ' New ones get added while you’re keeping up.' : ''}`
      : left
        ? Object.keys(k.c).length ? 'Nothing is close to being forgotten, so this round adds <b>new kana</b> and real words.' : 'Your first round teaches you the first few kana.'
        : `Everything is fresh in your memory. Next review ${when(soonest)}. You can still practise now.`;
    const rows = (['basic', 'daku', 'combo'] as const)
      .map((set) => {
        const xs = KANA.filter((x) => x.script === chart && x.set === set);
        const name = { basic: 'Basic', daku: 'With ゛ and ゜', combo: 'Combined with small ゃ ゅ ょ' }[set];
        const byRow = [...new Set(xs.map((x) => x.row))].map((r) => xs.filter((x) => x.row === r));
        return `<span class="eyebrow">${name} <span class="tnum">${countKnown(k, (x) => x.script === chart && x.set === set)}/${xs.length}</span></span>
          <div class="kn-chart ${set}">${byRow.map((row) => `<div class="kn-row">${row.map(cell).join('')}</div>`).join('')}</div>`;
      })
      .join('');
    const mix = Object.entries(k.conf)
      .map(([p, n]) => ({ a: KANA.find((x) => p.startsWith(x.k) && KANA.some((y) => y.k === p.slice(x.k.length)))?.k ?? '', p, n }))
      .filter((x) => x.a && k.on.includes(kana(x.a).script))
      .sort((a, b) => b.n - a.n)
      .filter((x, i, xs) => !xs.slice(0, i).some((y) => y.p === x.p.slice(x.a.length) + x.a)) // シツ and ツシ are one mix-up
      .slice(0, 3);
    body.innerHTML = `
      <section class="kn-top"><div><h1>Kana Trainer</h1><p>${line}</p></div>
        <div class="kn-go"><button class="btn primary" id="knStart">Start a round</button><button class="btn ghost" id="knPick">Change what I’m learning</button></div></section>
      <div class="kn-nums">${k.on
        .map((s) => {
          const all = KANA.filter((x) => x.script === s).length, n = countKnown(k, (x) => x.script === s);
          return `<div><span class="eyebrow">${SCRIPT_NAME[s]}</span><b class="tnum">${n}/${all}</b><div class="rbar sm"><i style="width:${(n / all) * 100}%"></i></div></div>`;
        })
        .join('')}<div><span class="eyebrow">Words read</span><b class="tnum">${k.w}</b></div></div>
      ${mix.length ? `<p class="kn-mix"><span class="eyebrow">You mix these up</span> ${mix.map((x) => `<span class="jp">${x.a}</span> and <span class="jp">${x.p.slice(x.a.length)}</span>`).join(' · ')}. They’ll come up side by side.</p>` : ''}
      ${k.on.length > 1 ? `<div class="rtabs" role="tablist">${k.on.map((s) => `<button role="tab" aria-selected="${s === chart}" data-chart="${s}">${SCRIPT_NAME[s]}</button>`).join('')}</div>` : ''}
      <div class="kn-key">${(['new', 'learning', 'shaky', 'good', 'solid'] as const).map((s) => `<span><i class="k-${s}"></i>${STRENGTH_NAME[s]}</span>`).join('')}</div>
      <div id="knInfo"></div>${rows}
      <details class="kn-how"><summary>How it adapts to you</summary><ul>
        <li>It estimates how long you’ll remember each kana. Each one comes back just before you’d forget it: minutes later at first, then days, then months.</li>
        <li>It learns your own speed. Remember well and the gaps grow faster; forget and they shrink.</li>
        <li>New kana only appear while you’re getting most answers right.</li>
        <li>A new kana starts as multiple choice. Once you recognise it you have to type it, which sticks better.</li>
        <li>As soon as you know enough kana, you read real words.</li></ul></details>`;
    info();
  }
  const cell = (x: Kana) => {
    const c = sv().c[x.k];
    return `<button class="kcell k-${strength(c)}${x.k === chosen ? ' sel' : ''}" data-cell="${x.k}" title="${STRENGTH_NAME[strength(c)]}"><b class="jp">${x.k}</b><span>${x.r[0]}</span></button>`;
  };
  function info() {
    const el = $('#knInfo');
    if (!chosen || kana(chosen).script !== chart) return void (el.innerHTML = '');
    const x = kana(chosen), c = sv().c[chosen];
    el.innerHTML = `<div class="kn-info"><b class="jp">${x.k}</b><div><b>${x.r[0]}</b> · ${STRENGTH_NAME[strength(c)]}${
      c ? `<span class="sub"> · right ${c[3]} of ${c[2]} · ${Math.round(recall(c, now()) * 100)}% likely to remember it now · next review ${when(dueIn(c, now()))}</span>` : ''
    }<p>${x.tip}</p></div>${say(x.k)}</div>`;
  }

  /* ---------- choosing what to learn ---------- */
  function pick() {
    view = 'pick';
    const on = sv().on;
    const opt = (id: string, big: string, name: string, desc: string) =>
      `<button class="kn-opt${id === on.join() ? ' on' : ''}" data-on="${id}"><b class="jp">${big}</b><span><b>${name}</b><span>${desc}</span></span></button>`;
    body.innerHTML = `<section class="kn-card"><h1>What do you want to learn?</h1>
      <p>Japanese has two sets of kana with the same sounds. Start with hiragana if you’re new. You can change this at any time, and nothing gets lost.</p>
      ${opt('hira', 'あ', 'Hiragana', 'Curvy. Used for Japanese words and grammar.')}
      ${opt('kata', 'ア', 'Katakana', 'Angular. Used for words from other languages, like コーヒー (coffee).')}
      ${opt('hira,kata', 'あア', 'Both', 'Hiragana first, then katakana. Reviews are mixed.')}
      ${on.length ? '<button class="btn ghost" id="knHome">Back</button>' : ''}</section>`;
  }
  function askLevel(scripts: Script[]) {
    view = 'pick';
    toCheck = scripts;
    body.innerHTML = `<section class="kn-card"><h1>Do you know any already?</h1>
      <p>The quick check shows you a few kana from each row and stops as soon as they’re new to you. It skips whatever you already know. Don’t guess: press “I don’t know”.</p>
      <div class="kn-acts"><button class="btn primary" id="knCheck">Quick check</button><button class="btn ghost" id="knNew">They’re all new to me</button></div></section>`;
  }
  function nextCheck() {
    const s = toCheck.shift();
    if (!s) {
      save();
      home();
      return;
    }
    place = new Placement(sv(), s);
    view = 'check';
    question();
  }

  /* ---------- a question ---------- */
  function begin() {
    ses = new Session(sv());
    view = 'round';
    gained = 0;
    next();
  }
  function next() {
    clearTimeout(timer);
    shown = false;
    if (!ses) return;
    ses.sv = sv();
    if (ses.over) return summary();
    q = ses.next(now());
    if (q.kind === 'teach') teach(q.k, q.again);
    else question();
  }
  const top = () => {
    const f = place ? place.progress : ses!.asked / ses!.length;
    const label = place ? `Quick check · ${SCRIPT_NAME[place.script]}` : `${Math.min(ses!.asked + 1, ses!.length)} of ${ses!.length}`;
    return `<div class="kn-prog"><span class="eyebrow tnum">${label}</span><div class="rbar"><i style="width:${f * 100}%"></i></div><button class="linkbtn" id="knStop">Stop here</button></div>`;
  };
  function teach(k: string, again = false) {
    const x = kana(k);
    const w = WORDS.find((y) => y.units.includes(k));
    body.innerHTML = `<section class="kn-card kn-q">${top()}<span class="eyebrow">${again ? 'This one keeps slipping. Look at it once more.' : `New ${SCRIPT_NAME[x.script].toLowerCase()}`}</span>
      <div class="kn-big jp">${k}</div><div class="kn-read"><b>${x.r[0]}</b>${say(k)}</div><p>${x.tip}</p>
      ${w ? `<p class="sub">As in <span class="jp">${w.w}</span>: ${w.en}</p>` : ''}
      <div class="kn-acts"><button class="btn primary" id="knGot">Got it</button>${again ? '' : '<button class="btn ghost" id="knKnew">I already know this one</button>'}</div></section>`;
    $('#knGot').focus({ preventScroll: true });
  }
  function question() {
    shown = false;
    askedAt = performance.now();
    const cur: Exclude<Q, { kind: 'teach' }> = place ? { kind: 'type', k: place.current() } : (q as Exclude<Q, { kind: 'teach' }>);
    let ask = '', big = '', ans = '';
    if (cur.kind === 'read' || cur.kind === 'find') {
      const read = cur.kind === 'read';
      ask = read ? 'Which sound is this?' : cur.pair ? 'You’ve mixed these two up. Which one is this sound?' : 'Which one makes this sound?';
      big = read ? `<div class="kn-big jp">${cur.k}</div>` : `<div class="kn-big">${kana(cur.k).r[0]}</div>`;
      ans = `<div class="kn-opts">${cur.opts.map((o, i) => `<button class="choice" data-opt="${o}"><b>${i + 1}</b><span class="${read ? '' : 'jp'}">${read ? kana(o).r[0] : o}</span></button>`).join('')}</div>`;
    } else {
      ask = cur.kind === 'word' ? 'Read this word' : 'How does this sound?';
      big = cur.kind === 'word' ? `<div class="kn-big jp word">${cur.w.w}</div>` : `<div class="kn-big jp">${cur.k}</div>`;
      ans = `<div class="kn-type"><input id="knInp" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Type the sound in English letters" placeholder="${cur.kind === 'word' ? 'e.g. neko' : 'e.g. ka'}"><button class="btn primary" id="knSubmit">Check</button></div>
        <button class="linkbtn kn-idk" id="knIdk">I don’t know</button>`;
    }
    body.innerHTML = `<section class="kn-card kn-q">${top()}<span class="eyebrow">${ask}</span>${big}${ans}<div class="kn-fb" id="knFb" role="status"></div></section>`;
    root.querySelector<HTMLElement>('#knInp')?.focus({ preventScroll: true });
  }

  function submit(dunno = false) {
    if (shown) return;
    const raw = $<HTMLInputElement>('#knInp').value;
    const typed: Typed | undefined = dunno ? { kind: 'wrong' } : undefined;
    if (place) {
      const r = typed ?? checkTyped(place.current(), raw);
      if (r.kind === 'unclear') return unclear(r.why);
      const right = r.kind === 'right';
      if (right) sfx.step();
      else sfx.tap();
      place.answer(right, now());
      save();
      if (place.done) {
        place = undefined;
        nextCheck();
      } else question();
      return;
    }
    if (q?.kind === 'word') {
      const r = dunno ? { kind: 'wrong' as const, missed: [] } : checkWord(q.w, raw);
      if (r.kind === 'unclear') return unclear(r.why);
      grade(r.kind === 'right', { missed: r.kind === 'wrong' ? r.missed : undefined });
    } else if (q?.kind === 'type') {
      const r = typed ?? checkTyped(q.k, raw);
      if (r.kind === 'unclear') return unclear(r.why);
      grade(r.kind === 'right', { as: r.kind === 'wrong' ? r.as : undefined });
    }
  }
  function unclear(why: string) {
    $('#knFb').innerHTML = `<p>${why}</p>`;
    $('#knInp').focus();
  }

  function grade(right: boolean, extra: { as?: string; missed?: string[] }) {
    if (!ses || !q || q.kind === 'teach' || shown) return;
    shown = true;
    ses.sv = sv();
    ses.answer(q, right, performance.now() - askedAt, now(), extra);
    const inp = root.querySelector<HTMLInputElement>('#knInp');
    if (inp) {
      inp.disabled = true;
      inp.placeholder = '';
      inp.className = right ? 'ok' : 'bad';
    }
    root.querySelector('.kn-type .btn')?.remove();
    root.querySelector('.kn-idk')?.remove();
    const fb = $('#knFb');
    const word = q.kind === 'word' ? q.w : undefined;
    const read = word ? word.units.map((u) => (u === 'ー' ? '–' : 'っッ'.includes(u) ? '(pause)' : kana(u).r[0])).join(' · ') : '';
    if (right) {
      addXP(XP[q.kind], $('#knXp'));
      sfx.step();
      if (word && !reduceMotion()) burstAt(root.querySelector('.kn-big')!);
      fb.innerHTML = word ? `<p><b>Yes.</b> It means <b>${word.en}</b>.</p>` : '<p><b>Yes.</b></p>';
      save();
      timer = window.setTimeout(next, word ? 1500 : 650);
      return;
    }
    sfx.bad();
    save();
    if (word) {
      const miss = (extra.missed ?? []).filter((k, i, a) => a.indexOf(k) === i);
      fb.innerHTML = `<p><b class="jp">${word.w}</b> is <b>${read}</b>: ${word.en}.</p>${miss.map((k) => `<p><b class="jp">${k}</b> is <b>${kana(k).r[0]}</b>. ${kana(k).tip}</p>`).join('')}`;
    } else if (q.kind !== 'word') {
      const x = kana(q.k), as = extra.as && extra.as !== q.k ? kana(extra.as) : undefined;
      const tip = as ? pairTip(q.k, as.k) : '';
      fb.innerHTML = `<p><b class="jp">${x.k}</b> is <b>${x.r[0]}</b>.${as ? ` You ${q.kind === 'type' ? 'typed' : 'picked'} <b>${as.r[0]}</b>, which is <b class="jp">${as.k}</b>.` : ''}</p><p>${tip || x.tip}</p>`;
    }
    const b = document.createElement('button');
    b.className = 'btn primary';
    b.id = 'knNext';
    b.textContent = 'Next';
    fb.append(b);
    b.focus({ preventScroll: true });
  }

  function choose(b: HTMLButtonElement) {
    if (shown || !q || (q.kind !== 'read' && q.kind !== 'find')) return;
    const o = b.dataset.opt!, right = o === q.k, k = q.k;
    root.querySelectorAll<HTMLButtonElement>('.kn-opts .choice').forEach((c) => {
      c.disabled = true;
      if (c.dataset.opt === k) c.classList.add(right ? 'ok' : 'answer');
    });
    if (!right) b.classList.add('bad', 'shake');
    grade(right, { as: right ? undefined : o });
  }

  function summary() {
    const s = ses!, k = sv(), t = now();
    view = 'sum';
    addXP(ROUND_BONUS, $('#knXp'));
    save();
    sfx.win();
    const list = (ks: string[]) => ks.map((x) => `<span class="kn-chip"><b class="jp">${x}</b> ${kana(x).r[0]}</span>`).join('');
    const missed = [...s.missed].sort((a, b) => b[1] - a[1]).map(([x]) => x);
    const due = kanaDue();
    const soonest = Math.min(...KANA.filter((x) => k.on.includes(x.script) && k.c[x.k]).map((x) => dueIn(k.c[x.k], t)));
    body.innerHTML = `<section class="kn-card"><h1>Round done</h1>
      <p><b>${s.right} of ${s.asked}</b> right · <b>+${gained} XP</b></p>
      ${s.met.length ? `<div><span class="eyebrow">New this round</span><div class="kn-chips">${list(s.met)}</div></div>` : ''}
      ${missed.length ? `<div><span class="eyebrow">Coming back sooner</span><div class="kn-chips">${list(missed)}</div></div>` : ''}
      <p class="sub">${due ? `${due} kana ${due === 1 ? 'is' : 'are'} ready for review, so another round will help.` : `Your next review is ${when(soonest)}. A short round each day beats one long one.`}</p>
      <div class="kn-acts"><button class="btn primary" id="knAgain">Another round</button><button class="btn ghost" id="knHome">See my chart</button></div></section>`;
    ses = undefined;
    $('#knAgain').focus({ preventScroll: true });
  }

  /* ---------- clicks and keys ---------- */
  root.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>('button');
    if (!b) return;
    if (b.dataset.opt) return choose(b);
    if (b.dataset.cell) {
      chosen = chosen === b.dataset.cell ? '' : b.dataset.cell;
      root.querySelectorAll<HTMLElement>('[data-cell]').forEach((c) => c.classList.toggle('sel', c.dataset.cell === chosen));
      info();
      return;
    }
    if (b.dataset.chart) {
      chart = b.dataset.chart as Script;
      chosen = '';
      return home();
    }
    if (b.dataset.on) {
      sfx.tap();
      const k = sv();
      k.on = b.dataset.on.split(',') as Script[];
      k.u = now();
      chart = k.on[0];
      save();
      const fresh = k.on.filter((s) => !KANA.some((x) => x.script === s && k.c[x.k]));
      return fresh.length ? askLevel(fresh) : home();
    }
    switch (b.id) {
      case 'knBack':
        return go('lessons');
      case 'knStart':
      case 'knAgain':
        sfx.tap();
        return begin();
      case 'knPick':
        return pick();
      case 'knCheck':
        return nextCheck();
      case 'knNew':
        return begin();
      case 'knHome':
        return home();
      case 'knStop':
        clearTimeout(timer);
        save();
        return home();
      case 'knGot':
      case 'knKnew':
        if (q?.kind !== 'teach' || !ses) return;
        sfx.tap();
        ses.sv = sv();
        ses.taught(q.k, b.id === 'knKnew', now());
        save();
        return next();
      case 'knSubmit':
        return submit();
      case 'knIdk':
        return submit(true);
      case 'knNext':
        return next();
    }
  });
  document.addEventListener('keydown', (e) => {
    if (!api.active || e.ctrlKey || e.metaKey || e.altKey || e.isComposing || e.keyCode === 229) return;
    if (document.querySelector('.overlay:not([hidden]), .bb:not([hidden])')) return;
    const el = e.target as Element;
    if (e.key === 'Enter' && el.id === 'knInp') {
      e.preventDefault();
      if (!e.repeat) submit();
      return;
    }
    if (e.key === 'Enter' && e.repeat) return e.preventDefault();
    if (/^[1-4]$/.test(e.key) && view === 'round' && !shown) {
      const b = root.querySelectorAll<HTMLButtonElement>('.kn-opts .choice')[Number(e.key) - 1];
      if (b) {
        e.preventDefault();
        choose(b);
      }
    }
  });

  function open() {
    stats();
    if (view === 'round' && ses) return; // a round you left is still there
    home();
  }
  function refresh() {
    stats();
    if (view === 'home') home();
  }
  return api;
}
