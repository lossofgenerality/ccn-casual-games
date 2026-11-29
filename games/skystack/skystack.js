// CCN Casual Games · Sky Stack · the page. The rules (skystack-rules.js) run in ticks, 30 a second, on the kit's fixed clock; the
// 3D drawing only shows them. Each drop is recorded by its tick; the finished game is kept as a record and sent to the CCN Cloud,
// which replays it tick by tick (docs/competitions.md). The falling cut-offs are for show and decide nothing.
// © Computational Classnotes · CC BY-NC-SA 4.0
import * as K from './skystack-rules.js';
import { THREE, PALETTE, stage, TickClock, holdInput } from '../../kit/k3d.js';
import { RELEASE } from '../../kit/version.js';
import { freshSeed } from '../../kit/rng.js';
import { getPlayer } from '../../kit/player.js';
import { enqueue, flush, newRecordId } from '../../kit/queue.js';
import { timeLeft } from '../../kit/rounds.js';
import { showRounds, showMine } from '../../kit/play-common.js';
import { el, footer, cloudStatus, offlineReady } from '../../kit/ui.js';
import { play, loop, soundSwitch } from '../../kit/sound.js';

const $ = (id) => document.getElementById(id);
const describe = () => 'the stack';
const U = 3 / K.BASE, SH = 0.36;                  // world size of a unit, and of a slab's height
const st = stage($('scene'), { aspect: 3 / 4, fov: 40 });
const g = { round: null, seed: 0, params: {}, s: null, moves: [], done: false, started: false, prevPos: 0, focus: 0 };

// ---------- the scene ----------
const stackG = new THREE.Group(); let slab = null, falling = [], glow = null;
const box = new THREE.BoxGeometry(1, 1, 1);
const colourAt = (i) => {
  const c = g.s.colour + Math.floor(i / 6), a = new THREE.Color(PALETTE.pieces[c % 6]), b = new THREE.Color(PALETTE.pieces[(c + 1) % 6]);
  return a.lerp(b, (i % 6) / 6);
};
const centre = (lo, hi) => ((lo + hi) / 2) * U - 1.5;
function slabMesh(top, i) {
  const m = new THREE.Mesh(box, new THREE.MeshStandardMaterial({ color: colourAt(i), roughness: 0.55 }));
  m.scale.set((top[1] - top[0]) * U, SH, (top[3] - top[2]) * U); m.position.set(centre(top[0], top[1]), i * SH + SH / 2, centre(top[2], top[3]));
  return m;
}
if (st.ok) {
  st.scene.add(stackG);
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, side: THREE.DoubleSide });
  glow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), glowMat); glow.rotation.x = -Math.PI / 2; st.scene.add(glow);
} else { $('scene').hidden = true; $('no3d').hidden = false; }

function build() {
  if (!st.ok) return;
  stackG.clear(); falling.forEach((f) => st.scene.remove(f)); falling = [];
  const base = new THREE.Mesh(box, new THREE.MeshStandardMaterial({ color: 0xd9cbb9, roughness: 0.8 }));
  base.scale.set(3, 8, 3); base.position.y = -4; stackG.add(base);
  slab = slabMesh(g.s.top, 0); stackG.add(slab);
  g.focus = 0;
}

// ---------- a game ----------
const clock = new TickClock(K.TICKS_PER_SECOND, tick, draw);
const tap = holdInput($('scene')), tapBtn = holdInput($('drop'), []);

function newGame({ round = null, seed = null } = {}) {
  clock.stop();
  g.round = round; g.params = {}; g.seed = seed || freshSeed();
  g.s = K.start(g.params, g.seed); g.moves = []; g.done = false; g.started = false; g.prevPos = g.s.pos;
  $('play-h').textContent = round ? `Round ${round.id}` : 'Free play';
  $('go').textContent = '▶ Start'; $('end').disabled = true; $('result').replaceChildren();
  tap.clear(); tapBtn.clear(); build(); hud(); draw(0);
}
function run() { if (g.done) newGame(); if (clock.running) return; g.started = true; tap.clear(); tapBtn.clear(); $('end').disabled = false; $('go').textContent = '⏸ Pause'; clock.start(); }
function pause() { clock.stop(); $('go').textContent = '▶ Go on'; draw(0); }

function note(text) { const n = $('note'); n.textContent = text; n.classList.add('show'); requestAnimationFrame(() => setTimeout(() => n.classList.remove('show'), 350)); }

function tick() {
  const s = g.s, drop = tap.taps() + tapBtn.taps() > 0, h = s.height, oldTop = s.top.slice(), axis = s.axis;
  let pos = s.pos + s.dir * s.speed; if (pos > K.REACH) pos = 2 * K.REACH - pos; if (pos < -K.REACH) pos = -2 * K.REACH - pos;   // where it lands, as step() has it
  if (drop) g.moves.push(s.tick + 1);
  g.prevPos = s.pos;
  K.step(s, drop);
  if (drop && st.ok) landed(h, oldTop, axis, pos);
  hud();
  if (s.over || s.tick >= K.MAX_TICKS) finish();
}

