/**
 * More brain-break games. Each takes the stage element, builds itself, and returns a function that
 * stops it (timers, animation frames, key listeners). Bests are kept per game in S.bestGames.
 */
import { S, save } from '../state';
import { LOWER_IS_BETTER } from '../cloud/merge';
import { sfx } from './sound';

type Stop = () => void;

const bestOf = (id: string): number | undefined => S.bestGames?.[id];
const showBest = (id: string, fmt: (n: number) => string = String) => {
  const b = bestOf(id);
  return b === undefined ? '–' : fmt(b);
};
/** Records a finished score; returns true if it's a new best. */
function record(id: string, score: number): boolean {
  const b = bestOf(id);
  const isBest = b === undefined || (LOWER_IS_BETTER.has(id) ? score < b : score > b);
  if (isBest && score > 0) {
    S.bestGames = { ...(S.bestGames ?? {}), [id]: score };
    save();
  }
  return isBest && score > 0;
}

function top(left: string, id: string, fmt?: (n: number) => string) {
  return `<div class="bbg"><div class="bbg-top"><span>${left}</span><span>Best <b class="tnum" data-best>${showBest(id, fmt)}</b></span></div>`;
}
const q = <T extends HTMLElement = HTMLElement>(root: ParentNode, sel: string) => root.querySelector(sel) as T;

/** Captures keys while a game runs so they don't reach the lesson underneath. */
function keys(handler: (k: string) => boolean): Stop {
  const on = (e: KeyboardEvent) => {
    if (handler(e.key)) {
      e.preventDefault();
      e.stopPropagation();
    }
  };
  addEventListener('keydown', on, true);
  return () => removeEventListener('keydown', on, true);
}

/* ---------------- Pairs: flip two cards, find all 8 pairs in as few flips as possible ---------------- */

const SHAPES = ['●', '▲', '■', '◆', '★', '♥', '♣', '♠', '✚', '☾'];

export function pairs(stage: HTMLElement): Stop {
  let timers: number[] = [];
  function deal() {
    timers.forEach(clearTimeout);
    timers = [];
    const picks = [...SHAPES].sort(() => Math.random() - 0.5).slice(0, 8);
    const deck = [...picks, ...picks].sort(() => Math.random() - 0.5);
    stage.innerHTML = `${top('Flips <b class="tnum" data-n>0</b>', 'pairs')}
      <div class="pr">${deck.map((s, i) => `<button class="prc" data-i="${i}" aria-label="Card"><span>${s}</span></button>`).join('')}</div>
      <p class="bbg-hint">Find all 8 pairs. Fewer flips is better.</p></div>`;
    const cards = [...stage.querySelectorAll<HTMLButtonElement>('.prc')];
    let open: number[] = [], flips = 0, found = 0, busy = false;
    cards.forEach((c, i) =>
      c.addEventListener('click', () => {
        if (busy || c.classList.contains('up') || c.classList.contains('got')) return;
        c.classList.add('up');
        open.push(i);
        sfx.tap();
        if (open.length < 2) return;
        flips++;
        q(stage, '[data-n]').textContent = String(flips);
        const [a, b] = open;
        open = [];
        if (deck[a] === deck[b]) {
          cards[a].classList.add('got');
          cards[b].classList.add('got');
          sfx.step();
          if (++found === 8) {
            const nb = record('pairs', flips);
            q(stage, '[data-best]').textContent = showBest('pairs');
            q(stage, '.bbg-hint').innerHTML = `${nb ? 'New best! ' : ''}All pairs in ${flips} flips. <button class="btn sm" data-again>Play again</button>`;
            q(stage, '[data-again]').addEventListener('click', deal);
            sfx.win();
          }
        } else {
          busy = true;
          timers.push(
            window.setTimeout(() => {
              cards[a].classList.remove('up');
              cards[b].classList.remove('up');
              busy = false;
            }, 650),
          );
        }
      }),
    );
  }
  deal();
  return () => timers.forEach(clearTimeout);
}

/* ---------------- Snake: eat dots, don't hit the walls or yourself ---------------- */

