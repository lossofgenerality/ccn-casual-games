// CCN Casual Games · Fluid Maze · the page. The rules (fluidmaze-rules.js) run in ticks, 30 a second, on the kit's fixed clock; the
// 3D drawing only shows them: each drop is a glossy bead that glides from square to square between ticks, so the beads run together
// like water. Each change of tilt (in steps of 10) is recorded with its tick; the finished game is kept as a record and sent to the
// CCN Cloud, which replays it tick by tick (docs/competitions.md).
// © Computational Classnotes · CC BY-NC-SA 4.0
import * as P from './fluidmaze-rules.js';
import { THREE, PALETTE, stage, TickClock, bursts } from '../../kit/k3d.js';
import { RELEASE } from '../../kit/version.js';
import { freshSeed } from '../../kit/rng.js';
import { getPlayer } from '../../kit/player.js';
import { enqueue, flush, newRecordId } from '../../kit/queue.js';
import { timeLeft } from '../../kit/rounds.js';
import { showRounds, showMine } from '../../kit/play-common.js';
import { el, footer, cloudStatus, offlineReady } from '../../kit/ui.js';

const $ = (id) => document.getElementById(id);
const describe = (p) => `level ${p.level}`;
const st = stage($('scene'), { aspect: 1, fov: 40, background: 0xe6eef3 });
const show = { x: null, y: null, z: null, crowd: null, ox: null, oz: null };   // ox, oz: toward the neighbours (sticking)   // where each bead is drawn, eased toward its square; crowd: drops round it
const g = { round: null, seed: 0, params: null, s: null, moves: [], done: false, started: false, tilt: [0, 0], shown: [0, 0], prev: [], cur: [], enough: false };
const U = 1 / P.SPAN;                     // one square of the grid, in scene units (a maze cell is 1)

// ---------- the scene ----------
const board = new THREE.Group(); let beads = null, swirl = null, fx = null;
const wallMat = new THREE.MeshStandardMaterial({ color: 0xf4f7fa, roughness: 0.35, metalness: 0.05 });
const rimMat = new THREE.MeshStandardMaterial({ color: 0x2f4858, roughness: 0.5 });
const floorMat = new THREE.MeshStandardMaterial({ color: 0xcfdbe3, roughness: 0.8 });
const waterMat = new THREE.MeshPhysicalMaterial({ color: 0x1593ff, roughness: 0.06, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05, transparent: true, opacity: 0.86, emissive: 0x0b3d70, emissiveIntensity: 0.35 });
const drainMat = new THREE.MeshStandardMaterial({ color: 0x10181f, roughness: 0.3, metalness: 0.6 });
if (st.ok) {
  st.scene.add(board);
  const sun = st.scene.children.find((o) => o.isDirectionalLight); if (sun) sun.position.set(-4, 12, 6);
  fx = bursts(st.scene);
} else { $('scene').hidden = true; $('no3d').hidden = false; }

const sq = (p, G) => [(p % G + 0.5) * U - (G * U) / 2, (Math.floor(p / G) + 0.5) * U - (G * U) / 2];
function build() {
  if (!st.ok) return;
  board.clear(); fx.clear();
  const s = g.s, G = s.G, side = G * U, H = 0.34;
  const base = new THREE.Mesh(new THREE.BoxGeometry(side + 0.3, 0.25, side + 0.3), rimMat); base.position.y = -0.16; board.add(base);
  const floor = new THREE.Mesh(new THREE.BoxGeometry(side, 0.04, side), floorMat); floor.position.y = -0.02; board.add(floor);
  const wallSq = [], rimSq = [];
  s.grid.forEach((v, p) => { if (v === P.WALL) { const x = p % G, y = Math.floor(p / G); (x === 0 || y === 0 || x === G - 1 || y === G - 1 ? rimSq : wallSq).push(p); } });
  for (const [list, mat] of [[wallSq, wallMat], [rimSq, rimMat]]) {
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(U, H, U), mat, list.length), m = new THREE.Matrix4();
    list.forEach((p, i) => { const [x, z] = sq(p, G); m.makeTranslation(x, H / 2, z); im.setMatrixAt(i, m); });
    board.add(im);
  }
  const d0 = (s.n - 1) * P.SPAN + P.DRAIN_AT, h = (P.DRAIN_SIZE - 1) / 2, [dx, dz] = sq((d0 + h) * G + d0 + h, G);
  const hole = new THREE.Mesh(new THREE.CylinderGeometry(3.5 * U, 3.1 * U, 0.05, 32), drainMat); hole.position.set(dx, 0.01, dz); board.add(hole);
  swirl = new THREE.Group(); swirl.position.set(dx, 0.04, dz);
  for (let k = 0; k < 4; k++) { const bar = new THREE.Mesh(new THREE.BoxGeometry(6.2 * U, 0.015, 0.3 * U), new THREE.MeshStandardMaterial({ color: 0x8fa3b0, metalness: 0.8, roughness: 0.25 })); bar.rotation.y = (k * Math.PI) / 4; swirl.add(bar); }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3.5 * U, 0.25 * U, 8, 48), new THREE.MeshStandardMaterial({ color: PALETTE.orange, emissive: PALETTE.orange, emissiveIntensity: 0.6 }));
  ring.rotation.x = -Math.PI / 2; ring.position.set(dx, 0.03, dz); board.add(ring); board.add(swirl);
  beads = new THREE.InstancedMesh(new THREE.SphereGeometry(1.05 * U, 12, 9), waterMat, s.water + 1);
  beads.instanceMatrix.setUsage(THREE.DynamicDrawUsage); board.add(beads);
  const n = s.n; st.camera.position.set(0, n * 1.7, n * 0.8); st.camera.lookAt(0, 0, 0.06 * n);
}

