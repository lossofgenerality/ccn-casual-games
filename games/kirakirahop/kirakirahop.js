// CCN Casual Games · Kirakira Hop · the page. The rules (kirakirahop-rules.js) run in ticks, 30 a second, on the kit's fixed clock;
// the 3D drawing only shows them: the Kirakira Isles, low-poly floating islands above the clouds with Puffcap trees, Spiral ferns and
// Shizuku crystal flowers; the Yamikaze, shadow kites, sweeping across their rows; the Gloom swallowing the rows behind; and Hidamari
// Meadow, the safe land at the end, where the other creature waits. Each change of input (steer, hop) is recorded with its tick; the
// finished game is kept as a record and sent to the CCN Cloud, which replays it tick by tick (docs/competitions.md).
// © Computational Classnotes · CC BY-NC-SA 4.0
import * as K from './kirakirahop-rules.js';
import { THREE, stage, TickClock, bursts } from '../../kit/k3d.js';
import { RELEASE } from '../../kit/version.js';
import { freshSeed, Rng } from '../../kit/rng.js';
import { getPlayer } from '../../kit/player.js';
import { enqueue, flush, newRecordId } from '../../kit/queue.js';
import { timeLeft } from '../../kit/rounds.js';
import { showRounds, showMine } from '../../kit/play-common.js';
import { el, footer, cloudStatus, offlineReady } from '../../kit/ui.js';
import { soundSwitch } from '../../kit/sound.js';
import { makeCreature, setDizzy, voice } from './creatures3d.js';

const $ = (id) => document.getElementById(id);
const describe = (p) => `level ${p.level}`;
const ROWZ = 4, U = 1 / 1000;                 // a row is 4 scene units deep; 1000 rule units across are 1 scene unit
const st = stage($('scene'), { aspect: 3 / 4, fov: 50, background: 0xf6e3f3 });
const g = { round: null, seed: 0, params: null, s: null, moves: [], done: false, started: false, input: [0, 0], prevX: 0, said: 0 };
const pick = (list) => list[Math.floor(Math.random() * list.length)];

// ---------- the sky: a warm sunset over a sea of clouds ----------
const world = new THREE.Group(); let fx = null, hero = null, friend = null, kites = [], gloom = null, flowerOf = new Map(), islandsOf = [];
let sun = null, sparkles = null, lanterns = [];
/** A soft round glow, for halos, the sun and the sparkles. */
function glowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), grd = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.25, 'rgba(255,255,255,0.75)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = grd; x.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
let GLOW = null;
const halo = (color, size, opacity = 0.8) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false })); sp.scale.setScalar(size); return sp; };
if (st.ok) {
  GLOW = glowTexture();
  const c = document.createElement('canvas'); c.width = 4; c.height = 256;
  const x = c.getContext('2d'), grd = x.createLinearGradient(0, 0, 0, 256);
  grd.addColorStop(0, '#ff4f7e'); grd.addColorStop(0.3, '#ff8a4c'); grd.addColorStop(0.6, '#ffbe45'); grd.addColorStop(0.82, '#ffe08a'); grd.addColorStop(1, '#fff0c2');
  x.fillStyle = grd; x.fillRect(0, 0, 4, 256);
  const sky = new THREE.CanvasTexture(c); sky.colorSpace = THREE.SRGBColorSpace; st.scene.background = sky;
  st.scene.fog = new THREE.Fog(0xffb27a, 20, 62);
  st.scene.children.filter((o) => o.isHemisphereLight).forEach((h) => { h.color.set(0xfff0dc); h.groundColor.set(0xc2456a); h.intensity = 1.35; });
  st.scene.children.filter((o) => o.isDirectionalLight).forEach((d) => { d.color.set(0xffd9a8); d.position.set(-6, 10, 10); });
  const rim = new THREE.DirectionalLight(0xff6f9a, 1.1); rim.position.set(5, 4, -20); st.scene.add(rim);
  st.scene.add(world); fx = bursts(st.scene);
} else { $('scene').hidden = true; $('no3d').hidden = false; }