/** Shows a drop: the kept slab in place, the cut-off falling, or the whole slab falling. */
function landed(h, oldTop, axis, pos) {
  const s = g.s, c = s.cut, a = axis * 2;
  const fall = (lo, hi) => {
    const t = oldTop.slice(); t[a] = lo; t[a + 1] = hi;
    const m = slabMesh(t, h + 1); m.userData = { v: new THREE.Vector3(axis === 0 ? Math.sign(pos) * 1.2 : 0, 0, axis === 1 ? Math.sign(pos) * 1.2 : 0), spin: Math.sign(pos) * 1.5, life: 2 };
    st.scene.add(m); falling.push(m);
  };
  if (c.lost) { fall(oldTop[a] + pos, oldTop[a + 1] + pos); slab.visible = false; note('Missed'); play('crash'); return; }
  stackG.remove(slab);
  stackG.add(slabMesh(s.top, h + 1));
  if (c.perfect) play('chime', Math.min(9, s.streak - 1)); else { play('hit', 0.7); play('break', 0.3); }
  if (c.perfect) { glow.scale.set((s.top[1] - s.top[0]) * U + 0.5, (s.top[3] - s.top[2]) * U + 0.5, 1); glow.position.set(centre(s.top[0], s.top[1]), (h + 1) * SH + 0.01, centre(s.top[2], s.top[3])); glow.material.opacity = 0.9; note(s.streak > 1 ? `Perfect ×${s.streak}` : 'Perfect'); }
  else fall(c.from, c.to);
  slab = slabMesh(s.top, h + 2); stackG.add(slab);
}

let lastFrame = performance.now();
function draw(alpha) {
  if (!st.ok || !g.s) return;
  const s = g.s, now = performance.now(), dt = Math.min(0.05, (now - lastFrame) / 1000); lastFrame = now;
  if (!s.over && slab) {
    const p = Math.max(-K.REACH, Math.min(K.REACH, clock.running ? g.prevPos + s.dir * s.speed * alpha : s.pos));
    const t = s.top, y = (s.height + 1) * SH + SH / 2;
    slab.position.set(centre(t[0], t[1]) + (s.axis === 0 ? p * U : 0), y, centre(t[2], t[3]) + (s.axis === 1 ? p * U : 0));
    slab.visible = g.started;
  }
  for (let i = falling.length - 1; i >= 0; i--) {
    const m = falling[i], u = m.userData; u.life -= dt; u.v.y -= 9.8 * dt; m.position.addScaledVector(u.v, dt);
    if (u.v.x) m.rotation.z -= u.spin * dt; else m.rotation.x += u.spin * dt;
    if (u.life <= 0) { st.scene.remove(m); falling.splice(i, 1); }
  }
  glow.material.opacity = Math.max(0, glow.material.opacity - dt * 1.8);
  g.focus += (s.height * SH - g.focus) * Math.min(1, dt * 4);
  st.camera.position.set(7.4, g.focus + 7.0, 7.4); st.camera.lookAt(0, g.focus - 0.9, 0);
  st.resize(); st.render();
}

function hud() { $('score').textContent = `Score: ${K.score(g.s)}`; $('height').textContent = `Height: ${g.s.height}`; }

async function finish() {
  if (g.done) return;
  clock.stop(); g.done = true; $('go').textContent = '▶ Play again'; $('end').disabled = true;
  const s = g.s;
  const record = { format: 'ccng-record-1', game: K.GAME, rules: RELEASE, round: g.round ? g.round.id : null, seed: g.seed, params: g.params, moves: g.moves, ticks: s.tick };
  const res = K.replay(record);
  const p = getPlayer();
  await enqueue({ ...record, player: p.id, nickname: p.nickname, recordId: newRecordId(), deviceScore: res.score, finishedOnDevice: new Date().toISOString() });
  const what = `${s.over ? 'The last slab missed the stack' : 'Ended'}: ${s.height} slab${s.height === 1 ? '' : 's'} high, ${s.perfects} perfect drop${s.perfects === 1 ? '' : 's'}.`;
  $('result').replaceChildren(el('div', { class: 'card' }, el('p', {}, what),
    el('p', {}, 'Score on this device: ', el('span', { class: 'score' }, String(res.score))),
    el('p', { class: 'muted small' }, g.round ? 'Sending to the CCN Cloud, which replays the game and gives the score that counts…' : 'Free play is not ranked; the CCN Cloud still checks the score when it is online.')));
  const r = await flush();
  if (r.unreachable && g.round) $('result').append(el('p', { class: 'small' }, `Kept on this device until the CCN Cloud can be reached. It counts only if it arrives before the round closes (${timeLeft(g.round.closes)} left).`));
  showMine(K.GAME, $('mine'), describe);
}

// ---------- controls ----------
const startOnPress = () => { if (!g.done && !clock.running && g.s && !g.started) run(); };
$('scene').addEventListener('pointerdown', startOnPress); $('drop').addEventListener('pointerdown', startOnPress);
addEventListener('keydown', (e) => { if (e.key === ' ' && !(e.target.closest && e.target.closest('input, select, dialog, button, a'))) startOnPress(); });
$('go').addEventListener('click', () => (clock.running ? pause() : run()));
$('end').addEventListener('click', () => { if (g.started && !g.done) finish(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && clock.running) pause(); });
addEventListener('resize', () => draw(0));
footer(); offlineReady('../../'); soundSwitch();
newGame(); showMine(K.GAME, $('mine'), describe);
cloudStatus($('cloud'), () => { showRounds(K.GAME, $('rounds'), describe, (round) => { newGame({ round, seed: round.seed }); $('play').scrollIntoView({ behavior: 'smooth' }); }, 'Sky Stack'); showMine(K.GAME, $('mine'), describe); });
