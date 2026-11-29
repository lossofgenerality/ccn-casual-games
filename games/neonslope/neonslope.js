// CCN Casual Games · Neon Slope · the page. The rules (neonslope-rules.js) run in ticks, 30 a second, on the kit's fixed clock; the
// 3D drawing only shows them (the track's twist and sway are drawing only). Each change of steer is recorded with its tick; the
// finished run is kept as a record and sent to the CCN Cloud, which replays it tick by tick (docs/competitions.md).
// © Computational Classnotes · CC BY-NC-SA 4.0
import * as N from './neonslope-rules.js';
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
const describe = () => 'the slope';
const S = 1 / 500, AHEAD = 14, BEHIND = 2;                 // world size of a unit; rows drawn ahead and behind
const NIGHT = 0x05060f, GLOW = [0x22d3ee, 0xf472b6, 0xa78bfa, 0x34d399];
const st = stage($('scene'), { aspect: 3 / 4, fov: 62, background: NIGHT });
const g = { round: null, seed: 0, params: {}, s: null, moves: [], done: false, started: false, prevX: 0, prevZ: 0, steer: 0, flash: 0 };

// ---------- the scene ----------
const world = new THREE.Group(), rowsG = new THREE.Group(); let ball = null, ballLight = null, fx = null, drawn = new Map();
const boxGeo = new THREE.BoxGeometry(1, 1, 1);
const blockMats = GLOW.map((c) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.9, roughness: 0.3 }));
const tileMat = new THREE.MeshStandardMaterial({ color: 0x0b1024, emissive: 0x0b1024, roughness: 0.6, metalness: 0.4 });
const edgeMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
const lineMat = new THREE.MeshBasicMaterial({ color: 0x1e3a8a });
if (st.ok) {
  st.scene.fog = new THREE.Fog(NIGHT, 24, 95);
  st.scene.children.filter((o) => o.isLight).forEach((l) => { l.intensity *= 0.35; });
  st.scene.add(world); world.add(rowsG);
  ball = new THREE.Mesh(new THREE.SphereGeometry(N.RADIUS * S, 32, 20), new THREE.MeshStandardMaterial({ color: PALETTE.orange, emissive: PALETTE.orange, emissiveIntensity: 0.8, roughness: 0.2 }));
  ballLight = new THREE.PointLight(PALETTE.orange, 6, 8, 1.6); ball.add(ballLight); world.add(ball);
  const halo = new THREE.Mesh(new THREE.SphereGeometry(N.RADIUS * S * 1.7, 24, 16), new THREE.MeshBasicMaterial({ color: PALETTE.orange, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false }));
  ball.add(halo);
  const pts = new Float32Array(3 * 1500);                         // the stars
  for (let i = 0; i < 1500; i++) { const r = 60 + Math.random() * 60, a = Math.random() * Math.PI * 2, b = (Math.random() - 0.3) * Math.PI * 0.8; pts.set([r * Math.cos(b) * Math.sin(a), r * Math.sin(b) + 10, r * Math.cos(b) * Math.cos(a)], 3 * i); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pts, 3));
  const stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 0.25, sizeAttenuation: true, fog: false }));
  stars.name = 'stars'; st.scene.add(stars);
  fx = bursts(st.scene);
} else { $('scene').hidden = true; $('no3d').hidden = false; }

/** One row's piece of track: the floor tile up to the next row, the glowing edges, and the row's blocks. */
function rowMesh(i) {
  const grp = new THREE.Group(), z0 = -i * N.ROW * S, len = N.ROW * S, w = 2 * N.HALF * S;
  const tile = new THREE.Mesh(boxGeo, tileMat); tile.scale.set(w, 0.08, len); tile.position.set(0, -0.04, z0 - len / 2); grp.add(tile);
  for (const sx of [-1, 1]) { const e = new THREE.Mesh(boxGeo, edgeMat); e.scale.set(0.05, 0.05, len); e.position.set(sx * w / 2, 0.02, z0 - len / 2); grp.add(e); }
  const l = new THREE.Mesh(boxGeo, lineMat); l.scale.set(w, 0.01, 0.03); l.position.set(0, 0.005, z0); grp.add(l);
  N.row(g.s, i).forEach(([a, b], k) => {
    const m = new THREE.Mesh(boxGeo, blockMats[(i + k) % GLOW.length]);
    m.scale.set((b - a) * S, 0.75, 0.5); m.position.set(((a + b) / 2) * S, 0.375, z0); grp.add(m);
  });
  return grp;
}
function syncRows() {
  const at = Math.floor(g.s.z / N.ROW);
  for (let i = Math.max(0, at - BEHIND); i <= at + AHEAD; i++) if (!drawn.has(i)) { const m = rowMesh(i); drawn.set(i, m); rowsG.add(m); }
  for (const [i, m] of drawn) if (i < at - BEHIND) { rowsG.remove(m); drawn.delete(i); }
}
function build() { if (!st.ok) return; rowsG.clear(); drawn = new Map(); fx.clear(); syncRows(); }