const flat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.7, ...extra });
const glowing = (color, k = 1) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: k, flatShading: true, roughness: 0.3 });
// emerald, lime, jade, golden and spring green tops; terracotta, amber and rose rock in layers
const GRASS = [0x2fd165, 0x8ee33a, 0x16c79a, 0xf2d33a, 0x5fe04f];
const ROCK = [[0xf07a3a, 0xc8462e, 0x8f2b45], [0xffa13c, 0xd9623a, 0xa83648], [0xe85a42, 0xb53a55, 0x7a2659]];
const PUFF = [0xff2d78, 0xff8a00, 0xffd400, 0xff45cf, 0xff5a3c, 0x00d1bd];
const CRYSTAL = [0xff2fb3, 0x1fe3ff, 0xffc400, 0xb44dff];
const darker = (c, k = 0.68) => new THREE.Color(c).multiplyScalar(k);

/** A Puffcap tree: a crooked trunk and two or three low-poly puffs in hot colours. */
function puffcap(r, color) {
  const t = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.11, 0.9, 5), flat(0x8a4b2a)); trunk.position.y = 0.45; trunk.rotation.z = (r.below(30) - 15) / 100; t.add(trunk);
  const n = 2 + r.below(2);
  for (let i = 0; i < n; i++) { const p = new THREE.Mesh(new THREE.IcosahedronGeometry(0.34 - i * 0.07, 0), flat(color, { emissive: color, emissiveIntensity: 0.12 })); p.position.set((r.below(20) - 10) / 100, 0.95 + i * 0.3, (r.below(20) - 10) / 100); p.rotation.set(i, i * 2, 0); t.add(p); }
  return t;
}
/** A Spiral fern: leaves in a rising twist. */
function spiralFern(r, color) {
  const t = new THREE.Group(), m = flat(color);
  for (let i = 0; i < 7; i++) { const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.42 - i * 0.03, 4), m); const a = i * 1.1; leaf.position.set(Math.cos(a) * 0.1, 0.18 + i * 0.09, Math.sin(a) * 0.1); leaf.rotation.set(Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7); t.add(leaf); }
  return t;
}
/** A toadstool: a red cap with white spots. */
function toadstool(r) {
  const t = new THREE.Group();
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.16, 6), flat(0xfff3e0)); stem.position.y = 0.08; t.add(stem);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), flat(r.below(2) ? 0xff2b3a : 0xff7a00)); cap.position.y = 0.15; t.add(cap);
  for (let i = 0; i < 4; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.018, 5, 4), flat(0xffffff)); const a = i * 1.6; d.position.set(Math.cos(a) * 0.07, 0.22, Math.sin(a) * 0.07); t.add(d); }
  return t;
}
/** A tuft of grass. */
function tuft(color) {
  const t = new THREE.Group(), m = flat(color);
  for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.2, 3), m); b.position.set((i - 1) * 0.04, 0.1, 0); b.rotation.z = (i - 1) * 0.4; t.add(b); }
  return t;
}
/** A Shizuku crystal flower: glowing crystal petals round a bright drop, in a halo. */
function shizuku(color) {
  const t = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.1, transparent: true, opacity: 0.92, flatShading: true, roughness: 0.1, metalness: 0.3 });
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.45, 4), flat(0x1fbf5a)); stem.position.y = 0.22; t.add(stem);
  for (let i = 0; i < 6; i++) { const p = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), m); const a = (i * Math.PI) / 3; p.position.set(Math.cos(a) * 0.13, 0.5, Math.sin(a) * 0.13); p.scale.set(0.6, 1.4, 0.6); p.rotation.set(Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9); t.add(p); }
  const drop = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), glowing(0xfff6c0, 1.5)); drop.position.y = 0.52; t.add(drop);
  if (GLOW) { const h = halo(color, 1.1, 0.7); h.position.y = 0.5; t.add(h); }
  return t;
}
/** A floating island: a grassy top with a darker rim, on rock in three warm layers. */
function island(r, radius, grass, rock) {
  const t = new THREE.Group(), sides = 7 + r.below(3);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 0.97, 0.26, sides), flat(grass)); top.position.y = -0.13; t.add(top);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.03, radius * 0.95, 0.14, sides), flat(darker(grass))); rim.position.y = -0.31; t.add(rim);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.95, radius * 0.78, 0.5, sides), flat(rock[0])); band.position.y = -0.63; t.add(band);
  const h = 0.9 + radius * 0.5;
  const mid = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.78, radius * 0.4, h * 0.55, sides), flat(rock[1])); mid.position.y = -0.88 - h * 0.275; t.add(mid);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.4, h * 0.6, sides), flat(rock[2])); tip.rotation.x = Math.PI; tip.position.y = -0.88 - h * 0.55 - h * 0.3; t.add(tip);
  // small things on the edge: toadstools and tufts
  const n = Math.min(5, 1 + Math.floor(radius * 2));
  for (let i = 0; i < n; i++) {
    const a = r.below(628) / 100, d = radius * (0.7 + r.below(22) / 100);
    if (Math.sin(a) > 0.2 && Math.abs(Math.cos(a)) < 0.6) continue;   // not in front, where the creature lands and the camera looks
    const thing = r.below(3) ? tuft(darker(grass, 0.85)) : toadstool(r); thing.position.set(Math.cos(a) * d, 0, Math.sin(a) * d); thing.rotation.y = a; t.add(thing);
  }
  return t;
}
/** A paper lantern, warm and glowing, drifting up in the distance. */
function lantern(color) {
  const t = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), glowing(color, 1.2)); body.scale.y = 1.25; t.add(body);
  for (const y of [0.22, -0.22]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.04, 8), flat(0x7a1f2a)); c.position.y = y; t.add(c); }
  if (GLOW) t.add(halo(color, 1.3, 0.55));
  return t;
}
/** A Yamikaze: a shadow kite with glowing eyes. */
function yamikaze() {
  const t = new THREE.Group(), dark = flat(0x2a1240, { emissive: 0x1a0626, emissiveIntensity: 0.5 });
  const body = new THREE.Mesh(new THREE.OctahedronGeometry(0.35, 0), dark); body.scale.set(1, 0.7, 1.6); t.add(body);
  const wing = new THREE.BufferGeometry(); wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.3, 1.4, 0.1, 0.1, 0, 0, 0.4], 3)); wing.computeVertexNormals();
  const wm = flat(0x3c1650, { side: THREE.DoubleSide });
  const L = new THREE.Mesh(wing, wm), R = new THREE.Mesh(wing, wm); R.scale.x = -1; t.add(L, R); t.userData.wings = [L, R];
  for (const x of [-0.12, 0.12]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), glowing(0xff2a6d, 1.8)); e.position.set(x, 0.08, 0.5); t.add(e); }
  if (GLOW) { const h = halo(0xff2a6d, 0.9, 0.6); h.position.set(0, 0.08, 0.5); t.add(h); }
  return t;
}
/** Hidamari Meadow: a wide sunny island with round huts, a rainbow, lanterns, flowers and the friend waiting. */
function meadow(z, r) {
  const t = new THREE.Group(); t.position.z = z;
  t.add(island(r, 4.2, 0x7fe04a, ROCK[1]));
  const huts = [[-2.4, -1.4, 0xfff0cc, 0xff3f5e], [2.3, -1.8, 0xffd9a6, 0xff8a00], [0.2, -3.0, 0xffcfe0, 0xe8336b]];
  for (const [x, zz, c, roofC] of huts) {
    const h = new THREE.Group(); h.position.set(x, 0, zz);
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.65, 0.8, 9), flat(c)); wall.position.y = 0.4; h.add(wall);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.85, 0.75, 9), flat(roofC)); roof.position.y = 1.15; h.add(roof);
    const door = new THREE.Mesh(new THREE.CircleGeometry(0.2, 12, 0, Math.PI), flat(0x8a4b2a)); door.position.set(0, 0.05, 0.64); h.add(door);
    const win = new THREE.Mesh(new THREE.CircleGeometry(0.1, 10), glowing(0xffd36b, 1.4)); win.position.set(0.33, 0.5, 0.55); win.rotation.y = 0.5; h.add(win);
    t.add(h);
  }
  const bands = [0xff2d55, 0xff8a00, 0xffd400, 0x2fd165, 0x1fb6ff, 0xa64dff];
  bands.forEach((c, i) => { const b = new THREE.Mesh(new THREE.TorusGeometry(5.2 - i * 0.24, 0.12, 6, 48, Math.PI), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.7, transparent: true, opacity: 0.9 })); b.position.set(0, 0, -4); t.add(b); });
  for (let i = 0; i < 22; i++) { const a = r.below(628) / 100, d = 1.2 + r.below(260) / 100, f = i % 3 ? shizuku(CRYSTAL[i % 4]) : puffcap(r, PUFF[i % 6]); f.position.set(Math.cos(a) * d, 0, Math.sin(a) * d - 0.5); if (Math.hypot(f.position.x, f.position.z - 0.8) > 1.1) t.add(f); }
  for (let i = 0; i < 6; i++) { const l = lantern(i % 2 ? 0xff9a3c : 0xff5a5a); l.position.set(-3 + i * 1.2, 2.4 + (i % 3) * 0.5, -2.5 + (i % 2)); t.add(l); }
  return t;
}

