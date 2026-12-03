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
//      the site's kit/version.js carries another build than this page's, the button becomes "Update now". It never reloads by itself.
//   6. The version is always said (owner, 29 November 2026, 15:07): when a new release is found, a notice and the button's title give
//      its version string, build number and date; after an update, a notice gives the version string, build number and date now
//      running, and the build it replaced (or that it was already the newest).
// © Computational Classnotes · CC BY-NC-SA 4.0
import { APP_BUILD, RELEASE } from './version.js';

export const CACHE_PREFIX = 'ccng-';
const SITE = new URL('../', import.meta.url).href;   // the site's root: kit/ sits just below it

const FROM_KEY = 'ccng-update-from';
let justUpdated = null;                  // after an update: the release and build that were running before it
if (/[?&]reinstall=/.test(location.search)) {
  try { justUpdated = JSON.parse(sessionStorage.getItem(FROM_KEY) || 'null') || {}; sessionStorage.removeItem(FROM_KEY); } catch { justUpdated = {}; }
  const q = new URLSearchParams(location.search); q.delete('reinstall');
  history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash);
}

/** Work in progress: a game's clock running (kit/k3d.js TickClock), games being sent (kit/queue.js flush), or a recording (kit/recorder.js). */
export const busy = () => (globalThis.__ccngRunning || 0) > 0 || (globalThis.__ccngSending || 0) > 0 || !!globalThis.ccngRecorder?.busy?.();

/** "29 November 2026, 14:30 UTC" from a build stamp "2026.11.29-1430". */
export function buildDate(build = APP_BUILD) {
  const m = /^(\d{4})\.(\d{2})\.(\d{2})-(\d{2})(\d{2})$/.exec(build); if (!m) return build;
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  return `${Number(m[3])} ${months[Number(m[2]) - 1]} ${m[1]}, ${m[4]}:${m[5]} UTC`;
}
/** "CCNG 1.0a1 · build 2026.11.29-1508 · 29 November 2026, 15:08 UTC" */
export const versionLine = (release = RELEASE, build = APP_BUILD) => `${release} · build ${build} · ${buildDate(build)}`;
/** The same on two lines, for the notices: the version string and build, then the date. */
const versionLines = (release = RELEASE, build = APP_BUILD) => `${release} · build ${build}\n${buildDate(build)}`;

let sayEl = null, button = null;
/** The status line: a small notice under the header, for 3.5 seconds (the owner's wish, 29 November 2026, 23:01: it had stayed on
 *  until the page was reloaded). A tap takes it away at once; even "Updating…", which waits for the reload, goes after 15 seconds.
 *  It is hidden both ways (the hidden attribute and display: none), so no page's styles can keep it showing. */
const SAY_MS = 3500, SAY_KEEP_MS = 15000;
function hideSay() { if (sayEl) { sayEl.hidden = true; sayEl.style.display = 'none'; } }
function say(text, keep = false, ms = SAY_MS) {
  if (!sayEl) {
    sayEl = document.createElement('p'); sayEl.className = 'ccng-update-say'; sayEl.setAttribute('role', 'status'); sayEl.setAttribute('aria-live', 'polite');
    sayEl.title = 'Tap to close'; sayEl.addEventListener('click', () => { clearTimeout(say.t); hideSay(); }); document.body.append(sayEl);
  }
  sayEl.textContent = text; sayEl.hidden = false; sayEl.style.display = '';
  clearTimeout(say.t); say.t = setTimeout(hideSay, keep ? SAY_KEEP_MS : ms);
}

/** Reinstalls the app inside itself (2 to 4 above). */
export async function reinstall() {
  if (location.protocol === 'file:') return say("Updating needs the app's web address.");
  if (busy()) return say('A game is running, games are being sent or a recording is running: pause or finish first, then update.');
  say('Updating…', true);
  try { const r = await fetch(location.pathname + '?ccng-net=' + Date.now(), { cache: 'no-store' }); if (!r.ok) throw new Error(String(r.status)); }
  catch { return say('No connection: the app was not changed. Try again online.'); }
  const own = [...new Set(performance.getEntriesByType('resource').map((e) => e.name.split('#')[0]).filter((u) => u.startsWith(SITE)))];
  own.push(location.href.split(/[?#]/)[0], SITE + 'sw.js');
  try { for (const k of await caches.keys()) if (k.startsWith(CACHE_PREFIX)) await caches.delete(k); } catch { /* no caches here */ }
  try { const regs = await navigator.serviceWorker?.getRegistrations?.(); for (const r of regs || []) if (r.scope.startsWith(SITE)) await r.unregister(); } catch { /* none */ }
  await Promise.all(own.map((u) => fetch(u, { cache: 'reload' }).catch(() => {})));
  try { sessionStorage.setItem(FROM_KEY, JSON.stringify({ release: RELEASE, build: APP_BUILD })); } catch { /* private mode */ }
  const q = new URLSearchParams(location.search); q.set('reinstall', String(Date.now()));
  location.replace(location.pathname + '?' + q + location.hash);
}

/** Looks for a newer release (5, 6 above): the site's kit/version.js (its version string and build) against this page's. */
let told = null;
export async function checkForUpdate() {
  if (location.protocol === 'file:' || !navigator.onLine) return false;
  try {
    let release = null, build = null;
    try {
      const v = await (await fetch(SITE + 'kit/version.js?ccng-net=' + Date.now(), { cache: 'no-store' })).text();
      release = /RELEASE = '([^']+)'/.exec(v)?.[1] || null; build = /APP_BUILD = '([^']+)'/.exec(v)?.[1] || null;
    } catch { /* fall back to sw.js */ }
    if (!build) build = /const BUILD = '([^']+)'/.exec(await (await fetch(SITE + 'sw.js?ccng-net=' + Date.now(), { cache: 'no-store' })).text())?.[1] || null;
    const newer = !!build && build !== APP_BUILD, line = newer ? versionLine(release || RELEASE, build) : '';
    if (button) {
      button.textContent = newer ? 'Update now' : 'Update'; button.classList.toggle('ccng-update-new', newer);
      button.title = newer ? `A new release is ready: ${line}. Running now: ${versionLine()}. Click to install it.` : `Running ${versionLine()}. Click to fetch the newest release.`;
    }
    if (newer && told !== build && !justUpdated) { told = build; say(`A new release is ready\n${versionLines(release || RELEASE, build)}\nTap Update now to install it.`); }
    try { (await navigator.serviceWorker?.getRegistration?.(SITE))?.update().catch(() => {}); } catch { /* none */ }
    return newer;
  } catch { return false; }
}

/** Puts the Update button in the page's header (or at its top, for a page without one) and starts looking for releases. */
export function installUpdate() {
  if (button || typeof document === 'undefined') return;
  button = document.createElement('button');
  button.id = 'ccn-update'; button.type = 'button'; button.className = 'ccng-update'; button.textContent = 'Update';
  button.title = `Running ${versionLine()}. Click to fetch the newest release.`; button.addEventListener('click', reinstall);
  const head = document.querySelector('.ccng-top');
  if (head) head.append(button); else { button.classList.add('ccng-update-float'); document.body.append(button); }
  if (justUpdated) {
    const was = justUpdated.build, same = !was || was === APP_BUILD;
    say(`Updated\n${versionLines()}\n${same ? 'Already the newest' : `Was ${justUpdated.release || RELEASE} · build ${was}`}`);
  }
  checkForUpdate();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) checkForUpdate(); });
  setInterval(checkForUpdate, 30 * 60 * 1000);
}
