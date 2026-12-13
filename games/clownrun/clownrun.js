// CCN Casual Games · Clown Run · the page. The clown is a real human figure: X Bot, character and motion-captured animations from
// Adobe Mixamo, as distributed with the three.js examples (kit/models/xbot.glb), dressed here as a clown (painted costume, nose, wig,
// hat, ruff, shoes); a clown of simple shapes stands in if the model cannot be loaded.
// The camera follows him and can be turned, tilted and drawn in or out (two fingers, the right mouse button, the wheel, or Q E R F Z X).
// He jumps with the Jump button, Space or J, a quick right click (also while the left button is held to run), a mouse's side button,
// or a quick tap of a second finger (a move of its own in the record, F.JUMP); P pauses.
// When he dies he falls as a ragdoll (kit/ragdoll.js), thrown by the blast onto the glaze: mode 'auto', so with three lives only at the
// last; ?ragdoll=every throws him at every life lost (he gets up as his dizziness ends), ?ragdoll=last as now. Drawing only.
// The rules (clownrun-rules.js) run in ticks, 30 a second, on the kit's fixed clock, on the
// glaze laid out flat; the drawing bends that onto the donut (the dough, the drips, the still sprinkles, the clown's running and the
// hoppers' arcs are drawing only). Each change of way is recorded with its tick; the finished game is kept as a record and sent to the
// CCN Cloud, which replays it tick by tick.
// © Computational Classnotes · CC BY-NC-SA 4.0
import * as F from './clownrun-rules.js';
import { THREE, PALETTE, stage, TickClock, bursts } from '../../kit/k3d.js';
import { Rng, freshSeed } from '../../kit/rng.js';
import { RELEASE } from '../../kit/version.js';
import { getPlayer } from '../../kit/player.js';
import { enqueue, flush, newRecordId } from '../../kit/queue.js';
import { timeLeft } from '../../kit/rounds.js';
import { showRounds, showMine } from '../../kit/play-common.js';
import { el, footer, cloudStatus, offlineReady } from '../../kit/ui.js';
import { play, soundSwitch } from '../../kit/sound.js';
import { GLTFLoader } from '../../kit/three/addons/loaders/GLTFLoader.js';
import { actionGestures } from '../../kit/controls.js';
import { makeRagdoll, ragdollOnLoss, ragdollMode } from '../../kit/ragdoll.js';
import { loadMyCharacter, getPlayer as getMyCharacter } from '../../kit/my-character.js';

const $ = (id) => document.getElementById(id);
const describe = (p) => `level ${p.level}`;
const st = stage($('scene'), { aspect: 3 / 4, fov: 58, background: 0xffe3c4 });
const g = { round: null, seed: 0, params: null, s: null, moves: [], done: false, started: false, prev: null, dir: 0, flash: 0 };

// ---------- the donut: x round the ring, y across the glaze, bent onto a torus ----------
const FX = 0.28, RR = 3.0, rr = 1.25, VMAX = (80 / 180) * Math.PI, LIFT = 0.012;
const v3 = () => new THREE.Vector3();
/** The point of the glaze at (x, y) in rule units, `h` above it, with its normal, the way ahead (x falling) and the way right (y rising). */
function frame(x, y, h = 0, out = { p: v3(), n: v3(), ahead: v3(), right: v3() }) {
  const u = (2 * Math.PI * x) / F.W, v = (y / F.Y) * VMAX, cu = Math.cos(u), su = Math.sin(u), cv = Math.cos(v), sv = Math.sin(v);
  const rad = RR + (rr + h) * sv;
  out.p.set(rad * cu, (rr + h) * cv, rad * su);
  out.n.set(sv * cu, cv, sv * su);
  out.ahead.set(su, 0, -cu);
  out.right.set(cv * cu, -sv, cv * su);
  return out;
}
const F0 = frame(0, 0), F1 = frame(0, 0), F2 = frame(0, 0);
const basis = new THREE.Matrix4();
/** Sets an object on the glaze at (x, y), standing on the normal, facing along the heading (hx ahead, hy right). */
function place(obj, x, y, h, hx = 1, hy = 0) {
  const f = frame(x, y, h, F0), fwd = f.ahead.clone().multiplyScalar(hx).addScaledVector(f.right, hy);
  if (fwd.lengthSq() < 1e-9) fwd.copy(f.ahead);
  fwd.normalize(); const side = v3().crossVectors(f.n, fwd).normalize();
  basis.makeBasis(side, f.n, fwd); obj.quaternion.setFromRotationMatrix(basis); obj.position.copy(f.p);
}

let clown = null, fx = null, shadow = null; const live = new Map(), world = new THREE.Group(), decor = new THREE.Group(), stars = new THREE.Group();
const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, ...o });
const RAGDOLL = ragdollMode('auto');
/** The donut for the ragdoll, in the clown's own space (`holder`): the glaze is the torus's surface, and he falls towards the middle of
 *  the dough under him. */
function donutGround(holder) {
  const inv = new THREE.Matrix4(), w = v3(), c = v3(), d = v3();
  const toWorld = (p) => w.copy(p).applyMatrix4(holder.matrixWorld);
  const out = () => { c.set(w.x, 0, w.z); if (c.lengthSq() < 1e-9) c.set(1, 0, 0); c.normalize().multiplyScalar(RR); d.subVectors(w, c); return d.length(); };
  return {
    gravity(p, o) { inv.copy(holder.matrixWorld).invert(); toWorld(p); out(); return o.copy(d).negate().transformDirection(inv).multiplyScalar(2.6); },
    ground(p, r) {
      toWorld(p); const dist = out(), R = rr + LIFT + 0.004 + r; if (dist >= R) return null;
      inv.copy(holder.matrixWorld).invert(); d.multiplyScalar(R / (dist || 1e-9));
      const to = c.clone().add(d).applyMatrix4(inv), normal = d.clone().normalize().transformDirection(inv);
      return { to, normal };
    },
  };
}
const SPRINKLE_COLOURS = [0xff1f5a, 0x1f5bff, 0xffd400, 0x00c853, 0xffffff, 0x9d1fff, 0xff7a00, 0x00c2e0];

function buildDonut() {
  const dough = new THREE.Mesh(new THREE.TorusGeometry(RR, rr, 64, 220), mat(0xd97a2b, { roughness: 0.8 }));
  dough.rotation.x = -Math.PI / 2; world.add(dough);
  // the glaze: a skin a little above the dough over the top, its edge dripping in waves (drawing only)
  const NU = 360, NT = 40, pos = [], idx = [];
  for (let i = 0; i <= NU; i++) {
    const u = (i / NU) * 2 * Math.PI, edge = VMAX + 0.2 + 0.11 * Math.sin(7 * u) + 0.07 * Math.sin(17 * u + 1) + 0.05 * Math.sin(31 * u + 2);
    for (let j = 0; j <= NT; j++) {
      const t = j / NT * 2 - 1, inner = t < 0, e = inner ? edge * 0.92 : edge, v = t * e, cu = Math.cos(u), su = Math.sin(u), rad = RR + (rr + 0.022) * Math.sin(v);
      pos.push(rad * cu, (rr + 0.022) * Math.cos(v), rad * su);
    }
  }
  for (let i = 0; i < NU; i++) for (let j = 0; j < NT; j++) { const a = i * (NT + 1) + j, b = a + NT + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gg.setIndex(idx); gg.computeVertexNormals();
  const glaze = new THREE.Mesh(gg, new THREE.MeshPhysicalMaterial({ color: 0xff3fa4, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.15, side: THREE.DoubleSide }));
  world.add(glaze);
  // the plate
  // a serving plate of white porcelain with a gold rim, on a dark walnut table (drawing only)
  const porcelain = new THREE.MeshPhysicalMaterial({ color: 0xece7df, roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.25 });
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(RR + rr + 1.4, RR + rr + 0.9, 0.18, 128), porcelain);
  plate.position.y = -rr - 0.1; world.add(plate);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(RR + rr + 1.32, 0.045, 12, 160), new THREE.MeshStandardMaterial({ color: 0xd4a017, metalness: 0.85, roughness: 0.3 }));
  rim.rotation.x = Math.PI / 2; rim.position.y = -rr - 0.005; world.add(rim);
  const inner = new THREE.Mesh(new THREE.TorusGeometry(RR + rr + 0.75, 0.018, 8, 160), new THREE.MeshStandardMaterial({ color: 0xd4a017, metalness: 0.85, roughness: 0.3 }));
  inner.rotation.x = Math.PI / 2; inner.position.y = -rr + 0.0; world.add(inner);
  const table = new THREE.Mesh(new THREE.CircleGeometry(40, 64), mat(0x3b2416, { roughness: 0.7 }));
  table.rotation.x = -Math.PI / 2; table.position.y = -rr - 0.2; world.add(table);
}