function build() {
  if (!st.ok) return;
  world.clear(); fx.clear(); flowerOf = new Map(); islandsOf = []; kites = [];
  const I = g.s.isles, r = new Rng(g.seed || 1);
  for (let k = 0; k <= I.n; k++) {
    const row = I.rows[k], here = [];
    row.forEach((p, i) => {
      const radius = Math.max(0.45, (p.w * U) / 2), isl = island(r, radius, GRASS[(k * 2 + i) % 5], ROCK[(k + i) % 3]);
      isl.position.set(p.cx * U, 0, -k * ROWZ);
      // plants at the edge, out of the creature's way
      const n = radius > 0.8 ? 1 + r.below(3) : r.below(2);
      for (let j = 0; j < n; j++) {
        const a = Math.PI * (0.15 + r.below(70) / 100) * (r.below(2) ? 1 : -1) - Math.PI / 2, d = radius * 0.72;
        const plant = r.below(3) ? puffcap(r, PUFF[r.below(6)]) : spiralFern(r, [0x1fbf5a, 0x0fd49a, 0x6be02f][r.below(3)]);
        plant.position.set(Math.cos(a) * d, 0, Math.sin(a) * d - 0.2); plant.scale.setScalar(0.7 + r.below(50) / 100); isl.add(plant);
      }
      if (p.flower) { const f = shizuku(CRYSTAL[(k + i) % 4]); f.position.set(0, 0, -0.35); f.scale.setScalar(1.3); isl.add(f); flowerOf.set(k * 4 + i, f); }
      world.add(isl); here.push(isl);
    });
    islandsOf.push(here);
    if (I.kites[k]) { const y = yamikaze(); y.position.set(0, 1.4, -k * ROWZ); y.userData.row = k; world.add(y); kites.push(y); }
  }
  world.add(meadow(-(I.n + 1) * ROWZ, r));
  // a sea of warm clouds below
  const CLOUD = [0xffd3a8, 0xffbcb4, 0xfff0cc, 0xffa98f];
  for (let i = 0; i < 110; i++) {
    const col = CLOUD[r.below(4)], cl = new THREE.Mesh(new THREE.IcosahedronGeometry(1 + r.below(200) / 100, 1), flat(col, { emissive: col, emissiveIntensity: 0.25 }));
    cl.position.set((r.below(3000) - 1500) / 100, -3.5 - r.below(300) / 100, -((r.below(1000) / 1000) * (I.n + 6) * ROWZ) + 8); cl.scale.y = 0.42; world.add(cl);
  }
  // the setting sun, far ahead; it travels with the camera
  sun = new THREE.Group();
  sun.add(new THREE.Mesh(new THREE.CircleGeometry(3.2, 40), new THREE.MeshBasicMaterial({ color: 0xfff1b8, fog: false })));
  if (GLOW) { const h = halo(0xffb347, 20, 0.85); h.material.fog = false; sun.add(h); }
  world.add(sun);
  // kirakira: sparkles drifting in the air
  const N = 420, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), tints = [0xfff3a0, 0xffffff, 0xffa6d9, 0xffd27a, 0xa6f3ff];
  for (let i = 0; i < N; i++) {
    pos[3 * i] = (r.below(2400) - 1200) / 100; pos[3 * i + 1] = -1.5 + r.below(800) / 100; pos[3 * i + 2] = 8 - (r.below(1000) / 1000) * (I.n + 4) * ROWZ;
    const c = new THREE.Color(tints[r.below(5)]); col[3 * i] = c.r; col[3 * i + 1] = c.g; col[3 * i + 2] = c.b;
  }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); pg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  sparkles = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.22, map: GLOW, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  world.add(sparkles);
  // paper lanterns drifting up, out to the sides
  lanterns = [];
  for (let i = 0; i < 34; i++) {
    const l = lantern([0xff9a3c, 0xff5a5a, 0xffc93c, 0xff6fa8][i % 4]), side = i % 2 ? 1 : -1;
    l.position.set(side * (8.5 + r.below(700) / 100), r.below(800) / 100 - 1, 4 - (r.below(1000) / 1000) * (I.n + 4) * ROWZ);
    l.userData.rise = 0.15 + r.below(25) / 100; l.userData.sway = r.below(628) / 100; world.add(l); lanterns.push(l);
  }
  // the Gloom: a wall of dark, slowly turning smoke
  gloom = new THREE.Group();
  for (let i = 0; i < 26; i++) { const p = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9 + r.below(120) / 100, 0), flat(0x3b1238, { emissive: 0x24071f, emissiveIntensity: 0.7, transparent: true, opacity: 0.9 })); p.position.set((r.below(1400) - 700) / 100, (r.below(500) - 250) / 100, (r.below(200) - 100) / 100); gloom.add(p); }
  world.add(gloom);
  // the creatures: the player's, and the friend waiting in the meadow
  const kind = $('who').value, other = kind === 'mochi' ? 'onigiri' : 'mochi';
  hero = makeCreature(kind); hero.group.scale.setScalar(0.8); world.add(hero.group);
  friend = makeCreature(other); friend.group.scale.setScalar(0.8); friend.group.position.set(0.9, 0, -(I.n + 1) * ROWZ + 1); world.add(friend.group);
  setDizzy(hero, false);
}

