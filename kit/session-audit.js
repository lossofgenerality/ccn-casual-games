// CCN Casual Games Kit · this session's report (the owner, 29 November 2026, 22:47: "Where the security report for the session when
// the player play? does it have a UI (for now assume the player has an account)"). A "🛡 Report" button in every page's header
// opens, for this browser tab's visit (all its pages):
//   1. the network: every server this visit's pages reached, what each file or call was for, the bytes sent and received,
//      and the calls to the CCN Cloud one by one (what was sent, how many bytes, the answer);
//   2. the device: everything this visit wrote into the browser's storage (local storage keys, finished games kept in IndexedDB),
//      and what the site keeps on the device in all, by the browser's own count;
//   3. permissions: any asking for the camera, microphone, location or notifications (there is none; the report would show it);
//   4. the release check: the files this page received, hashed here (SHA-256) and compared with the release's manifest, whose
//      Merkle root is the one written on the ledger;
//   with a button to keep the report as a file, and one to clear it. The report is kept in this tab only (session storage) and is
//   never sent anywhere. Who may see it: accountHolder() (for now, everyone: the owner's "assume the player has an account").
// © Computational Classnotes · CC BY-NC-SA 4.0
import { APP_BUILD } from './version.js';

const KEY = 'ccng.session-report';
const SITE = new URL('../', import.meta.url);
const CLOUD = 'www.wolframcloud.com';
const page = location.pathname.replace(SITE.pathname, '/') || '/';
const started = new Date().toISOString();
/** Who may see the report: players with an account. For now everyone (the owner, 22:47). */
export const accountHolder = () => true;

const load = () => { try { return JSON.parse(sessionStorage.getItem(KEY) || 'null') || { began: started, pages: [], cloud: [], writes: [], asked: [] }; } catch { return { began: started, pages: [], cloud: [], writes: [], asked: [] }; } };
const save = (r) => { try { realSet.call(sessionStorage, KEY, JSON.stringify(r)); } catch { /* full or forbidden: the report lives for this page only */ } };
const realSet = Storage.prototype.setItem, realRemove = Storage.prototype.removeItem;
let rep = load();
const note = (list, item) => { rep = load(); rep[list].push({ at: new Date().toISOString(), page, ...item }); if (rep[list].length > 400) rep[list].splice(0, rep[list].length - 400); save(rep); };

// ---- the device: every write to the browser's storage made by this visit's pages
Storage.prototype.setItem = function (k, v) {
  if (k !== KEY) note('writes', { where: this === sessionStorage ? 'session storage' : 'local storage', key: String(k), bytes: String(v).length });
  return realSet.call(this, k, v);
};
Storage.prototype.removeItem = function (k) {
  if (k !== KEY) note('writes', { where: this === sessionStorage ? 'session storage' : 'local storage', key: String(k), bytes: 0, removed: true });
  return realRemove.call(this, k);
};
/** Called by kit/queue.js when a finished game is kept in IndexedDB. */
export function noteKept(what, bytes) { note('writes', { where: 'IndexedDB (ccng / records)', key: what, bytes }); }
/** Called by kit/recorder.js when the player saves a recording of a game: a file in the device's downloads, made by the player's click. */
export function noteSaved(file, bytes) { note('writes', { where: 'downloads (a recording the player made)', key: file, bytes }); }

// ---- the network: the CCN Cloud's calls (from kit/kernel.js), and every file the pages received (the browser's own timing list)
/** Called by kit/kernel.js for every call to the CCN Cloud. */
export function noteCloud(mode, sentBytes, receivedBytes, status) { note('cloud', { mode, sent: sentBytes, received: receivedBytes, status }); }
try { performance.setResourceTimingBufferSize(2000); } catch { /* old browser */ }
function pageNow() {
  const files = performance.getEntriesByType('navigation').concat(performance.getEntriesByType('resource')).map((e) => {
    let u; try { u = new URL(e.name); } catch { return null; }
    if (!/^https?:$/.test(u.protocol)) return null;
    return { host: u.host, path: u.pathname, kind: e.initiatorType || 'page', bytes: e.encodedBodySize || e.transferSize || 0 };
  }).filter(Boolean);
  return { page, opened: started, files };
}
const remember = () => { rep = load(); const i = rep.pages.findIndex((p) => p.page === page && p.opened === started); const now = pageNow(); if (i >= 0) rep.pages[i] = now; else rep.pages.push(now); if (rep.pages.length > 60) rep.pages.shift(); save(rep); };
addEventListener('pagehide', remember);
document.addEventListener('visibilitychange', () => { if (document.hidden) remember(); });

