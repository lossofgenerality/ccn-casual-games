// CCN Casual Games Kit · UPDATE: reinstalls the app inside itself, on the player's click (ccn-hoshino-and-colleagues,
// common/app-delivery.md, 7). An installed app on a phone is usually resumed, not restarted, so it can run an old release for days;
// the Update button fetches the newest release at any time, without uninstalling.
//   1. The button is always there, labelled Update, in the page's header; the footer shows the build and the date it was made.
//   2. On a click: offline, nothing is changed (the check asks the network itself: sw.js lets ?ccng-net= requests through); online, this app's own caches (names beginning "ccng-") are deleted and its service
//      worker unregistered, every file the page has loaded from the site is fetched again past the browser's cache, and the page
//      reloads with ?reinstall=<time>, which is removed from the address bar at once; the service worker stores the new release.
//   3. The player's own data is kept: the nickname and key, settings, and the games kept in local storage and IndexedDB.
//   4. It never cuts work in progress: while a game is running (its clock ticking) or games are being sent to the CCN Cloud, it
//      asks the player to finish (or pause) first.
//   5. It also looks for a new release by itself when the page is opened or brought back to the screen, and every half hour: when
//      sw.js on the site carries another build than this page's, the button becomes "Update now". It never reloads by itself.
// © Computational Classnotes · CC BY-NC-SA 4.0
import { APP_BUILD } from './version.js';

export const CACHE_PREFIX = 'ccng-';
const SITE = new URL('../', import.meta.url).href;   // the site's root: kit/ sits just below it

if (/[?&]reinstall=/.test(location.search)) {
  const q = new URLSearchParams(location.search); q.delete('reinstall');
  history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash);
}

/** Work in progress: a game's clock running (kit/k3d.js TickClock) or games being sent (kit/queue.js flush). */
export const busy = () => (globalThis.__ccngRunning || 0) > 0 || (globalThis.__ccngSending || 0) > 0;

/** "29 November 2026, 14:30 UTC" from a build stamp "2026.11.29-1430". */
export function buildDate(build = APP_BUILD) {
  const m = /^(\d{4})\.(\d{2})\.(\d{2})-(\d{2})(\d{2})$/.exec(build); if (!m) return build;
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  return `${Number(m[3])} ${months[Number(m[2]) - 1]} ${m[1]}, ${m[4]}:${m[5]} UTC`;
}

let sayEl = null, button = null;
/** The status line: a small notice under the header, for a few seconds. */
function say(text, keep = false) {
  if (!sayEl) { sayEl = document.createElement('p'); sayEl.className = 'ccng-update-say'; sayEl.setAttribute('role', 'status'); sayEl.setAttribute('aria-live', 'polite'); document.body.append(sayEl); }
  sayEl.textContent = text; sayEl.hidden = false;
  clearTimeout(say.t); if (!keep) say.t = setTimeout(() => { sayEl.hidden = true; }, 5000);
}

/** Reinstalls the app inside itself (2 to 4 above). */
export async function reinstall() {
  if (location.protocol === 'file:') return say("Updating needs the app's web address.");
  if (busy()) return say('A game is running or games are being sent: pause or finish first, then update.');
  say('Updating…', true);
  try { const r = await fetch(location.pathname + '?ccng-net=' + Date.now(), { cache: 'no-store' }); if (!r.ok) throw new Error(String(r.status)); }
  catch { return say('No connection: the app was not changed. Try again online.'); }
  const own = [...new Set(performance.getEntriesByType('resource').map((e) => e.name.split('#')[0]).filter((u) => u.startsWith(SITE)))];
  own.push(location.href.split(/[?#]/)[0], SITE + 'sw.js');
  try { for (const k of await caches.keys()) if (k.startsWith(CACHE_PREFIX)) await caches.delete(k); } catch { /* no caches here */ }
  try { const regs = await navigator.serviceWorker?.getRegistrations?.(); for (const r of regs || []) if (r.scope.startsWith(SITE)) await r.unregister(); } catch { /* none */ }
  await Promise.all(own.map((u) => fetch(u, { cache: 'reload' }).catch(() => {})));
  const q = new URLSearchParams(location.search); q.set('reinstall', String(Date.now()));
  location.replace(location.pathname + '?' + q + location.hash);
}

/** Looks for a newer release (5 above): the build in the site's sw.js against this page's. */
export async function checkForUpdate() {
  if (location.protocol === 'file:' || !navigator.onLine) return false;
  try {
    const t = await (await fetch(SITE + 'sw.js?ccng-net=' + Date.now(), { cache: 'no-store' })).text();
    const m = /const BUILD = '([^']+)'/.exec(t);
    const newer = !!m && m[1] !== APP_BUILD;
    if (button) { button.textContent = newer ? 'Update now' : 'Update'; button.classList.toggle('ccng-update-new', newer); button.title = newer ? `A new release (build ${m[1]}) is ready: click to install it` : 'Fetch the newest release of the app'; }
    try { (await navigator.serviceWorker?.getRegistration?.(SITE))?.update().catch(() => {}); } catch { /* none */ }
    return newer;
  } catch { return false; }
}

/** Puts the Update button in the page's header (or at its top, for a page without one) and starts looking for releases. */
export function installUpdate() {
  if (button || typeof document === 'undefined') return;
  button = document.createElement('button');
  button.id = 'ccn-update'; button.type = 'button'; button.className = 'ccng-update'; button.textContent = 'Update';
  button.title = 'Fetch the newest release of the app'; button.addEventListener('click', reinstall);
  const head = document.querySelector('.ccng-top');
  if (head) head.append(button); else { button.classList.add('ccng-update-float'); document.body.append(button); }
  checkForUpdate();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) checkForUpdate(); });
  setInterval(checkForUpdate, 30 * 60 * 1000);
}