// ---------- a game ----------
const clock = new TickClock(K.TICKS_PER_SECOND, tick, draw);
const input = { drag: null, keys: { left: 0, right: 0, go: 0 } };

function newGame({ round = null, seed = null, params = null } = {}) {
  clock.stop();
  g.round = round; g.params = params || { level: Number($('level').value) }; g.seed = seed || freshSeed();
  g.s = K.start(g.params, g.seed); g.moves = []; g.done = false; g.started = false; g.input = [0, 0]; g.prevX = 0;
  if (params) $('level').value = String(params.level);
  $('play-h').textContent = round ? `Round ${round.id}` : `Free play · level ${g.params.level}`;
  $('go').textContent = '▶ Start'; $('end').disabled = true; $('result').replaceChildren();
  build(); hud(); draw(0);
}
function run() { if (g.done) newGame({ params: g.params }); if (clock.running) return; g.started = true; $('end').disabled = false; $('go').textContent = '⏸ Pause'; clock.start(); }
function pause() { clock.stop(); $('go').textContent = '▶ Go on'; draw(0); }
let bubbleUntil = 0;
function say(text, ms = 1100) { if (!text) return; const b = $('bubble'); b.textContent = text; b.hidden = false; bubbleUntil = performance.now() + ms; }

/** The input wanted now: steer (in steps of 10) and hop (0 or 1). A finger on the isles hops forward while it is down; dragging steers. */
function wanted() {
  const q = (v) => Math.max(-100, Math.min(100, Math.round(v / 10) * 10));
  if (input.drag) return [q(input.drag.dx * 100 / 70), 1];
  const k = input.keys; return [100 * (k.right - k.left), k.go];
}

