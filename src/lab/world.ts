/**
 * Code Lab world: a grid map with walls, stars and a flag, and Pip the robot, driven by Python.
 * A run records every line and every robot action as events, so the screen can replay it step by step.
 */
import { PyError, repr, runPy, str, typeName, type RunResult, type V } from '../code/py';

/** 0 right, 1 down, 2 left, 3 up. */
export type Dir = 0 | 1 | 2 | 3;
const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];
export const key = (x: number, y: number): string => `${x},${y}`;

export interface LabMap {
  w: number;
  h: number;
  walls: Set<string>;
  stars: Set<string>;
  flag?: string;
  /** Coloured floor tiles (read with floor_color()). */
  tiles: Map<string, string>;
  start: { x: number; y: number; dir: Dir };
}

/** Lowercase letters on a map are coloured floor tiles. */
export const TILES: Record<string, string> = { r: 'red', g: 'green', b: 'blue', y: 'yellow', o: 'orange', p: 'purple' };

/** Rows of text: # wall, * star, F flag, S start, . empty, r g b y o p coloured floor. */
export function parseMap(rows: string[], dir: Dir = 0): LabMap {
  const m: LabMap = { w: Math.max(...rows.map((r) => r.length)), h: rows.length, walls: new Set(), stars: new Set(), tiles: new Map(), start: { x: 0, y: 0, dir } };
  rows.forEach((r, y) =>
    [...r].forEach((c, x) => {
      if (c === '#') m.walls.add(key(x, y));
      if (c === '*') m.stars.add(key(x, y));
      if (c === 'F') m.flag = key(x, y);
      if (c === 'S') m.start = { x, y, dir };
      if (TILES[c]) m.tiles.set(key(x, y), TILES[c]);
    }),
  );
  return m;
}

export const COLORS: Record<string, string> = {
  red: '#e5484d', orange: '#f76b15', yellow: '#f5d90a', green: '#30a46c', blue: '#3e63dd', purple: '#8e4ec6', pink: '#e93d82', white: '#f4f4f5', black: '#18181b', teal: '#12a594',
};

export type Ev =
  | { k: 'line'; line: number; vars: [string, string][] }
  | { k: 'move'; x: number; y: number }
  | { k: 'turn'; dir: Dir; by: number }
  | { k: 'paint'; cell: string; color: string }
  | { k: 'star'; cell: string }
  | { k: 'say'; text: string }
  | { k: 'out'; text: string }
  | { k: 'bump'; x: number; y: number };

export interface World {
  x: number;
  y: number;
  dir: Dir;
  pen: boolean;
  color: string;
  painted: Map<string, string>;
  got: Set<string>;
  said: string | null;
}

export interface Trace {
  evs: Ev[];
  error?: RunResult['error'];
  world: World;
  out: string;
  /** True if the run was too long to replay every step (the end state is still right). */
  cut: boolean;
}

const MAX_EVENTS = 5000;

