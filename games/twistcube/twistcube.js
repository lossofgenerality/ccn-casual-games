// CCN Casual Games · Twist Cube · the page. The rules (twistcube-rules.js) are turn-based: a game is its size, its seed (the
// scramble) and its list of moves (face turns); the 3D drawing only shows them. Each turn is animated, then the cube is drawn again
// from the rules' stickers, so what is seen is always exactly the rules' cube. The finished game is kept as a record and sent to the
// CCN Cloud, whose twistReplay plays the same moves (docs/competitions.md).
// © Computational Classnotes · CC BY-NC-SA 4.0
import * as T from './twistcube-rules.js';
import { THREE, PALETTE, stage, bursts } from '../../kit/k3d.js';
import { RELEASE } from '../../kit/version.js';
import { freshSeed } from '../../kit/rng.js';
import { getPlayer } from '../../kit/player.js';
import { enqueue, flush, newRecordId } from '../../kit/queue.js';
import { timeLeft } from '../../kit/rounds.js';
import { showRounds, showMine } from '../../kit/play-common.js';
import { el, footer, cloudStatus, offlineReady } from '../../kit/ui.js';
import { play, soundSwitch } from '../../kit/sound.js';

const $ = (id) => document.getElementById(id);
const describe = (p) => (p && T.SIZES[p.size]) || 'a cube';
const st = stage($('scene'), { aspect: 1, fov: 34 });
const FACE_NAME = { U: 'Up', D: 'Down', R: 'Right', L: 'Left', F: 'Front', B: 'Back' };
const g = { round: null, seed: 0, params: { size: 3 }, cube: null, moves: [], done: false, started: false, anti: false };
const fx = st.ok ? bursts(st.scene) : null;

// ---------- the cube in 3D: one unit is half a small cube; small cubes' centres at -(n-1) … n-1 in steps of 2 ----------
const root = new THREE.Group(), pivot = new THREE.Group();
const cubieGeo = new THREE.BoxGeometry(1.94, 1.94, 1.94), stickerGeo = new THREE.PlaneGeometry(1.62, 1.62);
const cubieMat = new THREE.MeshStandardMaterial({ color: PALETTE.ink, roughness: 0.5 });
const stickerMats = PALETTE.pieces.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.38, metalness: 0.02 }));
let stickers = [];   // meshes, each with userData { face } for tapping
if (st.ok) { st.scene.add(root); root.add(pivot); st.scene.fog = null; }
else { $('scene').hidden = true; $('no3d').hidden = false; }

/** A letter floating just outside each face (U, D, R, L, F, B), so the face buttons and keys can be matched to the cube. */
const labels = new THREE.Group();
function letter(f) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  x.fillStyle = 'rgba(23,32,43,0.78)'; x.beginPath(); x.arc(64, 64, 52, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#fff'; x.font = 'bold 72px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(f, 64, 68);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true })); sp.renderOrder = 10; return sp;
}
if (st.ok) { for (const f of T.FACES) { const sp = letter(f); sp.userData.face = f; labels.add(sp); } st.scene.add(labels); }
function placeLabels(n) { for (const sp of labels.children) { sp.position.copy(new THREE.Vector3(...T.AXIS[sp.userData.face]).multiplyScalar(n + 1.15)); sp.scale.setScalar(0.3 * n + 0.45); } }

const faceOf = (normal) => T.FACES.find((f) => T.AXIS[f].every((x, i) => x === normal[i]));
const Z = new THREE.Vector3(0, 0, 1);

