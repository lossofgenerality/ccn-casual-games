// CCN Casual Games · Busy Lanes · the page. The rules (busylanes-rules.js) run in ticks, 30 a second, on the kit's fixed clock; the
// 3D drawing only shows them: cars and logs drawn where the rules put them (between ticks, a little ahead by the fraction of a tick),
// the hops drawn as short arcs. Each hop is recorded by its tick; the finished game is kept as a record and sent to the CCN Cloud,
// whose busyReplay plays every tick again (docs/competitions.md). The splash, the squash and the bits are for show and decide nothing.
// © Computational Classnotes · CC BY-NC-SA 4.0
import * as B from './busylanes-rules.js';
import { THREE, PALETTE, stage, TickClock, bursts } from '../../kit/k3d.js';
import { RELEASE } from '../../kit/version.js';
import { freshSeed } from '../../kit/rng.js';
import { getPlayer } from '../../kit/player.js';
import { enqueue, flush, newRecordId } from '../../kit/queue.js';
import { timeLeft } from '../../kit/rounds.js';
import { showRounds, showMine } from '../../kit/play-common.js';
import { el, footer, cloudStatus, offlineReady } from '../../kit/ui.js';
import { play, loop, soundSwitch } from '../../kit/sound.js';

const $ = (id) => document.getElementById(id);
const describe = () => 'the lanes';
const st = stage($('scene'), { aspect: 3 / 4, fov: 42, background: 0x8fd16a });
const g = { round: null, seed: 0, params: {}, s: null, moves: [], done: false, started: false };
const fx = st.ok ? bursts(st.scene) : null;
const water = loop('water');
const HOP_GAP = 4;           // the page lets a hop follow the last after 4 ticks at least (the rules allow one a tick)
const SPAN = 9;              // drawn: 9 cells each side, beyond the board's ±4 (the traffic comes from off the board)

// ---------- materials and shapes (blocks: clear on a phone, light to draw) ----------
const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...o });
const mat = {
  grassA: M(0x7cc85a), grassB: M(0x6fbd4f), edge: M(0x4f8f3a), road: M(0x3a4049), line: M(0xf4f1e8), water: M(0x2f9be8, { roughness: 0.25 }),
  waterOff: M(0x2479bf, { roughness: 0.3 }), log: M(0x8a5a2b), logEnd: M(0xc89a62), trunk: M(0x7a4b25), leaf: M(0x2f9e44), leaf2: M(0x40b956),
  tile: M(PALETTE.orange, { roughness: 0.5 }), ink: M(PALETTE.ink, { roughness: 0.4 }), white: M(0xffffff, { roughness: 0.3 }),
  glass: M(0x1c2733, { roughness: 0.2 }), wheel: M(0x16181c),
};
const carColours = PALETTE.pieces.map((c) => M(c, { roughness: 0.45 }));
const box = new THREE.BoxGeometry(1, 1, 1);
function block(m, sx, sy, sz, x = 0, y = 0, z = 0) { const b = new THREE.Mesh(box, m); b.scale.set(sx, sy, sz); b.position.set(x, y, z); return b; }

// world: x = place / 1000 (cells), z = -row; the ground at y = 0
const rowsG = new THREE.Group(), built = new Map();   // row index -> { group, movers: [{ mesh, off, len }] }
if (st.ok) { st.scene.add(rowsG); st.scene.fog = new THREE.Fog(0x8fd16a, 16, 30); }
else { $('scene').hidden = true; $('no3d').hidden = false; }