// ---------- a game ----------
const clock = new TickClock(N.TICKS_PER_SECOND, tick, draw);
const held = { left: 0, right: 0 };

function newGame({ round = null, seed = null } = {}) {
  clock.stop();
  g.round = round; g.params = {}; g.seed = seed || freshSeed();
  g.s = N.start(g.params, g.seed); g.moves = []; g.done = false; g.started = false; g.prevX = 0; g.prevZ = 0; g.steer = 0; g.flash = 0;
  $('play-h').textContent = round ? `Round ${round.id}` : 'Free play';
  $('go').textContent = '▶ Start'; $('end').disabled = true; $('result').replaceChildren();
  build(); hud(); draw(0);
}
function run() { if (g.done) newGame(); if (clock.running) return; g.started = true; $('end').disabled = false; $('go').textContent = '⏸ Pause'; clock.start(); }
function pause() { clock.stop(); $('go').textContent = '▶ Go on'; draw(0); }
function note(text) { const n = $('note'); n.textContent = text; n.classList.add('show'); requestAnimationFrame(() => setTimeout(() => n.classList.remove('show'), 500)); }

function tick() {
  const s = g.s, want = (held.right > 0 ? 1 : 0) - (held.left > 0 ? 1 : 0);
  let steer = null;
  if (want !== g.steer) { steer = want; g.steer = want; g.moves.push([s.tick + 1, want]); }
  g.prevX = s.x; g.prevZ = s.z;
  const before = Math.floor(s.z / N.ROW);
  N.step(s, steer);
  if (st.ok) {
    if (Math.floor(s.z / N.ROW) !== before) { syncRows(); if (!s.over && N.row(s, Math.floor(s.z / N.ROW)).length) play('whoosh', Math.min(1, N.speedAt(s.tick) / 600)); }
    if (s.over) { play('crash'); g.flash = 1; fx.burst(new THREE.Vector3(s.x * S, 0.2, -s.z * S), PALETTE.orange, 24, 4); ball.visible = false; note('Crash!'); }
    else if (Math.floor(s.z / N.ROW) % 25 === 0 && Math.floor(s.z / N.ROW) !== before && (play('chime', Math.min(9, Math.floor(s.z / N.ROW) / 25 - 1)), true)) note(`${Math.floor(s.z / N.ROW)} rows`);
  }
  hud();
  if (s.over || s.tick >= N.MAX_TICKS) finish();
}

let lastFrame = performance.now();
function draw(alpha) {
  if (!st.ok || !g.s) return;
  const s = g.s, now = performance.now(), dt = Math.min(0.05, (now - lastFrame) / 1000); lastFrame = now;
  const a = clock.running && !s.over ? alpha : 1;
  const x = (g.prevX + (s.x - g.prevX) * a) * S, z = -(g.prevZ + (s.z - g.prevZ) * a) * S;
  ball.position.set(x, N.RADIUS * S, z);
  ball.rotation.x -= (N.speedAt(s.tick) * S * 30 * dt) / (N.RADIUS * S);
  // the twist and sway of the track: drawing only, slow waves along the distance
  const d = s.z / 40000;
  world.rotation.z = 0.18 * Math.sin(d * 2.1);
  st.camera.position.set(x * 0.6, 2.0 + 0.15 * Math.sin(d * 1.3), z + 4.6);
  st.camera.lookAt(x * 0.4, 0, z - 10);
  st.camera.rotation.z += 0.12 * Math.sin(d * 2.1);
  const stars = st.scene.getObjectByName('stars'); if (stars) stars.position.set(0, 0, z);
  g.flash = Math.max(0, g.flash - dt * 1.5);
  st.scene.background.setHex(g.flash > 0 ? 0x2a0710 : NIGHT);
  fx.update(dt); st.resize(); st.render();
}