/** Runs a program on a map and records everything that happened. */
export function runLab(code: string, map: LabMap, data?: V): Trace {
  const w: World = { x: map.start.x, y: map.start.y, dir: map.start.dir, pen: false, color: 'blue', painted: new Map(), got: new Set(), said: null };
  const evs: Ev[] = [];
  let cut = false;
  const push = (e: Ev) => {
    if (evs.length < MAX_EVENTS) evs.push(e);
    else cut = true;
  };
  const blocked = (x: number, y: number) => x < 0 || y < 0 || x >= map.w || y >= map.h || map.walls.has(key(x, y));
  const ahead = (turn: number) => {
    const d = (w.dir + turn + 4) % 4;
    return blocked(w.x + DX[d], w.y + DY[d]);
  };
  const paintHere = () => {
    const c = key(w.x, w.y);
    if (w.painted.get(c) === w.color) return;
    w.painted.set(c, w.color);
    push({ k: 'paint', cell: c, color: w.color });
  };
  const noArgs = (name: string, args: V[]) => {
    if (args.length) throw new PyError('TypeError', `${name}() takes no values in its brackets (${args.length} given)`);
  };
  const turn = (by: number) => {
    w.dir = ((w.dir + by + 4) % 4) as Dir;
    push({ k: 'turn', dir: w.dir, by });
  };
  const builtins: Record<string, (args: V[]) => V> = {
    move(args) {
      if (args.length > 1) throw new PyError('TypeError', `move() takes one number, like move(3) (${args.length} given)`);
      const n = args.length ? args[0] : 1;
      if (typeof n !== 'number' && typeof n !== 'boolean') throw new PyError('TypeError', `move() needs a whole number of squares, not ${typeName(n)} ${repr(n)}`);
      if (Number(n) < 0) throw new PyError('ValueError', 'move() can’t go backwards. Turn around first');
      for (let i = 0; i < Number(n); i++) {
        const nx = w.x + DX[w.dir], ny = w.y + DY[w.dir];
        if (blocked(nx, ny)) {
          push({ k: 'bump', x: nx, y: ny });
          const edge = nx < 0 || ny < 0 || nx >= map.w || ny >= map.h;
          throw new PyError('Crash', `Pip bumped into ${edge ? 'the edge of the map' : 'a wall'}${Number(n) > 1 ? ` after ${i} of ${n} squares` : ''}`);
        }
        w.x = nx;
        w.y = ny;
        push({ k: 'move', x: nx, y: ny });
        const c = key(nx, ny);
        if (map.stars.has(c) && !w.got.has(c)) {
          w.got.add(c);
          push({ k: 'star', cell: c });
        }
        if (w.pen) paintHere();
      }
      return null;
    },
    turn_right: (a) => (noArgs('turn_right', a), turn(1), null),
    turn_left: (a) => (noArgs('turn_left', a), turn(-1), null),
    turn_around: (a) => (noArgs('turn_around', a), turn(2), null),
    say(args) {
      const text = args.map(str).join(' ');
      w.said = text;
      push({ k: 'say', text });
      return null;
    },
    pen_down: (a) => (noArgs('pen_down', a), (w.pen = true), paintHere(), null),
    pen_up: (a) => (noArgs('pen_up', a), (w.pen = false), null),
    set_color(args) {
      const c = String(args[0] ?? '').toLowerCase();
      if (args.length !== 1 || typeof args[0] !== 'string') throw new PyError('TypeError', 'set_color() needs a colour name in quotes, like set_color("red")');
      if (!COLORS[c]) throw new PyError('ValueError', `Pip doesn’t know the colour '${args[0]}'. Try: ${Object.keys(COLORS).join(', ')}`);
      w.color = c;
      if (w.pen) paintHere();
      return null;
    },
    wall_ahead: (a) => (noArgs('wall_ahead', a), ahead(0)),
    wall_right: (a) => (noArgs('wall_right', a), ahead(1)),
    wall_left: (a) => (noArgs('wall_left', a), ahead(-1)),
    at_flag: (a) => (noArgs('at_flag', a), key(w.x, w.y) === map.flag),
    star_here: (a) => (noArgs('star_here', a), map.stars.has(key(w.x, w.y))),
    get_x: (a) => (noArgs('get_x', a), w.x),
    get_y: (a) => (noArgs('get_y', a), w.y),
    floor_color: (a) => (noArgs('floor_color', a), map.tiles.get(key(w.x, w.y)) ?? null),
    scan(a) {
      noArgs('scan', a);
      if (data === undefined) throw new PyError('ValueError', 'there’s nothing to scan on this level');
      return JSON.parse(JSON.stringify(data)) as V;
    },
  };
  let lastLine = -1;
  const r = runPy(code, {
    prompts: true,
    maxSteps: 20000,
    builtins,
    onWrite: (s) => push({ k: 'out', text: s }),
    onLine(line, g, l) {
      // a while loop reports its line twice in a row on the first pass: show it once
      if (line === lastLine && evs.length && evs[evs.length - 1].k === 'line') return;
      lastLine = line;
      if (evs.length >= MAX_EVENTS) return void (cut = true);
      push({ k: 'line', line, vars: snapshot(g, l) });
    },
  });
  return { evs, error: r.error, world: w, out: r.out, cut };
}

