// CCN Casual Games · Sky Flyer · the page. The rules (skyflyer-rules.js) run in ticks, 30 a second, on the kit's fixed clock; the
// 3D drawing only shows them (the islands, the sun and the plane's banking are drawing only). Each change of steer (in steps of 10)
// is recorded with its tick; the finished flight is kept as a record and sent to the CCN Cloud, which replays it tick by tick.
// © Computational Classnotes · CC BY-NC-SA 4.0
import * as F from './skyflyer-rules.js';
import { THREE, PALETTE, stage, TickClock, bursts } from '../../kit/k3d.js';
import { Rng } from '../../kit/rng.js';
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
const S = 1 / 1000, HAZE = 0xf6a86b;
const st = stage($('scene'), { aspect: 3 / 4, fov: 60, background: HAZE });
const g = { round: null, seed: 0, params: null, s: null, moves: [], done: false, started: false, prev: [0, 1500, 0], steer: [0, 0], bank: 0 };

// ---------- the scene: sky, sun, sea, islands, rings, plane ----------
const world = new THREE.Group(), ringsG = new THREE.Group(), isles = new THREE.Group(); let plane = null, fx = null, rings = [];
const goldMat = new THREE.MeshStandardMaterial({ color: 0xffc24b, emissive: 0xff9d00, emissiveIntensity: 0.55, roughness: 0.3, metalness: 0.4 });
const nextMat = new THREE.MeshStandardMaterial({ color: 0xfff1b8, emissive: 0xffc24b, emissiveIntensity: 1.1, roughness: 0.2 });
const doneMat = new THREE.MeshStandardMaterial({ color: 0x5eead4, emissive: 0x0f9d8f, emissiveIntensity: 0.6, transparent: true, opacity: 0.35 });
const missMat = new THREE.MeshStandardMaterial({ color: 0xff6b6b, emissive: 0xb91c1c, emissiveIntensity: 0.4, transparent: true, opacity: 0.35 });
if (st.ok) {
  const sky = document.createElement('canvas'); sky.width = 2; sky.height = 256;          // the sunset, as the scene's background
  const c = sky.getContext('2d'), grad = c.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#2b1b4f'); grad.addColorStop(0.45, '#a24a7a'); grad.addColorStop(0.75, '#f6a86b'); grad.addColorStop(1, '#ffd9a0');
  c.fillStyle = grad; c.fillRect(0, 0, 2, 256);
  st.scene.background = new THREE.CanvasTexture(sky);
  st.scene.fog = new THREE.Fog(HAZE, 25, 140);
  const sun = new THREE.Mesh(new THREE.CircleGeometry(9, 48), new THREE.MeshBasicMaterial({ color: 0xffe2a6, fog: false }));
  sun.name = 'sun'; st.scene.add(sun);
  const light = st.scene.children.find((o) => o.isDirectionalLight); if (light) { light.color.setHex(0xffd3a0); light.position.set(0, 4, -10); }
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: 0x3f82b5, roughness: 0.5, metalness: 0.2 }));
  sea.rotation.x = -Math.PI / 2; sea.name = 'sea'; st.scene.add(sea);
  st.scene.add(world); world.add(ringsG, isles);
  const pg = new THREE.BufferGeometry();                                                 // the paper plane: two wings folded along a keel
  pg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.55, -0.42, 0.04, 0.3, 0, -0.02, 0.3, 0, 0, -0.55, 0, -0.02, 0.3, 0.42, 0.04, 0.3, 0, 0, -0.55, 0, -0.02, 0.3, 0, -0.14, 0.3], 3));
  pg.computeVertexNormals();
  plane = new THREE.Mesh(pg, new THREE.MeshStandardMaterial({ color: 0xffffff, side: THREE.DoubleSide, roughness: 0.7, flatShading: true }));
  plane.scale.setScalar(0.9); world.add(plane);
  fx = bursts(st.scene);
} else { $('scene').hidden = true; $('no3d').hidden = false; }