export function snake(stage: HTMLElement): Stop {
  const N = 15;
  stage.innerHTML = `${top('Length <b class="tnum" data-n>3</b>', 'snake')}
    <div class="snw"><div class="sn" style="--n:${N}">${'<i></i>'.repeat(N * N)}</div></div>
    <p class="bbg-hint">Arrow keys or WASD, or swipe on the board.</p></div>`;
  const board = q(stage, '.sn');
  const cells = [...board.children] as HTMLElement[];
  type P = [number, number];
  let body: P[], dir: P, next: P[], food: P, alive: boolean, timer = 0;

  const at = ([x, y]: P) => cells[y * N + x];
  function placeFood() {
    const free: P[] = [];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!body.some(([a, b]) => a === x && b === y)) free.push([x, y]);
    food = free[Math.floor(Math.random() * free.length)];
  }
  function draw() {
    cells.forEach((c) => (c.className = ''));
    body.forEach((p, i) => (at(p).className = i === 0 ? 'hd' : 'bd'));
    at(food).className = 'fd';
    q(stage, '[data-n]').textContent = String(body.length);
  }
  function reset() {
    body = [[7, 7], [6, 7], [5, 7]];
    dir = [1, 0];
    next = [];
    alive = true;
    placeFood();
    draw();
    clearInterval(timer);
    timer = window.setInterval(step, 140);
  }
  function step() {
    const d = next.shift();
    if (d) dir = d;
    const h: P = [body[0][0] + dir[0], body[0][1] + dir[1]];
    const ate = h[0] === food[0] && h[1] === food[1];
    const hit = h[0] < 0 || h[1] < 0 || h[0] >= N || h[1] >= N || body.slice(0, ate ? body.length : -1).some(([a, b]) => a === h[0] && b === h[1]);
    if (hit) {
      alive = false;
      clearInterval(timer);
      sfx.bad();
      const nb = record('snake', body.length);
      q(stage, '[data-best]').textContent = showBest('snake');
      q(stage, '.bbg-hint').textContent = `${nb ? 'New best! ' : ''}Length ${body.length}. Tap the board or press Space to go again.`;
      return;
    }
    body.unshift(h);
    if (ate) {
      sfx.tap();
      if (body.length === N * N) return reset();
      placeFood();
    } else body.pop();
    draw();
  }
  function turn(d: P) {
    const last = next[next.length - 1] ?? dir;
    if (d[0] === -last[0] && d[1] === -last[1]) return;
    if (d[0] === last[0] && d[1] === last[1]) return;
    if (next.length < 3) next.push(d);
  }
  const DIRS: Record<string, P> = {
    ArrowUp: [0, -1], w: [0, -1], W: [0, -1],
    ArrowDown: [0, 1], s: [0, 1], S: [0, 1],
    ArrowLeft: [-1, 0], a: [-1, 0], A: [-1, 0],
    ArrowRight: [1, 0], d: [1, 0], D: [1, 0],
  };
  const unkey = keys((k) => {
    if (DIRS[k]) return turn(DIRS[k]), true;
    if ((k === ' ' || k === 'Enter') && !alive) return reset(), true;
    return k === ' ';
  });
  let sx = 0, sy = 0;
  board.addEventListener('pointerdown', (e) => {
    sx = e.clientX;
    sy = e.clientY;
    if (!alive) reset();
  });
  board.addEventListener('pointerup', (e) => {
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return;
    turn(Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)]);
  });
  reset();
  return () => {
    clearInterval(timer);
    unkey();
  };
}

/* ---------------- Reaction: wait for green, then tap. Average of 5. ---------------- */