function snapshot(g: Map<string, V>, l?: Map<string, V>): [string, string][] {
  const rows: [string, string][] = [];
  const add = (m: Map<string, V>, prefix = '') => {
    for (const [k, v] of m) {
      const t = typeName(v);
      if (t === 'function' || t === 'builtin_function_or_method' || t === 'type') continue;
      const s = repr(v);
      rows.push([prefix + k, s.length > 40 ? s.slice(0, 39) + '…' : s]);
    }
  };
  add(g);
  if (l) add(l, '');
  return rows;
}

/* ---------------- levels and checking ---------------- */

export interface Level {
  id: string;
  chapter: string;
  title: string;
  /** What to do, shown at the top. */
  goal: string;
  /** Teaching notes (HTML), including the Scratch block it matches. */
  learn: string;
  /** One or more maps; the code must work on all of them. */
  maps: string[][];
  dir?: Dir;
  /** A working solution: the paint, output and speech targets come from running it. */
  ref?: string;
  needFlag?: boolean;
  needStars?: boolean;
  needPaint?: boolean;
  needOut?: boolean;
  needSay?: boolean;
  maxLines?: number;
  needs?: { label: string; re: RegExp }[];
  /** Things the code must not use (like max() when the level is about finding the biggest yourself). */
  bans?: { label: string; re: RegExp }[];
  /** Common mistakes: when the code matches and the level isn't passed, explain it. */
  tips?: { re: RegExp; msg: string }[];
  /** What scan() returns, one per map. */
  data?: V[];
  hints: string[];
  starter?: string;
  xp: number;
  /** No goal: just play. */
  sandbox?: boolean;
}

export interface MapResult {
  trace: Trace;
  ok: boolean;
  /** What isn't right yet, in plain words. */
  fails: string[];
  /** Ghost of the painting to match. */
  target?: Map<string, string>;
  want?: { out: string; said: string | null };
}

export const codeLines = (code: string): number => code.split('\n').filter((l) => l.trim() && !l.trim().startsWith('#')).length;

const esc = (t: string | null) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Explains the first difference between two console outputs, line by line. */
export function outDiff(got: string, want: string, sayText: string | null): string {
  const g = got.replace(/\s+$/, '').split('\n').map((l) => l.trimEnd());
  const w = want.replace(/\s+$/, '').split('\n').map((l) => l.trimEnd());
  if (!got.trim()) return 'The console is empty. Use <code>print(…)</code> to write to it.';
  for (let i = 0; i < Math.max(g.length, w.length); i++) {
    if (g[i] === w[i]) continue;
    if (g[i] === undefined) return `The console stops too early: line ${i + 1} should be “${esc(w[i])}”.`;
    if (w[i] === undefined) {
      const extra = g.slice(i);
      const isSay = sayText !== null && extra.some((l) => l.trim() === sayText.trim());
      return `Your console has ${extra.length === 1 ? 'an extra line' : `${extra.length} extra lines`} at the end: “${esc(extra.join(' / '))}”.${isSay ? ' (That one should be said by Pip, not printed.)' : ''}`;
    }
    return `Console line ${i + 1} is “${esc(g[i])}” but should be “${esc(w[i])}”.`;
  }
  return 'The console output isn’t right yet (check spaces).';
}

/** Mistakes that show up in lots of levels. */
const COMMON_TIPS: { re: RegExp; msg: string }[] = [
  {
    re: /scan\s*\(\s*\)\s*(==|!=|>|<)/,
    msg: '<code>scan()</code> gives the <b>whole list</b> at once, like <code>["forward", "right", …]</code>. A whole list is never equal to one item. Loop through it with <code>for … in scan():</code> and check each item instead.',
  },
];