/** The still sprinkles: hundreds of them, lying on the glaze; the same for every game (drawing only). */
function buildDecor() {
  const geo = new THREE.CapsuleGeometry(0.03, 0.14, 3, 8); geo.rotateZ(Math.PI / 2);
  const rng = new Rng(0x5eed5), N = 1100, m = new THREE.InstancedMesh(geo, mat(0xffffff, { roughness: 0.4 }), N), o = new THREE.Object3D(), c = new THREE.Color();
  for (let i = 0; i < N; i++) {
    const x = rng.below(F.W), y = rng.below(2 * F.Y + 2400) - F.Y - 1200, a = rng.below(628) / 100;
    place(o, x, y, 0.05, Math.cos(a), Math.sin(a)); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
    m.setColorAt(i, c.setHex(SPRINKLE_COLOURS[rng.below(SPRINKLE_COLOURS.length)]));
  }
  decor.add(m);
}

/** The clown: CCN's own, a classic circus clown of the twentieth century: white greasepaint, a red bulb nose and painted smile,
 *  arched brows, red curls either side of a bald crown under a little hat, a pleated ruff, a baggy polka-dot suit with pompom buttons,
 *  white gloves and long red shoes. Built from simple shapes; faces +z, stands on y = 0, about 0.42 tall. */
function buildClown() {
  const c = new THREE.Group(), dots = document.createElement('canvas'); dots.width = dots.height = 256;
  const d = dots.getContext('2d'); d.fillStyle = '#f4f1ea'; d.fillRect(0, 0, 256, 256);
  const DOT = ['#e11d2a', '#2f6fe4', '#16a34a', '#f59e0b'];
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { d.fillStyle = DOT[(x + 2 * y) % 4]; d.beginPath(); d.arc(x * 32 + (y % 2) * 16 + 8, y * 32 + 16, 7, 0, 7); d.fill(); }
  const tex = new THREE.CanvasTexture(dots); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(2, 2); tex.colorSpace = THREE.SRGBColorSpace;
  const suit = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75 }), white = mat(0xffffff, { roughness: 0.45 }), paint = mat(0xfbf8f3, { roughness: 0.35 });
  const red = mat(0xd61f2c, { roughness: 0.3 }), shoe = mat(0xc81e28, { roughness: 0.25, metalness: 0.05 }), black = mat(0x14161a, { roughness: 0.3 }), blue = mat(0x2a4fd6, { roughness: 0.4 });
  const curl = mat(0xe8471e, { roughness: 0.8 }), hatMat = mat(0x1f2937, { roughness: 0.6 });
  const part = (geo, m, x, y, z, parent = c) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); parent.add(o); return o; };
  const legs = [], arms = [];
  for (const side of [-1, 1]) {
    // a baggy trouser leg, wider at the cuff, and a long shoe turned up a little at the toe
    const hip = new THREE.Group(); hip.position.set(0.042 * side, 0.15, 0); c.add(hip);
    part(new THREE.CylinderGeometry(0.036, 0.05, 0.12, 14), suit, 0, -0.065, 0, hip);
    part(new THREE.CylinderGeometry(0.052, 0.052, 0.012, 14), white, 0, -0.125, 0, hip);
    const s1 = part(new THREE.SphereGeometry(0.04, 18, 12), shoe, 0, -0.14, 0.04, hip); s1.scale.set(0.95, 0.55, 2.0);
    const s2 = part(new THREE.SphereGeometry(0.03, 14, 10), shoe, 0, -0.13, 0.105, hip); s2.scale.set(1.1, 0.8, 0.9);
    legs.push(hip);
    // a puffed sleeve, a white glove of four fat fingers and a cuff
    const sh = new THREE.Group(); sh.position.set(0.085 * side, 0.265, 0); c.add(sh);
    const sleeve = part(new THREE.CylinderGeometry(0.026, 0.034, 0.1, 12), suit, 0.012 * side, -0.05, 0, sh); sleeve.rotation.z = 0.22 * side;
    part(new THREE.TorusGeometry(0.03, 0.009, 8, 16), white, 0.022 * side, -0.1, 0, sh).rotation.x = Math.PI / 2;
    const hand = part(new THREE.SphereGeometry(0.028, 14, 10), white, 0.024 * side, -0.125, 0.004, sh); hand.scale.set(1, 1.05, 0.85);
    part(new THREE.SphereGeometry(0.011, 8, 6), white, 0.024 * side + 0.02 * side, -0.115, 0.012, sh);
    arms.push(sh);
  }
  // the baggy suit, gathered at the waist, with three pompom buttons and a flower
  const body = part(new THREE.SphereGeometry(0.09, 26, 20), suit, 0, 0.215, 0); body.scale.set(1, 1.08, 0.88);
  [0xe11d2a, 0x2f6fe4, 0x16a34a].forEach((col, i) => part(new THREE.SphereGeometry(0.014, 10, 8), mat(col, { roughness: 0.9 }), 0, 0.265 - i * 0.045, 0.078 - i * 0.004));
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; part(new THREE.SphereGeometry(0.008, 8, 6), mat(0xffd23f), -0.045 + Math.cos(a) * 0.011, 0.275 + Math.sin(a) * 0.011, 0.07); }
  part(new THREE.SphereGeometry(0.007, 8, 6), mat(0xe11d2a), -0.045, 0.275, 0.074);
  // the pleated ruff: a ring of puffs, white and red by turns, two rows
  for (let row = 0; row < 2; row++) for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2 + row * 0.17, r = 0.07 - row * 0.012;
    const p = part(new THREE.SphereGeometry(0.024 - row * 0.004, 10, 8), (i + row) % 2 ? white : red, Math.cos(a) * r, 0.318 + row * 0.012, Math.sin(a) * r * 0.95);
    p.scale.set(1, 0.5, 1); p.lookAt(0, 0.318, 0);
  }
  // the head: white greasepaint, the bald crown in skin, red curls either side
  const head = new THREE.Group(); head.position.set(0, 0.385, 0); c.add(head);
  const skull = part(new THREE.SphereGeometry(0.068, 28, 22), paint, 0, 0, 0, head); skull.scale.set(1, 1.04, 0.98);
  const crown = part(new THREE.SphereGeometry(0.0685, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.32), mat(0xf2c7a5, { roughness: 0.5 }), 0, 0.004, -0.006, head); crown.rotation.x = -0.35;
  for (const side of [-1, 1]) for (let i = 0; i < 7; i++) {
    const a = -0.9 + i * 0.32;
    part(new THREE.SphereGeometry(0.022 + (i % 2) * 0.006, 10, 8), curl, side * (0.062 + 0.012 * Math.cos(a * 2)), 0.01 + Math.sin(a) * 0.04, -0.012 + Math.cos(a) * 0.028 - 0.02, head);
  }
  // the face: the bulb nose, the painted smile (a wide red crescent with a white mouth line), eyes and blue arched brows
  part(new THREE.SphereGeometry(0.022, 20, 16), red, 0, -0.006, 0.07, head);
  const smile = part(new THREE.TorusGeometry(0.034, 0.011, 10, 28, Math.PI * 0.95), red, 0, -0.016, 0.064, head); smile.rotation.set(0.55, 0, Math.PI); smile.scale.z = 0.55;
  const lip = part(new THREE.TorusGeometry(0.034, 0.003, 6, 24, Math.PI * 0.9), black, 0, -0.018, 0.07, head); lip.rotation.set(0.55, 0, Math.PI);
  for (const side of [-1, 1]) {
    const eye = part(new THREE.SphereGeometry(0.011, 12, 10), white, 0.024 * side, 0.02, 0.06, head); eye.scale.z = 0.6;
    part(new THREE.SphereGeometry(0.006, 10, 8), black, 0.024 * side, 0.02, 0.067, head);
    const brow = part(new THREE.TorusGeometry(0.014, 0.003, 6, 14, Math.PI), blue, 0.024 * side, 0.036, 0.058, head); brow.rotation.x = -0.4;
    const mark = part(new THREE.OctahedronGeometry(0.008), blue, 0.024 * side, 0.005, 0.064, head); mark.scale.set(0.55, 1.5, 0.3);
  }
  // a little hat, cocked to one side, with a daisy in its band
  const hat = new THREE.Group(); hat.position.set(0.015, 0.068, -0.004); hat.rotation.z = -0.32; head.add(hat);
  part(new THREE.CylinderGeometry(0.036, 0.036, 0.006, 20), hatMat, 0, 0, 0, hat);
  part(new THREE.CylinderGeometry(0.022, 0.025, 0.04, 20), hatMat, 0, 0.022, 0, hat);
  part(new THREE.CylinderGeometry(0.0255, 0.0255, 0.009, 20), red, 0, 0.008, 0, hat);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; part(new THREE.SphereGeometry(0.006, 6, 5), white, 0.021 + Math.cos(a) * 0.007, 0.012 + Math.sin(a) * 0.007, 0.012, hat); }
  part(new THREE.SphereGeometry(0.005, 6, 5), mat(0xffd23f), 0.024, 0.012, 0.014, hat);
  c.userData = { legs, arms, head, body };
  return c;
}