function tree(x) {
  const t = new THREE.Group(), h = 0.7 + ((x * 7919) % 3 + 3) % 3 * 0.25;
  t.add(block(mat.trunk, 0.26, 0.5, 0.26, 0, 0.25, 0));
  t.add(block(mat.leaf, 0.78, h, 0.78, 0, 0.5 + h / 2, 0));
  t.add(block(mat.leaf2, 0.5, 0.3, 0.5, 0, 0.5 + h + 0.15, 0));
  t.position.x = x; return t;
}
function car(len, colourIndex, dir) {
  const c = new THREE.Group(), L = len / B.CELL, body = carColours[colourIndex % carColours.length];
  if (L >= 2) {   // a lorry: a cab and a box
    c.add(block(mat.white, L * 0.62, 0.78, 0.78, -dir * L * 0.17, 0.52, 0));
    c.add(block(body, L * 0.3, 0.62, 0.74, dir * L * 0.32, 0.44, 0));
    c.add(block(mat.glass, 0.06, 0.26, 0.6, dir * (L * 0.47), 0.56, 0));
  } else {
    c.add(block(body, L * 0.9, 0.34, 0.74, 0, 0.32, 0));
    c.add(block(body, L * 0.5, 0.3, 0.62, -dir * 0.06, 0.62, 0));
    c.add(block(mat.glass, L * 0.52, 0.2, 0.64, -dir * 0.06, 0.62, 0));
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) c.add(block(mat.wheel, 0.22, 0.22, 0.12, sx * L * 0.3, 0.12, sz * 0.36));
  return c;
}
function log(len) {
  const L = len / B.CELL, l = new THREE.Group();
  l.add(block(mat.log, L * 0.98, 0.32, 0.72, 0, 0.06, 0));
  l.add(block(mat.logEnd, 0.04, 0.26, 0.6, -L * 0.49, 0.06, 0)); l.add(block(mat.logEnd, 0.04, 0.26, 0.6, L * 0.49, 0.06, 0));
  return l;
}
function buildRow(r) {
  const row = g.s.rows[r], group = new THREE.Group(), movers = []; group.position.z = -r;
  const w = 2 * SPAN + 1;
  if (row.kind === 'grass') {
    group.add(block(r % 2 ? mat.grassA : mat.grassB, w, 0.2, 1, 0, -0.1, 0));
    group.add(block(mat.edge, w, 0.21, 0.04, 0, -0.1, 0.5));
    for (const x of row.trees) group.add(tree(x));
    for (const x of [-B.W - 1, B.W + 1]) group.add(tree(x)), group.add(tree(x + Math.sign(x) * 2));   // the board's sides: trees
  } else if (row.kind === 'road') {
    group.add(block(mat.road, w, 0.2, 1, 0, -0.12, 0));
    for (let x = -SPAN; x <= SPAN; x += 2) group.add(block(mat.line, 0.6, 0.02, 0.06, x, -0.01, 0.5));
    row.things.forEach((o, i) => { const m = car(o.len, r + i, row.dir); group.add(m); movers.push({ mesh: m, off: o.off, len: o.len }); });
  } else {
    group.add(block(mat.water, w, 0.2, 1, 0, -0.26, 0));
    row.things.forEach((o) => { const m = log(o.len); group.add(m); movers.push({ mesh: m, off: o.off, len: o.len }); });
  }
  // off the board: darker, so the board's ±4 columns stand out
  for (const s of [-1, 1]) group.add(block(row.kind === 'river' ? mat.waterOff : new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.18 }), SPAN - B.W - 0.5, 0.02, 1, s * (B.W + 0.5 + (SPAN - B.W - 0.5) / 2), row.kind === 'river' ? -0.15 : 0.012, 0));
  rowsG.add(group); built.set(r, { group, movers, row });
}
function syncRows() {
  if (!st.ok) return;
  const lo = Math.max(0, g.s.y - 7), hi = g.s.y + 18;
  for (const [r, b] of built) if (r < lo || r > hi) { rowsG.remove(b.group); built.delete(r); }
  for (let r = lo; r <= hi; r++) if (!built.has(r) && g.s.rows[r]) buildRow(r);
}
function clearRows() { for (const [, b] of built) rowsG.remove(b.group); built.clear(); }

// ---------- the hopper: the CCN tile, come alive ----------
const hopper = new THREE.Group();
if (st.ok) {
  const body = block(mat.tile, 0.62, 0.62, 0.62, 0, 0.31, 0); hopper.add(body);
  for (const s of [-1, 1]) { hopper.add(block(mat.white, 0.16, 0.18, 0.04, s * 0.15, 0.42, -0.32)); hopper.add(block(mat.ink, 0.08, 0.1, 0.03, s * 0.15, 0.41, -0.345)); }
  hopper.add(block(mat.ink, 0.34, 0.05, 0.03, 0, 0.2, -0.32));   // the band across the tile, CCN's dark line
  st.scene.add(hopper);
}
const look = { x: 0, y: 0, z: 0, fromX: 0, fromY: 0, toX: 0, toY: 0, t: 1, face: 0, squash: 1, sink: 0 };

// ---------- a game ----------
const clock = new TickClock(B.TICKS_PER_SECOND, tick, draw);
const pending = [];
let lastHopTick = -99, camZ = 0, camX = 0;

function newGame({ round = null, seed = null } = {}) {
  clock.stop();
  g.round = round; g.params = {}; g.seed = seed || freshSeed();
  g.s = B.start(g.params, g.seed); g.moves = []; g.done = false; g.started = false; pending.length = 0; lastHopTick = -99;
  $('play-h').textContent = round ? `Round ${round.id}` : 'Free play';
  $('go').textContent = '▶ Start'; $('end').disabled = true; $('result').replaceChildren();
  Object.assign(look, { x: 0, y: 0, z: 0, fromX: 0, fromY: 0, toX: 0, toY: 0, t: 1, face: 0, squash: 1, sink: 0 });
  camZ = 0; camX = 0; water.stop();
  if (st.ok) { clearRows(); syncRows(); hopper.visible = true; }
  hud(); draw(0);
}
let startedAt = 0;
function run() { if (g.done) newGame(); if (clock.running) return; g.started = true; startedAt = performance.now(); $('end').disabled = false; $('go').textContent = '⏸ Pause'; clock.start(); }
function pause() { clock.stop(); $('go').textContent = '▶ Go on'; water.stop(); draw(0); }
function note(text, ms = 700) { const n = $('note'); n.textContent = text; n.classList.add('show'); clearTimeout(note.t); note.t = setTimeout(() => n.classList.remove('show'), ms); }

