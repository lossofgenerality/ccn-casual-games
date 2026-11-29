// CCN Casual Games · Spiral Drop · the page. The rules (spiraldrop-rules.js) run in ticks, 30 a second, on the kit's fixed clock; the
// 3D drawing only shows them. Each turn of the tower is recorded with its tick; the finished game is kept as a record and sent to the
// CCN Cloud, which replays it tick by tick (docs/competitions.md). The flying pieces are for show and decide nothing.
// © Computational Classnotes · CC BY-NC-SA 4.0
import * as P from './spiraldrop-rules.js';
import { THREE, PALETTE, stage, TickClock, bursts, toRadians } from '../../kit/k3d.js';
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
const S = 1.8 / P.GAP, RED = 0xe11d48, KEY_TURN = 700;
const SAFE = PALETTE.pieces.slice(0, 5);                  // the platform colours: every piece colour but the rose, too near the red   // world height of a unit; the turn a tick while a key or button is held
const st = stage($('scene'), { aspect: 3 / 4, fov: 42 });
const g = { round: null, seed: 0, params: null, s: null, moves: [], done: false, started: false, prevTurn: 0, prevY: 0, focus: 0, drag: 0, squash: 0 };

// ---------- the scene ----------
const towerG = new THREE.Group(); let plates = [], fx = null, ball = null;
const redMat = new THREE.MeshStandardMaterial({ color: RED, roughness: 0.45 });
if (st.ok) {
  st.scene.add(towerG);
  ball = new THREE.Mesh(new THREE.SphereGeometry(0.22, 24, 16), new THREE.MeshStandardMaterial({ color: PALETTE.orange, roughness: 0.35 }));
  st.scene.add(ball); fx = bursts(st.scene);
} else { $('scene').hidden = true; $('no3d').hidden = false; }

function build() {
  if (!st.ok) return;
  towerG.clear(); fx.clear();
  const n = g.s.platforms.length, h = (n + 2) * P.GAP * S;
  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, h, 32), new THREE.MeshStandardMaterial({ color: PALETTE.soft, roughness: 0.8 }));
  column.position.y = -h / 2 + 1; towerG.add(column);
  plates = g.s.platforms.map((p, i) => {
    const grp = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ color: SAFE[i % 5], roughness: 0.6 });
    for (let k = 0; k < P.SECTORS;) {                                // runs of the same kind of part, one mesh each
      const x = p.parts[k]; let e = k; while (e < P.SECTORS && p.parts[e] === x) e++;
      if (x !== 1) grp.add(new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, 0.24, 6 * (e - k), 1, false, toRadians(p.offset + k * P.SECTOR), toRadians((e - k) * P.SECTOR)), x === 2 ? redMat : mat));
      k = e;
    }
    grp.position.y = -(i + 1) * P.GAP * S; towerG.add(grp); return grp;
  });
  const goal = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, 0.3, 48), new THREE.MeshStandardMaterial({ color: PALETTE.ink, roughness: 0.5 }));
  goal.position.y = -(n + 1) * P.GAP * S; towerG.add(goal);
  g.focus = 0;
}

// ---------- a game ----------
const clock = new TickClock(P.TICKS_PER_SECOND, tick, draw);
const held = { left: 0, right: 0 };

function newGame({ round = null, seed = null, params = null } = {}) {
  clock.stop();
  g.round = round; g.params = params || { level: Number($('level').value) }; g.seed = seed || freshSeed();
  g.s = P.start(g.params, g.seed); g.moves = []; g.done = false; g.started = false; g.prevTurn = 0; g.prevY = 0; g.drag = 0;
  if (params) $('level').value = String(params.level);
  $('play-h').textContent = round ? `Round ${round.id}` : `Free play · level ${g.params.level}`;
  $('go').textContent = '▶ Start'; $('end').disabled = true; $('result').replaceChildren();
  build(); hud(); draw(0);
}
function run() { if (g.done) newGame({ params: g.params }); if (clock.running) return; g.started = true; $('end').disabled = false; $('go').textContent = '⏸ Pause'; clock.start(); }
function pause() { clock.stop(); $('go').textContent = '▶ Go on'; draw(0); }
function note(text) { const n = $('note'); n.textContent = text; n.classList.add('show'); requestAnimationFrame(() => setTimeout(() => n.classList.remove('show'), 350)); }

