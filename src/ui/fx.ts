/** Celebration effects drawn into the #fx layer (pointer-events: none, so they never block input). */
import { R, pick } from '../math/core';
import { $, reduceMotion } from './dom';

const layer = () => $('#fx');

/** Small burst of confetti from the right edge of an element. */
export function burstAt(el: Element): void {
  if (reduceMotion()) return;
  const r = el.getBoundingClientRect(), cx = r.right - 24, cy = r.top + r.height / 2;
  const cols = ['var(--lime)', 'var(--teal)', 'var(--ink)', 'var(--lime)'];
  for (let i = 0; i < 22; i++) {
    const d = document.createElement('i');
    d.className = 'spark';
    const wide = Math.random() < 0.5;
    d.style.cssText = `left:${cx}px;top:${cy}px;background:${cols[i % 4]};width:${wide ? 10 : 6}px;height:${wide ? 3 : 6}px`;
    layer().appendChild(d);
    const a = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.5, dist = 50 + Math.random() * 90;
    d.animate(
      [
        { transform: 'translate(-50%,-50%) rotate(0)', opacity: 1 },
        { transform: `translate(${Math.cos(a) * dist}px,${Math.sin(a) * dist + 30}px) rotate(${R(-260, 260)}deg)`, opacity: 0 },
      ],
      { duration: 650 + Math.random() * 350, easing: 'cubic-bezier(.15,.7,.3,1)' },
    ).onfinish = () => d.remove();
  }
}

/** "+12 XP" tag that drifts under the XP counter. */
export function floatXP(n: number, anchor: Element, text = `+${n} XP`): void {
  if (reduceMotion()) return;
  const r = anchor.getBoundingClientRect(), d = document.createElement('div');
  d.className = 'float';
  d.textContent = text;
  if (n < 0) d.classList.add('neg');
  d.style.left = Math.min(r.left - 10, innerWidth - 80) + 'px';
  d.style.top = r.bottom + 6 + 'px';
  layer().appendChild(d);
  d.animate(
    [
      { transform: 'translateY(-6px)', opacity: 0 },
      { transform: 'none', opacity: 1, offset: 0.2 },
      { transform: 'translateY(14px)', opacity: 0 },
    ],
    { duration: 1300, easing: 'ease-out' },
  ).onfinish = () => d.remove();
}

/** The success screens you can pick in Rewards. */
export type Screen = 'tiles' | 'shockwave' | 'stripes' | 'rain' | 'blinds' | 'curtain' | 'checker' | 'bars' | 'pixels' | 'wipe' | 'iris' | 'spiral' | 'zipper' | 'ripple' | 'mosaic' | 'fireworks' | 'wave' | 'doors' | 'cascade' | 'brush';

const EASE_IN = 'cubic-bezier(.2,.9,.3,1.12)';
const EASE_OUT = 'cubic-bezier(.55,0,.85,.35)';

/** One covering piece: pops in, holds while the word shows, then leaves. */
function piece(css: string, from: string, mid: string, to: string, delay: number): void {
  const t = document.createElement('i');
  t.className = 'tile';
  t.style.cssText = css;
  layer().appendChild(t);
  t.animate(
    [
      { transform: from, easing: EASE_IN },
      { transform: mid, offset: 0.2 },
      { transform: mid, offset: 0.62, easing: EASE_OUT },
      { transform: to },
    ],
    { duration: 1500, delay, fill: 'both' },
  ).onfinish = () => t.remove();
  setTimeout(() => t.remove(), 1500 + delay + 200); // in case animations stall in a background tab
}

/**
 * Full-screen win: the chosen screen covers the page from `origin`, a big check and word appear,
 * confetti flies from the center, then the screen clears.
 */