/** A hop asked for (1 forward, 2 right, 3 back, 4 left): starts the game, else waits for the next tick. */
function ask(d) {
  if (!g.s || g.done) return;
  if (!clock.running) { if (g.started) return; run(); }
  if (pending.length < 2) pending.push(d);
}

function tick() {
  const s = g.s;
  let d = 0;
  if (pending.length && s.tick + 1 - lastHopTick >= HOP_GAP) { d = pending.shift(); }
  const before = { x: s.x, y: s.y, hops: s.hops, best: s.best };
  if (d) g.moves.push([s.tick + 1, d]);
  B.step(s, d);
  if (s.hops > before.hops) {                                 // a hop made: draw its arc
    lastHopTick = s.tick;
    look.fromX = look.x; look.fromY = before.y; look.toX = s.x / B.CELL; look.toY = s.y; look.t = 0;
    look.face = { 1: 0, 2: -Math.PI / 2, 3: Math.PI, 4: Math.PI / 2 }[d];
    play('bounce', 0.35);
    if (s.best > before.best && s.best % 10 === 0) { play('chime', Math.min(9, s.best / 10)); note(`${s.best} rows!`); }
  } else if (d) play('tick', 0.4);                            // a tree or the edge in the way
  syncRows(); hud();
  if (s.over || s.tick >= B.MAX_TICKS) finish();
}

const CAUSE = { car: ['Run over!', 'crash'], river: ['Splash!', 'gurgle'], carried: ['Carried away!', 'fall'], slow: ['Too slow!', 'lose'], time: ['Time is up', 'lose'] };
async function finish() {
  if (g.done) return;
  clock.stop(); g.done = true; water.stop(); $('go').textContent = '▶ Play again'; $('end').disabled = true;
  const s = g.s, c = CAUSE[s.cause];
  if (c) { note(c[0], 1600); play(c[1]); }
  if (st.ok && s.cause === 'car') { look.squash = 0.25; fx.burst(new THREE.Vector3(look.x, 0.3, -s.y), PALETTE.orange, 12, 2.5); }
  if (st.ok && (s.cause === 'river' || s.cause === 'carried')) { look.sink = 1; fx.burst(new THREE.Vector3(look.x, 0.1, -s.y), 0x9fd8ff, 14, 2); }
  const record = { format: 'ccng-record-1', game: B.GAME, rules: RELEASE, round: g.round ? g.round.id : null, seed: g.seed, params: g.params, moves: g.moves, ticks: s.tick };
  const res = B.replay(record);
  const p = getPlayer();
  await enqueue({ ...record, player: p.id, nickname: p.nickname, recordId: newRecordId(), deviceScore: res.score, finishedOnDevice: new Date().toISOString() });
  const why = s.over ? res.reason[0].toUpperCase() + res.reason.slice(1) : 'Ended';
  $('result').replaceChildren(el('div', { class: 'card' }, el('p', {}, `${why}: ${s.best} row${s.best === 1 ? '' : 's'} crossed, in ${s.hops} hop${s.hops === 1 ? '' : 's'}.`),
    el('p', {}, 'Score on this device: ', el('span', { class: 'score' }, String(res.score))),
    el('p', { class: 'muted small' }, g.round ? 'Sending to the CCN Cloud, which replays the game and gives the score that counts…' : 'Free play is not ranked; the CCN Cloud still checks the score when it is online.')));
  const r = await flush();
  if (r.unreachable && g.round) $('result').append(el('p', { class: 'small' }, `Kept on this device until the CCN Cloud can be reached. It counts only if it arrives before the round closes (${timeLeft(g.round.closes)} left).`));
  showMine(B.GAME, $('mine'), describe);
}

