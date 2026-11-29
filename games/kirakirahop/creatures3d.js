// CCN Casual Games · Kirakira Hop · Mochi and Onigiri in 3D, and their voices.
// The two kawaii cats of CCN's own, designed for CCN Voices (GitHub ccn-voices, docs/creatures.md, 27 November 2026), built here in
// 3D with their colours and features unchanged: Mochi, a round cream rice-cake cat (#f3e6d3) with pink inner ears, a curly tail, big
// dark eyes with sparkles and pink cheeks; Onigiri, a white rice-ball cat with cat ears, a dark green nori belt (#1f3b2d) with an
// orange button, eyes always smiling shut, whiskers and a ω mouth. Their six voices are those of CCN Voices (web/creatures.js), made
// in the page with Web Audio, Mochi higher (pitch × 1.15), Onigiri lower (× 0.85); soft and seldom.
// © Computational Classnotes · CC BY-NC-SA 4.0
import { THREE } from '../../kit/k3d.js';
import { soundOn } from '../../kit/sound.js';

// a little light of their own (emissive), so a warm sky does not tint their true colours
const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0, emissive: color, emissiveIntensity: 0.22, ...extra });
const ball = (r, color, sx = 1, sy = 1, sz = 1, extra) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 18), mat(color, extra)); m.scale.set(sx, sy, sz); return m; };
const arc = (r, tube, color, from = 0, len = Math.PI) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 8, 20, len), mat(color)); m.rotation.z = from; return m; };

/** A cat ear: a three-sided cone, with a smaller pink one in front for Mochi. */
function ear(color, inner, x, tilt) {
  const g = new THREE.Group(), outer = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.34, 3), mat(color));
  outer.rotation.y = Math.PI / 6; g.add(outer);
  if (inner) { const i = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.22, 3), mat(inner)); i.position.set(0, -0.03, 0.06); i.rotation.y = Math.PI / 6; g.add(i); }
  g.position.set(x, 0.46, 0.02); g.rotation.z = tilt; return g;
}

/** Mochi, about 1 unit tall, facing +z. Returns { group, body, eyes: {open, dizzy} }. */
function mochi() {
  const group = new THREE.Group(), body = new THREE.Group(); group.add(body);
  const cream = 0xf3e6d3;
  const torso = ball(0.5, cream, 1, 0.93, 0.95); torso.position.y = 0.48; body.add(torso);
  body.add(Object.assign(ear(cream, 0xffb3c1, -0.25, 0.35), {}), ear(cream, 0xffb3c1, 0.25, -0.35));
  body.children.slice(-2).forEach((e) => (e.position.y += 0.46));
  const open = new THREE.Group();
  for (const x of [-0.17, 0.17]) {
    const e = ball(0.09, 0x1b1b2e, 1, 1.25, 0.6); e.position.set(x, 0.52, 0.42); open.add(e);
    const sp = ball(0.035, 0xffffff); sp.position.set(x + 0.035, 0.57, 0.47); open.add(sp);
  }
  const dizzy = crosses(0.52, 0.44); dizzy.visible = false;
  body.add(open, dizzy);
  for (const x of [-0.3, 0.3]) { const c = new THREE.Mesh(new THREE.CircleGeometry(0.075, 16), mat(0xff9aa8, { transparent: true, opacity: 0.75 })); c.position.set(x, 0.4, 0.43); c.rotation.y = x * 0.9; c.scale.y = 0.6; body.add(c); }
  const mouth = arc(0.04, 0.012, 0x1b1b2e, Math.PI); mouth.position.set(0, 0.4, 0.47); body.add(mouth);
  for (const x of [-0.17, 0.17]) { const f = ball(0.11, 0xe3d2bb, 1, 0.55, 1.2); f.position.set(x, 0.05, 0.12); body.add(f); }
  const curl = new THREE.CatmullRomCurve3([[0.3, 0.3, -0.35], [0.5, 0.35, -0.5], [0.62, 0.6, -0.45], [0.5, 0.78, -0.4], [0.4, 0.68, -0.38]].map((p) => new THREE.Vector3(...p)));
  body.add(new THREE.Mesh(new THREE.TubeGeometry(curl, 24, 0.055, 8, false), mat(cream)));
  return { group, body, eyes: { open, dizzy } };
}