export function reaction(stage: HTMLElement): Stop {
  const ms = (n: number) => `${n} ms`;
  stage.innerHTML = `${top('Round <b class="tnum" data-n>1</b> / 5', 'react', ms)}
    <button class="rx" data-st="ready"><b>Tap to start</b><span>Wait for green, then tap as fast as you can.</span></button>
    <p class="bbg-hint">Click, tap or press Space. Tapping early costs you the round.</p></div>`;
  const pad = q<HTMLButtonElement>(stage, '.rx');
  let times: number[] = [], wait = 0, goAt = 0;
  const set = (st: string, big: string, small: string) => {
    pad.dataset.st = st;
    pad.innerHTML = `<b>${big}</b><span>${small}</span>`;
  };
  function arm() {
    set('wait', 'Wait…', 'Not yet');
    wait = window.setTimeout(() => {
      goAt = performance.now();
      set('go', 'TAP!', '');
    }, 900 + Math.random() * 2200);
  }
  function press() {
    const st = pad.dataset.st;
    if (st === 'ready' || st === 'result') {
      if (st === 'result' && times.length >= 5) times = [];
      q(stage, '[data-n]').textContent = String(times.length + 1);
      return arm();
    }
    if (st === 'wait') {
      clearTimeout(wait);
      sfx.bad();
      return set('result', 'Too early', 'Tap to try that round again');
    }
    if (st === 'go') {
      const t = Math.round(performance.now() - goAt);
      times.push(t);
      sfx.tap();
      if (times.length < 5) return set('result', ms(t), 'Tap for the next round');
      const avg = Math.round(times.reduce((a, b) => a + b, 0) / times.length);
      const nb = record('react', avg);
      q(stage, '[data-best]').textContent = showBest('react', ms);
      if (nb) sfx.win();
      set('result', `${ms(avg)} average`, `${nb ? 'New best! ' : ''}Tap to play again`);
    }
  }
  pad.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    press();
  });
  const unkey = keys((k) => (k === ' ' || k === 'Enter' ? (press(), true) : false));
  return () => {
    clearTimeout(wait);
    unkey();
  };
}

/* ---------------- Echo: watch the pads light up, then repeat the pattern. It grows each round. ---------------- */

export function echo(stage: HTMLElement): Stop {
  stage.innerHTML = `${top('Level <b class="tnum" data-n>0</b>', 'echo')}
    <div class="ec">${'<button class="ecp"></button>'.repeat(9)}</div>
    <p class="bbg-hint">Watch, then tap the same squares in the same order.</p></div>`;
  const pads = [...stage.querySelectorAll<HTMLButtonElement>('.ecp')];
  let seq: number[] = [], pos = 0, input = false, timers: number[] = [];
  const later = (f: () => void, t: number) => timers.push(window.setTimeout(f, t));
  const flash = (i: number, cls = 'on', t = 380) => {
    pads[i].classList.add(cls);
    later(() => pads[i].classList.remove(cls), t);
  };
  function round() {
    input = false;
    seq.push(Math.floor(Math.random() * 9));
    pos = 0;
    q(stage, '[data-n]').textContent = String(seq.length - 1);
    const gap = Math.max(300, 560 - seq.length * 18);
    seq.forEach((p, k) => later(() => (flash(p, 'on', gap - 80), sfx.tap()), 600 + k * gap));
    later(() => (input = true), 600 + seq.length * gap);
  }
  function start() {
    seq = [];
    q(stage, '.bbg-hint').textContent = 'Watch, then tap the same squares in the same order.';
    round();
  }
  pads.forEach((p, i) =>
    p.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (!input) return;
      if (i !== seq[pos]) {
        input = false;
        flash(i, 'wrong', 500);
        flash(seq[pos], 'on', 900);
        sfx.bad();
        const lvl = seq.length - 1;
        const nb = record('echo', lvl);
        q(stage, '[data-best]').textContent = showBest('echo');
        q(stage, '.bbg-hint').innerHTML = `${nb ? 'New best! ' : ''}You reached level ${lvl}. <button class="btn sm" data-again>Play again</button>`;
        q(stage, '[data-again]').addEventListener('click', start);
        return;
      }
      flash(i, 'on', 200);
      sfx.tap();
      if (++pos === seq.length) {
        input = false;
        sfx.step();
        later(round, 500);
      }
    }),
  );
  start();
  return () => timers.forEach(clearTimeout);
}

/* ---------------- Dodge: slide left and right to avoid the falling blocks ---------------- */