export function bigWin(origin: Element, gain: number, streak: number, first: boolean, screen: Screen = 'tiles'): void {
  const fx = layer();
  fx.querySelectorAll('.tile,.win').forEach((n) => n.remove());
  const W = innerWidth, H = innerHeight;
  const fr = origin.getBoundingClientRect(), ox = fr.left + fr.width / 2, oy = fr.top + fr.height / 2;
  const maxD = Math.hypot(Math.max(ox, W - ox), Math.max(oy, H - oy));
  const main = first ? 'var(--lime)' : 'var(--teal)', alt = first ? 'var(--teal)' : 'var(--lime)';

  if (screen === 'tiles') {
    const size = Math.ceil(Math.max(W, H) / 11), cols = Math.ceil(W / size), rows = Math.ceil(H / size);
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        const x = c * size, y = r * size, d = Math.hypot(x + size / 2 - ox, y + size / 2 - oy) / maxD;
        piece(
          `left:${x}px;top:${y}px;width:${size + 1}px;height:${size + 1}px;background:${Math.random() < 0.07 ? alt : main}`,
          'scale(0) rotate(45deg)',
          'scale(1) rotate(0)',
          'scale(0) rotate(-45deg)',
          d * 260,
        );
      }
  } else if (screen === 'shockwave') {
    // nested diamonds burst out of the answer box, the last one covers everything
    const size = 2 * maxD + 40;
    for (let i = 0; i < 5; i++)
      piece(
        `left:${ox - size / 2}px;top:${oy - size / 2}px;width:${size}px;height:${size}px;background:${i % 2 ? alt : main}`,
        'scale(0) rotate(45deg)',
        `scale(${i === 4 ? 1 : 1 - (4 - i) * 0.02}) rotate(45deg)`,
        'scale(0) rotate(45deg)',
        i * 70,
      );
  } else if (screen === 'stripes') {
    // slanted bars sweep in from the left and out to the right
    const n = 9, bw = W / n, slant = H * 0.27;
    for (let i = 0; i < n; i++)
      piece(
        `left:${i * bw - slant / 2 - 2}px;top:-2px;width:${bw + slant + 4}px;height:${H + 4}px;background:${i % 4 === 2 ? alt : main};transform-origin:50% 50%`,
        `translateX(${-W - slant * 2}px) skewX(-15deg)`,
        'translateX(0) skewX(-15deg)',
        `translateX(${W + slant * 2}px) skewX(-15deg)`,
        i * 40,
      );
  } else if (screen === 'rain') {
    // columns drop in from the top and fall out the bottom
    const n = 11, cw = W / n;
    for (let i = 0; i < n; i++)
      piece(
        `left:${i * cw - 1}px;top:0;width:${cw + 2}px;height:${H + 2}px;background:${i % 5 === 3 ? alt : main}`,
        `translateY(${-H - 20}px)`,
        'translateY(0)',
        `translateY(${H + 20}px)`,
        Math.abs(i - (ox / W) * n) * 35 + Math.random() * 40,
      );
  } else if (screen === 'blinds') {
    // vertical slats open from the middle outwards
    const n = 14, sw = W / n;
    for (let i = 0; i < n; i++)
      piece(
        `left:${i * sw - 1}px;top:0;width:${sw + 2}px;height:${H}px;background:${i % 2 ? main : 'color-mix(in srgb, ' + main + ' 88%, var(--ink))'}`,
        'scaleX(0)',
        'scaleX(1)',
        'scaleX(0)',
        Math.abs(i - (n - 1) / 2) * 32,
      );
  } else if (screen === 'checker') {
    // a checkerboard: one colour of square pops in, then the other
    const size = Math.ceil(Math.max(W, H) / 9), cols = Math.ceil(W / size), rows = Math.ceil(H / size);
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++)
        piece(`left:${c * size}px;top:${r * size}px;width:${size + 1}px;height:${size + 1}px;background:${main}`, 'scale(0)', 'scale(1)', 'scale(0)', (r + c) % 2 ? 150 : 0);
  } else if (screen === 'bars') {
    // horizontal bars slide in from alternating sides
    const n = 8, bh = H / n;
    for (let i = 0; i < n; i++) {
      const dir = i % 2 ? 1 : -1;
      piece(`left:0;top:${i * bh - 1}px;width:${W}px;height:${bh + 2}px;background:${i === 3 ? alt : main}`, `translateX(${dir * 101}%)`, 'translateX(0)', `translateX(${-dir * 101}%)`, i * 35);
    }
  } else if (screen === 'pixels') {
    // small squares fade in at random, like a dissolve
    const size = Math.ceil(Math.max(W, H) / 22), cols = Math.ceil(W / size), rows = Math.ceil(H / size);
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++)
        piece(`left:${c * size}px;top:${r * size}px;width:${size + 1}px;height:${size + 1}px;background:${Math.random() < 0.06 ? alt : main}`, 'scale(0)', 'scale(1)', 'scale(0)', Math.random() * 280);
  } else if (screen === 'wipe') {
    // one big slanted panel wipes across from corner to corner
    const D = Math.hypot(W, H);
    piece(`left:${W / 2 - D}px;top:${H / 2 - D}px;width:${2 * D}px;height:${2 * D}px;background:${main}`, 'rotate(35deg) translateX(-100%)', 'rotate(35deg) translateX(0)', 'rotate(35deg) translateX(100%)', 0);
    piece(`left:${W / 2 - D}px;top:${H / 2 - 6}px;width:${2 * D}px;height:12px;background:${alt}`, 'rotate(35deg) scaleX(0)', 'rotate(35deg) scaleX(1)', 'rotate(35deg) scaleX(0)', 120);
  } else if (screen === 'iris') {
    // a circle opens from the answer, with a ring of the other colour just behind it
    const size = 2 * maxD + 40;
    piece(`left:${ox - size / 2}px;top:${oy - size / 2}px;width:${size}px;height:${size}px;border-radius:50%;background:${alt}`, 'scale(0)', 'scale(1)', 'scale(0)', 0);
    piece(`left:${ox - size / 2}px;top:${oy - size / 2}px;width:${size}px;height:${size}px;border-radius:50%;background:${main}`, 'scale(0)', 'scale(.985)', 'scale(0)', 70);
  } else if (screen === 'spiral') {
    // tiles arrive in a spiral sweep around the answer
    const size = Math.ceil(Math.max(W, H) / 12), cols = Math.ceil(W / size), rows = Math.ceil(H / size);
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        const x = c * size + size / 2, y = r * size + size / 2;
        const a = (Math.atan2(y - oy, x - ox) + Math.PI) / (2 * Math.PI), d = Math.hypot(x - ox, y - oy) / maxD;
        piece(`left:${c * size}px;top:${r * size}px;width:${size + 1}px;height:${size + 1}px;background:${(Math.floor(a * 8) % 4 === 0) ? alt : main}`, 'scale(0) rotate(-90deg)', 'scale(1) rotate(0)', 'scale(0) rotate(90deg)', ((a + d) % 1) * 300);
      }
  } else if (screen === 'zipper') {
    // teeth slide in from the top and bottom and interlock
    const n = 16, cw = W / n;
    for (let i = 0; i < n; i++) {
      const down = i % 2 === 0;
      piece(`left:${i * cw - 1}px;top:0;width:${cw + 2}px;height:${H}px;background:${i % 8 === 3 ? alt : main}`, `translateY(${down ? -101 : 101}%)`, 'translateY(0)', `translateY(${down ? 101 : -101}%)`, Math.abs(i * cw - ox) / W * 220);
    }
  } else if (screen === 'ripple') {
    // bands of colour ripple outwards from the answer
    const size = Math.ceil(Math.max(W, H) / 16), cols = Math.ceil(W / size), rows = Math.ceil(H / size);
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        const d = Math.hypot(c * size + size / 2 - ox, r * size + size / 2 - oy) / maxD;
        piece(`left:${c * size}px;top:${r * size}px;width:${size + 1}px;height:${size + 1}px;border-radius:30%;background:${Math.floor(d * 7) % 2 ? alt : main}`, 'scale(0)', 'scale(1.15)', 'scale(0)', d * 320);
      }
  } else if (screen === 'mosaic') {
    // tiles in mixed shades spin in at random
    const size = Math.ceil(Math.max(W, H) / 14), cols = Math.ceil(W / size), rows = Math.ceil(H / size);
    const shades = [main, alt, `color-mix(in srgb, ${main} 70%, var(--ink))`, `color-mix(in srgb, ${main} 60%, var(--surface))`];
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++)
        piece(`left:${c * size}px;top:${r * size}px;width:${size + 1}px;height:${size + 1}px;background:${shades[Math.floor(Math.random() * 4)]}`, `scale(0) rotate(${R(-180, 180)}deg)`, 'scale(1) rotate(0)', `scale(0) rotate(${R(-180, 180)}deg)`, Math.random() * 260);
  } else if (screen === 'fireworks') {
    // bursts of squares go off around the screen until it's covered
    const size = Math.ceil(Math.max(W, H) / 13), cols = Math.ceil(W / size), rows = Math.ceil(H / size);
    const bursts = [[ox, oy], ...Array.from({ length: 4 }, () => [Math.random() * W, Math.random() * H])];
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        const x = c * size + size / 2, y = r * size + size / 2;
        let best = Infinity, which = 0;
        bursts.forEach(([bx, by], i) => {
          const t = i * 90 + Math.hypot(x - bx, y - by) / maxD * 260;
          if (t < best) (best = t), (which = i);
        });
        piece(`left:${c * size}px;top:${r * size}px;width:${size + 1}px;height:${size + 1}px;background:${which % 2 ? alt : main}`, 'scale(0) rotate(45deg)', 'scale(1) rotate(0)', 'scale(0) rotate(-45deg)', best);
      }
  } else if (screen === 'wave') {
    // columns rise from the bottom in a rolling wave, then sink back
    const n = 24, cw = W / n;
    for (let i = 0; i < n; i++)
      piece(`left:${i * cw - 1}px;top:0;width:${cw + 2}px;height:${H + 2}px;background:${i % 8 === 5 ? alt : main}`, 'translateY(102%)', 'translateY(0)', 'translateY(102%)', (Math.sin((i / n) * Math.PI * 4) + 1) * 130);
  } else if (screen === 'doors') {
    // four panels slide in from the corners and part again
    for (const [x, y] of [[0, 0], [1, 0], [1, 1], [0, 1]])
      piece(`left:${(x * W) / 2 - 1}px;top:${(y * H) / 2 - 1}px;width:${W / 2 + 2}px;height:${H / 2 + 2}px;background:${x === y ? main : `color-mix(in srgb, ${main} 88%, var(--ink))`}`, `translate(${x ? 102 : -102}%,${y ? 102 : -102}%)`, 'translate(0,0)', `translate(${x ? 102 : -102}%,${y ? 102 : -102}%)`, (x + y) * 60);
  } else if (screen === 'cascade') {
    // tiles flip over one diagonal at a time
    const size = Math.ceil(Math.max(W, H) / 12), cols = Math.ceil(W / size), rows = Math.ceil(H / size);
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++)
        piece(`left:${c * size}px;top:${r * size}px;width:${size + 1}px;height:${size + 1}px;background:${(r + c) % 6 === 0 ? alt : main}`, 'perspective(600px) rotateY(90deg)', 'perspective(600px) rotateY(0)', 'perspective(600px) rotateX(90deg)', ((r + c) / (rows + cols)) * 300);
  } else if (screen === 'brush') {
    // wide brush strokes, one after another, each from the other side
    const n = 6, bh = H / n;
    for (let i = 0; i < n; i++)
      piece(`left:-5%;top:${i * bh - bh * 0.12}px;width:110%;height:${bh * 1.24}px;border-radius:${bh}px;background:${i === 4 ? alt : main};transform-origin:${i % 2 ? '100%' : '0'} 50%`, 'scaleX(0)', 'scaleX(1.06)', 'scaleX(0)', i * 55);
    piece(`left:0;top:0;width:${W}px;height:${H}px;background:${main};z-index:-1`, 'scale(0)', 'scale(1)', 'scale(0)', 120);
  } else {
    // curtain: two halves meet in the middle, then lift away
    piece(`left:0;top:0;width:${W / 2 + 1}px;height:${H}px;background:${main}`, 'translateX(-101%)', 'translateX(0)', 'translateY(-101%)', 0);
    piece(`left:${W / 2}px;top:0;width:${W / 2}px;height:${H}px;background:${main}`, 'translateX(101%)', 'translateX(0)', 'translateY(-101%)', 60);
    piece(`left:${W / 2 - 4}px;top:0;width:8px;height:${H}px;background:${alt}`, 'scaleY(0)', 'scaleY(1)', 'translateY(-101%)', 160);
  }

  const words = first ? ['Correct', 'Nailed it', 'Clean', 'Yes', 'Perfect'] : ['Got it', 'There it is'];
  const w = document.createElement('div');
  w.className = 'win' + (first ? '' : ' alt');
  w.innerHTML = `<svg viewBox="0 0 44 44" fill="none"><path d="M8 23l9 9L36 12" stroke="currentColor" stroke-width="5.5" stroke-linecap="square"/></svg>
    <div class="big">${pick(words)}</div><div class="sub"><span>+${gain} XP</span>${streak > 1 ? `<span>${streak} in a row</span>` : ''}</div>`;
  fx.appendChild(w);
  w.animate(
    [
      { opacity: 0, transform: 'scale(.7)' },
      { opacity: 1, transform: 'scale(1.04)', offset: 0.22 },
      { opacity: 1, transform: 'scale(1)', offset: 0.55 },
      { opacity: 0, transform: 'scale(1.12)' },
    ],
    { duration: 1250, delay: 200, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'both' },
  ).onfinish = () => w.remove();
  w.querySelector('path')!.animate([{ strokeDashoffset: 60 }, { strokeDashoffset: 0 }], {
    duration: 420,
    delay: 330,
    easing: 'cubic-bezier(.6,0,.2,1)',
    fill: 'both',
  });
  w.querySelector('.big')!.animate([{ letterSpacing: '.08em' }, { letterSpacing: '-.05em' }], {
    duration: 600,
    delay: 200,
    easing: 'cubic-bezier(.2,.8,.2,1)',
    fill: 'both',
  });

  setTimeout(() => {
    const cs = ['var(--ink)', alt, 'var(--surface)'];
    for (let i = 0; i < 48; i++) {
      const d = document.createElement('i');
      d.className = 'spark';
      const big = Math.random() < 0.4;
      d.style.cssText = `left:${W / 2}px;top:${H / 2}px;background:${cs[i % 3]};width:${big ? 16 : 9}px;height:${big ? 5 : 9}px;z-index:2`;
      fx.appendChild(d);
      const a = Math.random() * Math.PI * 2, dist = Math.max(W, H) * (0.35 + Math.random() * 0.4);
      d.animate(
        [
          { transform: 'translate(-50%,-50%) rotate(0)', opacity: 1 },
          { transform: `translate(${Math.cos(a) * dist}px,${Math.sin(a) * dist}px) rotate(${R(-400, 400)}deg)`, opacity: 0 },
        ],
        { duration: 900 + Math.random() * 500, easing: 'cubic-bezier(.1,.7,.3,1)' },
      ).onfinish = () => d.remove();
    }
  }, 380);
}

/** Confetti falling from the top of the screen, for mastering a lesson. */
export function confettiRain(): void {
  if (reduceMotion()) return;
  const fx = layer();
  for (let i = 0; i < 60; i++) {
    const d = document.createElement('i');
    d.className = 'spark';
    d.style.cssText = `left:${Math.random() * innerWidth}px;top:-12px;background:${['var(--lime)', 'var(--teal)', 'var(--surface)'][i % 3]};width:${R(5, 10)}px;height:${R(3, 7)}px`;
    fx.appendChild(d);
    d.animate(
      [{ transform: 'translate(0,0) rotate(0)' }, { transform: `translate(${R(-80, 80)}px,${innerHeight + 40}px) rotate(${R(-540, 540)}deg)` }],
      { duration: 1600 + Math.random() * 1400, delay: Math.random() * 400, easing: 'cubic-bezier(.3,.1,.6,1)' },
    ).onfinish = () => d.remove();
  }
}