// ---- permissions: any asking would be noted here (the code audit forbids it; this shows it to the player too)
const watch = (obj, name, what) => { try { const f = obj && obj[name]; if (typeof f === 'function') obj[name] = function (...a) { note('asked', { what }); return f.apply(this, a); }; } catch { /* not here */ } };
watch(navigator.mediaDevices, 'getUserMedia', 'the camera or the microphone');
watch(navigator.geolocation, 'getCurrentPosition', 'location'); watch(navigator.geolocation, 'watchPosition', 'location');
watch(globalThis.Notification, 'requestPermission', 'notifications');

// ---- the release check: this page's own files against the release manifest
async function sha256(buf) { const d = await crypto.subtle.digest('SHA-256', buf); return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join(''); }
async function releaseCheck(out) {
  if (!globalThis.crypto?.subtle) { out.textContent = 'This check needs the site\'s secure (https) address: the browser allows its fingerprinting (SHA-256) only there.'; return; }
  out.textContent = 'Checking…';
  let m;
  try { m = await (await fetch(new URL(`releases/manifests/${APP_BUILD}.json`, SITE), { cache: 'no-store' })).json(); }
  catch { out.textContent = `The manifest of build ${APP_BUILD} could not be read (offline?).`; return; }
  const want = new Map(m.files.map((f) => [f.path, f.sha256]));
  const mine = [...new Set(pageNow().files.filter((f) => f.host === location.host).map((f) => f.path.replace(SITE.pathname, '').replace(/\/$/, '/index.html') || 'index.html'))];
  let same = 0; const diff = [], unlisted = [];
  for (const p of mine) {
    if (!want.has(p)) { unlisted.push(p); continue; }
    try { const h = await sha256(await (await fetch(new URL(p, SITE))).arrayBuffer()); if (h === want.get(p)) same++; else diff.push(p); } catch { diff.push(p); }
  }
  out.innerHTML = '';
  const line = (t, cls) => { const e = document.createElement('p'); e.textContent = t; if (cls) e.className = cls; out.append(e); };
  line(diff.length ? `✗ ${diff.length} file(s) differ from the release: ${diff.join(', ')}` : `✓ All ${same} files this page received are the files of build ${APP_BUILD}, byte for byte.`, diff.length ? 'bad' : 'good');
  line(`Release root (Merkle, SHA-256): ${m.root}. The same root written on the ledger at release time proves the release itself.`);
  if (unlisted.length) line(`Not in the manifest (made after it, or not part of the release): ${unlisted.join(', ')}`);
}