function tick() {
  const s = g.s;
  let want = Math.trunc(g.drag) + (held.right > 0 ? KEY_TURN : 0) - (held.left > 0 ? KEY_TURN : 0);
  want = Math.max(-P.MAX_TURN, Math.min(P.MAX_TURN, want));
  g.drag -= Math.trunc(g.drag);                    // the fraction left waits for the next tick; beyond MAX_TURN is dropped
  if (want) g.moves.push([s.tick + 1, want]);
  g.prevTurn = s.turn; g.prevY = s.y;
  const before = s.passed;
  P.step(s, want);
  if (st.ok) {
    if (s.passed > before) { const p = plates[before]; fx.burst(new THREE.Vector3(0, p.position.y, 1.2), s.event === 'smash' ? PALETTE.ink : SAFE[before % 5], s.event === 'smash' ? 18 : 8, 3); p.visible = false; }
    if (s.event === 'bounce' || s.event === 'smash') g.squash = 1;
    if (s.event === 'bounce') play('bounce', 0.5);
    if (s.event === 'through') { play('whoosh', Math.min(1, 0.3 + 0.2 * s.streak)); if (s.streak >= 2) play('chime', Math.min(9, s.streak - 2)); }
    if (s.event === 'smash') { play('break', 1); play('hit', 1); }
    if (s.event === 'red') play('crash');
    if (s.event === 'cleared') play('win');
    if (s.event === 'smash') note('Smash');
    else if (s.event === 'through' && s.streak >= 2) note(`×${s.streak}`);
    if (s.event === 'red') { note('Red!'); fx.burst(ball.position.clone(), RED, 14, 2); }
    if (s.event === 'cleared') { note('Cleared'); fx.burst(ball.position.clone(), PALETTE.orange, 24, 3); }
  }
  hud();
  if (s.over || s.tick >= P.MAX_TICKS) finish();
}

let lastFrame = performance.now();
function draw(alpha) {
  if (!st.ok || !g.s) return;
  const s = g.s, now = performance.now(), dt = Math.min(0.05, (now - lastFrame) / 1000); lastFrame = now;
  const a = clock.running ? alpha : 1;
  let dTurn = s.turn - g.prevTurn; if (dTurn > P.FULL / 2) dTurn -= P.FULL; if (dTurn < -P.FULL / 2) dTurn += P.FULL;
  towerG.rotation.y = toRadians(g.prevTurn + dTurn * a);
  const y = -(g.prevY + (s.y - g.prevY) * a) * S;
  g.squash = Math.max(0, g.squash - dt * 6);
  ball.position.set(0, y + 0.12 + 0.22 * (1 - 0.35 * g.squash), 1.25); ball.scale.set(1 + 0.3 * g.squash, 1 - 0.35 * g.squash, 1 + 0.3 * g.squash);
  const target = -s.passed * P.GAP * S;
  g.focus += (target - g.focus) * Math.min(1, dt * 3);
  st.camera.position.set(0, g.focus + 4.6, 5.6); st.camera.lookAt(0, g.focus - 2.0, 0);
  fx.update(dt); st.resize(); st.render();
}

function hud() { $('score').textContent = `Score: ${P.score(g.s)}`; $('left').textContent = `Platforms: ${g.s.platforms.length - g.s.passed}`; }

