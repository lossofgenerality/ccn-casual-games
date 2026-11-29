// CCN Casual Games · the live network check: opens every page of the published site in a real browser (headless Chromium), plays
// each game for a few seconds, and writes down every server the page reached. It fails if any page reached a server other than
// the site itself and the CCN Cloud (www.wolframcloud.com), set a cookie, or asked for the camera, microphone, location or
// notifications. It is what a careful parent with the browser's developer tools would see, done for every page at once.
// It also writes the network I/O audit (owner, 21:51: "which sites sent or read data, which sites the game sent or read data"):
// docs/network-io-audit.md, every request of every page, in and out: the server, the method, what it was for (for the CCN Cloud,
// which call), the bytes sent and the bytes received. Each game is started, played a few seconds and ended, so that its upload
// for checking is seen too.
// And the disk I/O audit (owner, 21:52: "which folders IO occurred while the player was playing"): a web page cannot open the
// device's folders; all it keeps goes through the browser into the browser's own profile folder. The browser runs here with a new,
// empty profile; before and after each page, every file in it is listed, and the folders written are reported, with what the page
// kept (by the browser's own count): docs/disk-io-audit.md.
// Run:  npm i --no-save playwright && npx playwright install chromium && node tools/live_network_check.mjs [site address]
//       node tools/live_network_check.mjs --local   (the repository's own files, served to the browser, as before a release)
// © Computational Classnotes · CC BY-NC-SA 4.0
import { readdirSync, statSync, writeFileSync, readFileSync, existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { chromium } from 'playwright';

const LOCAL = process.argv[2] === '--local';
const SITE = (LOCAL ? 'http://ccng.localhost/' : process.argv[2] || 'https://lossofgenerality.github.io/ccn-casual-games/').replace(/\/?$/, '/');
const ROOT = new URL('..', import.meta.url).pathname;
const pages = [''];
for (const top of ['games', 'studio', 'labs', 'learn']) {
  const walk = (d) => { for (const n of readdirSync(d)) { const p = join(d, n); if (statSync(p).isDirectory()) walk(p); else if (n === 'index.html') pages.push(relative(ROOT, d) + '/'); } };
  try { walk(join(ROOT, top)); } catch { /* not here */ }
}
pages.push('ranking.html', 'safety.html');
const siteHost = new URL(SITE).host, allowed = new Set([siteHost, 'www.wolframcloud.com']);
const PROFILE = mkdtempSync(join(tmpdir(), 'ccng-profile-'));   // a new, empty browser profile: every file in it is the browser's doing
const ctx = await chromium.launchPersistentContext(PROFILE, { headless: true, ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}) });
const snapshot = () => { const m = new Map(); const walk = (d) => { let names = []; try { names = readdirSync(d); } catch { return; } for (const n of names) { const f = join(d, n); let st; try { st = statSync(f); } catch { continue; } if (st.isDirectory()) walk(f); else m.set(relative(PROFILE, f), st.size + ':' + st.mtimeMs); } }; walk(PROFILE); return m; };
const KIND = [[/^\(the profile/, 'the browser\'s own housekeeping (settings, history of the visit, network state)'], [/^Default\/Local Storage/, 'local storage: the page\'s settings, scores and player key'], [/^Default\/Session Storage/, 'session storage: kept only while the tab is open'],
  [/^Default\/IndexedDB/, 'IndexedDB: finished games waiting to be checked'], [/^Default\/Service Worker/, 'service worker: the offline copy of the site\'s own pages'],
  [/^Default\/(Cache|Code Cache|GPUCache|DawnCache|DawnGraphiteCache|DawnWebGPUCache|GraphiteDawnCache|ShaderCache)/, 'the browser\'s own caches (downloaded files, compiled code, graphics)'],
  [/./, 'the browser\'s own housekeeping (settings, history of the visit, network state)']];
const folderOf = (f) => (f.startsWith('Default/') ? f.split('/').slice(0, 2).join('/').replace(/-journal$|-wal$/, '') : '(the profile\'s top level)');
const disk = [];
if (LOCAL) {   // the repository's files, as the site would serve them
  const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm' };
  await ctx.route(SITE + '**', (route) => {
    let f = join(ROOT, decodeURIComponent(new URL(route.request().url()).pathname));
    if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html');
    if (!existsSync(f)) return route.fulfill({ status: 404, body: '' });
    route.fulfill({ status: 200, body: readFileSync(f), headers: { 'content-type': TYPES[(f.match(/\.[a-z]+$/) || [''])[0]] || 'application/octet-stream' } });
  });
}
const asked = [];
await ctx.exposeBinding('__ccngAsked', (_, what) => asked.push(what));
await ctx.addInitScript(() => {   // report any request for the camera, microphone, location or notifications
  const tell = (w) => { try { globalThis.__ccngAsked(w); } catch {} };
  if (navigator.mediaDevices) navigator.mediaDevices.getUserMedia = () => { tell('camera or microphone'); return Promise.reject(new Error('refused')); };
  if (navigator.geolocation) navigator.geolocation.getCurrentPosition = () => tell('location');
  if (globalThis.Notification) Notification.requestPermission = () => { tell('notifications'); return Promise.resolve('denied'); };
});
const rows = [], bad = [], io = [], ioRows = [];
const purpose = (u, body) => { if (u.host === 'www.wolframcloud.com') { const m = /(?:^|&)mode=([a-z]+)/.exec(body || ''); return 'CCN Cloud: ' + (m ? m[1] : 'call'); } const ext = (u.pathname.match(/\.([a-z0-9]+)$/i) || ['', 'page'])[1]; return { js: 'script', mjs: 'script', css: 'style', png: 'picture', svg: 'picture', glb: '3D model', json: 'data', webmanifest: 'app manifest', html: 'page', page: 'page', wav: 'sound', mp3: 'sound' }[ext] || ext; };
for (const p of pages) {
  const before = snapshot();
  const page = await ctx.newPage(), hosts = new Set();
  const reqs = [];
  page.on('request', (r) => { try { const u = new URL(r.url()); if (/^https?:$/.test(u.protocol)) { hosts.add(u.host); reqs.push(r); } } catch {} });
  asked.length = 0;
  try {
    await page.goto(SITE + p, { waitUntil: 'load', timeout: 45000 });
    await page.waitForTimeout(1500);
    const go = page.locator('#go, #start').first();
    if (await go.count()) {
      await go.click({ timeout: 3000 }).catch(() => {}); await page.waitForTimeout(4000);
      const end = page.locator('#end:not([disabled])').first();   // end the game: its moves go to the CCN Cloud to be checked
      if (await end.count()) { await end.click({ timeout: 3000 }).catch(() => {}); await page.waitForTimeout(3000); }
    }
  } catch (e) { bad.push(`${p || '/'}: did not open (${e.message.split('\n')[0]})`); }
  // what the page kept, as the browser counts it, and the folders written
  const kept = await page.evaluate(async () => {
    const ls = []; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); ls.push(`${k} (${(localStorage.getItem(k) || '').length} characters)`); } } catch {}
    let idb = []; try { idb = (await indexedDB.databases()).map((d) => d.name); } catch {}
    let cache = []; try { cache = await caches.keys(); } catch {}
    let used = null; try { used = (await navigator.storage.estimate()).usage; } catch {}
    return { ls, idb, cache, used };
  }).catch(() => ({ ls: [], idb: [], cache: [], used: null }));
  await page.waitForTimeout(800);
  const after = snapshot(), written = new Map();
  for (const [f, v] of after) if (before.get(f) !== v) { const fo = folderOf(f); written.set(fo, (written.get(fo) || 0) + 1); }
  disk.push({ page: p || '/', kept, written });
  const cookies = (await ctx.cookies()).map((c) => c.name);
  const others = [...hosts].filter((h) => !allowed.has(h));
  if (others.length) bad.push(`${p || '/'}: reached ${others.join(', ')}`);
  if (cookies.length) bad.push(`${p || '/'}: cookies ${cookies.join(', ')}`);
  if (asked.length) bad.push(`${p || '/'}: asked for ${[...new Set(asked)].join(', ')}`);
  rows.push(`| \`${p || '/'}\` | ${[...hosts].sort().join(', ') || '(none)'} | ${cookies.length || 0} |`);
  // the I/O of this page, summed by server, method and purpose
  const sum = new Map();
  for (const r of reqs) {
    const u = new URL(r.url()), body = r.postData() || '', res = await r.response().catch(() => null);
    let got = 0; if (res) { const n = Number((await res.allHeaders().catch(() => ({})))['content-length']); got = Number.isFinite(n) ? n : (await res.body().catch(() => Buffer.alloc(0))).length; }
    const k = [u.host, r.method(), purpose(u, body)].join('|'), e = sum.get(k) || { n: 0, sent: 0, got: 0, failed: 0 };
    e.n++; e.sent += Buffer.byteLength(body); e.got += got; if (!res) e.failed++; sum.set(k, e);
  }
  for (const [k, e] of [...sum].sort()) { const [h, m, w] = k.split('|'); ioRows.push({ h, sent: e.sent, n: e.n }); io.push(`| \`${p || '/'}\` | ${h} | ${m} | ${w} | ${e.n} | ${e.sent} | ${e.got}${e.failed ? ` (${e.failed} not answered)` : ''} |`); }
  await page.close();
}
await ctx.close();
const KINDS = new Map();
for (const d of disk) for (const [fo, n] of d.written) { const k = (KIND.find(([re]) => re.test(fo)) || KIND.at(-1))[1]; if (!KINDS.has(k)) KINDS.set(k, new Set()); KINDS.get(k).add(fo); }
writeFileSync(join(ROOT, 'docs/disk-io-audit.md'), `# Disk I/O audit

What was written to the device while every page of ${SITE} was played, on ${new Date().toISOString().slice(0, 10)} (\`tools/live_network_check.mjs\`, headless Chromium with a new, empty profile).

1. **A web page cannot open the device's folders.** It can only ask the browser to keep things, and the browser keeps them in its own profile folder. Nothing here can read or write a player's documents, pictures or anything else; the code audit (\`tools/audit_player_safety.mjs\`) also fails on the browser's file-access functions. The only files that leave the browser's folder are those a player saves by pressing a button (Humanoid Laboratory, "File"), into the Downloads folder, and those a player picks to open.
2. **The folders of the browser's profile written while playing, by kind:**

${[...KINDS].map(([k, fs]) => `   - **${k}:** ${[...fs].sort().map((f) => `\`${f}\``).join(', ')}`).join('\n')}

3. **What each page kept** (the browser's own count):

| Page | Local storage (key, size) | IndexedDB | Offline copies (Cache Storage) | All kept by the site (bytes) |
|---|---|---|---|---|
${disk.map((d) => `| \`${d.page}\` | ${d.kept.ls.join('; ') || '-'} | ${d.kept.idb.join(', ') || '-'} | ${d.kept.cache.join(', ') || '-'} | ${d.kept.used ?? '-'} |`).join('\n')}

