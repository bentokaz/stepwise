// @ts-nocheck: node built-ins (no @types/node) and a fake Google environment
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import vm from 'node:vm';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { applyDoc, mergeDocs, readDoc, toDoc } from '../src/cloud/merge';
import { NoSuchSave, cleanCode, makeCode, showCode, syncNow } from '../src/cloud/sync';
import { S } from '../src/state';
import { KANA } from '../src/kana/data';
import { freshKana } from '../src/kana/memory';

const tp = (p = {}) => ({ pts: 0, right: 0, total: 0, xp: 0, best: 0, done: false, seen: true, ...p });
const mk = (dev, p = {}) => ({ topic: 'two', xp: 0, streak: 0, best: 0, sound: true, dev, seq: 1, u: 1, others: {}, breaks: 0, t: {}, ...p });
const known = () => true;

/** The real Apps Script running against a fake spreadsheet. */
function server() {
  const sheets = { Feedback: [['Received']] };
  const sheet = (name) => ({
    getLastRow: () => sheets[name].length,
    setFrozenRows() {},
    appendRow: (r) => void sheets[name].push(r),
    getRange: (r, c, nr, nc) => ({
      getValues: () => sheets[name].slice(r - 1, r - 1 + nr).map((row) => row.slice(c - 1, c - 1 + nc)),
      setValues(v) {
        v.forEach((row, i) => (sheets[name][r - 1 + i] = row));
        return this;
      },
      setFontWeight() {},
    }),
  });
  const ss = {
    getSheetByName: (n) => (sheets[n] ? sheet(n) : null),
    insertSheet(n) {
      sheets[n] = [];
      return sheet(n);
    },
  };
  const ctx = vm.createContext({
    SpreadsheetApp: { openById: () => ss },
    PropertiesService: { getScriptProperties: () => ({ getProperty: () => 'id' }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    ContentService: { MimeType: { JSON: 0 }, createTextOutput: (t) => ({ setMimeType: () => t }) },
    Utilities: {
      DigestAlgorithm: { SHA_256: 0 },
      computeDigest: (_, s) => [...createHash('sha256').update(s).digest()].map((b) => (b > 127 ? b - 256 : b)),
    },
  });
  vm.runInContext(readFileSync('apps-script/Code.gs', 'utf8'), ctx);
  return { sheets, post: (body) => ctx.doPost({ postData: { contents: body } }) };
}

describe('merging saves', () => {
  it('adds up five separate saves, in any order, however often they sync', () => {
    const docs = [120, 340, 75, 1500, 60].map((xp, i) => toDoc(mk('d' + i, { xp, breaks: i % 2 })));
    const a = docs.reduce((x, y) => mergeDocs(x, y));
    const b = [...docs].reverse().reduce((x, y) => mergeDocs(x, y));
    for (const m of [a, b, mergeDocs(a, b), mergeDocs(a, docs[2])]) {
      const s = mk('d2');
      applyDoc(s, m, known);
      expect(s.xp).toBe(2095);
      expect(s.breaks).toBe(2);
    }
  });

  it('never double-counts as devices keep playing and syncing', () => {
    const a = mk('a', { xp: 100 }), b = mk('b', { xp: 50 });
    let cloud = toDoc(a);
    const sync = (s) => {
      cloud = mergeDocs(cloud, toDoc(s));
      applyDoc(s, cloud, known);
    };
    const gain = (s, n) => {
      s.xp += n;
      s.seq++;
    };
    sync(b);
    gain(b, 10);
    sync(a);
    gain(a, 5);
    for (const s of [a, b, b, a]) sync(s);
    expect([a.xp, b.xp]).toEqual([165, 165]);
  });

  it('a break used on one device is gone everywhere', () => {
    const a = mk('a', { breaks: 2 }), b = mk('b');
    let cloud = mergeDocs(toDoc(a), toDoc(b));
    applyDoc(b, cloud, known);
    expect(b.breaks).toBe(2);
    b.breaks = 1;
    b.seq++;
    cloud = mergeDocs(cloud, toDoc(b));
    applyDoc(a, cloud, known);
    expect(a.breaks).toBe(1);
  });

  it('keeps mastery from anywhere, and the score from the latest play', () => {
    const a = toDoc(mk('a', { t: { two: tp({ pts: 5, done: true, u: 10, total: 9, right: 7 }) } }));
    const b = toDoc(mk('b', { t: { two: tp({ pts: 2, u: 20, total: 4, right: 4 }), mul: tp({ pts: 1 }) } }));
    for (const m of [mergeDocs(a, b), mergeDocs(b, a)]) {
      expect(m.t.two).toMatchObject({ done: true, pts: 2, total: 9, right: 7 });
      expect(m.t.mul.pts).toBe(1);
    }
  });

  it('keeps the best score for each brain-break game (lowest for Pairs and Reaction)', () => {
    const a = toDoc(mk('a', { bestGames: { snake: 12, pairs: 14, react: 300 } }));
    const b = toDoc(mk('b', { bestGames: { snake: 9, pairs: 11, react: 340, echo: 6 } }));
    for (const m of [mergeDocs(a, b), mergeDocs(b, a)]) expect(readDoc(JSON.parse(JSON.stringify(m))).best.games).toEqual({ snake: 12, pairs: 11, react: 300, echo: 6 });
    const s = mk('c');
    applyDoc(s, readDoc(toDoc(mk('a', { bestGames: { dodge: 80 } }))), known);
    expect(s.bestGames).toEqual({ dodge: 80 });
    expect(readDoc({ v: 1, best: { games: { snake: 'x', echo: -1 } } }).best.games).toEqual({});
  });

  it('takes the newest settings, but not a lesson this version does not have', () => {
    const s = mk('a', { u: 5, accent: 'lime' });
    applyDoc(s, readDoc(toDoc(mk('b', { u: 9, accent: 'sky', topic: 'gone' }))), () => false);
    expect(s.accent).toBe('sky');
    expect(s.topic).toBe('two');
    applyDoc(s, readDoc(toDoc(mk('c', { u: 2, accent: 'gold' }))), known);
    expect(s.accent).toBe('sky');
  });

  it('refuses junk and cleans bad numbers', () => {
    expect(() => readDoc('hello')).toThrow();
    expect(() => readDoc({ v: 2 })).toThrow();
    expect(readDoc({ v: 1, devs: { a: { xp: 'lots' } }, t: { two: null } }).devs.a.xp).toBe(0);
  });
});

it('save codes are 16 clear characters and survive being typed messily', () => {
  const c = makeCode();
  expect(c).toMatch(/^[A-HJ-NP-Z2-9]{16}$/);
  expect(cleanCode(' ' + showCode(c).toLowerCase() + ' ')).toBe(c);
  expect(cleanCode('ABCD')).toBe('');
});

describe('syncing with the real server script', () => {
  let srv;
  const code = 'ABCDEFGHJKLMNPQR';
  const topics = { ...S.t };
  beforeEach(() => {
    srv = server();
    vi.stubGlobal('localStorage', { getItem: () => null, setItem() {}, removeItem() {} });
    vi.stubGlobal('fetch', async (_u, o) => ({ ok: true, json: async () => JSON.parse(srv.post(o.body)) }));
    Object.assign(S, mk('me', { xp: 200, t: { ...topics } }));
  });
  const stored = () => JSON.parse(srv.sheets.Saves[1][3]);

  it('creates, joins and merges; the code itself is never stored', async () => {
    await syncNow(code);
    expect(stored().devs.me.xp).toBe(200);
    expect(JSON.stringify(srv.sheets.Saves)).not.toContain(code);
    Object.assign(S, mk('other', { xp: 30, t: { ...topics } }));
    await syncNow(code, true);
    expect(S.xp).toBe(230);
    await syncNow(code, true);
    expect(S.xp).toBe(230);
    expect(srv.sheets.Saves).toHaveLength(2);
  });

  it('a mistyped code is refused and creates nothing', async () => {
    await expect(syncNow('ZZZZZZZZZZZZZZZZ', true)).rejects.toBeInstanceOf(NoSuchSave);
    expect(S.xp).toBe(200);
    expect(srv.sheets.Saves).toHaveLength(1);
  });

  it('two devices saving at once both survive', async () => {
    await syncNow(code);
    S.xp += 50;
    S.seq++;
    const post = srv.post;
    let raced = false;
    srv.post = (b) => {
      if (!raced && JSON.parse(b).action === 'save') {
        raced = true; // another device saves between our load and our save
        const cur = JSON.parse(post(JSON.stringify({ action: 'load', code })));
        post(JSON.stringify({ action: 'save', code, rev: cur.rev, doc: mergeDocs(readDoc(cur.doc), toDoc(mk('rival', { xp: 7 }))) }));
      }
      return post(b);
    };
    await syncNow(code);
    expect(raced).toBe(true);
    expect(S.xp).toBe(257);
    expect(stored().devs).toMatchObject({ me: { xp: 250 }, rival: { xp: 7 } });
  });

  it('a full save fits, and feedback still works', async () => {
    for (const k of Object.keys(S.t)) S.t[k] = tp({ pts: 4.5, right: 999, total: 999, xp: 99999, best: 99, done: true, u: 1764000000000 });
    S.kana = { ...freshKana(), on: ['hira', 'kata'], u: 29761234.56, c: Object.fromEntries(KANA.map((x) => [x.k, [123.4, 29761234.56, 999, 999, 1.23]])) };
    await syncNow(code);
    expect(srv.sheets.Saves[1][3].length).toBeLessThan(30000); // the server takes 45,000
    expect(Object.keys(readDoc(stored()).kana.c)).toHaveLength(208);
    expect(JSON.parse(srv.post(JSON.stringify({ type: 'bug', message: 'hello there' }))).ok).toBe(true);
    expect(srv.sheets.Feedback).toHaveLength(2);
    expect(JSON.parse(srv.post(JSON.stringify({ action: 'load', code: 'nope' }))).ok).toBe(false);
  });
});