function tick() {
  const s = g.s, w = wanted();
  let inp = null;
  if (w[0] !== g.input[0] || w[1] !== g.input[1]) { inp = w; g.input = w; g.moves.push([s.tick + 1, w[0], w[1]]); }
  g.prevX = s.x;
  const was = { row: s.row, dizzy: s.dizzy };
  K.step(s, inp);
  const e = s.event;
  if (!s.over && s.t0 === s.tick && s.to > s.from) { voice(hero, 'boing', 700); if (Math.random() < 0.25) say(pick(['ぴょん', 'よっと', 'えいっ!', 'とうっ!'])); }
  if (e === 'flower' || (e === 'land' && false)) { voice(hero, 'nya', 300); say(pick(['わーい!', 'えへへ', 'にゃ!'])); const f = flowerOf.get(s.row * 4 + s.on); if (f) { if (st.ok) fx.burst(f.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.5, 0)), 0xfff6b0, 14, 2.5); f.visible = false; } }
  if (e === 'fall') { voice(hero, 'pop', 300); say(pick(['わわっ', 'あっ!', 'ひゃっ'])); }
  if (e === 'caught') { voice(hero, 'squeak', 300); say(pick(['きゃー!', 'ひゃっ', 'きゃっ!'])); if (st.ok) fx.burst(hero.group.position.clone().add(new THREE.Vector3(0, 0.6, 0)), 0x5a3a8e, 16, 3); }
  if (was.dizzy > 0 && s.dizzy === 0 && !s.over) say('えへへ');
  if (e === 'safe') { voice(hero, 'purr', 0); say('わーい!', 2500); }
  if (e === 'gloom') { voice(hero, 'squeak', 0); say('きゃー!', 2000); }
  // the Gloom close behind: run away!
  if (!s.over && K.gloomRow(s.level, s.tick + 40) >= s.row && performance.now() - g.said > 3000) { g.said = performance.now(); say('にげろ!'); }
  // a Yamikaze on the next row, near: stare
  if (!s.over && e === 'land' && s.isles.kites[s.row + 1] && Math.random() < 0.3) say('じーっ');
  hud();
  if (s.over) finish();
}

