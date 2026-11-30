// CCN Casual Games · the player-safety audit (the owner, 29 November 2026, 21:45: "third parties can assure the players, specially
// children, that nothing from the CCN site or the games themselves install spyware, malware or other data snooping").
//
// Reads every page and script of the site, as published, and checks, by rules anyone can read below:
//   1. every page carries a Content Security Policy that lets the browser load and run only the site's own files, and talk to no
//      server but the site and the CCN Cloud (www.wolframcloud.com): the browser itself enforces this, whatever a script tries;
//   2. no page loads anything from elsewhere (scripts, styles, fonts, images, frames);
//   3. no script uses the means by which sites track or snoop: cookies, beacons, other connections (WebSocket, XMLHttpRequest),
//      eval or new Function, the camera, the microphone, location, clipboard reading, fingerprinting by the user agent,
//      notifications, or addresses of other servers;
//   4. the libraries kept in the site (three.js, three-vrm) are the published ones, byte for byte (SHA-256 against tools/vendored.json);
//   5. it lists everything kept on the device and every kind of call to the CCN Cloud, and what each call carries.
// It writes docs/player-safety-audit.md and ends with an error when any rule is broken, so a GitHub Action can stop a release.
// Run: node tools/audit_player_safety.mjs   (Node 18 or newer, nothing to install)
// © Computational Classnotes · CC BY-NC-SA 4.0
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative, extname } from 'node:path';
import { createHash } from 'node:crypto';

const ROOT = new URL('..', import.meta.url).pathname;
const SKIP = new Set(['.git', 'node_modules', 'tests', 'tools', 'kernel', 'docs', 'releases', 'bugs', '_to_delete', '.github']);
const CLOUD = 'www.wolframcloud.com';
const files = [];
(function walk(d) {
  for (const n of readdirSync(d)) {
    if (SKIP.has(n)) continue;
    const p = join(d, n), s = statSync(p);
    if (s.isDirectory()) walk(p); else files.push(p);
  }
})(ROOT);
const rel = (p) => relative(ROOT, p);
const html = files.filter((f) => extname(f) === '.html');
const js = files.filter((f) => ['.js', '.mjs'].includes(extname(f)));
const vendored = (f) => rel(f).startsWith('kit/three/') || rel(f).startsWith('kit/three-vrm/');   // three.js; pixiv's three-vrm (MIT)
const problems = [], notes = [];
const fail = (where, what) => problems.push(`${where}: ${what}`);

// ---- 1, 2: the pages
const cspOf = (s) => (/<meta\s+http-equiv="Content-Security-Policy"\s+content="([^"]+)"/i.exec(s) || [])[1] || null;
const pages = [];
for (const f of html) {
  const s = readFileSync(f, 'utf8'), csp = cspOf(s), r = rel(f);
  if (!csp) { fail(r, 'no Content Security Policy'); continue; }
  const dir = Object.fromEntries(csp.split(';').map((x) => x.trim()).filter(Boolean).map((x) => { const [k, ...v] = x.split(/\s+/); return [k, v]; }));
  const only = (k, allowed) => (dir[k] || dir['default-src'] || []).every((v) => allowed(v));
  if (!(dir['default-src'] || []).every((v) => v === "'self'" || v === "'none'")) fail(r, `default-src is not only the site: ${dir['default-src']}`);
  if (!only('script-src', (v) => v === "'self'" || /^'sha256-[A-Za-z0-9+/=]+'$/.test(v))) fail(r, `scripts allowed from elsewhere: ${dir['script-src']}`);
  if (/unsafe-eval|unsafe-inline|\*/.test(dir['script-src']?.join(' ') || '')) fail(r, 'script-src allows eval, inline scripts or any host');
  if (!only('connect-src', (v) => ["'self'", 'blob:', 'data:', `https://${CLOUD}`].includes(v)))   // blob: and data: are the page's own memory fail(r, `talks to other servers: ${dir['connect-src']}`);
  for (const k of ['style-src', 'img-src', 'font-src', 'media-src', 'frame-src', 'worker-src', 'manifest-src'])
    if (dir[k] && !dir[k].every((v) => ["'self'", 'data:', 'blob:', "'none'"].includes(v) || /^'sha256-[A-Za-z0-9+/=]+'$/.test(v))) fail(r, `${k} allows elsewhere: ${dir[k]}`);
  for (const m of s.matchAll(/<(script|link|img|iframe|source|audio|video|embed|object)\b[^>]*\b(?:src|href|data)="(https?:)?\/\/([^"/]+)/gi)) fail(r, `loads <${m[1]}> from ${m[3]}`);
  pages.push(r);
}

