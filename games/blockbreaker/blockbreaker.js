// CCN Casual Games · Block Breaker 3D · the page. The rules (blockbreaker-rules.js) run in ticks, 30 a second, on the kit's fixed
// clock; the 3D drawing only shows them (the flying pieces are for show). Each change of the paddle's way is recorded with its tick;
// the finished game is kept as a record and sent to the CCN Cloud, which replays it tick by tick (docs/competitions.md).
// © Computational Classnotes · CC BY-NC-SA 4.0
import * as B from './blockbreaker-rules.js';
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
const S = 1 / 1000, ARENA = 0x0a1030, ROWS = [0xf472b6, 0xfb923c, 0xfacc15, 0x4ade80, 0x22d3ee, 0x818cf8, 0xc084fc, 0xf87171, 0x34d399, 0x60a5fa];
const st = stage($('scene'), { aspect: 3 / 4, fov: 50, background: ARENA });
const g = { round: null, seed: 0, params: null, s: null, moves: [], done: false, started: false, prev: [4000, 720, 4000], dir: 0 };
const wx = (x) => (x - B.W / 2) * S, wz = (y) => -y * S;

// ---------- the scene ----------
const arena = new THREE.Group(), wall = new THREE.Group(); let ball = null, paddle = null, fx = null, meshes = [];
const boxGeo = new THREE.BoxGeometry(1, 1, 1);
const rowMats = ROWS.map((c) => [1, 2, 3].map((hp) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.25 + 0.3 * hp, roughness: 0.35, metalness: hp > 1 ? 0.5 : 0.1 })));
if (st.ok) {
  st.scene.fog = new THREE.Fog(ARENA, 14, 30);
  st.scene.add(arena); arena.add(wall);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(B.W * S, B.H * S), new THREE.MeshStandardMaterial({ color: 0x111a44, roughness: 0.8 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, -B.H * S / 2); arena.add(floor);
  const grid = new THREE.GridHelper(10, 20, 0x2a3a80, 0x1a2660); grid.scale.set(0.8, 1, 1); grid.position.set(0, 0.005, -5); arena.add(grid);
  const rail = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
  for (const [w, d, x, z] of [[0.08, B.H * S, -B.W * S / 2, -B.H * S / 2], [0.08, B.H * S, B.W * S / 2, -B.H * S / 2], [B.W * S + 0.08, 0.08, 0, -B.H * S]]) {
    const m = new THREE.Mesh(boxGeo, rail); m.scale.set(w, 0.3, d); m.position.set(x, 0.15, z); arena.add(m);
  }
  ball = new THREE.Mesh(new THREE.SphereGeometry(B.RADIUS * S, 24, 16), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.8 }));
  ball.add(new THREE.PointLight(0xbfe9ff, 4, 4, 1.5)); arena.add(ball);
  paddle = new THREE.Mesh(boxGeo, new THREE.MeshStandardMaterial({ color: PALETTE.orange, emissive: PALETTE.orange, emissiveIntensity: 0.6, roughness: 0.3 }));
  arena.add(paddle);
  st.camera.position.set(0, 6.2, 3.4); st.camera.lookAt(0, 0, -5.2);
  fx = bursts(st.scene);
} else { $('scene').hidden = true; $('no3d').hidden = false; }

function build() {
  if (!st.ok) return;
  wall.clear(); fx.clear();
  meshes = g.s.bricks.map((b) => {
    const m = new THREE.Mesh(boxGeo, rowMats[b.row % ROWS.length][b.hp - 1]);
    m.scale.set((b.x1 - b.x0) * S - 0.06, 0.32 + 0.08 * b.hp, (b.y1 - b.y0) * S); m.position.set(wx((b.x0 + b.x1) / 2), m.scale.y / 2, wz((b.y0 + b.y1) / 2));
    wall.add(m); return m;
  });
  paddle.scale.set(B.paddleWidth(g.s.level) * S, 0.18, 0.2);
}

// ---------- a game ----------
const clock = new TickClock(B.TICKS_PER_SECOND, tick, draw);
const input = { target: null, keys: { left: 0, right: 0 }, btn: { left: 0, right: 0 } };