export function checkLevel(lv: Level, code: string): { maps: MapResult[]; codeFails: string[]; tips: string[]; ok: boolean } {
  const maps = lv.maps.map((rows, i) => {
    const map = parseMap(rows, lv.dir ?? 0);
    const data = lv.data?.[i];
    const trace = runLab(code, map, data);
    if (lv.sandbox) return { trace, ok: !trace.error, fails: trace.error ? [] : [] } as MapResult;
    const ref = lv.ref ? runLab(lv.ref, map, data) : null;
    if (ref?.error) throw new Error(`level ${lv.id} reference fails: ${ref.error.msg}`);
    const fails: string[] = [];
    const w = trace.world;
    if (!trace.error) {
      if (lv.needFlag && map.flag && key(w.x, w.y) !== map.flag) {
        const [fx, fy] = map.flag.split(',').map(Number);
        const d = Math.abs(fx - w.x) + Math.abs(fy - w.y);
        fails.push(`Pip stopped ${d} square${d === 1 ? '' : 's'} away from the flag.`);
      }
      if (lv.needStars && w.got.size < map.stars.size) fails.push(`Pip collected ${w.got.size} of ${map.stars.size} stars.`);
      if (lv.needPaint && ref) {
        const t = ref.world.painted;
        const missing = [...t].filter(([c, col]) => w.painted.get(c) !== col).length;
        const extra = [...w.painted.keys()].filter((c) => !t.has(c)).length;
        if (missing || extra)
          fails.push(
            `The painting doesn’t match the outline yet: ${[missing && `${missing} square${missing === 1 ? '' : 's'} still to paint`, extra && `${extra} painted that shouldn’t be`].filter(Boolean).join(', ')}.`,
          );
      }
      if (lv.needOut && ref && normalize(trace.out) !== normalize(ref.out)) fails.push(outDiff(trace.out, ref.out, lv.needSay ? ref.world.said : null));
      if (lv.needSay && ref && w.said !== ref.world.said) {
        const printedIt = ref.world.said !== null && trace.out.split('\n').some((l) => l.trim() === ref.world.said!.trim());
        fails.push(
          w.said === null
            ? printedIt
              ? `Pip should <b>say</b> “${esc(ref.world.said)}”. You used <code>print</code>, which writes to the console. Speech bubbles need <code>say(…)</code>.`
              : `Pip should say “${esc(ref.world.said)}” at the end.`
            : `Pip said “${esc(w.said)}” but should say “${esc(ref.world.said)}”.`,
        );
      }
    }
    return {
      trace,
      ok: !trace.error && !fails.length,
      fails,
      target: lv.needPaint && ref ? ref.world.painted : undefined,
      want: ref ? { out: ref.out, said: ref.world.said } : undefined,
    } as MapResult;
  });
  const codeFails: string[] = [];
  if (!lv.sandbox) {
    const n = codeLines(code);
    if (lv.maxLines && n > lv.maxLines) codeFails.push(`Use ${lv.maxLines} lines of code or fewer (you have ${n}). A loop can do the repeating for you.`);
    const plain = code.replace(/#.*$/gm, '');
    for (const nd of lv.needs ?? []) if (!nd.re.test(plain)) codeFails.push(`Your code should ${nd.label}.`);
    for (const b of lv.bans ?? []) if (b.re.test(plain)) codeFails.push(`For this level, ${b.label}.`);
  }
  const ok = maps.every((m) => m.ok) && !codeFails.length;
  const plainCode = code.replace(/#.*$/gm, '');
  const tips = ok || lv.sandbox ? [] : [...COMMON_TIPS, ...(lv.tips ?? [])].filter((t) => t.re.test(plainCode)).map((t) => t.msg);
  return { maps, codeFails, tips, ok };
}

const normalize = (s: string) =>
  s
    .split('\n')
    .map((l) => l.trimEnd())
    .join('\n')
    .replace(/\n+$/, '');

/** Targets for a map shown before running (the painting outline). */
export function previewTarget(lv: Level, i: number): Map<string, string> | undefined {
  if (!lv.needPaint || !lv.ref) return undefined;
  return runLab(lv.ref, parseMap(lv.maps[i], lv.dir ?? 0), lv.data?.[i]).world.painted;
}
