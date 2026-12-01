/** Cloud save dialog (lessons page) and automatic syncing. */
import { NoSuchSave, cleanCode, makeCode, savedCode, setSavedCode, showCode, syncNow } from '../cloud/sync';
import { CLOUD_SAVE } from '../config';
import { S } from '../state';
import { $ } from './dom';
import { sfx } from './sound';

type Status = 'off' | 'ok' | 'busy' | 'error';
let status: Status = 'off';
let lastSync = 0;
let syncedSeq = -1;
let running: Promise<boolean> | null = null;
let onChange: () => void = () => {};

function showStatus() {
  const el = $('#cloudState');
  el.textContent = { off: '', ok: '✓', busy: '…', error: '!' }[status];
  $('#cloudBtn').title = { off: 'Save your progress across devices', ok: 'Progress is saved online', busy: 'Saving…', error: 'Couldn’t reach the cloud save. It will retry.' }[status];
}

/** Syncs if a code is set. Returns false if it couldn't (it retries later). */
function sync(): Promise<boolean> {
  const code = savedCode();
  if (!CLOUD_SAVE || !code) return Promise.resolve(false);
  running ??= (async () => {
    status = 'busy';
    showStatus();
    const xp = S.xp;
    try {
      await syncNow(code);
      status = 'ok';
      lastSync = Date.now();
      syncedSeq = S.seq;
      if (S.xp !== xp) onChange();
      return true;
    } catch {
      status = 'error';
      return false;
    } finally {
      running = null;
      showStatus();
      if (!$('#cloud').hidden) render();
    }
  })();
  return running;
}

function render(note = '') {
  const code = savedCode();
  $('#cloudBody').innerHTML = code
    ? `<p>This browser is connected. Type this code on your other devices and accounts to join them all into one save.</p>
      <div class="ccode"><b class="tnum">${showCode(code)}</b><button class="btn ghost sm" data-c="copy">Copy</button></div>
      <p class="cnote">${
        status === 'error'
          ? 'Couldn’t reach the cloud just now. Your progress is safe in this browser and will upload later.'
          : lastSync
            ? `Last saved ${new Date(lastSync).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}.`
            : 'Connecting…'
      } Write the code down: anyone with it can open this save, and it can’t be recovered if you lose it.</p>
      <div class="drow"><button class="btn ghost" data-c="off">Disconnect this browser</button><button class="btn primary" data-c="sync">Save now</button></div>`
    : `<p>Make a save code here, then type it on every other device or account. Their XP is <b>added together</b> and everything you’ve mastered is kept. No account needed.</p>
      <div class="drow"><button class="btn primary" data-c="make">Make a save code</button></div>
      <form class="cjoin" id="cloudForm"><label for="cloudCode">Already have a code?</label>
        <div><input id="cloudCode" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCD-EFGH-JKLM-NPQR" maxlength="24"><button class="btn ghost">Connect</button></div></form>`;
  if (note) $('#cloudBody').insertAdjacentHTML('beforeend', `<p class="cerr" role="alert">${note}</p>`);
}

async function connect(code: string, mustExist: boolean) {
  if (mustExist) S.u = 0; // joining an existing save: keep its settings, not this browser's
  $('#cloudBody').querySelectorAll('button').forEach((b) => (b.disabled = true));
  try {
    await syncNow(code, mustExist);
    setSavedCode(code);
    status = 'ok';
    lastSync = Date.now();
    syncedSeq = S.seq;
    sfx.done();
    render();
    onChange();
  } catch (e) {
    render(e instanceof NoSuchSave ? 'No save found for that code. Check each letter.' : 'Couldn’t reach the cloud save. Check the internet and try again.');
  }
  showStatus();
}

export function initCloud(changed: () => void): void {
  onChange = changed;
  $('#cloudBtn').hidden = !CLOUD_SAVE;
  if (!CLOUD_SAVE) return;
  const box = $('#cloud');
  const close = () => {
    box.hidden = true;
    $('#cloudBtn').focus();
  };
  $('#cloudBtn').onclick = () => {
    sfx.tap();
    render();
    box.hidden = false;
    box.querySelector<HTMLElement>('[data-close]')!.focus();
  };
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !box.hidden) close();
  });
  box.addEventListener('submit', (e) => {
    e.preventDefault();
    const code = cleanCode($<HTMLInputElement>('#cloudCode').value);
    if (!code) return render('A code is 16 letters and numbers, like ABCD-EFGH-JKLM-NPQR.');
    void connect(code, true);
  });
  box.addEventListener('click', (e) => {
    const el = e.target as Element;
    if (el === box || el.closest('[data-close]')) return close();
    const c = el.closest<HTMLElement>('[data-c]')?.dataset.c;
    if (c === 'make') void connect(makeCode(), false);
    if (c === 'sync') void sync();
    if (c === 'off') {
      setSavedCode('');
      status = 'off';
      showStatus();
      render('Disconnected. Your progress stays in this browser.');
    }
    if (c === 'copy')
      navigator.clipboard?.writeText(showCode(savedCode())).then(
        () => (el.textContent = 'Copied'),
        () => (el.textContent = 'Select it'),
      );
  });
  showStatus();
  void sync();
  // upload new progress about once a minute, when the tab is hidden, and when the internet comes back
  setInterval(() => {
    if (savedCode() && (S.seq !== syncedSeq || status === 'error')) void sync();
  }, 60_000);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden ? S.seq !== syncedSeq : Date.now() - lastSync > 60_000) void sync();
  });
  addEventListener('online', () => void sync());
}

/** Called when a lesson ends or the lessons page opens. */
export const cloudSoon = (): void => {
  if (S.seq !== syncedSeq) void sync();
};
