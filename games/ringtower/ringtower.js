// CCN Casual Games · Ring Tower · the page. The rules (ringtower-rules.js) run in ticks, 30 a second, on the kit's fixed clock; the
// 3D drawing only shows them. Each shot is recorded by the tick it was fired at; the finished game is kept as a record and sent to the
// CCN Cloud, which replays it tick by tick (docs/competitions.md). The flying pieces are for show and decide nothing.
// © Computational Classnotes · CC BY-NC-SA 4.0
import * as R from './ringtower-rules.js';
import { THREE, PALETTE, stage, TickClock, holdInput, bursts, toRadians } from '../../kit/k3d.js';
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
const H = 0.3;                                   // the height of a ring
const st = stage($('scene'), { aspect: 3 / 4 });
const g = { round: null, seed: 0, params: null, s: null, moves: [], done: false, started: false, prevAngle: 0, pending: false, focus: 0, flash: 0 };

// ---------- the scene ----------
const world = new THREE.Group(), towerG = new THREE.Group(), guardG = new THREE.Group();
let ringMeshes = [], balls = [], fx = null;
const ringGeo = new THREE.CylinderGeometry(1, 1, H * 0.92, 40);
const mats = PALETTE.pieces.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55 }));
const darkMats = PALETTE.pieces.map((c) => new THREE.MeshStandardMaterial({ color: new THREE.Color(c).multiplyScalar(0.55), roughness: 0.4, metalness: 0.2 }));
const guardMat = new THREE.MeshStandardMaterial({ color: PALETTE.ink, roughness: 0.35, metalness: 0.3, side: THREE.DoubleSide });
const ballGeo = new THREE.SphereGeometry(0.16, 20, 14), ballMat = new THREE.MeshStandardMaterial({ color: PALETTE.ink, roughness: 0.3, metalness: 0.4 });
const cannon = new THREE.Group();
if (st.ok) {
  st.scene.add(world); world.add(towerG, guardG, cannon);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(30, 48), new THREE.MeshStandardMaterial({ color: PALETTE.soft, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.31; world.add(ground);
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.5, 0.3, 40), new THREE.MeshStandardMaterial({ color: PALETTE.ink, roughness: 0.7 }));
  plinth.position.y = -0.15; towerG.add(plinth);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 1.4, 24), new THREE.MeshStandardMaterial({ color: PALETTE.ink, roughness: 0.4, metalness: 0.5 }));
  barrel.rotation.x = Math.PI / 2; barrel.position.z = -0.2;
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.06, 10, 24), new THREE.MeshStandardMaterial({ color: PALETTE.orange }));
  band.position.z = -0.75;
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 16), new THREE.MeshStandardMaterial({ color: PALETTE.orange, roughness: 0.5 }));
  body.position.z = 0.4; cannon.add(barrel, band, body); cannon.position.z = 6.2;
  for (let i = 0; i < 2; i++) { const b = new THREE.Mesh(ballGeo, ballMat); b.visible = false; world.add(b); balls.push(b); }
  fx = bursts(st.scene);
} else { $('scene').hidden = true; $('no3d').hidden = false; }

function build() {
  if (!st.ok) return;
  ringMeshes.forEach((m) => towerG.remove(m)); guardG.clear(); fx.clear();
  ringMeshes = g.s.rings.map((r, i) => { const m = new THREE.Mesh(ringGeo, r.hp > 1 ? darkMats[r.colour] : mats[r.colour]); m.position.y = i * H + H / 2; towerG.add(m); return m; });
  for (const a of g.s.arcs) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(1.32, 1.32, H * 1.9, 48, 1, true, toRadians(a.offset), toRadians(a.width)), guardMat);
    guardG.add(m);
    const lip = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.42, 0.06, 48, 1, true, toRadians(a.offset), toRadians(a.width)), new THREE.MeshStandardMaterial({ color: PALETTE.orange, side: THREE.DoubleSide }));
    lip.position.y = H * 0.95; guardG.add(lip);
  }
  g.focus = topY();
}
const topY = () => Math.max(0, g.s.top) * H + H / 2;

// ---------- a game ----------
const clock = new TickClock(R.TICKS_PER_SECOND, tick, draw);
const hold = holdInput($('scene')), holdBtn = holdInput($('fire'), []);

function newGame({ round = null, seed = null, params = null } = {}) {
  clock.stop();
  g.round = round; g.params = params || { level: Number($('level').value) }; g.seed = seed || freshSeed();
  g.s = R.start(g.params, g.seed); g.moves = []; g.done = false; g.started = false; g.pending = false; g.prevAngle = g.s.angle; g.flash = 0;
  if (params) $('level').value = String(params.level);
  $('play-h').textContent = round ? `Round ${round.id}` : `Free play · level ${g.params.level}`;
  $('go').textContent = '▶ Start'; $('end').disabled = true; $('result').replaceChildren();
  hold.clear(); holdBtn.clear(); build(); hud(); draw(0);
}
function run() { if (g.done) newGame({ params: g.params }); if (clock.running) return; g.started = true; $('end').disabled = false; $('go').textContent = '⏸ Pause'; clock.start(); }
function pause() { clock.stop(); $('go').textContent = '▶ Go on'; draw(0); }