export function dodge(stage: HTMLElement): Stop {
  stage.innerHTML = `${top('Score <b class="tnum" data-n>0</b>', 'dodge')}
    <div class="dg"><i class="dgp"></i></div>
    <p class="bbg-hint">Move with the mouse or your finger, or ← → / A D.</p></div>`;
  const box = q(stage, '.dg');
  const me = q(stage, '.dgp');
  const PW = 9; // player width, % of the board
  type Rock = { x: number; y: number; w: number; v: number; el: HTMLElement };
  let x = 50, target = 50, held = 0, rocks: Rock[] = [], t = 0, spawn = 0, alive = true, raf = 0, prev = performance.now();

  function reset() {
    rocks.forEach((r) => r.el.remove());
    rocks = [];
    t = 0;
    spawn = 0;
    alive = true;
    box.classList.remove('over');
    q(stage, '.bbg-hint').textContent = 'Move with the mouse or your finger, or ← → / A D.';
  }
  function frame(now: number) {
    const dt = Math.min(0.05, (now - prev) / 1000);
    prev = now;
    if (alive) {
      t += dt;
      if (held) target = Math.max(PW / 2, Math.min(100 - PW / 2, target + held * 75 * dt));
      x += (target - x) * Math.min(1, dt * 14);
      me.style.left = x - PW / 2 + '%';
      spawn -= dt;
      if (spawn <= 0) {
        const w = 8 + Math.random() * 14;
        const el = document.createElement('i');
        el.className = 'dgr';
        el.style.width = w + '%';
        box.appendChild(el);
        rocks.push({ x: Math.random() * (100 - w), y: -8, w, v: 32 + Math.random() * 18 + t * 2.2, el });
        spawn = Math.max(0.16, 0.6 - t * 0.012);
      }
      const ratio = box.clientWidth / Math.max(1, box.clientHeight); // keeps rocks square-ish
      for (const r of rocks) {
        r.y += r.v * dt;
        r.el.style.left = r.x + '%';
        r.el.style.top = r.y + '%';
        r.el.style.height = r.w * ratio + '%';
        const pTop = 92, pBot = 97;
        if (r.y + r.w * ratio > pTop && r.y < pBot && r.x < x + PW / 2 && r.x + r.w > x - PW / 2) {
          alive = false;
          box.classList.add('over');
          sfx.bad();
          const score = Math.floor(t * 10);
          const nb = record('dodge', score);
          q(stage, '[data-best]').textContent = showBest('dodge');
          q(stage, '.bbg-hint').textContent = `${nb ? 'New best! ' : ''}Score ${score}. Tap the board or press Space to go again.`;
        }
      }
      rocks = rocks.filter((r) => (r.y > 110 ? (r.el.remove(), false) : true));
      q(stage, '[data-n]').textContent = String(Math.floor(t * 10));
    }
    raf = requestAnimationFrame(frame);
  }
  const fromPointer = (e: PointerEvent) => {
    const b = box.getBoundingClientRect();
    target = Math.max(PW / 2, Math.min(100 - PW / 2, ((e.clientX - b.left) / b.width) * 100));
  };
  box.addEventListener('pointermove', fromPointer);
  box.addEventListener('pointerdown', (e) => {
    if (!alive) return reset();
    fromPointer(e);
  });
  const L = ['ArrowLeft', 'a', 'A'], R = ['ArrowRight', 'd', 'D'];
  const unkey = keys((k) => {
    if (L.includes(k)) return (held = -1), true;
    if (R.includes(k)) return (held = 1), true;
    if ((k === ' ' || k === 'Enter') && !alive) return reset(), true;
    return k === ' ';
  });
  const up = (e: KeyboardEvent) => {
    if ((L.includes(e.key) && held < 0) || (R.includes(e.key) && held > 0)) held = 0;
  };
  addEventListener('keyup', up, true);
  raf = requestAnimationFrame(frame);
  return () => {
    cancelAnimationFrame(raf);
    unkey();
    removeEventListener('keyup', up, true);
  };
}

export const MORE_GAMES = {
  pairs: { name: 'Pairs', blurb: 'Flip cards two at a time and find all 8 pairs in as few flips as you can.', run: pairs },
  snake: { name: 'Snake', blurb: 'Eat the dots to grow. Don’t hit the walls or your own tail.', run: snake },
  echo: { name: 'Echo', blurb: 'Watch the squares light up, then repeat the pattern. It gets longer each round.', run: echo },
  react: { name: 'Reaction', blurb: 'Wait for green, then tap. Your average over 5 rounds.', run: reaction },
  dodge: { name: 'Dodge', blurb: 'Slide left and right to avoid the falling blocks.', run: dodge },
} as const;
