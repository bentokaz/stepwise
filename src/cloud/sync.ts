/**
 * Cloud saving through the same Google Apps Script as feedback. No account: a random save code is the key.
 * The server only keeps the latest document per code; merging happens here (see merge.ts).
 */
import { FEEDBACK_URL } from '../config';
import { findTopic } from '../math/topics';
import { S, save } from '../state';
import { applyDoc, mergeDocs, readDoc, toDoc, type CloudDoc } from './merge';

const KEY = 'stepwise-cloud';
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no I, O, 0 or 1
const LEN = 16;

/** Tidies a typed code; '' if it can't be one. */
export function cleanCode(raw: string): string {
  const c = raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
  return c.length === LEN && [...c].every((ch) => ALPHABET.includes(ch)) ? c : '';
}
export const showCode = (c: string): string => c.match(/.{4}/g)!.join('-');
export function makeCode(): string {
  return [...crypto.getRandomValues(new Uint8Array(LEN))].map((b) => ALPHABET[b % ALPHABET.length]).join('');
}

export function savedCode(): string {
  try {
    return cleanCode(localStorage.getItem(KEY) ?? '');
  } catch {
    return '';
  }
}
export function setSavedCode(c: string): void {
  try {
    if (c) localStorage.setItem(KEY, c);
    else localStorage.removeItem(KEY);
  } catch {
    /* storage blocked */
  }
}

interface Reply {
  ok: boolean;
  error?: string;
  rev?: number;
  doc?: unknown;
}
async function call(body: object): Promise<Reply> {
  const res = await fetch(FEEDBACK_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(body),
    redirect: 'follow',
  });
  const r = (await res.json()) as Reply;
  if (!res.ok || typeof r?.ok !== 'boolean') throw new Error('server');
  return r;
}

export class NoSuchSave extends Error {}

/**
 * Merges this browser with the cloud copy and uploads the result.
 * `mustExist` refuses codes nobody has saved to (a typo, when joining from a second device).
 */
export async function syncNow(code: string, mustExist = false): Promise<void> {
  let reply = await call({ action: 'load', code });
  for (let tries = 0; tries < 4; tries++) {
    if (reply.error !== 'conflict' && !reply.ok) throw new Error(reply.error || 'server');
    if (!reply.doc && mustExist) throw new NoSuchSave();
    // merge with the save as it is right now: questions may have been answered while we waited
    const merged: CloudDoc = reply.doc ? mergeDocs(readDoc(reply.doc), toDoc(S)) : toDoc(S);
    const sent = JSON.stringify(merged);
    applyDoc(S, merged, (id) => !!findTopic(id));
    save(false);
    if (reply.doc && JSON.stringify(readDoc(reply.doc)) === sent) return; // nothing new to upload
    reply = await call({ action: 'save', code, rev: reply.rev ?? 0, doc: merged });
    if (reply.ok) return;
  }
  throw new Error('busy');
}