All of it is removed by clearing the site's data in the browser (Settings, Privacy, Site data).

© Computational Classnotes · CC BY-NC-SA 4.0
`);
rmSync(PROFILE, { recursive: true, force: true });
const out = `# Live network check

Every page of ${SITE} opened in headless Chromium on ${new Date().toISOString().slice(0, 10)}, each game started and played for a few seconds (\`tools/live_network_check.mjs\`). Allowed: the site itself and the CCN Cloud (www.wolframcloud.com).

**Result: ${bad.length ? bad.length + ' problem(s)' : 'passed'}**

${bad.map((b) => `- ✗ ${b}`).join('\n')}

| Page | Servers reached | Cookies |
|---|---|---|
${rows.join('\n')}

© Computational Classnotes · CC BY-NC-SA 4.0
`;
writeFileSync(join(ROOT, 'docs/live-network-check.md'), out);
writeFileSync(join(ROOT, 'docs/network-io-audit.md'), `# Network I/O audit

Every request made by every page of ${SITE}, in headless Chromium on ${new Date().toISOString().slice(0, 10)}: each page opened, each game started, played a few seconds and ended (\`tools/live_network_check.mjs\`). **Sent** is what the page sent (bytes of the request's body); **received** is what came back (bytes of the answer). A server not in this table was neither sent nor asked anything.

**Servers the pages sent data to:** ${[...new Set(ioRows.filter((x) => x.sent > 0).map((x) => x.h))].join(', ') || 'none'} (what: the CCN Cloud calls below). **Servers the pages read from:** ${[...new Set(ioRows.map((x) => x.h))].join(', ')}. **No other server** was sent or asked anything.

| Page | Server | Method | For | Requests | Sent (bytes) | Received (bytes) |
|---|---|---|---|---|---|---|
${io.join('\n')}

© Computational Classnotes · CC BY-NC-SA 4.0
`);
console.log(bad.length ? 'live network check: problems\n' + bad.join('\n') : `live network check: passed (${pages.length} pages)`);
process.exit(bad.length ? 1 : 0);