/** Draws the rules' cube: small cubes and stickers, all in the root group (the pivot emptied). */
function build() {
  if (!st.ok) return;
  for (const c of [...root.children]) if (c !== pivot) root.remove(c);
  pivot.clear(); pivot.quaternion.identity();
  const n = g.cube.n; stickers = []; placeLabels(n);
  for (let x = -(n - 1); x <= n - 1; x += 2) for (let y = -(n - 1); y <= n - 1; y += 2) for (let z = -(n - 1); z <= n - 1; z += 2) {
    if (Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) !== n - 1) continue;   // only the outside of the cube is seen
    const m = new THREE.Mesh(cubieGeo, cubieMat); m.position.set(x, y, z); m.userData.centre = [x, y, z]; root.add(m);
  }
  for (const s of g.cube.stickers) {
    const m = new THREE.Mesh(stickerGeo, stickerMats[s.colour]);
    const nrm = new THREE.Vector3(...s.normal);
    m.position.set(s.pos[0] - s.normal[0] * 0.02, s.pos[1] - s.normal[1] * 0.02, s.pos[2] - s.normal[2] * 0.02);
    m.quaternion.setFromUnitVectors(Z, nrm);
    m.userData = { face: faceOf(s.normal), pos: s.pos.slice() };
    root.add(m); stickers.push(m);
  }
}

// ---------- the camera: dragged round the cube ----------
const view = { yaw: 0.62, pitch: 0.5, dist: 0 };
function placeCamera() {
  const n = g.cube ? g.cube.n : 3, d = view.dist || n * 6.6;
  st.camera.position.set(d * Math.cos(view.pitch) * Math.sin(view.yaw), d * Math.sin(view.pitch), d * Math.cos(view.pitch) * Math.cos(view.yaw));
  st.camera.lookAt(0, 0, 0);
  // a face's letter only while that face is turned towards the camera
  const eye = st.camera.position.clone().normalize();
  for (const sp of labels.children) sp.visible = new THREE.Vector3(...T.AXIS[sp.userData.face]).dot(eye) > 0.28;
}

// ---------- turns: animated, then the cube drawn again from the rules ----------
const queue = []; let anim = null;   // anim: { move, axis, angle, t }
const TURN_MS = 170;
function request(move) {
  if (!g.cube || g.done) return;
  if (!g.started) begin();
  queue.push(move); if (!anim) next();
}
function next() {
  const move = queue.shift(); if (!move) { anim = null; return; }
  const { face, quarters } = T.parse(move), u = T.AXIS[face], n = g.cube.n;
  if (st.ok) {
    // the outer layer of that face: the small cubes and stickers whose place along the face's axis is n-1 or more
    for (const m of [...root.children]) {
      if (m === pivot) continue;
      const p = m.userData.centre || m.userData.pos;
      if (p && p[0] * u[0] + p[1] * u[1] + p[2] * u[2] >= n - 1) pivot.attach(m);
    }
  }
  // clockwise seen from outside is a negative turn about the outward axis (the rules' quarter: x -> z for U)
  anim = { move, axis: new THREE.Vector3(...u), angle: -(quarters === 3 ? -1 : quarters) * Math.PI / 2, t: 0 };
  play('tick', 0.6);
}
function settle() {
  T.turn(g.cube, anim.move); g.moves.push(anim.move);
  build(); hud();
  const done = T.isSolved(g.cube); anim = null;
  if (done) { queue.length = 0; solvedNow(); return; }
  next();
}

// ---------- a game ----------
function newGame({ round = null, seed = null, size = null } = {}) {
  if (g.started && !g.done) stopRunning();
  g.round = round; g.params = { size: size || Number($('size').value) || 3 }; g.seed = seed || freshSeed();
  g.cube = T.start(g.params, g.seed); g.moves = []; g.done = false; g.started = false; queue.length = 0; anim = null;
  $('size').value = String(g.params.size); $('size').disabled = !!round;
  $('play-h').textContent = round ? `Round ${round.id}` : 'Free play';
  $('end').disabled = true; $('undo').disabled = true; $('result').replaceChildren();
  view.dist = 0; build(); hud(); placeCamera();
}
let running = false;
let startedAt = 0;
function begin() {
  g.started = true; startedAt = performance.now(); $('end').disabled = false; $('undo').disabled = false;
  if (!running) { running = true; globalThis.__ccngRunning = (globalThis.__ccngRunning || 0) + 1; }   // work in progress (kit/update.js)
  try { dispatchEvent(new Event('ccng-run')); } catch {}                                            // full screen on a phone (kit/playmode.js)
}
function stopRunning() { if (running) { running = false; globalThis.__ccngRunning = Math.max(0, (globalThis.__ccngRunning || 1) - 1); } }