let lastFrame = performance.now();
const camAt = new THREE.Vector3(0, 4, 7), lookAt = new THREE.Vector3();
function draw(alpha) {
  if (!st.ok || !g.s || !hero) return;
  const s = g.s, now = performance.now(), dt = Math.min(0.05, (now - lastFrame) / 1000); lastFrame = now;
  const a = clock.running && !s.over ? alpha : 1;
  // the creature: across, along (from row to row) and up (its bounce), squashed as it lands and stretched as it leaves
  const x = (g.prevX + (s.x - g.prevX) * a) * U;
  let z = -s.row * ROWZ, y = 0, sq = 1;
  if (s.dizzy === 0 && !s.over) {
    const u = Math.min(1, (s.tick - s.t0 + a) / s.dur), H = s.dur === K.HOP ? 1.5 : 0.7;
    z = -(s.from + (s.to - s.from) * u) * ROWZ; y = H * 4 * u * (1 - u);
    sq = u < 0.12 ? 0.75 + u * 2 : u > 0.9 ? 1 - (u - 0.9) * 2.5 : 1 + 0.12 * Math.sin(Math.PI * u);
  }
  hero.group.position.set(x, y, z);
  hero.body.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
  hero.group.rotation.y = -0.35 + g.input[0] * 0.003;       // facing the camera (looking back as it flees), turning as it steers
  setDizzy(hero, s.dizzy > 0 || (s.over && !s.safe));
  if (s.dizzy > 0) hero.group.rotation.y += now / 200;
  // the friend in the meadow bounces happily, more so once the hero arrives
  const fb = Math.abs(Math.sin(now / (s.safe ? 160 : 320))); friend.group.position.y = fb * (s.safe ? 0.8 : 0.3); friend.group.rotation.y = 0.2;
  // the Yamikaze sweep (drawn between ticks), flapping
  for (const k of kites) { const kx = K.kiteAt(s.isles, k.userData.row, s.tick) * U, kx1 = K.kiteAt(s.isles, k.userData.row, s.tick + 1) * U; k.position.x = kx + (kx1 - kx) * a; k.rotation.y = kx1 > kx ? Math.PI / 2 : -Math.PI / 2; const f = Math.sin(now / 90 + k.userData.row) * 0.5; k.userData.wings[0].rotation.z = f; k.userData.wings[1].rotation.z = -f; k.position.y = 1.3 + 0.15 * Math.sin(now / 300 + k.userData.row); }
  // the Gloom, and the rows it has swallowed sinking away
  const gr = K.gloomRow(s.level, s.tick) + Math.min(1, a) / K.gloomPace(s.level);
  gloom.position.set(x * 0.5, -0.5, -gr * ROWZ + 1.5); gloom.rotation.y += dt * 0.2; gloom.children.forEach((p, i) => (p.rotation.x += dt * (0.2 + (i % 5) * 0.05)));
  islandsOf.forEach((row, k) => row.forEach((isl) => { const gone = k <= Math.floor(gr); isl.position.y += ((gone ? -6 : 0) - isl.position.y) * Math.min(1, dt * 1.5); }));
  // the camera follows behind and above
  camAt.lerp(new THREE.Vector3(x * 0.6, 3.6, z + 6.5), Math.min(1, dt * 4)); lookAt.lerp(new THREE.Vector3(x * 0.6, 0.4, z - 4.5), Math.min(1, dt * 4));
  st.camera.position.copy(camAt); st.camera.lookAt(lookAt);
  flowerOf.forEach((f) => (f.rotation.y += dt * 0.8));
  // the sun ahead, the sparkles twinkling, the lanterns rising
  if (sun) { sun.position.set(camAt.x * 0.3, 7, camAt.z - 55); sun.lookAt(camAt); }
  if (sparkles) { sparkles.material.size = 0.2 + 0.06 * Math.sin(now / 260); sparkles.position.y = 0.25 * Math.sin(now / 1900); }
  for (const l of lanterns) { l.position.y += dt * l.userData.rise; if (l.position.y > 10) l.position.y = -1.5; l.position.x += Math.sin(now / 1400 + l.userData.sway) * dt * 0.08; }
  fx.update(dt); st.resize(); st.render();
  // the speech bubble over the creature
  const b = $('bubble');
  if (!b.hidden) {
    if (now > bubbleUntil) b.hidden = true;
    else { const p = hero.group.position.clone().add(new THREE.Vector3(0, 1.3, 0)).project(st.camera), cv = $('scene'); b.style.left = `${((p.x + 1) / 2) * cv.clientWidth}px`; b.style.top = `${((1 - p.y) / 2) * cv.clientHeight}px`; }
  }
}