function tick() {
  const s = g.s, before = { removed: s.removed, top: s.top, hp: s.top >= 0 ? s.rings[s.top].hp : 0 };
  if (hold.taps() + holdBtn.taps() > 0) g.pending = true;
  const fire = R.canFire(s) && (g.pending || hold.held() || holdBtn.held());
  if (fire) { g.moves.push(s.tick + 1); g.pending = false; play('fire'); }
  g.prevAngle = s.angle;
  R.step(s, fire);
  if (st.ok) {
    if (s.top < before.top) play('break', Math.min(1, 0.4 + 0.2 * (before.top - s.top)));
    else if (s.top >= 0 && s.rings[s.top].hp < before.hp) play('hit', 0.8);
    if (s.cleared) play('win');
    for (let i = s.top + 1; i <= before.top; i++) { ringMeshes[i].visible = false; fx.burst(ringMeshes[i].position.clone().add(new THREE.Vector3(0, 0, 0.6)), PALETTE.pieces[s.rings[i].colour], 10); }
    if (s.top >= 0 && s.rings[s.top].hp === 1) ringMeshes[s.top].material = mats[s.rings[s.top].colour];
    if (s.hitGuard) { play('crash'); g.flash = 1; fx.burst(new THREE.Vector3(0, topY(), 1.4), PALETTE.bad, 14, 2); }
  }
  hud();
  if (s.over || s.tick >= R.MAX_TICKS) finish();
}

let lastFrame = performance.now();
function draw(alpha) {
  if (!st.ok || !g.s) return;
  const s = g.s, now = performance.now(), dt = Math.min(0.05, (now - lastFrame) / 1000); lastFrame = now;
  const a = clock.running && !s.over ? g.prevAngle + s.dir * s.speed * alpha : s.angle;
  const y = topY();
  g.focus += (y - g.focus) * Math.min(1, dt * 6);
  guardG.position.y = y; guardG.rotation.y = toRadians(a);
  guardMat.color.setHex(g.flash > 0 ? PALETTE.bad : PALETTE.ink); g.flash = Math.max(0, g.flash - dt);
  cannon.position.y = g.focus + 0.1;
  const t = s.tick + (clock.running ? alpha : 0);
  balls.forEach((b, i) => {
    const arr = s.flying[i];
    if (arr === undefined) { b.visible = false; return; }
    const p = Math.min(1, Math.max(0, (t - (arr - R.FLIGHT)) / R.FLIGHT));
    b.visible = true; b.position.set(0, g.focus + 0.1 + (y - g.focus - 0.1) * p + Math.sin(p * Math.PI) * 0.6, 5.5 - 4.5 * p);
  });
  st.camera.position.set(0.9, g.focus + 4.8, 12.5); st.camera.lookAt(0, g.focus - 1.7, 0.8);
  fx.update(dt); st.resize(); st.render();
}

function hud() {
  const s = g.s, left = s.rings.length - s.removed;
  $('score').textContent = `Score: ${R.score(s)}`; $('left').textContent = `Rings: ${left}`;
}

async function finish() {
  if (g.done) return;
  clock.stop(); g.done = true; $('go').textContent = '▶ Play again'; $('end').disabled = true;
  const s = g.s;
  const record = { format: 'ccng-record-1', game: R.GAME, rules: RELEASE, round: g.round ? g.round.id : null, seed: g.seed, params: g.params, moves: g.moves, ticks: s.tick };
  const res = R.replay(record);
  const p = getPlayer();
  await enqueue({ ...record, player: p.id, nickname: p.nickname, recordId: newRecordId(), deviceScore: res.score, finishedOnDevice: new Date().toISOString() });
  const what = s.cleared ? `The tower fell in ${(s.tick / R.TICKS_PER_SECOND).toFixed(1)} seconds, with ${g.moves.length} shots.`
    : s.hitGuard ? `A shot met the guard; ${s.removed} of ${s.rings.length} rings had fallen.` : `Ended with ${s.removed} of ${s.rings.length} rings fallen.`;
  $('result').replaceChildren(el('div', { class: 'card' }, el('p', {}, what),
    el('p', {}, 'Score on this device: ', el('span', { class: 'score' }, String(res.score))),
    el('p', { class: 'muted small' }, g.round ? 'Sending to the CCN Cloud, which replays the game and gives the score that counts…' : 'Free play is not ranked; the CCN Cloud still checks the score when it is online.')));
  draw(0);
  const r = await flush();
  if (r.unreachable && g.round) $('result').append(el('p', { class: 'small' }, `Kept on this device until the CCN Cloud can be reached. It counts only if it arrives before the round closes (${timeLeft(g.round.closes)} left).`));
  showMine(R.GAME, $('mine'), describe);
}

// ---------- controls ----------
const startOnPress = () => { if (!g.done && !clock.running && g.s && !g.started) run(); };
$('scene').addEventListener('pointerdown', startOnPress); $('fire').addEventListener('pointerdown', startOnPress);
addEventListener('keydown', (e) => { if (e.key === ' ' && !(e.target.closest && e.target.closest('input, select, dialog, button, a'))) startOnPress(); });
for (let l = 1; l <= 20; l++) $('level').append(el('option', { value: l }, `Level ${l}`));
$('level').addEventListener('change', () => newGame());
$('go').addEventListener('click', () => (clock.running ? pause() : run()));
$('end').addEventListener('click', () => { if (g.started && !g.done) finish(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && clock.running) pause(); });
addEventListener('resize', () => draw(0));
footer(); offlineReady('../../'); soundSwitch();
newGame(); showMine(R.GAME, $('mine'), describe);
cloudStatus($('cloud'), () => { showRounds(R.GAME, $('rounds'), describe, (round) => { newGame({ round, seed: round.seed, params: round.params }); $('play').scrollIntoView({ behavior: 'smooth' }); }, 'Ring Tower'); showMine(R.GAME, $('mine'), describe); });