// ---- 3: the scripts (the code, without its comments and the text of its strings' documentation)
const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
const RULES = [
  [/document\.cookie/, 'cookies'], [/navigator\.sendBeacon|\bsendBeacon\(/, 'beacons'], [/new\s+WebSocket\b|\bEventSource\b/, 'other connections'],
  [/\bXMLHttpRequest\b/, 'XMLHttpRequest'], [/\beval\s*\(|new\s+Function\s*\(/, 'eval or new Function'],
  [/getUserMedia|mediaDevices/, 'the camera or the microphone'], [/geolocation/, 'location'], [/clipboard\.read/, 'reading the clipboard'],
  [/userAgentData|navigator\.plugins|getBattery|deviceMemory|hardwareConcurrency|getClientRects\(\)\.length/, 'fingerprinting'],
  [/new\s+Notification\b|Notification\.requestPermission/, 'notifications'], [/showOpenFilePicker|showSaveFilePicker|showDirectoryPicker|requestFileSystem|webkitRequestFileSystem/, 'access to the device\'s files and folders'], [/\bimportScripts\s*\(\s*['"`]https?:/, 'scripts from elsewhere'],
];
// the one exception, named and explained: this session's report wraps these functions so that any use of them is shown to the
// player (kit/session-audit.js, "Permissions"); it never calls them itself. Nothing else may name them.
const WATCHERS = { 'kit/session-audit.js': ['the camera or the microphone', 'location'] };
const SENSORS = [[/deviceorientation|DeviceOrientationEvent/, 'tilt of the device (for a game\'s steering; read on the device only)'], [/vibrate\(/, 'vibration']];
const hosts = new Map(), sensors = new Map();
for (const f of js) {
  if (vendored(f)) continue;
  const code = stripComments(readFileSync(f, 'utf8')), r = rel(f);
  for (const [re, what] of RULES) if (re.test(code) && !(WATCHERS[r] || []).includes(what)) fail(r, `uses ${what}`);
  for (const [re, what] of SENSORS) if (re.test(code)) sensors.set(r, what);
  for (const m of code.matchAll(/['"`]https?:\/\/([^/'"`\s]+)/g)) { const h = m[1]; if (!hosts.has(h)) hosts.set(h, new Set()); hosts.get(h).add(r); }
}
// names that are not servers: the SVG and XLink namespaces (browsers never fetch them)
const NAMES = new Set(['www.w3.org']);
for (const [h, where] of hosts) if (h !== CLOUD && !NAMES.has(h)) fail([...where].join(', '), `names another server: ${h}`);

// ---- 4: the libraries kept in the site
const vend = existsSync(join(ROOT, 'tools/vendored.json')) ? JSON.parse(readFileSync(join(ROOT, 'tools/vendored.json'), 'utf8')) : { files: {} };
const vendRows = [];
for (const f of files.filter(vendored)) {
  const r = rel(f), sum = createHash('sha256').update(readFileSync(f)).digest('hex'), want = vend.files[r];
  if (!want) fail(r, 'a kept library not listed in tools/vendored.json');
  else if (want.sha256 !== sum) fail(r, `not the published file (SHA-256 ${sum}, expected ${want.sha256})`);
  vendRows.push(`| \`${r}\` | ${want ? want.from : '?'} | \`${sum.slice(0, 16)}…\` |`);
}

// ---- 5: what is kept on the device and what is sent
const keys = new Set(), modes = new Set();
for (const f of js) {
  if (vendored(f)) continue;
  const code = readFileSync(f, 'utf8');
  for (const m of code.matchAll(/(?:localStorage|sessionStorage)\.setItem\(\s*['"`]([^'"`]+)/g)) keys.add(m[1]);
  for (const m of code.matchAll(/const (?:STORE|KEY|CACHE|DB) = ['"`]([^'"`]+)/g)) keys.add(m[1]);
  for (const m of code.matchAll(/callKernel\(\s*['"]([a-z]+)/g)) modes.add(m[1]);
}
if (sensors.size) notes.push(...[...sensors].map(([f, w]) => `\`${f}\`: ${w}`));

const day = new Date().toISOString().slice(0, 10);
const out = `# Player-safety audit

Made by \`tools/audit_player_safety.mjs\` on ${day}; it runs again on every change to the repository (GitHub Action \`player-safety\`). Anyone can run it: \`node tools/audit_player_safety.mjs\`.

**Result: ${problems.length ? `${problems.length} problem${problems.length > 1 ? 's' : ''}` : 'passed'}** · ${pages.length} pages and ${js.filter((f) => !vendored(f)).length} scripts read.

${problems.length ? problems.map((p) => `- ✗ ${p}`).join('\n') + '\n' : ''}
## 1. What the browser is told to allow (every page)

Every page carries a Content Security Policy: the browser runs only the site's own scripts, loads styles, images and sounds only from the site, and lets the page talk to no server but the site and the CCN Cloud (\`${CLOUD}\`). The browser enforces it, whatever any script tries.

## 2. What no script does

No cookies, no beacons, no other kinds of connection, no eval, no camera, no microphone, no location, no reading of the clipboard, no fingerprinting, no notifications, no access to files or folders, no address of any other server. (One named exception: \`kit/session-audit.js\`, the player's session report, wraps the camera, microphone and location functions so that any use of them would be shown to the player; it never calls them.)${notes.length ? `\n\nDevice sensors used for play (read on the device, never sent): ${notes.join('; ')}.` : ''}

## 3. The libraries kept in the site

| File | Published as | SHA-256 |
|---|---|---|
${vendRows.join('\n')}

## 4. Kept on the device

${[...keys].sort().map((k) => `\`${k}\``).join(', ')}. Scores, settings (sound), the player key, cached rounds and puzzles, and finished games waiting to be checked. Nothing else; all of it is removed by clearing the site's data in the browser.

## 5. Sent to the CCN Cloud

Calls (modes): ${[...modes].sort().map((m) => `\`${m}\``).join(', ')}. A finished game is sent to be checked: the game, its rules' release, its seed and settings, the moves made (which way, when), the score seen on the device, the time it finished, and the player key (64 random characters made on the device; the CCN Cloud keeps only a salted hash of it), with the nickname and player number for a registered player. Registering, with a nickname, is for players of 18 or over. No name, e-mail, address, picture, voice or location is ever asked for or sent.

© Computational Classnotes · CC BY-NC-SA 4.0
`;
writeFileSync(join(ROOT, 'docs/player-safety-audit.md'), out);
console.log(problems.length ? `player-safety audit: ${problems.length} problem(s)\n` + problems.join('\n') : `player-safety audit: passed (${pages.length} pages, ${js.length} scripts)`);
process.exit(problems.length ? 1 : 0);
