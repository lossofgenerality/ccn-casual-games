// CCN Casual Games · Tilt Maze · the page. The rules (tiltmaze-rules.js) run in ticks, 30 a second, on the kit's fixed clock; the
// 3D drawing only shows them. Each change of tilt (in steps of 10) is recorded with its tick; the finished game is kept as a record
// and sent to the CCN Cloud, which replays it tick by tick (docs/competitions.md).
// © Computational Classnotes · CC BY-NC-SA 4.0
import * as T from './tiltmaze-rules.js';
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
const describe = (p) => `level ${p.level}`;
const st = stage($('scene'), { aspect: 1, fov: 40, background: 0xf3e7d6 });
const g = { round: null, seed: 0, params: null, s: null, moves: [], done: false, started: false, prevX: 500, prevY: 500, tilt: [0, 0], shown: [0, 0] };

// ---------- the scene ----------
const board = new THREE.Group(); let marble = null, goalRing = null, fx = null;
const woodLight = new THREE.MeshStandardMaterial({ color: 0xe8c48f, roughness: 0.75 });
const woodDark = new THREE.MeshStandardMaterial({ color: 0x9a6a3c, roughness: 0.6 });
const frameMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.55 });
const holeMat = new THREE.MeshBasicMaterial({ color: 0x120a05 });
const rimMat = new THREE.MeshStandardMaterial({ color: 0x5a3a1c, roughness: 0.4, metalness: 0.2 });
if (st.ok) {
  st.scene.add(board);
  const sun = st.scene.children.find((o) => o.isDirectionalLight); if (sun) sun.position.set(-4, 12, 6);
  marble = new THREE.Mesh(new THREE.SphereGeometry(T.RADIUS / 1000, 32, 24), new THREE.MeshStandardMaterial({ color: 0xeef2f7, metalness: 0.45, roughness: 0.22 }));
  const shine = new THREE.Mesh(new THREE.SphereGeometry(T.RADIUS / 1000 * 0.35, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 }));
  shine.position.set(-0.06, 0.1, 0.06); marble.add(shine);
  fx = bursts(st.scene);
} else { $('scene').hidden = true; $('no3d').hidden = false; }

const box = (w, h, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); board.add(m); return m; };
function build() {
  if (!st.ok) return;
  board.clear(); fx.clear();
  const m = g.s.maze, n = m.n, o = -n / 2, H = 0.32, W = 0.08;
  box(n + 0.4, 0.3, n + 0.4, frameMat, 0, -0.2, 0);                      // the base and the floor
  box(n, 0.06, n, woodLight, 0, -0.02, 0);
  for (let r = 0; r < n; r++) for (let j = 0; j <= n; j++) if (T.vWall(m, r, j)) box(W, H, 1 + W, j === 0 || j === n ? frameMat : woodDark, o + j, H / 2, o + r + 0.5);
  for (let i = 0; i <= n; i++) for (let c = 0; c < n; c++) if (T.hWall(m, i, c)) box(1 + W, H, W, i === 0 || i === n ? frameMat : woodDark, o + c + 0.5, H / 2, o + i);
  for (const k of m.holes) {
    const x = o + (k % n) + 0.5, z = o + Math.floor(k / n) + 0.5;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.07, 32), rimMat); rim.position.set(x, 0.0, z); board.add(rim);
    const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.08, 32), holeMat); hole.position.set(x, 0.005, z); board.add(hole);
  }
  const gx = o + n - 0.5, gz = o + n - 0.5;
  goalRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.06, 12, 40), new THREE.MeshStandardMaterial({ color: PALETTE.orange, emissive: PALETTE.orange, emissiveIntensity: 0.9 }));
  goalRing.rotation.x = -Math.PI / 2; goalRing.position.set(gx, 0.05, gz); board.add(goalRing);
  const pole = box(0.04, 0.9, 0.04, frameMat, gx + 0.32, 0.45, gz - 0.32);
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.22), new THREE.MeshStandardMaterial({ color: PALETTE.orange, side: THREE.DoubleSide }));
  flag.position.set(gx + 0.15, 0.78, gz - 0.32); board.add(flag); pole.castShadow = false;
  const start = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.26, 32), new THREE.MeshBasicMaterial({ color: 0x0f9d8f }));
  start.rotation.x = -Math.PI / 2; start.position.set(o + 0.5, 0.012, o + 0.5); board.add(start);
  board.add(marble);
  st.camera.position.set(0, n * 1.5, n * 0.72); st.camera.lookAt(0, 0, 0.06 * n);
}