function newGame({ round = null, seed = null, params = null } = {}) {
  clock.stop();
  g.round = round; g.params = params || { level: Number($('level').value) }; g.seed = seed || freshSeed();
  g.s = B.start(g.params, g.seed); g.moves = []; g.done = false; g.started = false; g.prev = [g.s.x, g.s.y, g.s.px]; g.dir = 0;
  if (params) $('level').value = String(params.level);
  $('play-h').textContent = round ? `Round ${round.id}` : `Free play · level ${g.params.level}`;
  $('go').textContent = '▶ Start'; $('end').disabled = true; $('result').replaceChildren();
  build(); hud(); draw(0);
}
function run() { if (g.done) newGame({ params: g.params }); if (clock.running) return; g.started = true; $('end').disabled = false; $('go').textContent = '⏸ Pause'; clock.start(); }
function pause() { clock.stop(); $('go').textContent = '▶ Go on'; draw(0); }
function note(text) { const n = $('note'); n.textContent = text; n.classList.add('show'); requestAnimationFrame(() => setTimeout(() => n.classList.remove('show'), 500)); }

/** The paddle's way now: toward the touched place, or by the keys and buttons. */
function wanted() {
  const s = g.s;
  if (input.target !== null) return input.target > s.px + B.PADDLE_SPEED / 2 ? 1 : input.target < s.px - B.PADDLE_SPEED / 2 ? -1 : 0;
  return (input.keys.right || input.btn.right ? 1 : 0) - (input.keys.left || input.btn.left ? 1 : 0);
}

function tick() {
  const s = g.s, w = wanted();
  let dir = null;
  if (w !== g.dir) { dir = w; g.dir = w; g.moves.push([s.tick + 1, w]); }
  g.prev = [s.x, s.y, s.px];
  const hp = s.bricks.map((b) => b.hp), v0 = [s.vx, s.vy];
  B.step(s, dir);
  let broke = false, struck = false;
  if (st.ok) {
    s.bricks.forEach((b, i) => {
      if (b.hp === hp[i]) return;
      const m = meshes[i];
      if (b.hp === 0) broke = true; else struck = true;
      if (b.hp === 0) { m.visible = false; fx.burst(m.position.clone(), ROWS[b.row % ROWS.length], 12, 3); }
      else { m.material = rowMats[b.row % ROWS.length][b.hp - 1]; m.scale.y = 0.32 + 0.08 * b.hp; m.position.y = m.scale.y / 2; }
    });
    if (broke) play('break', 0.6); else if (struck) play('hit', 0.6);
    else if (s.event === 'paddle') play('bounce', 0.6);
    else if (s.event === 'serve') play('swish');
    else if (!s.serving && (v0[0] * s.vx < 0 || v0[1] * s.vy < 0)) play('tick', 0.5);
    if (s.event === 'lost' || (s.over && !s.cleared)) play(s.over ? 'lose' : 'fall');
    if (s.event === 'cleared') play('win');
    if (s.event === 'lost') note(s.lives === 1 ? 'Last ball' : `${s.lives} balls left`);
    if (s.event === 'cleared') note('Wall cleared!');
  }
  hud();
  if (s.over || s.tick >= B.MAX_TICKS) finish();
}

let lastFrame = performance.now();
function draw(alpha) {
  if (!st.ok || !g.s) return;
  const s = g.s, now = performance.now(), dt = Math.min(0.05, (now - lastFrame) / 1000); lastFrame = now;
  const a = clock.running && !s.over ? alpha : 1;
  const lerp = (p, q) => p + (q - p) * a;
  ball.position.set(wx(lerp(g.prev[0], s.x)), B.RADIUS * S + 0.05, wz(lerp(g.prev[1], s.y)));
  ball.visible = !s.over || s.cleared;
  paddle.position.set(wx(lerp(g.prev[2], s.px)), 0.09, wz(B.PADDLE_Y) + 0.1);
  fx.update(dt); st.resize(); st.render();
}

function hud() { const s = g.s; $('score').textContent = `Score: ${B.score(s)}`; $('bricks').textContent = `Bricks: ${s.left}`; $('lives').textContent = `Balls: ${s.lives}`; }