/** A membrane texture for the living sprinkles: a bright body with darker granules inside and lighter flecks (drawing only). */
function membrane(hex) {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 64; const d = cv.getContext('2d'), c = new THREE.Color(hex);
  d.fillStyle = `#${c.getHexString()}`; d.fillRect(0, 0, 128, 64);
  const dark = c.clone().multiplyScalar(0.5), light = c.clone().lerp(new THREE.Color(0xffffff), 0.5), r = new Rng((hex >>> 0) || 1);
  d.globalAlpha = 0.6;
  for (let i = 0; i < 40; i++) { d.fillStyle = `#${(i % 3 ? dark : light).getHexString()}`; d.beginPath(); d.ellipse(r.below(128), 14 + r.below(36), 2 + r.below(6), 1 + r.below(3), r.below(314) / 100, 0, 7); d.fill(); }
  d.globalAlpha = 1; const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const LIVE_COLOURS = [0xff1744, 0x2979ff, 0x00e676, 0xd500f9, 0xff9100, 0x00e5ff];
/** A living sprinkle, like a great bacterium: a glossy rod lying along its way, with four lashing tails (flagella) behind; the crawlers
 *  in bold colours, the hoppers fatter and shorter, yellow with black hazard bands. No face. */
function buildLive(p) {
  const o = new THREE.Group(), hop = p.kind === 'hop', colour = hop ? 0xffd600 : LIVE_COLOURS[(p.id * 5) % LIVE_COLOURS.length];
  const bodyMat = new THREE.MeshPhysicalMaterial({ map: membrane(colour), roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.2, emissive: 0x000000 });
  const R = hop ? 0.085 : 0.068, L = hop ? 0.2 : 0.34;
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(R, L, 6, 18), bodyMat); body.rotation.x = Math.PI / 2; body.position.y = R; o.add(body);
  if (hop) for (const z of [-0.07, 0, 0.07]) { const band = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.02, R * 1.02, 0.025, 20, 1, true), mat(0x111111, { roughness: 0.4 })); band.rotation.x = Math.PI / 2; band.position.set(0, R, z); o.add(band); }
  const tails = [], tailMat = mat(new THREE.Color(colour).multiplyScalar(0.7).getHex(), { roughness: 0.5 });
  for (let i = 0; i < (hop ? 0 : 4); i++) {
    const pivot = new THREE.Group(); pivot.position.set(Math.cos(i * 1.57) * R * 0.45, R + Math.sin(i * 1.57) * R * 0.45, -(L / 2 + R * 0.7)); o.add(pivot);
    let parent = pivot; const segs = [];
    for (let k = 0; k < 4; k++) {
      const seg = new THREE.Group(); seg.position.z = k ? -0.045 : 0; parent.add(seg);
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.008, 0.05, 6), tailMat); m.rotation.x = Math.PI / 2; m.position.z = -0.022; seg.add(m);
      segs.push(seg); parent = seg;
    }
    tails.push(segs);
  }
  const ring = new THREE.Mesh(new THREE.RingGeometry(L * 0.62, L * 0.62 + 0.024, 32), new THREE.MeshBasicMaterial({ color: hop ? 0xff6d00 : 0xff1744, transparent: true, opacity: 0.8, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.006; o.add(ring);
  const fuse = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfff176 })); fuse.position.set(0, R * 2 + 0.01, 0); fuse.visible = false; o.add(fuse);
  o.userData = { body, bodyMat, fuse, ring, tails, colour, px: p.x, py: p.y, slot: (p.id * 2.39996) % (Math.PI * 2), phase: p.id * 1.7 };
  world.add(o); return o;
}

// ---------- the humanoid clown: the X Bot, dressed by a shader and by things fixed to its bones ----------
const C = { blue: 0x0b3dff, red: 0xff0a2a, yellow: 0xffe600, white: 0xffffff, face: 0xfffaf2, shoe: 0xe0001b, green: 0x00c853, wig: 0xff8a00 };
/** The costume, painted from where each point of the skin is in the model's rest pose (metres, a T-pose): a white face, white gloves
 *  and cuffs, a harlequin suit (blue with yellow dots on his right, red with white dots on his left), white ruffles at the ankles, red shoes. */