/** Where each drop is now: cur[id] is its square, or -1 once drained; and how many drops are round each one (0 to 8). */
function locate(into) {
  into.fill(-1); const G = g.s.grid, W = g.s.G;
  G.forEach((v, p) => { if (v > 0) into[v] = p; });
  if (show.crowd) for (let id = 1; id < into.length; id++) { const p = into[id]; if (p < 0) continue; let c = 0;
    let sx = 0, sz = 0;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) if (G[p + dz * W + dx] > 0) { c++; sx += dx; sz += dz; }
    show.crowd[id] = c; show.ox[id] = c ? sx / c : 0; show.oz[id] = c ? sz / c : 0; }
}
/** Puts every bead straight onto its square (a new game). */
function placeAll() {
  const n = g.s.water + 1; show.x = new Float32Array(n); show.y = new Float32Array(n); show.z = new Float32Array(n); show.crowd = new Uint8Array(n); show.ox = new Float32Array(n); show.oz = new Float32Array(n);
  locate(g.cur); for (let id = 1; id < n; id++) { const p = g.cur[id]; if (p < 0) continue; const [x, z] = sq(p, g.s.G); show.x[id] = x; show.z[id] = z; show.y[id] = beadY(show.crowd[id], p, g.s.G); }
}
/** A bead's height: on the floor, or, in a crowd (5 or more round it), every other bead (by its square) up on the layer above,
 *  in the dip between the beads below. A bead that moves changes square and so rolls up onto, or down off, its neighbours. */
const LOW = 0.8 * U, HIGH = 1.85 * U;
const upper = (crowd, p, G) => crowd >= 5 && ((p % G) + Math.floor(p / G)) % 2 === 1;
const beadY = (crowd, p = 0, G = 1) => (upper(crowd, p, G) ? HIGH : LOW);
const lean = [0, 0];      // the way the water was last pulled, for where the layer above settles

// ---------- a game ----------
const clock = new TickClock(P.TICKS_PER_SECOND, tick, draw);
const input = { drag: null, keys: { up: 0, down: 0, left: 0, right: 0, shift: 0 } };

function newGame({ round = null, seed = null, params = null } = {}) {
  clock.stop();
  g.round = round; g.params = params || { level: Number($('level').value) }; g.seed = seed || freshSeed();
  g.s = P.start(g.params, g.seed); g.moves = []; g.done = false; g.started = false; g.tilt = [0, 0]; g.enough = false;
  g.cur = new Array(g.s.water + 1).fill(-1); placeAll(); g.prev = g.cur.slice();
  if (params) $('level').value = String(params.level);
  $('play-h').textContent = round ? `Round ${round.id}` : `Free play · level ${g.params.level}`;
  $('go').textContent = '▶ Start'; $('end').disabled = true; $('result').replaceChildren();
  build(); hud(); draw(0);
}
function run() { if (g.done) newGame({ params: g.params }); if (clock.running) return; g.started = true; $('end').disabled = false; $('go').textContent = '⏸ Pause'; clock.start(); }
function pause() { clock.stop(); $('go').textContent = '▶ Go on'; draw(0); }
function note(text) { const n = $('note'); n.textContent = text; n.classList.add('show'); requestAnimationFrame(() => setTimeout(() => n.classList.remove('show'), 900)); }