/** Onigiri, about 1 unit tall, facing +z. */
function onigiri() {
  const group = new THREE.Group(), body = new THREE.Group(); group.add(body);
  const white = 0xfafafa, s = new THREE.Shape();
  // the rice ball's rounded triangle, from the CCN Voices drawing (y up)
  s.moveTo(0, 0.86); s.bezierCurveTo(0.42, 0.86, 0.6, 0.2, 0.5, -0.04); s.bezierCurveTo(0.42, -0.22, -0.42, -0.22, -0.5, -0.04); s.bezierCurveTo(-0.6, 0.2, -0.42, 0.86, 0, 0.86);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.08, bevelSegments: 5, curveSegments: 24 });
  geo.translate(0, 0.2, -0.25);
  body.add(new THREE.Mesh(geo, mat(white)));
  body.add(ear(white, null, -0.3, 0.4), ear(white, null, 0.3, -0.4));
  body.children.slice(-2).forEach((e) => (e.position.y += 0.42));
  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.3, 0.8), mat(0x1f3b2d, { roughness: 0.8 })); belt.position.y = 0.2; body.add(belt);
  const button = ball(0.055, 0xff8c1a); button.position.set(0, 0.2, 0.41); body.add(button);
  const open = new THREE.Group();
  for (const x of [-0.17, 0.17]) { const e = arc(0.06, 0.016, 0x1b1b2e); e.position.set(x, 0.6, 0.38); open.add(e); }
  const dizzy = crosses(0.6, 0.38); dizzy.visible = false;
  body.add(open, dizzy);
  for (const x of [-0.27, 0.27]) { const c = new THREE.Mesh(new THREE.CircleGeometry(0.065, 16), mat(0xff9aa8, { transparent: true, opacity: 0.75 })); c.position.set(x, 0.48, 0.37); c.scale.y = 0.6; body.add(c); }
  for (const x of [-0.025, 0.025]) { const m = arc(0.025, 0.01, 0x1b1b2e, Math.PI); m.position.set(x, 0.5, 0.39); body.add(m); }
  for (const [x, y, r] of [[-0.42, 0.53, 0.12], [-0.42, 0.47, -0.12], [0.42, 0.53, -0.12], [0.42, 0.47, 0.12]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.2, 4), mat(0xbbbbbb)); w.rotation.z = Math.PI / 2 + r; w.position.set(x, y, 0.3); body.add(w);
  }
  for (const x of [-0.18, 0.18]) { const f = ball(0.1, 0xe8e8e8, 1, 0.55, 1.2); f.position.set(x, 0.04, 0.12); body.add(f); }
  return { group, body, eyes: { open, dizzy } };
}

function crosses(y, z) {
  const g = new THREE.Group(), m = mat(0x1b1b2e);
  for (const x of [-0.17, 0.17]) for (const a of [Math.PI / 4, -Math.PI / 4]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.03, 0.03), m); b.position.set(x, y, z); b.rotation.z = a; g.add(b); }
  return g;
}

export function makeCreature(kind) {
  const c = kind === 'onigiri' ? onigiri() : mochi();
  c.kind = kind; c.pitch = kind === 'onigiri' ? 0.85 : 1.15; c.lastSound = 0;
  c.group.traverse((o) => { if (o.isMesh) o.castShadow = false; });
  return c;
}
/** Dizzy eyes (crosses) or the usual ones. */
export function setDizzy(c, on) { c.eyes.open.visible = !on; c.eyes.dizzy.visible = on; }

// ---------- their voices, as in CCN Voices ----------
let actx = null, lastSound = 0;
const wake = () => {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!actx && AC) { try { actx = new AC(); } catch { actx = null; } }
  if (actx && actx.state === 'suspended') actx.resume().catch(() => {});
};
addEventListener('pointerdown', wake, { passive: true }); addEventListener('keydown', wake);
function tone(shape, f0, f1, f2, dur, vol, at = 0) {
  const t = actx.currentTime + at, o = actx.createOscillator(), g = actx.createGain(), bp = actx.createBiquadFilter();
  o.type = shape;
  o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f1, t + dur * 0.45); o.frequency.linearRampToValueAtTime(f2, t + dur);
  bp.type = 'bandpass'; bp.frequency.value = 1800; bp.Q.value = 0.9;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(bp).connect(g).connect(actx.destination); o.start(t); o.stop(t + dur + 0.02);
}
// the volumes are those of CCN Voices, raised a little (× 3) for a game with the screen's full attention
const VOICES = {
  nya: (p) => { tone('triangle', 620 * p, 1080 * p, 760 * p, 0.28, 0.21); },
  squeak: (p) => { tone('sine', 900 * p, 1700 * p, 1500 * p, 0.11, 0.15); tone('sine', 1000 * p, 1800 * p, 1600 * p, 0.1, 0.135, 0.13); },
  boing: (p) => { tone('sine', 260 * p, 640 * p, 520 * p, 0.17, 0.15); },
  pop: (p) => { tone('square', 420 * p, 180 * p, 120 * p, 0.12, 0.09); },
  yawn: (p) => { tone('triangle', 560 * p, 420 * p, 300 * p, 0.7, 0.12); },
  purr: (p) => { for (let i = 0; i < 6; i++) tone('sawtooth', 95 * p, 105 * p, 95 * p, 0.09, 0.054, i * 0.1); },
};
/** A voice: soft and seldom (at most one every `gap` ms between them, as in CCN Voices' 1.2 s; a game's hops may use less). */
export function voice(c, kind, gap = 1200) {
  const now = performance.now();
  if (!actx || actx.state !== 'running' || !soundOn() || !VOICES[kind]) return;
  if (now - lastSound < gap) return;
  lastSound = c.lastSound = now;
  try { VOICES[kind](c.pitch); } catch { /* a device without some audio feature */ }
}
