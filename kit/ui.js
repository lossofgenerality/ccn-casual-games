// CCN Casual Games Kit · the parts every page shares: the footer, the CCN Cloud status, installing, the service worker
// © Computational Classnotes · CC BY-NC-SA 4.0
import { installSessionReport } from './session-audit.js';   // first: it notes every write to storage from here on
import { installUpdate, buildDate } from './update.js';
import { installPlayMode } from './playmode.js';
import { installCommonKeys } from './controls.js';
import { installRecorder } from './recorder.js';
import { RELEASE, APP_BUILD } from './version.js';
import { cloudConnected } from './kernel.js';
import { flush } from './queue.js';

/** Builds an element: el('p', {class:'x'}, 'text', child). */
export function el(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (v === true) e.setAttribute(k, '');
    else if (v !== false && v != null) e.setAttribute(k, v);
  }
  for (const k of kids.flat()) if (k != null) e.append(k.nodeType ? k : document.createTextNode(String(k)));
  return e;
}

/** The footer: release, build, credits and copyright. */
export function footer(root) {
  const f = el('footer', { class: 'ccng-footer' },
    el('p', {}, `${RELEASE} · build ${APP_BUILD} · updated ${buildDate()}`),
    el('p', {}, 'By Dara O Shayda and Hikari Noor Hoshino (星野ヌール), AI System Programming Laboratory'),
    el('p', {}, el('a', { href: new URL('../safety.html', import.meta.url).href }, 'Safety and privacy: no trackers, no cookies, checked in public')),
    el('p', {}, '© Computational Classnotes · CC BY-NC-SA 4.0'));
  (root || document.body).append(f);
  installUpdate();   // the Update button, in the header of every page (kit/update.js)
  installPlayMode(); // full-screen play, on every game page (kit/playmode.js)
  installCommonKeys(); // P pauses and goes on, in every game (kit/controls.js)
  installRecorder();   // the CCN Three Recorder, on every game drawn on a canvas (kit/recorder.js)
  installSessionReport(); // 🛡 Report: this session's security report, in the header (kit/session-audit.js)
}

/**
 * The CCN Cloud status chip: 'offline', 'CCN Cloud not yet connected' or 'CCN Cloud connected'; when connected,
 * waiting games are sent. Calls onChange(state) each time it is checked.
 */
export function cloudStatus(chip, onChange) {
  async function check() {
    let state;
    if (!navigator.onLine) state = 'offline';
    else state = (await cloudConnected()) ? 'connected' : 'unreachable';
    chip.dataset.state = state;
    chip.textContent = { offline: 'Offline: games are kept on this device', unreachable: 'CCN Cloud not yet connected: games are kept on this device', connected: 'CCN Cloud connected' }[state];
    if (state === 'connected') await flush();
    onChange && onChange(state);
  }
  addEventListener('online', check); addEventListener('offline', check);
  check();
  return check;
}

/** The install button, shown only where the browser offers installing. */
export function installButton(button) {
  let prompt = null;
  button.hidden = true;
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); prompt = e; button.hidden = false; });
  button.addEventListener('click', async () => { if (!prompt) return; prompt.prompt(); await prompt.userChoice; prompt = null; button.hidden = true; });
  addEventListener('appinstalled', () => { button.hidden = true; });
}

/** Registers the service worker, which keeps the pages for offline play. `base` is the path to the site's root. */
export function offlineReady(base = './') {
  try { if ('serviceWorker' in navigator) navigator.serviceWorker.register(base + 'sw.js', { scope: base, updateViaCache: 'none' }).catch(() => {}); }
  catch { /* a sandboxed frame forbids service workers: the page still plays, without offline */ }
}