// ---------- a game ----------
const clock = new TickClock(T.TICKS_PER_SECOND, tick, draw);
const rolling = loop('roll');
const input = { drag: null, keys: { up: 0, down: 0, left: 0, right: 0 } };

function newGame({ round = null, seed = null, params = null } = {}) {
  clock.stop();
  g.round = round; g.params = params || { level: Number($('level').value) }; g.seed = seed || freshSeed();
  g.s = T.start(g.params, g.seed); g.moves = []; g.done = false; g.started = false; g.prevX = g.s.x; g.prevY = g.s.y; g.tilt = [0, 0];
  if (params) $('level').value = String(params.level);
  $('play-h').textContent = round ? `Round ${round.id}` : `Free play · level ${g.params.level}`;
  $('go').textContent = '▶ Start'; $('end').disabled = true; $('result').replaceChildren();
  build(); hud(); draw(0);
}
function run() { if (g.done) newGame({ params: g.params }); if (clock.running) return; g.started = true; $('end').disabled = false; $('go').textContent = '⏸ Pause'; clock.start(); }
function pause() { rolling.set(0); clock.stop(); $('go').textContent = '▶ Go on'; draw(0); }
function note(text) { const n = $('note'); n.textContent = text; n.classList.add('show'); requestAnimationFrame(() => setTimeout(() => n.classList.remove('show'), 500)); }

/** The tilt wanted now, from the drag or the keys, in steps of 10, each -100 to 100. */
function wanted() {
  const q = (v) => Math.max(-100, Math.min(100, Math.round(v / 10) * 10));
  if (input.drag) return [q(input.drag.dx * 100 / 90), q(input.drag.dy * 100 / 90)];
  const k = input.keys; return [100 * (k.right - k.left), 100 * (k.down - k.up)];
}

function tick() {
  const s = g.s, w = wanted();
  let tilt = null;
  if (w[0] !== g.tilt[0] || w[1] !== g.tilt[1]) { tilt = w; g.tilt = w; g.moves.push([s.tick + 1, w[0], w[1]]); }
  g.prevX = s.x; g.prevY = s.y;
  const v0 = [s.vx, s.vy];
  T.step(s, tilt);
  for (const k of [0, 1]) { const a = v0[k], b = k ? s.vy : s.vx; if (a * b < 0 && Math.abs(a) > 18) play('hit', Math.min(1, Math.abs(a) / T.MAX_SPEED)); }
  rolling.set(s.over ? 0 : Math.hypot(s.vx, s.vy) / T.MAX_SPEED);
  if (s.event === 'fall') { play('fall'); rolling.set(0); }
  if (s.event === 'goal') { play('win'); rolling.set(0); }
  if (st.ok && s.event === 'fall') { g.prevX = s.x; g.prevY = s.y; note('Into a hole: back to the start'); }
  if (st.ok && s.event === 'goal') { note('Goal!'); fx.burst(goalRing.getWorldPosition(new THREE.Vector3()), PALETTE.orange, 30, 3); }
  hud();
  if (s.over || s.tick >= T.MAX_TICKS) finish();
}

let lastFrame = performance.now();
function draw(alpha) {
  if (!st.ok || !g.s) return;
  const s = g.s, n = s.maze.n, now = performance.now(), dt = Math.min(0.05, (now - lastFrame) / 1000); lastFrame = now;
  const a = clock.running && !s.over ? alpha : 1;
  const x = g.prevX + (s.x - g.prevX) * a, y = g.prevY + (s.y - g.prevY) * a;
  marble.position.set(x / 1000 - n / 2, T.RADIUS / 1000, y / 1000 - n / 2);
  marble.rotation.z -= (s.vx / 1000) * 30 * dt / (T.RADIUS / 1000);
  marble.rotation.x += (s.vy / 1000) * 30 * dt / (T.RADIUS / 1000);
  g.shown[0] += (g.tilt[0] - g.shown[0]) * Math.min(1, dt * 10); g.shown[1] += (g.tilt[1] - g.shown[1]) * Math.min(1, dt * 10);
  board.rotation.z = -g.shown[0] * 0.0009; board.rotation.x = g.shown[1] * 0.0009;
  if (goalRing) goalRing.rotation.z += dt;
  fx.update(dt); st.resize(); st.render();
}