function build() {
  if (!st.ok) return;
  ringsG.clear(); isles.clear(); fx.clear(); rings = [];
  const R = F.ringRadius(g.s.level) * S;
  for (const r of g.s.rings) {
    const m = new THREE.Mesh(new THREE.TorusGeometry(R, 0.06, 12, 48), goldMat);
    m.position.set(r.x * S, r.y * S, -r.z * S); ringsG.add(m); rings.push(m);
  }
  const rng = new Rng(((g.seed ^ 0x5bd1e995) >>> 0) || 1);                               // islands: scenery only, the same for a seed
  const sand = new THREE.MeshStandardMaterial({ color: 0xe9c98f, roughness: 0.9, flatShading: true }), green = new THREE.MeshStandardMaterial({ color: 0x3f8f5a, roughness: 0.8, flatShading: true });
  for (let i = 0; i < 40; i++) {
    const side = rng.below(2) ? 1 : -1, x = side * (5 + rng.below(25)), z = -rng.below(F.RINGS * F.GAP * S + 30), size = 0.8 + rng.below(30) / 10;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(size * 1.3, size * 1.6, 0.3, 7), sand); base.position.set(x, 0.1, z);
    const hill = new THREE.Mesh(new THREE.ConeGeometry(size, size * (1 + rng.below(10) / 10), 6), green); hill.position.set(x, 0.25 + size * 0.5, z);
    isles.add(base, hill);
  }
}

// ---------- a game ----------
const clock = new TickClock(F.TICKS_PER_SECOND, tick, draw);
const wind = loop('wind');
const input = { drag: null, keys: { up: 0, down: 0, left: 0, right: 0 } };

function newGame({ round = null, seed = null, params = null } = {}) {
  clock.stop();
  g.round = round; g.params = params || { level: Number($('level').value) }; g.seed = seed || freshSeed();
  g.s = F.start(g.params, g.seed); g.moves = []; g.done = false; g.started = false; g.prev = [g.s.x, g.s.y, g.s.z]; g.steer = [0, 0]; g.bank = 0;
  if (params) $('level').value = String(params.level);
  $('play-h').textContent = round ? `Round ${round.id}` : `Free play · level ${g.params.level}`;
  $('go').textContent = '▶ Start'; $('end').disabled = true; $('result').replaceChildren();
  build(); hud(); draw(0);
}
function run() { if (g.done) newGame({ params: g.params }); if (clock.running) return; g.started = true; $('end').disabled = false; $('go').textContent = '⏸ Pause'; clock.start(); }
function pause() { wind.set(0); clock.stop(); $('go').textContent = '▶ Go on'; draw(0); }
function note(text) { const n = $('note'); n.textContent = text; n.classList.add('show'); requestAnimationFrame(() => setTimeout(() => n.classList.remove('show'), 450)); }

/** The steer wanted now, from the drag or the keys, in steps of 10: right and up are positive. */
function wanted() {
  const q = (v) => Math.max(-100, Math.min(100, Math.round(v / 10) * 10));
  if (input.drag) return [q(input.drag.dx * 100 / 80), q(-input.drag.dy * 100 / 80)];
  const k = input.keys; return [100 * (k.right - k.left), 100 * (k.up - k.down)];
}

function tick() {
  const s = g.s, w = wanted();
  let steer = null;
  if (w[0] !== g.steer[0] || w[1] !== g.steer[1]) { steer = w; g.steer = w; g.moves.push([s.tick + 1, w[0], w[1]]); }
  g.prev = [s.x, s.y, s.z];
  wind.set(0.5 + 0.5 * Math.min(1, Math.hypot(s.vx, s.vy) / F.MAX_SIDE));
  const at = s.next;
  F.step(s, steer);
  if (st.ok && s.event) {
    const m = rings[at];
    if (s.event === 'miss') { m.material = missMat; note('Missed'); play('hit', 0.25); }
    else { play('chime', Math.min(9, s.streak - 1)); if (s.event === 'centre') play('pop', 0.9); }
    if (s.over) play(s.passed >= 25 ? 'win' : 'lose');
    else { m.material = doneMat.clone(); m.userData.pulse = 1; note(s.event === 'centre' ? (s.streak > 1 ? `Bullseye ×${s.streak}` : 'Bullseye') : s.streak > 1 ? `×${s.streak}` : 'Through'); }
    if (rings[s.next]) rings[s.next].material = nextMat;
  }
  hud();
  if (s.over || s.tick >= F.MAX_TICKS) finish();
}