// ---------- drawing ----------
let lastFrame = performance.now();
function draw(alpha) {
  if (!st.ok || !g.s) return;
  const s = g.s, now = performance.now(), dt = Math.min(0.05, (now - lastFrame) / 1000); lastFrame = now;
  const t = s.tick + (clock.running ? alpha : 0);
  for (const [, b] of built) if (b.row.kind !== 'grass') for (const m of b.movers) {
    const a = m.off + b.row.dir * b.row.speed * t + B.WRAP / 2;
    m.mesh.position.x = (((a % B.WRAP) + B.WRAP) % B.WRAP - B.WRAP / 2) / B.CELL;
  }
  // the hopper: an arc from where it was to where the rules put it; on a log, carried with it
  const row = s.rows[s.y], drift = row.kind === 'river' && !s.over && clock.running ? row.dir * row.speed * alpha : 0;
  const target = (s.x + drift) / B.CELL;
  if (look.t < 1) {
    look.t = Math.min(1, look.t + dt / 0.13);
    const e = look.t;
    look.x = look.fromX + (target - look.fromX) * e; look.z = -(look.fromY + (look.toY - look.fromY) * e); look.y = Math.sin(Math.PI * e) * 0.45;
  } else { look.x = target; look.z = -s.y; look.y = 0; }
  if (look.sink > 0 && g.done) look.y = -0.6 * Math.min(1, (look.sink += dt * 1.5) - 1);
  hopper.position.set(look.x, look.y + (row.kind === 'river' && look.t >= 1 && !g.done ? 0.22 : 0), look.z);
  hopper.rotation.y += (look.face - hopper.rotation.y) * Math.min(1, dt * 18);
  hopper.scale.set(1, look.squash, 1);
  water.set(row.kind === 'river' && clock.running ? 0.5 : 0);
  if (fx) fx.update(dt);
  camZ += (look.z - camZ) * Math.min(1, dt * 4); camX += (look.x * 0.4 - camX) * Math.min(1, dt * 3);
  st.camera.position.set(camX + 1.2, 9.2, camZ + 6.6); st.camera.lookAt(camX, 0, camZ - 2.6);
  st.resize(); st.render();
}
function hud() { $('score').textContent = `Score: ${B.score(g.s)}`; $('rows').textContent = `Rows: ${g.s.best}`; }

// ---------- controls ----------
const KEYS = { ArrowUp: 1, w: 1, W: 1, ArrowRight: 2, d: 2, D: 2, ArrowDown: 3, s: 3, S: 3, ArrowLeft: 4, a: 4, A: 4 };
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || (e.target.closest && e.target.closest('input, select, textarea, dialog'))) return;
  const d = KEYS[e.key]; if (d) { ask(d); e.preventDefault(); }
});
for (const d of [1, 2, 3, 4]) $(`h${d}`).addEventListener('pointerdown', (e) => { e.preventDefault(); ask(d); });
// on the scene: a tap hops forward; a swipe hops its way
let swipe = null;
$('scene').addEventListener('pointerdown', (e) => { swipe = { x: e.clientX, y: e.clientY, id: e.pointerId }; try { $('scene').setPointerCapture(e.pointerId); } catch {} e.preventDefault(); });
$('scene').addEventListener('pointerup', (e) => {
  if (!swipe || swipe.id !== e.pointerId) return;
  const dx = e.clientX - swipe.x, dy = e.clientY - swipe.y; swipe = null;
  if (Math.hypot(dx, dy) < 24) return ask(1);
  ask(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 2 : 4) : (dy < 0 ? 1 : 3));
});
$('scene').addEventListener('pointercancel', () => { swipe = null; });
// a tap that starts the game also brings full-screen play on a phone, which moves the buttons: the same tap's click must not land on
// Pause or End game (found 3 December 2026 on a Pixel-sized screen: the first ▲ ended the game), so they wait half a second
const justStarted = () => performance.now() - startedAt < 500;
$('go').addEventListener('click', () => { if (justStarted()) return; clock.running ? pause() : run(); });
$('end').addEventListener('click', () => { if (justStarted()) return; if (g.started && !g.done) finish(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && clock.running) pause(); });
addEventListener('resize', () => draw(0));
footer(); offlineReady('../../'); soundSwitch();
newGame(); showMine(B.GAME, $('mine'), describe);
cloudStatus($('cloud'), () => { showRounds(B.GAME, $('rounds'), describe, (round) => { newGame({ round, seed: round.seed }); $('play').scrollIntoView({ behavior: 'smooth' }); }, 'Busy Lanes'); showMine(B.GAME, $('mine'), describe); });

// for tests: the rules' state, read only, and a hop asked for as a player would
function safe(d, look = 14) {   // for tests and screenshots: would hop d (then waiting) live through the next `look` ticks? (by the rules, on a copy)
  const c = { ...g.s, rows: g.s.rows.slice(), rng: Object.assign(Object.create(Object.getPrototypeOf(g.s.rng)), g.s.rng) };
  B.step(c, d); for (let i = 0; i < look && !c.over; i++) B.step(c, 0); return !c.over;
}
globalThis.ccngBusy = { state: () => ({ tick: g.s.tick, x: g.s.x, y: g.s.y, best: g.s.best, over: g.s.over, cause: g.s.cause, running: clock.running }), moves: () => g.moves.slice(), seed: () => g.seed, ask, safe };