function hud() {
  $('score').textContent = `Distance: ${N.score(g.s)}`;
  $('speed').textContent = `Speed: ${(N.speedAt(Math.max(1, g.s.tick)) / 200).toFixed(1)}×`;
}

async function finish() {
  if (g.done) return;
  clock.stop(); g.done = true; $('go').textContent = '▶ Play again'; $('end').disabled = true;
  const s = g.s;
  const record = { format: 'ccng-record-1', game: N.GAME, rules: RELEASE, round: g.round ? g.round.id : null, seed: g.seed, params: g.params, moves: g.moves, ticks: s.tick };
  const res = N.replay(record);
  const p = getPlayer();
  await enqueue({ ...record, player: p.id, nickname: p.nickname, recordId: newRecordId(), deviceScore: res.score, finishedOnDevice: new Date().toISOString() });
  const what = `${s.over ? 'The ball hit a block' : 'Run ended'} after ${Math.floor(s.z / N.ROW)} rows, in ${(s.tick / N.TICKS_PER_SECOND).toFixed(1)} seconds.`;
  $('result').replaceChildren(el('div', { class: 'card' }, el('p', {}, what),
    el('p', {}, 'Distance on this device: ', el('span', { class: 'score' }, String(res.score))),
    el('p', { class: 'muted small' }, g.round ? 'Sending to the CCN Cloud, which replays the run and gives the score that counts…' : 'Free play is not ranked; the CCN Cloud still checks the score when it is online.')));
  draw(0);
  const r = await flush();
  if (r.unreachable && g.round) $('result').append(el('p', { class: 'small' }, `Kept on this device until the CCN Cloud can be reached. It counts only if it arrives before the round closes (${timeLeft(g.round.closes)} left).`));
  showMine(N.GAME, $('mine'), describe);
}

// ---------- controls: hold the left or right half of the track, the buttons, or the arrow keys ----------
const cv = $('scene');
const begin = () => { if (!g.done && !clock.running && g.s && !g.started) run(); };
const touches = new Map();
const recount = () => { held.left = [...touches.values()].filter((v) => v === 'left').length + (keys.left ? 1 : 0) + btn.left; held.right = [...touches.values()].filter((v) => v === 'right').length + (keys.right ? 1 : 0) + btn.right; };
const keys = { left: false, right: false }, btn = { left: 0, right: 0 };
cv.addEventListener('pointerdown', (e) => { const r = cv.getBoundingClientRect(); touches.set(e.pointerId, e.clientX - r.left < r.width / 2 ? 'left' : 'right'); try { cv.setPointerCapture(e.pointerId); } catch {} recount(); begin(); e.preventDefault(); });
const lift = (e) => { touches.delete(e.pointerId); recount(); };
cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift);
for (const [id, side] of [['left-btn', 'left'], ['right-btn', 'right']]) {
  const b = $(id);
  b.addEventListener('pointerdown', (e) => { btn[side]++; try { b.setPointerCapture(e.pointerId); } catch {} recount(); begin(); e.preventDefault(); });
  const up = () => { btn[side] = Math.max(0, btn[side] - 1); recount(); };
  b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
}
const KEYS = { ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right' };
addEventListener('keydown', (e) => {
  if (e.target.closest && e.target.closest('input, select, dialog, button, a')) return;
  if (e.key in KEYS) { keys[KEYS[e.key]] = true; recount(); begin(); e.preventDefault(); } else if (e.key === ' ') { clock.running ? pause() : run(); e.preventDefault(); }
});
addEventListener('keyup', (e) => { if (e.key in KEYS) { keys[KEYS[e.key]] = false; recount(); } });
addEventListener('blur', () => { touches.clear(); keys.left = keys.right = false; btn.left = btn.right = 0; recount(); });
$('go').addEventListener('click', () => (clock.running ? pause() : run()));
$('end').addEventListener('click', () => { if (g.started && !g.done) finish(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && clock.running) pause(); });
addEventListener('resize', () => draw(0));
footer(); offlineReady('../../'); soundSwitch();
newGame(); showMine(N.GAME, $('mine'), describe);
cloudStatus($('cloud'), () => { showRounds(N.GAME, $('rounds'), describe, (round) => { newGame({ round, seed: round.seed }); $('play').scrollIntoView({ behavior: 'smooth' }); }, 'Neon Slope'); showMine(N.GAME, $('mine'), describe); });