function hud() {
  const s = g.s;
  $('hearts').textContent = '♥'.repeat(s.hearts) + '♡'.repeat(K.HEARTS - s.hearts);
  $('rows').textContent = `Row ${Math.min(s.best, s.isles.n + 1)} of ${s.isles.n + 1}`;
  $('flowers').textContent = `✿ ${s.flowers}`;
}

async function finish() {
  if (g.done) return;
  clock.stop(); g.done = true; $('go').textContent = '▶ Play again'; $('end').disabled = true;
  const s = g.s, who = $('who').value === 'mochi' ? 'Mochi' : 'Onigiri';
  const record = { format: 'ccng-record-1', game: K.GAME, rules: RELEASE, round: g.round ? g.round.id : null, seed: g.seed, params: g.params, moves: g.moves, ticks: s.tick };
  const res = K.replay(record);
  const p = getPlayer();
  await enqueue({ ...record, player: p.id, nickname: p.nickname, recordId: newRecordId(), deviceScore: res.score, finishedOnDevice: new Date().toISOString() });
  const what = s.safe ? `${who} is safe in Hidamari Meadow, with ${s.hearts} ${s.hearts === 1 ? 'heart' : 'hearts'} left and ${s.flowers} crystal ${s.flowers === 1 ? 'flower' : 'flowers'}.`
    : s.over ? `${who} was ${s.why === 'fell' ? 'lost to the clouds' : s.why} on row ${s.row} of ${s.isles.n + 1}.` : `Stopped on row ${s.row} of ${s.isles.n + 1}.`;
  $('result').replaceChildren(el('div', { class: 'card' }, el('p', {}, what),
    el('p', {}, 'Score on this device: ', el('span', { class: 'score' }, String(res.score))),
    el('p', { class: 'muted small' }, g.round ? 'Sending to the CCN Cloud, which replays the game and gives the score that counts…' : 'Free play is not ranked; the CCN Cloud still checks the score when it is online.')));
  draw(0);
  const r = await flush();
  if (r.unreachable && g.round) $('result').append(el('p', { class: 'small' }, `Kept on this device until the CCN Cloud can be reached. It counts only if it arrives before the round closes (${timeLeft(g.round.closes)} left).`));
  showMine(K.GAME, $('mine'), describe);
}