let lastFrame = performance.now();
function draw(alpha) {
  if (!st.ok || !g.s) return;
  const s = g.s, now = performance.now(), dt = Math.min(0.05, (now - lastFrame) / 1000); lastFrame = now;
  const a = clock.running && !s.over ? alpha : 1;
  const x = (g.prev[0] + (s.x - g.prev[0]) * a) * S, y = (g.prev[1] + (s.y - g.prev[1]) * a) * S, z = -(g.prev[2] + (s.z - g.prev[2]) * a) * S;
  if (rings[s.next] && rings[s.next].material === goldMat && g.started) rings[s.next].material = nextMat;
  plane.position.set(x, y, z);
  g.bank += (-s.vx / F.MAX_SIDE * 0.7 - g.bank) * Math.min(1, dt * 6);
  plane.rotation.set(s.vy / F.MAX_SIDE * 0.35, 0, g.bank);
  st.camera.position.set(x * 0.85, y + 0.55, z + 2.4); st.camera.lookAt(x * 0.9, y + 0.1, z - 6);
  const sun = st.scene.getObjectByName('sun'); if (sun) sun.position.set(0, 7, z - 160);
  const sea = st.scene.getObjectByName('sea'); if (sea) sea.position.z = z - 100;
  rings.forEach((m, i) => {
    if (i >= s.next) m.rotation.z += dt * (i === s.next ? 1.2 : 0.3);
    else if (m.userData.pulse > 0) { m.userData.pulse = Math.max(0, m.userData.pulse - dt * 1.6); const k = 1 + (1 - m.userData.pulse) * 0.8; m.scale.set(k, k, k); m.material.opacity = 0.35 * m.userData.pulse; }
  });
  fx.update(dt); st.resize(); st.render();
}

function hud() { const s = g.s; $('score').textContent = `Score: ${F.score(s)}`; $('rings').textContent = `Rings: ${s.passed} / ${F.RINGS}`; $('streak').textContent = `Run: ${s.streak}`; }

async function finish() {
  if (g.done) return;
  clock.stop(); wind.set(0); g.done = true; $('go').textContent = '▶ Fly again'; $('end').disabled = true;
  const s = g.s;
  const record = { format: 'ccng-record-1', game: F.GAME, rules: RELEASE, round: g.round ? g.round.id : null, seed: g.seed, params: g.params, moves: g.moves, ticks: s.tick };
  const res = F.replay(record);
  const p = getPlayer();
  await enqueue({ ...record, player: p.id, nickname: p.nickname, recordId: newRecordId(), deviceScore: res.score, finishedOnDevice: new Date().toISOString() });
  const what = s.over ? `${s.passed} of ${F.RINGS} rings, ${s.centres} through the middle; longest run ${s.best}.` : `Flight ended at ring ${s.next} of ${F.RINGS}, with ${s.passed} flown through.`;
  $('result').replaceChildren(el('div', { class: 'card' }, el('p', {}, what),
    el('p', {}, 'Score on this device: ', el('span', { class: 'score' }, String(res.score))),
    el('p', { class: 'muted small' }, g.round ? 'Sending to the CCN Cloud, which replays the flight and gives the score that counts…' : 'Free play is not ranked; the CCN Cloud still checks the score when it is online.')));
  draw(0);
  const r = await flush();
  if (r.unreachable && g.round) $('result').append(el('p', { class: 'small' }, `Kept on this device until the CCN Cloud can be reached. It counts only if it arrives before the round closes (${timeLeft(g.round.closes)} left).`));
  showMine(F.GAME, $('mine'), describe);
}

// ---------- controls: drag on the sky (let go to fly level), or the arrow keys ----------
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
for (let l = 1; l <= 20; l++) $('level').append(el('option', { value: l }, `Level ${l}`));
$('level').addEventListener('change', () => newGame());
$('go').addEventListener('click', () => (clock.running ? pause() : run()));
$('end').addEventListener('click', () => { if (g.started && !g.done) finish(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && clock.running) pause(); });
addEventListener('resize', () => draw(0));
footer(); offlineReady('../../'); soundSwitch();
newGame(); showMine(F.GAME, $('mine'), describe);
cloudStatus($('cloud'), () => { showRounds(F.GAME, $('rounds'), describe, (round) => { newGame({ round, seed: round.seed, params: round.params }); $('play').scrollIntoView({ behavior: 'smooth' }); }, 'Sky Flyer'); showMine(F.GAME, $('mine'), describe); });