// ---- the report
const kb = (n) => (n >= 1024 ? (n / 1024).toFixed(1) + ' KB' : n + ' bytes');
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
function table(head, rows) {
  const t = el('table', 'ccng-report-table'), tr = el('tr'); head.forEach((h) => tr.append(el('th', null, h))); t.append(tr);
  rows.forEach((r) => { const x = el('tr'); r.forEach((c) => x.append(el('td', null, String(c)))); t.append(x); });
  return t;
}
async function render(box) {
  remember(); rep = load();
  box.replaceChildren();
  box.append(el('h2', null, '🛡 This session\'s report'));
  box.append(el('p', 'muted small', `This visit, since ${new Date(rep.began).toLocaleString('en-GB')} · ${rep.pages.length} page(s) opened · build ${APP_BUILD}. Kept in this tab only, never sent anywhere.`));
  // the network
  const hosts = new Map();
  for (const p of rep.pages) for (const f of p.files) { const h = hosts.get(f.host) || { files: 0, bytes: 0 }; h.files++; h.bytes += f.bytes; hosts.set(f.host, h); }
  const cloudSent = rep.cloud.reduce((a, c) => a + c.sent, 0), cloudGot = rep.cloud.reduce((a, c) => a + c.received, 0);
  const others = [...hosts.keys()].filter((h) => h !== location.host && h !== CLOUD);
  box.append(el('h3', null, '1. The network'));
  box.append(el('p', others.length ? 'bad' : 'good', others.length ? `✗ Servers other than this site and the CCN Cloud were reached: ${others.join(', ')}` : `✓ Only this site and the CCN Cloud were reached. No other server was sent or asked anything.`));
  box.append(table(['Server', 'What for', 'Requests', 'Sent', 'Received'], [
    ...[...hosts].filter(([h]) => h !== CLOUD).map(([h, v]) => [h, 'the site\'s own pages, scripts, pictures, models', v.files, '0 bytes', kb(v.bytes)]),
    ...(rep.cloud.length ? [[CLOUD, 'the CCN Cloud (calls below)', rep.cloud.length, kb(cloudSent), kb(cloudGot)]] : []),
  ]));
  box.append(el('p', 'muted small', 'Sent: what the pages sent (the content of each request); every request also carries the browser\'s standard headers (such as its kind and language), as on any website. Received: the files and answers, from the network or from the offline copy.'));
  if (rep.cloud.length) {
    const what = { ping: 'is the CCN Cloud there?', rounds: 'the open rounds', round: 'one round', submit: 'a finished game, to be replayed and checked: its moves and the player key', register: 'a nickname (players of 18 or over)', ranking: 'a ranking', whoami: 'which player this key is', puzzles: 'puzzles', verdict: 'a judge\'s verdict', finalists: 'the finalists', export: 'an export (organisers)' };
    box.append(table(['Time', 'Page', 'Call', 'What it carried', 'Sent', 'Received', 'Answer'], rep.cloud.map((c) => [new Date(c.at).toLocaleTimeString('en-GB'), c.page, c.mode, what[c.mode] || '', kb(c.sent), kb(c.received), c.status])));
  }
  // the device
  box.append(el('h3', null, '2. The device'));
  box.append(el('p', 'small', 'A web page cannot open the device\'s folders: all it keeps goes through the browser, into the browser\'s own storage for this site.'));
  box.append(rep.writes.length ? table(['Time', 'Page', 'Where', 'What', 'Size'], rep.writes.map((w) => [new Date(w.at).toLocaleTimeString('en-GB'), w.page, w.where, w.removed ? `${w.key} (removed)` : w.key, w.removed ? '' : kb(w.bytes)])) : el('p', 'small', 'Nothing written yet in this visit.'));
  let est = null; try { est = await navigator.storage.estimate(); } catch { /* not here */ }
  if (est) box.append(el('p', 'small', `All that this site keeps on this device, by the browser's count: ${kb(est.usage || 0)} (most of it the offline copy of the site's own pages). Clearing the site's data in the browser removes all of it.`));
  // permissions
  box.append(el('h3', null, '3. Permissions'));
  box.append(el('p', rep.asked.length ? 'bad' : 'good', rep.asked.length ? `✗ Asked for: ${[...new Set(rep.asked.map((a) => a.what))].join(', ')}` : '✓ Nothing was asked for: no camera, microphone, location or notifications.'));
  // the release
  box.append(el('h3', null, '4. The files of this page against the release'));
  const out = el('div', 'small'), go = el('button', 'quiet', 'Check the files now');
  go.type = 'button'; go.addEventListener('click', () => releaseCheck(out)); box.append(go, out);
  // keep, clear, close
  const row = el('p', 'row');
  const keep = el('button', 'quiet', '⬇ Keep the report as a file'), clear = el('button', 'quiet', 'Clear the report'), close = el('button', null, 'Close');
  [keep, clear, close].forEach((b) => { b.type = 'button'; });
  keep.addEventListener('click', () => {
    const a = el('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ format: 'ccng-session-report-1', build: APP_BUILD, ...load() }, null, 1)], { type: 'application/json' }));
    a.download = `ccn-session-report-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.json`; document.body.append(a); a.click(); a.remove();
  });
  clear.addEventListener('click', () => { try { realRemove.call(sessionStorage, KEY); } catch {} rep = load(); remember(); render(box); });
  close.addEventListener('click', () => box.closest('dialog').close());
  row.append(keep, clear, close); box.append(row);
  box.append(el('p', 'muted small', 'The site-wide checks behind this report, run in public on every change: Safety and privacy, in every page\'s footer. © Computational Classnotes · CC BY-NC-SA 4.0'));
}

/** Puts the 🛡 Report button in the page's header. Called once by the footer (kit/ui.js). */
export function installSessionReport() {
  if (!accountHolder() || document.getElementById('ccn-report')) return;
  const b = el('button', 'ccng-report', '🛡 Report'); b.id = 'ccn-report'; b.type = 'button'; b.title = 'This session\'s security report: servers reached, bytes sent and received, what was kept on this device';
  const d = el('dialog', 'ccng-report-dialog'), box = el('div', 'ccng-report-box'); d.append(box); document.body.append(d);
  b.addEventListener('click', async () => { const pause = [...document.querySelectorAll('button')].find((x) => /^\W*pause\b/i.test(x.textContent.trim())); if (pause && !pause.disabled) pause.click(); await render(box); d.showModal(); });
  d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
  const head = document.querySelector('.ccng-top'), upd = document.getElementById('ccn-update');
  if (upd) upd.before(b); else if (head) head.append(b); else { b.classList.add('ccng-report-float'); document.body.append(b); }
}