// ---------- controls: a finger down hops forward, dragging steers; or the arrow keys (up, or Space, to hop) ----------
const cv = $('scene');
const begin = () => { if (!g.done && !clock.running && g.s && !g.started) run(); };
cv.addEventListener('pointerdown', (e) => { input.drag = { x0: e.clientX, dx: 0 }; try { cv.setPointerCapture(e.pointerId); } catch {} begin(); e.preventDefault(); });
cv.addEventListener('pointermove', (e) => { if (input.drag) input.drag.dx = e.clientX - input.drag.x0; });
const release = () => { input.drag = null; };
cv.addEventListener('pointerup', release); cv.addEventListener('pointercancel', release);
const KEYS = { ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', ArrowUp: 'go', w: 'go', ' ': 'go' };
addEventListener('keydown', (e) => {
  if (e.target.closest && e.target.closest('input, select, dialog, button, a')) return;
  const k = KEYS[e.key] || KEYS[e.key.toLowerCase && e.key.toLowerCase()];
  if (k) { input.keys[k] = 1; begin(); e.preventDefault(); } else if (e.key === 'p' || e.key === 'Escape') { if (clock.running) pause(); }
});
addEventListener('keyup', (e) => { const k = KEYS[e.key] || KEYS[e.key.toLowerCase && e.key.toLowerCase()]; if (k) input.keys[k] = 0; });
addEventListener('blur', () => { input.drag = null; for (const k in input.keys) input.keys[k] = 0; });
for (let l = 1; l <= 20; l++) $('level').append(el('option', { value: l }, `Level ${l} · ${K.rowsOf(l) + 1} rows`));
$('level').addEventListener('change', () => newGame());
$('who').addEventListener('change', () => { if (!g.started || g.done) newGame({ params: g.params }); });
$('go').addEventListener('click', () => (clock.running ? pause() : run()));
$('end').addEventListener('click', () => { if (g.started && !g.done) finish(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && clock.running) pause(); });
addEventListener('resize', () => draw(0));
footer(); offlineReady('../../'); soundSwitch();
// for the screenshot tools only: with ?watch in the address, the game's state can be read (never written) from the page
if (new URLSearchParams(location.search).has('watch')) window.ccngWatch = () => g.s;
newGame(); showMine(K.GAME, $('mine'), describe);
cloudStatus($('cloud'), () => { showRounds(K.GAME, $('rounds'), describe, (round) => { newGame({ round, seed: round.seed, params: round.params }); $('play').scrollIntoView({ behavior: 'smooth' }); }, 'Kirakira Hop'); showMine(K.GAME, $('mine'), describe); });