function note(text) { const n = $('note'); n.textContent = text; n.classList.add('show'); requestAnimationFrame(() => setTimeout(() => n.classList.remove('show'), 900)); }
function hud() { $('moves').textContent = `Moves: ${g.moves.length}`; $('score').textContent = `Score: ${T.score(g.moves.length, T.isSolved(g.cube))}`; }

function solvedNow() {
  note('Solved!'); play('win');
  if (fx) for (const f of T.FACES) fx.burst(new THREE.Vector3(...T.AXIS[f]).multiplyScalar(g.cube.n + 0.6), PALETTE.pieces[T.FACES.indexOf(f)], 8, 2.5);
  finish();
}

async function finish() {
  if (g.done) return;
  g.done = true; stopRunning(); queue.length = 0; $('end').disabled = true; $('undo').disabled = true; $('size').disabled = false;
  const record = { format: 'ccng-record-1', game: T.GAME, rules: RELEASE, round: g.round ? g.round.id : null, seed: g.seed, params: g.params, moves: g.moves.slice() };
  const res = T.replay(record);
  const p = getPlayer();
  await enqueue({ ...record, player: p.id, nickname: p.nickname, recordId: newRecordId(), deviceScore: res.score, finishedOnDevice: new Date().toISOString() });
  const what = res.solved ? `Solved the ${describe(g.params)} cube in ${res.moves} move${res.moves === 1 ? '' : 's'}.` : `Ended after ${res.moves} move${res.moves === 1 ? '' : 's'}, not solved.`;
  $('result').replaceChildren(el('div', { class: 'card' }, el('p', {}, what),
    el('p', {}, 'Score on this device: ', el('span', { class: 'score' }, String(res.score))),
    el('p', { class: 'muted small' }, g.round ? 'Sending to the CCN Cloud, which replays the game and gives the score that counts…' : 'Free play is not ranked; the CCN Cloud still checks the score when it is online.')));
  const r = await flush();
  if (r.unreachable && g.round) $('result').append(el('p', { class: 'small' }, `Kept on this device until the CCN Cloud can be reached. It counts only if it arrives before the round closes (${timeLeft(g.round.closes)} left).`));
  showMine(T.GAME, $('mine'), describe);
}

// ---------- drawing ----------
let lastFrame = performance.now();
function frame() {
  const now = performance.now(), dt = Math.min(0.05, (now - lastFrame) / 1000); lastFrame = now;
  if (st.ok) {
    if (anim) {
      anim.t += dt * 1000;
      const k = Math.min(1, anim.t / (TURN_MS * (Math.abs(anim.angle) > Math.PI / 2 + 0.01 ? 1.5 : 1)));
      const e = k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k);
      pivot.quaternion.setFromAxisAngle(anim.axis, anim.angle * e);
      if (k >= 1) settle();
    }
    if (fx) fx.update(dt);
    placeCamera(); st.resize(); st.render();
  }
  requestAnimationFrame(frame);
}