async function finish() {
  if (g.done) return;
  clock.stop(); g.done = true; $('go').textContent = '▶ Play again'; $('end').disabled = true;
  const s = g.s;
  const record = { format: 'ccng-record-1', game: B.GAME, rules: RELEASE, round: g.round ? g.round.id : null, seed: g.seed, params: g.params, moves: g.moves, ticks: s.tick };
  const res = B.replay(record);
  const p = getPlayer();
  await enqueue({ ...record, player: p.id, nickname: p.nickname, recordId: newRecordId(), deviceScore: res.score, finishedOnDevice: new Date().toISOString() });
  const what = s.cleared ? `The wall is cleared in ${(s.tick / B.TICKS_PER_SECOND).toFixed(1)} seconds, with ${s.lives} ball${s.lives === 1 ? '' : 's'} to spare.`
    : `${s.bricks.length - s.left} of ${s.bricks.length} bricks broken${s.over ? '; no balls left' : ''}.`;
  $('result').replaceChildren(el('div', { class: 'card' }, el('p', {}, what),
    el('p', {}, 'Score on this device: ', el('span', { class: 'score' }, String(res.score))),
    el('p', { class: 'muted small' }, g.round ? 'Sending to the CCN Cloud, which replays the game and gives the score that counts…' : 'Free play is not ranked; the CCN Cloud still checks the score when it is online.')));
  draw(0);
  const r = await flush();
  if (r.unreachable && g.round) $('result').append(el('p', { class: 'small' }, `Kept on this device until the CCN Cloud can be reached. It counts only if it arrives before the round closes (${timeLeft(g.round.closes)} left).`));
  showMine(B.GAME, $('mine'), describe);
}

// ---------- controls: touch or drag where the paddle should go; or the buttons, or the arrow keys ----------
const cv = $('scene');
const begin = () => { if (!g.done && !clock.running && g.s && !g.started) run(); };
const toField = (e) => { const r = cv.getBoundingClientRect(); return Math.round(((e.clientX - r.left) / r.width) * B.W); };
cv.addEventListener('pointerdown', (e) => { input.target = toField(e); try { cv.setPointerCapture(e.pointerId); } catch {} begin(); e.preventDefault(); });
cv.addEventListener('pointermove', (e) => { if (input.target !== null) input.target = toField(e); });
const release = () => { input.target = null; };
cv.addEventListener('pointerup', release); cv.addEventListener('pointercancel', release);
for (const [id, side] of [['left-btn', 'left'], ['right-btn', 'right']]) {
  const b = $(id);
  b.addEventListener('pointerdown', (e) => { input.btn[side] = 1; try { b.setPointerCapture(e.pointerId); } catch {} begin(); e.preventDefault(); });
  const up = () => { input.btn[side] = 0; };
  b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
}
const KEYS = { ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right' };
addEventListener('keydown', (e) => {
  if (e.target.closest && e.target.closest('input, select, dialog, button, a')) return;
  if (e.key in KEYS) { input.keys[KEYS[e.key]] = 1; begin(); e.preventDefault(); } else if (e.key === ' ') { clock.running ? pause() : run(); e.preventDefault(); }
});
addEventListener('keyup', (e) => { if (e.key in KEYS) input.keys[KEYS[e.key]] = 0; });
addEventListener('blur', () => { input.target = null; input.keys.left = input.keys.right = 0; input.btn.left = input.btn.right = 0; });
for (let l = 1; l <= 20; l++) $('level').append(el('option', { value: l }, `Level ${l}`));
$('level').addEventListener('change', () => newGame());
$('go').addEventListener('click', () => (clock.running ? pause() : run()));
$('end').addEventListener('click', () => { if (g.started && !g.done) finish(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && clock.running) pause(); });
addEventListener('resize', () => draw(0));
footer(); offlineReady('../../'); soundSwitch();
newGame(); showMine(B.GAME, $('mine'), describe);
cloudStatus($('cloud'), () => { showRounds(B.GAME, $('rounds'), describe, (round) => { newGame({ round, seed: round.seed, params: round.params }); $('play').scrollIntoView({ behavior: 'smooth' }); }, 'Block Breaker 3D'); showMine(B.GAME, $('mine'), describe); });