/** The tilt wanted now, from the drag or the keys, in steps of 10, each -100 to 100. */
function wanted() {
  const q = (v) => Math.max(-100, Math.min(100, Math.round(v / 10) * 10));
  if (input.drag) return [q(input.drag.dx * 100 / 90), q(input.drag.dy * 100 / 90)];
  const k = input.keys, f = k.shift ? 100 : 50;   // the keys tilt gently (the water sticks); with Shift, steeply (drops break off)
  return [f * (k.right - k.left), f * (k.down - k.up)];
}

function tick() {
  const s = g.s, w = wanted();
  let tilt = null;
  if (w[0] !== g.tilt[0] || w[1] !== g.tilt[1]) { tilt = w; g.tilt = w; g.moves.push([s.tick + 1, w[0], w[1]]); }
  P.step(s, tilt);
  [g.prev, g.cur] = [g.cur, g.prev]; locate(g.cur);
  if (!g.enough && P.enough(s)) { g.enough = true; if (s.left) note('Nine tenths! Finish now for the time bonus'); }
  if (s.event === 'empty') note('All drained!');
  hud();
  if (s.over) finish();
}

let lastFrame = performance.now();
const m4 = new THREE.Matrix4(), hidden = new THREE.Matrix4().makeScale(0, 0, 0);
function draw(alpha) {
  if (!st.ok || !g.s) return;
  const s = g.s, G = s.G, now = performance.now(), dt = Math.min(0.05, (now - lastFrame) / 1000); lastFrame = now;
  // each bead eases toward where the rules put it (half way between its last two squares, so a drop stepping to and fro barely
  // stirs), and its height eases toward its crowd's: smooth, rolling, without bounce
  const a = clock.running && !s.over ? alpha : 1, kx = 1 - Math.exp(-dt * 16), ky = 1 - Math.exp(-dt * 12);
  const px = P.pull(s.tx), pz = P.pull(s.ty); if (px || pz) { lean[0] = px; lean[1] = pz; }
  for (let id = 1; id <= s.water; id++) {
    const p1 = g.cur[id], p0 = g.prev[id];
    if (p1 < 0) { beads.setMatrixAt(id, hidden); continue; }
    const [x1, z1] = sq(p1, G), [x0, z0] = p0 < 0 ? [x1, z1] : sq(p0, G);
    const up = upper(show.crowd[id], p1, G), off = up ? 0.45 * U : 0;
    const stick = 0.32 * U;   // drawn pulled toward its neighbours, so beads cling together
    const tx = x0 + (x1 - x0) * (0.5 + 0.5 * a) + lean[0] * off + show.ox[id] * stick, tz = z0 + (z1 - z0) * (0.5 + 0.5 * a) + lean[1] * off + show.oz[id] * stick;
    show.x[id] += (tx - show.x[id]) * kx; show.z[id] += (tz - show.z[id]) * kx; show.y[id] += ((up ? HIGH : LOW) - show.y[id]) * ky;
    // a bead moving past others rolls over them: a gentle rise across the step, only in a crowd
    const roll = p0 >= 0 && p0 !== p1 && show.crowd[id] >= 3 && clock.running ? 0.6 * U * Math.sin(Math.PI * a) : 0;
    // Brownian shimmer: every bead drifts a little round its place along its own slow path, so still water still moves
    const ph = id * 2.399, t = now / 1000;
    const bx = U * 0.16 * (Math.sin(t * 1.7 + ph) + 0.6 * Math.sin(t * 3.1 + ph * 1.9));
    const bz = U * 0.16 * (Math.sin(t * 1.9 + ph * 1.3) + 0.6 * Math.sin(t * 2.7 + ph * 0.7));
    const by = U * 0.07 * Math.sin(t * 2.3 + ph * 2.1);
    m4.makeTranslation(show.x[id] + bx, show.y[id] + roll + by, show.z[id] + bz);
    beads.setMatrixAt(id, m4);
  }
  beads.setMatrixAt(0, hidden); beads.instanceMatrix.needsUpdate = true;
  g.shown[0] += (g.tilt[0] - g.shown[0]) * Math.min(1, dt * 10); g.shown[1] += (g.tilt[1] - g.shown[1]) * Math.min(1, dt * 10);
  board.rotation.z = -g.shown[0] * 0.0009; board.rotation.x = g.shown[1] * 0.0009;
  if (swirl) swirl.rotation.y -= dt * (1 + 6 * (clock.running ? Math.min(1, s.moved / 20) : 0));
  fx.update(dt); st.resize(); st.render();
}