// ---------- controls ----------
const canvas = $('scene'), ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function stickerAt(e) {
  if (!st.ok) return null;
  const r = canvas.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, st.camera);
  const hit = ray.intersectObjects(stickers, false)[0];
  return hit ? hit.object.userData.face : null;
}
const turnOf = (face, anti) => (anti ? face + "'" : face);
let drag = null;   // { id, x, y, yaw, pitch, moved, button, pinch }
const pointers = new Map();
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('pointerdown', (e) => {
  pointers.set(e.pointerId, [e.clientX, e.clientY]);
  try { canvas.setPointerCapture(e.pointerId); } catch {}
  if (pointers.size === 2) { const [a, b] = [...pointers.values()]; drag = { pinch: Math.hypot(a[0] - b[0], a[1] - b[1]), dist: view.dist || g.cube.n * 6.6, moved: true }; return; }
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw: view.yaw, pitch: view.pitch, moved: false, button: e.button, shift: e.shiftKey };
  e.preventDefault();
});
canvas.addEventListener('pointermove', (e) => {
  if (pointers.has(e.pointerId)) pointers.set(e.pointerId, [e.clientX, e.clientY]);
  if (!drag) { canvas.classList.toggle('over-sticker', !!stickerAt(e)); return; }
  if (drag.pinch) {
    if (pointers.size < 2) return;
    const [a, b] = [...pointers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
    view.dist = Math.max(g.cube.n * 3.6, Math.min(g.cube.n * 9, drag.dist * drag.pinch / Math.max(20, d))); return;
  }
  if (e.pointerId !== drag.id) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (!drag.moved && Math.hypot(dx, dy) < 8) return;
  drag.moved = true;
  view.yaw = drag.yaw - dx * 0.0085; view.pitch = Math.max(-1.35, Math.min(1.35, drag.pitch + dy * 0.0085));
});
const up = (e) => {
  pointers.delete(e.pointerId);
  if (!drag) return;
  if (drag.pinch) { if (pointers.size === 0) drag = null; return; }
  if (e.pointerId !== drag.id) return;
  if (!drag.moved) { const f = stickerAt(e); if (f) request(turnOf(f, g.anti || drag.button === 2 || drag.shift)); }
  drag = null;
};
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', (e) => { pointers.delete(e.pointerId); drag = null; });
canvas.addEventListener('wheel', (e) => { e.preventDefault(); view.dist = Math.max(g.cube.n * 3.6, Math.min(g.cube.n * 9, (view.dist || g.cube.n * 6.6) * (1 + Math.sign(e.deltaY) * 0.08))); }, { passive: false });

// the face buttons, coloured as each face's centre is (on 3 × 3 × 3 the centres never move)
for (const f of T.FACES) {
  const b = el('button', { type: 'button', class: `f-${f}`, title: `Turn the ${FACE_NAME[f]} face (key ${f})`, 'aria-label': `Turn the ${FACE_NAME[f]} face` }, f);
  b.addEventListener('click', (e) => request(turnOf(f, g.anti || e.shiftKey)));
  b.addEventListener('contextmenu', (e) => { e.preventDefault(); request(turnOf(f, true)); });
  $('faces').append(b);
}
function setAnti(on) { g.anti = on; $('dir').setAttribute('aria-pressed', String(on)); $('dir').textContent = on ? '↺ Anticlockwise' : '↻ Clockwise'; }
$('dir').addEventListener('click', () => setAnti(!g.anti));
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || (e.target.closest && e.target.closest('input, select, textarea, dialog'))) return;
  const f = e.key.toUpperCase();
  if (T.FACES.includes(f)) { request(turnOf(f, e.shiftKey || g.anti)); e.preventDefault(); }
});
// the tap that starts a game also brings full-screen play on a phone, which moves the buttons: that tap's click must not land on them
const justStarted = () => performance.now() - startedAt < 500;
$('undo').addEventListener('click', () => { if (justStarted()) return; if (anim || queue.length) return; const last = g.moves[g.moves.length - 1]; if (last) request(T.inverse(last)); });
$('go').addEventListener('click', () => { if (!justStarted()) newGame(); });
$('size').addEventListener('change', () => newGame());
$('end').addEventListener('click', () => { if (justStarted()) return; if (g.started && !g.done) finish(); });
addEventListener('pagehide', stopRunning);

footer(); offlineReady('../../'); soundSwitch();
newGame(); showMine(T.GAME, $('mine'), describe);
requestAnimationFrame(frame);
cloudStatus($('cloud'), () => { showRounds(T.GAME, $('rounds'), describe, (round) => { newGame({ round, seed: round.seed, size: round.params && round.params.size }); $('play').scrollIntoView({ behavior: 'smooth' }); }, 'Twist Cube'); showMine(T.GAME, $('mine'), describe); });

// for tests: the rules' cube and the moves made, read only
globalThis.ccngTwist = { moves: () => g.moves.slice(), solved: () => !!g.cube && T.isSolved(g.cube), scramble: () => T.scramble(g.params.size, g.seed), busy: () => !!anim || queue.length > 0, request };