function costume() {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55, metalness: 0 });
  m.onBeforeCompile = (sh) => {
    for (const [k, v] of Object.entries({ cBlue: C.blue, cRed: C.red, cYellow: C.yellow, cWhite: C.white, cFace: C.face, cShoe: C.shoe, cSkin: 0xf2c2a0, cPink: 0xff6f9c })) sh.uniforms[k] = { value: new THREE.Color(v) };
    sh.vertexShader = 'varying vec3 vRest;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRest = position;');
    sh.fragmentShader = 'varying vec3 vRest;\nuniform vec3 cBlue, cRed, cYellow, cWhite, cFace, cShoe, cSkin, cPink;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec3 q = vRest; float ax = abs(q.x); vec3 col; float paintGlow = 0.0;
      if (q.y > 1.465 && ax < (q.y > 1.55 ? 0.11 : 0.068)) {
        // the head and neck (not the shoulders): white greasepaint over the face, the bald crown and the back in skin
        float paint = smoothstep(-0.035, -0.005, q.z) * (1.0 - smoothstep(1.76, 1.785, q.y)); col = mix(cSkin, cFace, paint); paintGlow = 0.18 * paint;
        if (q.z > 0.04) {
          // the painted smile: a wide red U across the cheeks, thickest in the middle, with a black line for the mouth
          float ys = 1.622 + 3.2 * q.x * q.x, th = 0.004 + 0.011 * max(0.0, 1.0 - pow(q.x / 0.062, 2.0));
          if (ax < 0.066 && abs(q.y - ys) < th) { col = cRed; paintGlow = 0.05; }
          if (ax < 0.05 && abs(q.y - ys) < 0.0018) { col = vec3(0.01); paintGlow = 0.0; }
          // arched blue brows high above the eyes
          float ex = ax - 0.036;
          if (abs(ex) < 0.022 && abs(q.y - (1.733 - 9.0 * ex * ex)) < 0.0032) { col = cBlue; paintGlow = 0.0; }
          // round pink cheeks
          if (length(vec2(ax - 0.06, q.y - 1.645)) < 0.016) { col = cPink; paintGlow = 0.05; }
        }
      }
      else if (ax > 0.655) col = cWhite;
      else if (ax > 0.6 && q.y > 1.3) col = cWhite;
      else if (q.y < 0.105) col = cShoe;
      else if (q.y < 0.15) col = cWhite;
      else { bool left = q.x > 0.0; vec3 f = fract(q * 13.0) - 0.5; col = length(f) < 0.27 ? (left ? cWhite : cYellow) : (left ? cRed : cBlue); }
      diffuseColor.rgb = col;`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * paintGlow;');
  };
  return m;
}
function loadHumanClown() {
  new GLTFLoader().load('../../kit/models/xbot.glb', (gltf) => {
    const m = gltf.scene, H = 0.46, k = H / 1.806, holder = new THREE.Group();
    m.scale.setScalar(k); holder.add(m);
    m.traverse((o) => { if (o.isMesh) { o.material = costume(); o.frustumCulled = false; } });
    holder.updateMatrixWorld(true);
    const bone = (n) => m.getObjectByName('mixamorig' + n) || m.getObjectByName('mixamorig:' + n);
    /** a thing made at its rest-pose place (x, y, z, in metres), then fixed to a bone so that it moves with him */
    const fix = (geo, colour, b, x, y, z, o = {}) => {
      const mesh = new THREE.Mesh(geo, o.mat || mat(colour, { roughness: o.rough ?? 0.4 }));
      mesh.position.set(x * k, y * k, z * k); if (o.rot) mesh.rotation.set(...o.rot); if (o.scale) mesh.scale.set(...o.scale);
      holder.add(mesh); mesh.updateMatrixWorld(true); bone(b).attach(mesh); return mesh;
    };
    const S = (r, w = 18, h = 14) => new THREE.SphereGeometry(r * k, w, h);
    // the face: a red bulb nose, eyes, blue arched brows and diamonds, pink cheeks, a wide red painted smile
    fix(S(0.032, 24, 18), C.red, 'Head', 0, 1.655, 0.142, { rough: 0.2 });
    for (const sx of [-1, 1]) {
      fix(S(0.023, 20, 16), C.white, 'Head', 0.036 * sx, 1.697, 0.109, { scale: [1, 1.25, 0.7], rough: 0.25 });
      fix(S(0.012, 14, 12), 0x111111, 'Head', 0.036 * sx, 1.694, 0.124, { rough: 0.15 });
      fix(S(0.004, 8, 6), C.white, 'Head', 0.032 * sx, 1.699, 0.134);
    }
    // the wig: bright orange curls over the ears and round the back, the crown bald; a little black hat with a red band and a daisy
    // the curls as first made (26, of 0.030 and 0.038 m, from round the back to over the ears), stopping short of the eyes, so that
    // they frame the face and do not cover it
    for (let i = 0; i < 26; i++) {
      const a = Math.PI * (0.18 + 0.46 * (i % 13) / 12) * (i < 13 ? 1 : -1), r = 0.1 + 0.012 * (i % 3);
      fix(S(0.03 + 0.008 * (i % 2), 12, 10), C.wig, 'Head', Math.sin(a) * r, 1.665 + 0.035 * ((i * 7) % 3) / 2, -Math.cos(a) * r * 0.95 + 0.02, { rough: 0.85 });
    }
    const hatMat = mat(0x111111, { roughness: 0.5 });
    fix(new THREE.CylinderGeometry(0.085 * k, 0.085 * k, 0.012 * k, 24), 0, 'Head', 0.02, 1.795, -0.005, { mat: hatMat, rot: [0, 0, -0.3] });
    fix(new THREE.CylinderGeometry(0.052 * k, 0.058 * k, 0.09 * k, 24), 0, 'Head', 0.033, 1.84, -0.005, { mat: hatMat, rot: [0, 0, -0.3] });
    fix(new THREE.CylinderGeometry(0.059 * k, 0.059 * k, 0.02 * k, 24), C.red, 'Head', 0.028, 1.808, -0.005, { rot: [0, 0, -0.3] });
    fix(S(0.022), C.white, 'Head', 0.06, 1.815, 0.04, { scale: [1, 1, 0.4] }); fix(S(0.012), C.yellow, 'Head', 0.06, 1.815, 0.047);
    // the pleated ruff, two rows, red and white by turns; pompom buttons; puffed cuffs at the wrists and ruffles at the ankles; long red shoes
    for (let row = 0; row < 2; row++) for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2 + row * 0.16, r = 0.125 - row * 0.03;
      fix(S(0.034 - row * 0.008, 10, 8), (i + row) % 2 ? C.white : C.red, row ? 'Neck' : 'Spine2', Math.sin(a) * r, 1.49 + row * 0.03, Math.cos(a) * r * 0.85 - 0.015, { scale: [1, 0.55, 1] });
    }
    [[1.3, 0.16, C.yellow, 'Spine2'], [1.2, 0.12, C.green, 'Spine1'], [1.08, 0.14, C.red, 'Spine']].forEach(([y, z, c, b]) => fix(S(0.026, 12, 10), c, b, 0, y, z, { rough: 0.9 }));
    for (const [sx, side] of [[1, 'Left'], [-1, 'Right']]) {
      fix(new THREE.TorusGeometry(0.05 * k, 0.02 * k, 8, 18), C.white, side + 'Hand', 0.645 * sx, 1.438, -0.05, { rot: [0, Math.PI / 2, 0] });
      fix(new THREE.TorusGeometry(0.075 * k, 0.022 * k, 8, 18), C.white, side + 'Leg', 0.082 * sx, 0.16, 0.0, { rot: [Math.PI / 2, 0, 0] });
      fix(S(0.1, 22, 16), C.shoe, side + 'Foot', 0.082 * sx, 0.055, 0.12, { scale: [0.75, 0.5, 2.1], rough: 0.2 });
    }
    const mixer = new THREE.AnimationMixer(m), acts = {};
    for (const clip of gltf.animations) acts[clip.name] = mixer.clipAction(clip);
    const dg = donutGround(holder);
    holder.userData = { model: true, mixer, acts, now: null, doll: makeRagdoll(m, holder, { height: H, gravity: dg.gravity, ground: dg.ground }) };
    clownHolder = holder;
    if (!(runnerWanted() !== 'clown' && myRunner)) putRunner(holder);     // unless the player's own character runs instead
  }, undefined, () => {});
}
// ---------- the runner: the clown, or the player's own character from the Humanoid Laboratory (kit/my-character.js) ----------
// Only the look changes: the rules, the score and the CCN Cloud's replay are the same for every runner.
let clownHolder = null, myRunner = null;
const RUNNER_KEY = 'ccng-clownrun-runner';
function runnerWanted() { try { return localStorage.getItem(RUNNER_KEY) || 'mine'; } catch { return 'mine'; } }
function putRunner(holder) {
  holder.userData.doll?.stop(); g.doll = null; holder.rotation.set(0, 0, 0);
  world.remove(clown); clown = holder; world.add(clown); clown.userData.now = null; clownAct('idle'); draw(0);
}
async function loadMyRunner() {
  const H = 0.46, me = await loadMyCharacter({ height: H }); if (!me) return null;
  const holder = new THREE.Group(); holder.add(me.model);
  me.model.traverse((o) => { if (o.isMesh) o.frustumCulled = false; });
  holder.updateMatrixWorld(true);
  const mixer = new THREE.AnimationMixer(me.mixerRoot || me.model), acts = {};
  for (const [name, clip] of Object.entries(me.clips)) acts[name] = mixer.clipAction(clip);
  const dg = donutGround(holder);
  holder.userData = { model: true, mine: me.name, mixer, acts, now: null, tick: me.tick, face: me.face,
    doll: makeRagdoll(me.model, holder, { height: H, gravity: dg.gravity, ground: dg.ground, bone: me.bone }) };
  return holder;
}
/** The runner list (the clown, and the player's character if one is kept), and the runner chosen put on the donut. */
async function setUpRunner() {
  const rec = await getMyCharacter().catch(() => null), sel = $('runner');
  if (rec) { sel.append(el('option', { value: 'mine' }, `My character: ${rec.name}`)); $('runner-note').textContent = `Your character “${rec.name}” comes from the Humanoid Laboratory; only the look changes, the rules and the score are the same.`; }
  sel.value = rec && runnerWanted() === 'mine' ? 'mine' : 'clown';
  sel.onchange = async () => {
    try { localStorage.setItem(RUNNER_KEY, sel.value); } catch { /* not kept */ }
    if (sel.value === 'mine') { myRunner = myRunner || await loadMyRunner(); if (myRunner) putRunner(myRunner); else sel.value = 'clown'; }
    if (sel.value === 'clown' && clownHolder) putRunner(clownHolder);
    sel.blur();
  };
  if (sel.value === 'mine') { myRunner = await loadMyRunner(); if (myRunner) putRunner(myRunner); else { sel.value = 'clown'; if (clownHolder) putRunner(clownHolder); } }
}
// ---------- Donut Forest: a scene of trees and bushes round the donut's waist (drawing only; the rules are the same) ----------
// The forest is CCN's own, grown in Blender by Free Form Accretions from the notebook forms/donut_forest.ff of GitHub ccn-blender-lab
// (a torus of the same radii as this donut, 3 and 1.25, its own shape not drawn), and kept here as donut-forest.glb. Its foliage is
// drawn in three flat tones, as leaves are painted in hand-drawn animation. It is loaded only when the scene is first chosen.
const SCENERY_KEY = 'ccng.clownrun.scenery';
let forest = null, forestLoading = false;
function toonRamp() {
  const t = new THREE.DataTexture(new Uint8Array([80, 80, 80, 255, 160, 160, 160, 255, 225, 225, 225, 255]), 3, 1, THREE.RGBAFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t;
}
function showScenery(which) {
  try { localStorage.setItem(SCENERY_KEY, which); } catch { /* not kept */ }
  if (which === 'forest' && !forest && !forestLoading) {
    forestLoading = true;
    new GLTFLoader().load('./donut-forest.glb', (gltf) => {
      const ramp = toonRamp(); forest = gltf.scene;
      forest.traverse((o) => { if (o.isMesh) o.material = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp }); });
      forest.visible = $('scenery').value === 'forest'; world.add(forest); forestLoading = false;
    }, undefined, () => { forestLoading = false; $('scenery').value = 'donut'; });
  }
  if (forest) forest.visible = which === 'forest';
}
function setUpScenery() {
  const sel = $('scenery');
  try { sel.value = localStorage.getItem(SCENERY_KEY) === 'forest' ? 'forest' : 'donut'; } catch { sel.value = 'donut'; }
  sel.addEventListener('change', () => { showScenery(sel.value); sel.blur(); });
  showScenery(sel.value);
}
/** Plays one of his clips, fading from the last one. */
function clownAct(name, fade = 0.25) {
  const u = clown.userData; if (!u.model || u.now === name || !u.acts[name]) return;
  const next = u.acts[name]; next.enabled = true; next.setEffectiveWeight(1); next.reset().play();
  if (u.now && u.acts[u.now]) next.crossFadeFrom(u.acts[u.now], fade, true);
  u.now = name;
}

if (st.ok) {
  const sky = document.createElement('canvas'); sky.width = 2; sky.height = 256;
  const c = sky.getContext('2d'), grad = c.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#2b6cff'); grad.addColorStop(0.6, '#7fb2ff'); grad.addColorStop(1, '#ffd0e4');
  c.fillStyle = grad; c.fillRect(0, 0, 2, 256);
  st.scene.background = new THREE.CanvasTexture(sky); st.scene.fog = new THREE.Fog(0xb8d2ff, 9, 26);
  st.scene.add(world, decor, stars);
  buildDonut(); buildDecor(); clown = buildClown(); world.add(clown); loadHumanClown(); setUpRunner(); setUpScenery();
  for (let i = 0; i < 5; i++) { const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.018), new THREE.MeshBasicMaterial({ color: 0xffe14d })); stars.add(s); }
  stars.visible = false;
  const sg = new THREE.CircleGeometry(0.1, 32); sg.rotateX(-Math.PI / 2);
  shadow = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ color: 0x2a0016, transparent: true, opacity: 0.3, depthWrite: false })); world.add(shadow);
  const fxRoom = new THREE.Group(); fxRoom.scale.setScalar(FX); st.scene.add(fxRoom); fx = bursts(fxRoom);   // the kit's pieces, at the donut's scale
} else { $('scene').hidden = true; $('no3d').hidden = false; }

// ---------- a game ----------
const clock = new TickClock(F.TICKS_PER_SECOND, tick, draw);
const input = { drag: null, keys: { up: 0, down: 0, left: 0, right: 0 } };
/** The free camera: it follows the clown; yaw turns it round him (0 behind him, looking ahead round the ring), pitch tilts it
 *  (0.2 low, 1.45 nearly overhead), dist draws it in or out. Running is relative to the way the camera looks. */
const CAM0 = { yaw: 0, pitch: 0.95, dist: 2.6 }, cam = { ...CAM0, ready: false, at: null, up: null };
const clampCam = () => { cam.pitch = Math.max(0.2, Math.min(1.45, cam.pitch)); cam.dist = Math.max(0.9, Math.min(6, cam.dist)); };

function clearLive() { for (const o of live.values()) world.remove(o); live.clear(); }
function newGame({ round = null, seed = null, params = null } = {}) {
  clock.stop();
  g.round = round; g.params = params || { level: Number($('level').value) }; g.seed = seed || freshSeed();
  g.s = F.start(g.params, g.seed); g.moves = []; g.done = false; g.started = false; g.prev = { x: 0, y: 0 }; g.dir = 0; g.flash = 0; g.run = 0; g.facing = [1, 0];
  if (params) $('level').value = String(params.level);
  $('play-h').textContent = round ? `Round ${round.id}` : `Free play · level ${g.params.level}`;
  $('go').textContent = '▶ Start'; $('end').disabled = true; $('result').replaceChildren();
  if (st.ok) { clearLive(); fx.clear(); clown.rotation.set(0, 0, 0); clown.userData.doll?.stop(); g.doll = null; cam.ready = false; g.hit = 0; g.fall = 0; g.land = 0; g.jumpWanted = false; }
  hud(); draw(0);
}
function run() { if (g.done) newGame({ params: g.params }); if (clock.running) return; g.started = true; $('end').disabled = false; $('go').textContent = '⏸ Pause'; clock.start(); }
function pause() { clock.stop(); $('go').textContent = '▶ Go on'; draw(0); }
function note(text) { const n = $('note'); n.textContent = text; n.classList.add('show'); requestAnimationFrame(() => setTimeout(() => n.classList.remove('show'), 600)); }

/** The way wanted now, 0 to 8, from the drag (by its angle, in eighths) or the keys. */
function wanted() {
  let ax = 0, ay = 0;                                       // ax: right on the screen, ay: up on the screen
  if (input.drag) { const { dx, dy } = input.drag; if (Math.hypot(dx, dy) < 14) return 0; ax = dx; ay = -dy; }
  else { const k = input.keys; ax = k.right - k.left; ay = k.up - k.down; if (!ax && !ay) return 0; }
  const a = Math.atan2(ax, ay) + cam.yaw, k = ((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8;   // 0 is ahead round the ring, turning to the right
  return k + 1;
}

function tick() {
  const s = g.s, w = wanted();
  let dir = null;
  if (w !== g.dir) { dir = w; g.dir = w; g.moves.push([s.tick + 1, w]); }
  else if (g.jumpWanted) { g.jumpWanted = false; if (s.air === 0 && s.jumpWait === 0) { dir = F.JUMP; g.moves.push([s.tick + 1, F.JUMP]); } }
  g.prev = { x: s.x, y: s.y };
  for (const p of s.sprinkles) { const o = live.get(p.id); if (o) { o.userData.px = p.x; o.userData.py = p.y; } }
  F.step(s, dir);
  for (const e of s.events) {
    if (e.type === 'wake') play('tick', 0.3);
    else if (e.type === 'jump') play('swish', 0.8);
    else if (e.type === 'land') { play('bounce', 0.5); g.land = 0.16; }
    else if (e.type === 'leap') play('whoosh', 0.3);
    else if (e.type === 'crash') { play('pop', 0.8); boom(e.x, e.y, [0xff4f8b, 0x3b82f6, 0xfacc15], 6); note(s.crashes > 1 ? `Pop! ×${s.crashes}` : 'Pop!'); }
    else if (e.type === 'stick') { play('hit', 0.7); g.hit = 0.5; note('Stuck! Fuse burning'); }
    else if (e.type === 'blast') { play('crash'); g.hit = 0.8; boom(e.x, e.y, [0xffb020, 0xff3b1f, 0xffffff, 0x22c55e, 0xa855f7], 10, 4); g.flash = 1; note(s.lives > 0 ? `Boom! ${s.lives} ${s.lives === 1 ? 'life' : 'lives'} left` : 'Boom!'); throwDoll(); }
  }
  if (s.sprinkles.some((p) => p.state === 'stuck' && p.fuse % 8 === 0)) play('tick', 0.9);
  hud();
  if (s.over || s.tick >= F.MAX_TICKS) finish();
}
/** The blast throws him as a ragdoll, when the mode says so for this life lost: up off the glaze and away to one side, tumbling. */
function throwDoll() {
  const s = g.s, d = clown.userData.doll;
  if (!st.ok || !d?.ok || !ragdollOnLoss(RAGDOLL, F.LIVES, s.lives)) return;
  d.stop(); g.doll = { facing: g.facing.slice() };
  place(clown, s.x, s.y, LIFT, g.doll.facing[0], g.doll.facing[1]); clown.scale.set(1, 1, 1);
  const a = Math.random() * Math.PI * 2, H = 0.46;
  d.start({ push: v3().set(Math.cos(a) * 0.6 * H, 1.6 * H, Math.sin(a) * 0.6 * H), spin: 1.4 });
}
function boom(x, y, colours, n, speed = 3) {
  if (!st.ok) return; const at = frame(x, y, 0.1, F1).p.clone().divideScalar(FX);
  for (const c of colours) fx.burst(at, c, n, speed);
}

/** How far through his jump he is (0 to 1), and his height on its arc (drawing only: the rules know only that he is in the air). */
const jumpPhase = (a) => (g.s.air > 0 ? Math.min(1, (F.JUMP_TICKS - g.s.air + (clock.running ? a : 0)) / F.JUMP_TICKS) : 0);
const jumpHeight = (a) => 0.4 * Math.sin(Math.PI * jumpPhase(a));
/** The Jump button: ready, in the air, or filling up again during the wait. */
function jumpButton(s) {
  const b = $('jump'); if (!b) return;
  const wait = s.air > 0 ? 1 : s.jumpWait / F.JUMP_WAIT;
  b.style.setProperty('--wait', String(wait)); b.classList.toggle('waiting', wait > 0); b.disabled = s.over;
}
let lastFrame = performance.now();
function draw(alpha) {
  if (!st.ok || !g.s) return;
  const s = g.s, now = performance.now(), dt = Math.min(0.05, (now - lastFrame) / 1000); lastFrame = now;
  const a = clock.running && !s.over ? alpha : 1;
  const mx = F.wrapD(s.x - g.prev.x), my = s.y - g.prev.y;
  const cx = g.prev.x + mx * a, cy = g.prev.y + my * a, moving = (mx !== 0 || my !== 0) && clock.running;
  if (moving) { g.facing = [-mx, my]; g.run += dt * 11; }
  // the clown: his clips (idle, run), a stagger when struck, his fall at the end, a spin of joy; or, standing in, the simple clown's limbs
  const u = clown.userData;
  g.hit = Math.max(0, (g.hit || 0) - dt);
  // the player's character's face (a VRM's own expressions): a smile when the round is won, a wince when struck, dazed while dizzy
  clown.userData.face?.set(s.over ? (s.solved ? 'won' : 'sad') : s.dizzy > 0 ? 'dizzy' : g.hit > 0 ? 'hurt' : 'neutral');
  if (u.model && u.doll.active) {
    // the ragdoll: lying where the blast threw him (carried along the glaze with him while he is dizzy), then, when the dizziness is
    // nearly over and lives are left, getting up into his run
    if (!s.over && s.dizzy <= 15 && u.doll.lying) u.doll.release(0.45);
    const go = clock.running || s.over ? dt : 0;
    if (!u.doll.lying) { clownAct(moving ? 'run' : 'idle'); u.mixer.update(go); u.tick?.(go); }
    place(clown, cx, cy, LIFT, g.doll.facing[0], g.doll.facing[1]); clown.scale.set(1, 1, 1);
    u.doll.update(go);
    if (!u.doll.active) g.doll = null;
  } else if (u.model) {
    clownAct(moving && !s.over ? 'run' : 'idle');
    u.mixer.update(clock.running || s.over ? dt : 0); u.tick?.(clock.running || s.over ? dt : 1 / 60);
    place(clown, cx, cy, LIFT + jumpHeight(a), g.facing[0], g.facing[1]);
    if (s.air > 0) clown.rotateX(0.18 * Math.sin(Math.PI * jumpPhase(a)));
    g.land = Math.max(0, (g.land || 0) - dt); clown.scale.set(1 + g.land * 0.8, 1 - g.land * 1.1, 1 + g.land * 0.8);
    if (g.hit > 0) clown.rotateX(-Math.sin(g.hit * 12) * 0.25 * g.hit);
    if (s.over && !s.solved) { g.fall = Math.min(1, (g.fall || 0) + dt * 1.6); clown.rotateX(-Math.PI / 2 * g.fall * g.fall); }
    else if (s.over && s.solved) { g.fall = 0; clown.rotateY((now / 300) % (Math.PI * 2)); clown.translateY(Math.abs(Math.sin(now / 160)) * 0.04); }
    else g.fall = 0;
  } else {
    const swing = moving ? Math.sin(g.run) : 0;
    u.legs[0].rotation.x = swing * 0.8; u.legs[1].rotation.x = -swing * 0.8; u.arms[0].rotation.x = -swing * 0.9; u.arms[1].rotation.x = swing * 0.9;
    place(clown, cx, cy, LIFT + jumpHeight(a) + (moving ? Math.abs(Math.cos(g.run)) * 0.02 : 0), g.facing[0], g.facing[1]);
    if (s.over && !s.solved) { clown.rotateX(-Math.PI / 2 * Math.min(1, (g.fall = (g.fall || 0) + dt * 2))); clown.translateY(0.05); } else g.fall = 0;
    if (s.over && s.solved) { u.arms[0].rotation.x = u.arms[1].rotation.x = Math.PI * 0.9; u.head.rotation.y = Math.sin(now / 200) * 0.3; } else u.head.rotation.y = 0;
  }
  if (shadow) { const hgt = jumpHeight(a); place(shadow, cx, cy, 0.03); shadow.scale.setScalar(1 - hgt * 1.1); shadow.material.opacity = 0.42 - hgt * 0.5; }
  jumpButton(s);
  stars.visible = s.dizzy > 0 && !s.over;
  if (stars.visible) { const f = frame(cx, cy, 0.5, F1); stars.children.forEach((m, i) => { const t = now / 300 + (i / 5) * Math.PI * 2; m.position.copy(f.p).addScaledVector(f.ahead, Math.cos(t) * 0.09).addScaledVector(f.right, Math.sin(t) * 0.09); m.rotation.y += dt * 6; }); }
  clown.visible = !!g.doll || !(s.dizzy > 0 && !s.over && Math.floor(now / 90) % 2 === 0) || s.dizzy < 10;
  // the living sprinkles
  const seen = new Set();
  for (const p of s.sprinkles) {
    seen.add(p.id);
    let o = live.get(p.id); if (!o) { o = buildLive(p); live.set(p.id, o); }
    const d = o.userData;
    if (p.state === 'stuck') {
      o.scale.setScalar(0.45);
      const f = frame(cx, cy, 0, F1), k = d.slot;
      place(o, cx, cy, 0.16 + 0.1 * ((Math.sin(k * 3) + 1) / 2), Math.cos(k), Math.sin(k));
      o.position.addScaledVector(f.ahead, Math.cos(k) * -0.06).addScaledVector(f.right, Math.sin(k) * 0.06);
      const hot = 1 - p.fuse / F.FUSE, blink = Math.floor(now / (200 - 160 * hot)) % 2 === 0;
      d.ring.visible = false; d.bodyMat.emissive.setHex(blink ? 0xff0000 : 0x000000); d.bodyMat.emissiveIntensity = 0.4 + hot; d.fuse.visible = true; d.fuse.scale.setScalar(1 + hot + Math.random() * 0.5);
      continue;
    }
    const pa = clock.running && !s.over ? a : 1, px = d.px + F.wrapD(p.x - d.px) * pa, py = d.py + (p.y - d.py) * pa;
    let h = LIFT, sc = 1;
    if (p.state === 'wake') { const t = 1 - p.t / F.WAKE; h = -0.2 + 0.21 * t; sc = 0.6 + 0.4 * t; o.rotation.set(0, 0, 0); }
    if (p.state === 'leap') h += Math.sin(Math.PI * (1 - (p.t - (1 - pa)) / F.LEAP_TICKS)) * 0.22;
    if (p.state === 'rest') sc = 1 + 0.12 * Math.sin(now / 60) * (p.t < 12 ? 1 : 0.2);
    place(o, px, py, h, -F.wrapD(cx - px), cy - py);
    if (p.state === 'wake') o.rotateZ(Math.sin(now / 45 + p.id) * 0.35);
    const beat = p.state === 'crawl' ? 1 + 0.06 * Math.sin(now / 70 + d.phase) : 1;
    o.scale.set(sc / Math.sqrt(beat), p.state === 'rest' ? 2 - sc : sc / Math.sqrt(beat), sc * beat);
    d.tails.forEach((segs, i) => segs.forEach((seg, j) => { seg.rotation.y = Math.sin(now / 55 - j * 0.9 + i * 1.3 + d.phase) * 0.5; seg.rotation.x = Math.cos(now / 80 - j * 0.7 + i) * 0.2; }));
    d.bodyMat.emissive.setHex(0x000000); d.fuse.visible = false; d.ring.visible = p.state !== 'wake' || p.t < F.WAKE / 2;
  }
  for (const [id, o] of live) if (!seen.has(id)) { world.remove(o); live.delete(id); }
  // the camera: behind and above the clown, looking ahead along the ring; it keeps nearer the glaze's middle than he does
  const cf = frame(cx, cy, 0.2, F1);
  if (g.doll) cf.p.copy(clown.localToWorld(clown.userData.doll.hips().clone())).addScaledVector(cf.n, 0.1);   // follow his body as it falls
  const view = cf.ahead.clone().multiplyScalar(Math.cos(cam.yaw)).addScaledVector(cf.right, Math.sin(cam.yaw));
  const want = cf.p.clone().addScaledVector(view, -cam.dist * Math.cos(cam.pitch)).addScaledVector(cf.n, cam.dist * Math.sin(cam.pitch));
  const ease = cam.ready ? Math.min(1, dt * 6) : 1;
  if (cam.ready) { cam.at.lerp(cf.p, ease); cam.up.lerp(cf.n, ease).normalize(); st.camera.position.lerp(want, ease); }
  else { cam.at = cf.p.clone(); cam.up = cf.n.clone(); st.camera.position.copy(want); cam.ready = true; }
  st.camera.up.copy(cam.up); st.camera.lookAt(cam.at);
  g.flash = Math.max(0, g.flash - dt * 2); st.renderer.toneMappingExposure = 1 + g.flash * 0.9;
  fx.update(dt); st.resize(); st.render();
}

function hud() {
  const s = g.s, left = Math.max(0, Math.ceil((F.ROUND - s.tick) / F.TICKS_PER_SECOND));
  $('score').textContent = `Score: ${F.score(s)}`; $('lives').textContent = `Lives: ${'♥'.repeat(Math.max(0, s.lives))}${'♡'.repeat(F.LIVES - Math.max(0, s.lives))}`;
  $('time').textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
}

async function finish() {
  if (g.done) return;
  clock.stop(); g.done = true; $('go').textContent = '▶ Run again'; $('end').disabled = true;
  const s = g.s;
  if (s.solved) play('win'); else if (s.over) play('lose');
  const record = { format: 'ccng-record-1', game: F.GAME, rules: RELEASE, round: g.round ? g.round.id : null, seed: g.seed, params: g.params, moves: g.moves, ticks: s.tick };
  const res = F.replay(record);
  const p = getPlayer();
  await enqueue({ ...record, player: p.id, nickname: p.nickname, recordId: newRecordId(), deviceScore: res.score, finishedOnDevice: new Date().toISOString() });
  const secs = Math.floor(s.tick / F.TICKS_PER_SECOND), t = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
  const what = s.solved ? `Survived the three minutes with ${s.lives} ${s.lives === 1 ? 'life' : 'lives'} left; ${s.crashes} crashes of sprinkles, ${s.blasted} more caught in blasts.`
    : s.over ? `Caught after ${t}; ${s.crashes} crashes of sprinkles, ${s.blasted} more caught in blasts.` : `Run ended at ${t}.`;
  $('result').replaceChildren(el('div', { class: 'card' }, el('p', {}, what),
    el('p', {}, 'Score on this device: ', el('span', { class: 'score' }, String(res.score))),
    el('p', { class: 'muted small' }, g.round ? 'Sending to the CCN Cloud, which replays the run and gives the score that counts…' : 'Free play is not ranked; the CCN Cloud still checks the score when it is online.')));
  const fade = () => { if (g.done && g.s === s && st.ok) { draw(1); if ((g.fall || 0) < 1 || s.solved) requestAnimationFrame(fade); } };
  requestAnimationFrame(fade);
  const r = await flush();
  if (r.unreachable && g.round) $('result').append(el('p', { class: 'small' }, `Kept on this device until the CCN Cloud can be reached. It counts only if it arrives before the round closes (${timeLeft(g.round.closes)} left).`));
  showMine(F.GAME, $('mine'), describe);
}

// ---------- controls: drag on the donut (let go to stand), or the arrow keys ----------
const cv = $('scene'), stick = $('stick');
const begin = () => { if (!g.done && !clock.running && g.s && !g.started) run(); };
function showStick() {
  if (!input.drag) { stick.hidden = true; return; }
  const r = cv.getBoundingClientRect(), d = input.drag, len = Math.hypot(d.dx, d.dy), k = len > 28 ? 28 / len : 1;
  stick.hidden = false; stick.style.left = `${d.x0 - r.left}px`; stick.style.top = `${d.y0 - r.top}px`;
  stick.style.setProperty('--kx', `${d.dx * k}px`); stick.style.setProperty('--ky', `${d.dy * k}px`);
}
const pts = new Map();          // the pointers on the canvas: the first runs; a second (or the right mouse button) turns and tilts the view
let look = null;
const lookStart = () => { const ls = [...pts.values()].filter((q) => q.role === 'look' || pts.size > 1); const [p1, p2] = ls.length ? ls : [...pts.values()];
  look = p2 ? { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2, d: Math.hypot(p1.x - p2.x, p1.y - p2.y) } : { x: p1.x, y: p1.y, d: 0 }; };
const jumpNow = () => { if (!g.started) begin(); g.jumpWanted = true; };
actionGestures(cv, jumpNow);   // a quick right click (also while running with the left), a side button, a second finger's quick tap (kit/controls.js)
cv.addEventListener('contextmenu', (e) => e.preventDefault());
cv.addEventListener('pointerdown', (e) => {
  if (e.button > 2) return;
  const lookRole = e.button === 2 || pts.size > 0;
  pts.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t0: performance.now(), role: lookRole ? 'look' : 'run' });
  try { cv.setPointerCapture(e.pointerId); } catch {}
  if (lookRole) lookStart();
  else { input.drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, dx: 0, dy: 0 }; showStick(); begin(); }
  e.preventDefault();
});
cv.addEventListener('pointermove', (e) => {
  const p = pts.get(e.pointerId); if (!p) return; p.x = e.clientX; p.y = e.clientY;
  if (look && (p.role === 'look' || pts.size > 1) && !(input.drag && input.drag.id === e.pointerId && pts.size === 1)) {
    const ls = [...pts.values()].filter((q) => q.role === 'look'), use = ls.length === 1 && pts.size > 1 ? [...pts.values()] : ls.length ? ls : [p];
    const [p1, p2] = use, mx = p2 ? (p1.x + p2.x) / 2 : p1.x, my = p2 ? (p1.y + p2.y) / 2 : p1.y, d = p2 ? Math.hypot(p1.x - p2.x, p1.y - p2.y) : 0;
    cam.yaw += (mx - look.x) * 0.008; cam.pitch += (my - look.y) * 0.006; if (look.d > 0 && d > 0) cam.dist *= look.d / d;
    clampCam(); look = { x: mx, y: my, d }; if (!clock.running) draw(0);
  }
  if (input.drag && input.drag.id === e.pointerId) { input.drag.dx = e.clientX - input.drag.x0; input.drag.dy = e.clientY - input.drag.y0; showStick(); }
});
const release = (e) => {
  if (e) pts.delete(e.pointerId); else pts.clear();
  if (!e || (input.drag && input.drag.id === e.pointerId)) { input.drag = null; showStick(); }
  if (![...pts.values()].some((p) => p.role === 'look') && pts.size < 2) look = null; else lookStart();
};
cv.addEventListener('pointerup', release); cv.addEventListener('pointercancel', release);
cv.addEventListener('wheel', (e) => { cam.dist *= e.deltaY > 0 ? 1.1 : 1 / 1.1; clampCam(); if (!clock.running) draw(0); e.preventDefault(); }, { passive: false });
$('jump').addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); if (!g.started) begin(); g.jumpWanted = true; });
$('jump').addEventListener('click', (e) => e.preventDefault());
$('view').addEventListener('click', () => { Object.assign(cam, CAM0); if (!clock.running) draw(0); });
const VIEW_KEYS = { q: () => (cam.yaw -= 0.12), e: () => (cam.yaw += 0.12), r: () => (cam.pitch += 0.08), f: () => (cam.pitch -= 0.08), z: () => (cam.dist /= 1.1), x: () => (cam.dist *= 1.1), c: () => Object.assign(cam, CAM0) };
const KEYS = { ArrowUp: 'up', w: 'up', ArrowDown: 'down', s: 'down', ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right' };
addEventListener('keydown', (e) => {
  if (e.target.closest && e.target.closest('input, select, dialog, button, a')) return;
  const vk = VIEW_KEYS[e.key.toLowerCase()]; if (vk) { vk(); clampCam(); if (!clock.running) draw(0); e.preventDefault(); return; }
  if (e.key in KEYS) { input.keys[KEYS[e.key]] = 1; begin(); e.preventDefault(); } else if (e.key === ' ' || e.key === 'j' || e.key === 'J') { if (clock.running) g.jumpWanted = true; else if (e.key === ' ') run(); e.preventDefault(); }
});
addEventListener('keyup', (e) => { if (e.key in KEYS) input.keys[KEYS[e.key]] = 0; });
addEventListener('blur', () => { pts.clear(); look = null; input.drag = null; showStick(); for (const k in input.keys) input.keys[k] = 0; });
for (let l = 1; l <= 20; l++) $('level').append(el('option', { value: l }, `Level ${l}`));
$('level').addEventListener('change', () => newGame());
$('go').addEventListener('click', () => (clock.running ? pause() : run()));
$('end').addEventListener('click', () => { if (g.started && !g.done) finish(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && clock.running) pause(); });
addEventListener('resize', () => draw(0));
footer(); offlineReady('../../'); soundSwitch();
newGame(); showMine(F.GAME, $('mine'), describe);
cloudStatus($('cloud'), () => { showRounds(F.GAME, $('rounds'), describe, (round) => { newGame({ round, seed: round.seed, params: round.params }); $('play').scrollIntoView({ behavior: 'smooth' }); }, 'Clown Run'); showMine(F.GAME, $('mine'), describe); });