async function finish() {
  if (g.done) return;
  clock.stop(); g.done = true; $('go').textContent = '▶ Play again'; $('end').disabled = true;
  const s = g.s;
  const record = { format: 'ccng-record-1', game: P.GAME, rules: RELEASE, round: g.round ? g.round.id : null, seed: g.seed, params: g.params, moves: g.moves, ticks: s.tick };
  const res = P.replay(record);
  const p = getPlayer();
  await enqueue({ ...record, player: p.id, nickname: p.nickname, recordId: newRecordId(), deviceScore: res.score, finishedOnDevice: new Date().toISOString() });
  const what = s.cleared ? `Level ${s.level} cleared in ${(s.tick / P.TICKS_PER_SECOND).toFixed(1)} seconds, with ${s.smashed} smash${s.smashed === 1 ? '' : 'es'}.`
    : s.hitRed ? `The ball landed on red, ${s.passed} of ${s.platforms.length} platforms down.` : `Ended ${s.passed} of ${s.platforms.length} platforms down.`;
  $('result').replaceChildren(el('div', { class: 'card' }, el('p', {}, what),
    el('p', {}, 'Score on this device: ', el('span', { class: 'score' }, String(res.score))),
    el('p', { class: 'muted small' }, g.round ? 'Sending to the CCN Cloud, which replays the game and gives the score that counts…' : 'Free play is not ranked; the CCN Cloud still checks the score when it is online.')));
  draw(0);
  const r = await flush();
  if (r.unreachable && g.round) $('result').append(el('p', { class: 'small' }, `Kept on this device until the CCN Cloud can be reached. It counts only if it arrives before the round closes (${timeLeft(g.round.closes)} left).`));
  showMine(P.GAME, $('mine'), describe);
}

// ---------- controls: dragging across the whole width of the tower turns it half round ----------
const cv = $('scene'); let lastX = null;
const begin = () => { if (!g.done && !clock.running && g.s && !g.started) run(); };
cv.addEventListener('pointerdown', (e) => { lastX = e.clientX; try { cv.setPointerCapture(e.pointerId); } catch {} begin(); e.preventDefault(); });
cv.addEventListener('pointermove', (e) => { if (lastX === null || !clock.running) return; g.drag += ((e.clientX - lastX) / Math.max(200, cv.clientWidth)) * (P.FULL / 2); lastX = e.clientX; });
const stopDrag = () => { lastX = null; };
cv.addEventListener('pointerup', stopDrag); cv.addEventListener('pointercancel', stopDrag);
for (const [id, side] of [['left-btn', 'left'], ['right-btn', 'right']]) {
  const b = $(id);
  b.addEventListener('pointerdown', (e) => { held[side]++; try { b.setPointerCapture(e.pointerId); } catch {} begin(); e.preventDefault(); });
  const up = () => { held[side] = Math.max(0, held[side] - 1); };
  b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
}
const KEYS = { ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right' };
addEventListener('keydown', (e) => {
  if (e.target.closest && e.target.closest('input, select, dialog, button, a')) return;
  if (e.key in KEYS) { if (!e.repeat) held[KEYS[e.key]] = 1; begin(); e.preventDefault(); } else if (e.key === ' ') { clock.running ? pause() : run(); e.preventDefault(); }
});
addEventListener('keyup', (e) => { if (e.key in KEYS) held[KEYS[e.key]] = 0; });
addEventListener('blur', () => { held.left = held.right = 0; lastX = null; });
for (let l = 1; l <= 20; l++) $('level').append(el('option', { value: l }, `Level ${l}`));
$('level').addEventListener('change', () => newGame());
$('go').addEventListener('click', () => (clock.running ? pause() : run()));
$('end').addEventListener('click', () => { if (g.started && !g.done) finish(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && clock.running) pause(); });
addEventListener('resize', () => draw(0));
footer(); offlineReady('../../'); soundSwitch();
newGame(); showMine(P.GAME, $('mine'), describe);
cloudStatus($('cloud'), () => { showRounds(P.GAME, $('rounds'), describe, (round) => { newGame({ round, seed: round.seed, params: round.params }); $('play').scrollIntoView({ behavior: 'smooth' }); }, 'Spiral Drop'); showMine(P.GAME, $('mine'), describe); });