function hud() { $('time').textContent = `Time: ${(g.s.tick / T.TICKS_PER_SECOND).toFixed(1)} s`; $('falls').textContent = `Falls: ${g.s.falls}`; }

async function finish() {
  if (g.done) return;
  clock.stop(); rolling.set(0); g.done = true; $('go').textContent = '▶ Play again'; $('end').disabled = true;
  const s = g.s;
  const record = { format: 'ccng-record-1', game: T.GAME, rules: RELEASE, round: g.round ? g.round.id : null, seed: g.seed, params: g.params, moves: g.moves, ticks: s.tick };
  const res = T.replay(record);
  const p = getPlayer();
  await enqueue({ ...record, player: p.id, nickname: p.nickname, recordId: newRecordId(), deviceScore: res.score, finishedOnDevice: new Date().toISOString() });
  const what = s.cleared ? `The goal in ${(s.tick / T.TICKS_PER_SECOND).toFixed(1)} seconds, with ${s.falls} fall${s.falls === 1 ? '' : 's'}.` : `Ended after ${(s.tick / T.TICKS_PER_SECOND).toFixed(1)} seconds, without the goal.`;
  $('result').replaceChildren(el('div', { class: 'card' }, el('p', {}, what),
    el('p', {}, 'Score on this device: ', el('span', { class: 'score' }, String(res.score))),
    el('p', { class: 'muted small' }, g.round ? 'Sending to the CCN Cloud, which replays the game and gives the score that counts…' : 'Free play is not ranked; the CCN Cloud still checks the score when it is online.')));
  draw(0);
  const r = await flush();
  if (r.unreachable && g.round) $('result').append(el('p', { class: 'small' }, `Kept on this device until the CCN Cloud can be reached. It counts only if it arrives before the round closes (${timeLeft(g.round.closes)} left).`));
  showMine(T.GAME, $('mine'), describe);
}

// ---------- controls: drag on the board (let go to level it), or the arrow keys ----------
const cv = $('scene');
const begin = () => { if (!g.done && !clock.running && g.s && !g.started) run(); };
cv.addEventListener('pointerdown', (e) => { input.drag = { x0: e.clientX, y0: e.clientY, dx: 0, dy: 0 }; try { cv.setPointerCapture(e.pointerId); } catch {} begin(); e.preventDefault(); });
cv.addEventListener('pointermove', (e) => { if (input.drag) { input.drag.dx = e.clientX - input.drag.x0; input.drag.dy = e.clientY - input.drag.y0; } });
const release = () => { input.drag = null; };
cv.addEventListener('pointerup', release); cv.addEventListener('pointercancel', release);
const KEYS = { ArrowUp: 'up', w: 'up', ArrowDown: 'down', s: 'down', ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right' };
addEventListener('keydown', (e) => {
  if (e.target.closest && e.target.closest('input, select, dialog, button, a')) return;
  if (e.key in KEYS) { input.keys[KEYS[e.key]] = 1; begin(); e.preventDefault(); } else if (e.key === ' ') { clock.running ? pause() : run(); e.preventDefault(); }
});
addEventListener('keyup', (e) => { if (e.key in KEYS) input.keys[KEYS[e.key]] = 0; });
addEventListener('blur', () => { input.drag = null; for (const k in input.keys) input.keys[k] = 0; });
for (let l = 1; l <= 20; l++) $('level').append(el('option', { value: l }, `Level ${l} · ${T.sizeOf(l)} × ${T.sizeOf(l)}`));
$('level').addEventListener('change', () => newGame());
$('go').addEventListener('click', () => (clock.running ? pause() : run()));
$('end').addEventListener('click', () => { if (g.started && !g.done) finish(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && clock.running) pause(); });
addEventListener('resize', () => draw(0));
footer(); offlineReady('../../'); soundSwitch();
newGame(); showMine(T.GAME, $('mine'), describe);
cloudStatus($('cloud'), () => { showRounds(T.GAME, $('rounds'), describe, (round) => { newGame({ round, seed: round.seed, params: round.params }); $('play').scrollIntoView({ behavior: 'smooth' }); }, 'Tilt Maze'); showMine(T.GAME, $('mine'), describe); });