function hud() {
  const s = g.s;
  $('time').textContent = `Time left: ${Math.ceil((s.limit - s.tick) / P.TICKS_PER_SECOND)} s`;
  $('drained').textContent = `Drained: ${Math.floor((100 * s.drained) / s.water)}%`;
  $('drained').classList.toggle('good', P.enough(s));
}

async function finish() {
  if (g.done) return;
  clock.stop(); g.done = true; $('go').textContent = '▶ Play again'; $('end').disabled = true;
  const s = g.s;
  const record = { format: 'ccng-record-1', game: P.GAME, rules: RELEASE, round: g.round ? g.round.id : null, seed: g.seed, params: g.params, moves: g.moves, ticks: s.tick };
  const res = P.replay(record);
  const p = getPlayer();
  await enqueue({ ...record, player: p.id, nickname: p.nickname, recordId: newRecordId(), deviceScore: res.score, finishedOnDevice: new Date().toISOString() });
  const secs = (s.tick / P.TICKS_PER_SECOND).toFixed(1);
  const what = s.left === 0 ? `All ${s.water} drops drained in ${secs} seconds.` : `${s.drained} of ${s.water} drops drained (${Math.floor((100 * s.drained) / s.water)}%) in ${secs} seconds${P.enough(s) && s.tick < s.limit ? ', nine tenths or more: a bonus for the time left.' : '.'}`;
  $('result').replaceChildren(el('div', { class: 'card' }, el('p', {}, what),
    el('p', {}, 'Score on this device: ', el('span', { class: 'score' }, String(res.score))),
    el('p', { class: 'muted small' }, g.round ? 'Sending to the CCN Cloud, which replays the game and gives the score that counts…' : 'Free play is not ranked; the CCN Cloud still checks the score when it is online.')));
  draw(0);
  const r = await flush();
  if (r.unreachable && g.round) $('result').append(el('p', { class: 'small' }, `Kept on this device until the CCN Cloud can be reached. It counts only if it arrives before the round closes (${timeLeft(g.round.closes)} left).`));
  showMine(P.GAME, $('mine'), describe);
}

// ---------- controls: drag on the box (let go to level it), or the arrow keys ----------
const cv = $('scene');
const begin = () => { if (!g.done && !clock.running && g.s && !g.started) run(); };
cv.addEventListener('pointerdown', (e) => { input.drag = { x0: e.clientX, y0: e.clientY, dx: 0, dy: 0 }; try { cv.setPointerCapture(e.pointerId); } catch {} begin(); e.preventDefault(); });
cv.addEventListener('pointermove', (e) => { if (input.drag) { input.drag.dx = e.clientX - input.drag.x0; input.drag.dy = e.clientY - input.drag.y0; } });
const release = () => { input.drag = null; };
cv.addEventListener('pointerup', release); cv.addEventListener('pointercancel', release);
const KEYS = { ArrowUp: 'up', w: 'up', ArrowDown: 'down', s: 'down', ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right' };
addEventListener('keydown', (e) => {
  if (e.target.closest && e.target.closest('input, select, dialog, button, a')) return;
  input.keys.shift = e.shiftKey ? 1 : 0;
  if (e.key in KEYS || e.key.toLowerCase() in KEYS) { input.keys[KEYS[e.key] || KEYS[e.key.toLowerCase()]] = 1; begin(); e.preventDefault(); } else if (e.key === ' ') { clock.running ? pause() : run(); e.preventDefault(); }
});
addEventListener('keyup', (e) => { input.keys.shift = e.shiftKey ? 1 : 0; const k = KEYS[e.key] || KEYS[e.key.toLowerCase()]; if (k) input.keys[k] = 0; });
addEventListener('blur', () => { input.drag = null; for (const k in input.keys) input.keys[k] = 0; });
for (let l = 1; l <= 20; l++) $('level').append(el('option', { value: l }, `Level ${l} · ${P.sizeOf(l)} × ${P.sizeOf(l)} · ${100 - 2 * l} s`));
$('level').addEventListener('change', () => newGame());
$('go').addEventListener('click', () => (clock.running ? pause() : run()));
$('end').addEventListener('click', () => { if (g.started && !g.done) finish(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && clock.running) pause(); });
addEventListener('resize', () => draw(0));
footer(); offlineReady('../../');
newGame(); showMine(P.GAME, $('mine'), describe);
cloudStatus($('cloud'), () => { showRounds(P.GAME, $('rounds'), describe, (round) => { newGame({ round, seed: round.seed, params: round.params }); $('play').scrollIntoView({ behavior: 'smooth' }); }, 'Fluid Maze'); showMine(P.GAME, $('mine'), describe); });
