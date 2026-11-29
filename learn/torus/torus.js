// CCN Casual Games · Learn · the donut and the bacterium: the torus window (R, r, a point at θ and φ, its tangents and normal, the
// grid, the colours of Gaussian curvature, the clown's world), the torus cut open and laid flat, and a living sprinkle whose four
// tails move as the game's do (a bending wave down a chain of four segments) or as a real bacterium's do (rigid helices, turned).
// The owner, 29 November 2026, 21:45: "Torus geometry as donut ... from junior high level ... to first year of undergrad ... show
// how you animated the tail of the bacteria ... in Wolfram and in JS ... an interactive 3D window embedded in the page".
// © Computational Classnotes · CC BY-NC-SA 4.0
import { THREE, stage } from '../../kit/k3d.js';
import { footer } from '../../kit/ui.js';

const $ = (id) => document.getElementById(id);
const DEG = Math.PI / 180, VMAX = 80 * DEG;   // the game's glaze band: φ from 90° − 80° to 90° + 80°

// ---------------------------------------------------------------- the torus window
const T = stage($('torus3d'), { fov: 40, background: 0x17202b, aspect: 4 / 3 });
const P = { R: 3, r: 1.25, th: 30 * DEG, ph: 60 * DEG, grid: true, vecs: true, curv: false, band: false };
// the textbook torus, with z up; three.js has y up, so (x, y, z) is drawn at (x, z, −y)
const X = (th, ph, R = P.R, r = P.r) => new THREE.Vector3((R + r * Math.cos(ph)) * Math.cos(th), r * Math.sin(ph), -(R + r * Math.cos(ph)) * Math.sin(th));
const K = (ph, R = P.R, r = P.r) => Math.cos(ph) / (r * (R + r * Math.cos(ph)));
let cam = { yaw: 0.6, pitch: 0.55, dist: 11 };
const NU = 128, NV = 64;
const torusGeo = new THREE.BufferGeometry();
torusGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((NU + 1) * (NV + 1) * 3), 3));
torusGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array((NU + 1) * (NV + 1) * 3), 3));
{ const idx = []; for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const a = i * (NV + 1) + j, b = a + NV + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); } torusGeo.setIndex(idx); }
const torus = new THREE.Mesh(torusGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, side: THREE.DoubleSide }));
const gridMat = new THREE.LineBasicMaterial({ color: 0x17202b, transparent: true, opacity: 0.55 }), grid = new THREE.Group();
const marker = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffffff }));
const arrows = [0xff7a00, 0x00c853, 0x1f6bff].map((c) => new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 1.3, c, 0.3, 0.18));
if (T.ok) { T.scene.fog = null; T.scene.add(torus, grid, marker, ...arrows); }

const GLAZE = new THREE.Color(0xff1fa8), DOUGH = new THREE.Color(0xd9985a), BAND = new THREE.Color(0xffc400);
const curvColour = (k, kmax, out) => { const t = Math.max(-1, Math.min(1, k / kmax)); return t >= 0 ? out.setRGB(1, 1 - t * 0.85, 1 - t * 0.85) : out.setRGB(1 + t * 0.85, 1 + t * 0.6, 1); };
function buildTorus() {
  const pos = torusGeo.attributes.position.array, col = torusGeo.attributes.color.array, c = new THREE.Color();
  const kmax = (P.R > P.r * 1.05 ? Math.max(Math.abs(K(0)), Math.abs(K(Math.PI))) : 3 * Math.abs(K(0))) || 1;   // a horn or spindle torus: K is unbounded at the hole
  for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) {
    const th = (i / NU) * 2 * Math.PI, ph = (j / NV) * 2 * Math.PI, p = X(th, ph), k = (i * (NV + 1) + j) * 3;
    pos[k] = p.x; pos[k + 1] = p.y; pos[k + 2] = p.z;
    const v = Math.PI / 2 - ph, inBand = Math.abs(Math.atan2(Math.sin(v), Math.cos(v))) <= VMAX;   // the game's y, as an angle from the top
    if (P.curv) curvColour(K(ph), kmax, c); else c.copy(Math.sin(ph) > -0.15 ? GLAZE : DOUGH);
    if (P.band && inBand) c.lerp(BAND, 0.55);
    col[k] = c.r; col[k + 1] = c.g; col[k + 2] = c.b;
  }
  torusGeo.attributes.position.needsUpdate = true; torusGeo.attributes.color.needsUpdate = true; torusGeo.computeVertexNormals();
  grid.clear();
  if (P.grid) {
    for (let a = 0; a < 360; a += 30) {   // circles of constant θ (the short way) and of constant φ (the long way)
      grid.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 64 }, (_, j) => X(a * DEG, (j / 64) * 2 * Math.PI).multiplyScalar(1.004))), gridMat));
      grid.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 128 }, (_, i) => X((i / 128) * 2 * Math.PI, a * DEG).multiplyScalar(1.004))), gridMat));
    }
  }
}
function placePoint() {
  const p = X(P.th, P.ph), h = 1e-4;
  const Xt = X(P.th + h, P.ph).sub(X(P.th - h, P.ph)), Xp = X(P.th, P.ph + h).sub(X(P.th, P.ph - h));
  const n = new THREE.Vector3().crossVectors(Xp, Xt).normalize();   // outward (three.js's handedness: z drawn at −y)
  if (n.dot(p.clone().sub(new THREE.Vector3(P.R * Math.cos(P.th), 0, -P.R * Math.sin(P.th)))) < 0) n.negate();
  marker.position.copy(p);
  [Xt, Xp, n].forEach((d, i) => { arrows[i].position.copy(p); arrows[i].setDirection(d.clone().normalize()); arrows[i].visible = P.vecs; });
}
function readout() {
  const { R, r, th, ph } = P, kind = R > r + 1e-9 ? 'a ring torus (it has a hole)' : Math.abs(R - r) < 1e-9 ? 'a horn torus (the hole closed to a point)' : 'a spindle torus (it passes through itself)';
  const p = [(R + r * Math.cos(ph)) * Math.cos(th), (R + r * Math.cos(ph)) * Math.sin(th), r * Math.sin(ph)], k = K(ph), f = (x, d = 2) => x.toFixed(d);
  $('readout').innerHTML = `<dt>Kind</dt><dd>${kind}</dd><dt>Volume 2π²Rr²</dt><dd>${f(2 * Math.PI ** 2 * R * r * r)}</dd><dt>Area 4π²Rr</dt><dd>${f(4 * Math.PI ** 2 * R * r)}</dd>`
    + `<dt>The point (x, y, z)</dt><dd>(${p.map((x) => f(x)).join(', ')})</dd><dt>Curvature K at the point</dt><dd>${f(k, 3)} (${Math.abs(k) < 5e-4 ? 'flat here: on the top or bottom circle' : k > 0 ? 'positive: curved like a ball' : 'negative: a saddle'})</dd>`;
  $('Rv').textContent = f(R); $('rv').textContent = f(r); $('thv').textContent = Math.round(th / DEG) + '°'; $('phv').textContent = Math.round(ph / DEG) + '°';
}
function drawFlat() {
  const c = $('flat'), g = c.getContext('2d'), W = c.width, H = c.height, m = 22, s = W - 2 * m;
  g.clearRect(0, 0, W, H);
  g.fillStyle = '#ff1fa8'; g.fillRect(m, m, s, s);
  if (P.band) {   // the clown's world: φ from 10° to 170° (y = 0 at the top of the square)
    g.fillStyle = 'rgba(255,196,0,0.6)'; g.fillRect(m, m + s * (1 - (90 + 80) / 360), s, s * (160 / 360));
  }
  g.strokeStyle = 'rgba(23,32,43,0.35)'; g.lineWidth = 1;
  for (let a = 30; a < 360; a += 30) { const t = m + (s * a) / 360; g.beginPath(); g.moveTo(t, m); g.lineTo(t, m + s); g.moveTo(m, t); g.lineTo(m + s, t); g.stroke(); }
  g.strokeStyle = '#17202b'; g.lineWidth = 2; g.strokeRect(m, m, s, s);
  // the gluing: single arrows on top and bottom (glued to each other), double arrows on left and right
  g.fillStyle = '#17202b';
  const tri = (x, y, dx, dy) => { g.beginPath(); g.moveTo(x + dx * 7, y + dy * 7); g.lineTo(x - dx * 5 - dy * 5, y - dy * 5 + dx * 5); g.lineTo(x - dx * 5 + dy * 5, y - dy * 5 - dx * 5); g.fill(); };
  tri(m + s / 2, m, 1, 0); tri(m + s / 2, m + s, 1, 0);
  for (const o of [-6, 6]) { tri(m, m + s / 2 + o, 0, -1); tri(m + s, m + s / 2 + o, 0, -1); }
  g.font = '12px sans-serif'; g.fillText('θ →', m + s - 26, H - 5); g.save(); g.translate(11, m + 34); g.rotate(-Math.PI / 2); g.fillText('φ →', 0, 0); g.restore();
  const x = m + (s * (P.th / (2 * Math.PI))), y = m + s * (1 - P.ph / (2 * Math.PI));
  g.fillStyle = '#fff'; g.strokeStyle = '#17202b'; g.beginPath(); g.arc(x, y, 6, 0, 2 * Math.PI); g.fill(); g.stroke();
}
function update(rebuild = true) { if (rebuild) buildTorus(); placePoint(); readout(); drawFlat(); }

const bindRange = (id, key, toVal) => $(id).addEventListener('input', (e) => { P[key] = toVal(Number(e.target.value)); update(key === 'R' || key === 'r'); });
bindRange('R', 'R', (v) => v); bindRange('r', 'r', (v) => v); bindRange('th', 'th', (v) => v * DEG); bindRange('ph', 'ph', (v) => v * DEG);
for (const k of ['grid', 'vecs', 'curv', 'band']) $(k).addEventListener('change', (e) => { P[k] = e.target.checked; update(k !== 'vecs'); });
$('game').addEventListener('click', () => { P.R = 3; P.r = 1.25; $('R').value = 3; $('r').value = 1.25; P.band = true; $('band').checked = true; update(); });
$('flat').addEventListener('pointerdown', (e) => {
  const c = $('flat'), b = c.getBoundingClientRect(), m = 22 * b.width / c.width, s = b.width - 2 * m;
  const move = (ev) => {
    const u = Math.min(1, Math.max(0, (ev.clientX - b.left - m) / s)), v = Math.min(1, Math.max(0, 1 - (ev.clientY - b.top - m) / s));
    P.th = u * 2 * Math.PI; P.ph = v * 2 * Math.PI; $('th').value = Math.round(P.th / DEG); $('ph').value = Math.round(P.ph / DEG); update(false);
  };
  move(e); c.setPointerCapture(e.pointerId); c.onpointermove = move; c.onpointerup = () => { c.onpointermove = null; };
});

/** Drag to turn, pinch or wheel to come closer: for either window. */
function orbit(canvas, view, near, far) {
  const pts = new Map(); let pinch = 0;
  canvas.style.touchAction = 'none';
  canvas.addEventListener('pointerdown', (e) => { pts.set(e.pointerId, [e.clientX, e.clientY]); canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => {
    if (!pts.has(e.pointerId)) return;
    const [x0, y0] = pts.get(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 1) { view.yaw -= (e.clientX - x0) * 0.008; view.pitch = Math.max(-1.45, Math.min(1.45, view.pitch + (e.clientY - y0) * 0.008)); }
    else if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) view.dist = Math.max(near, Math.min(far, view.dist * pinch / d)); pinch = d; }
  });
  const up = (e) => { pts.delete(e.pointerId); pinch = 0; };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); view.dist = Math.max(near, Math.min(far, view.dist * Math.exp(e.deltaY * 0.001))); }, { passive: false });
}
const look = (S, v, at = new THREE.Vector3()) => {
  S.camera.position.set(at.x + v.dist * Math.cos(v.pitch) * Math.sin(v.yaw), at.y + v.dist * Math.sin(v.pitch), at.z + v.dist * Math.cos(v.pitch) * Math.cos(v.yaw));
  S.camera.lookAt(at);
};
if (T.ok) { orbit($('torus3d'), cam, 3, 30); update(); }

// ---------------------------------------------------------------- the bacterium window
const B = stage($('bug3d'), { fov: 40, background: 0x0e2a3a, aspect: 16 / 9 });
const bugView = { yaw: 2.2, pitch: 0.35, dist: 1.5 };
const bug = new THREE.Group(), tailsGame = [], tailsReal = new THREE.Group();
const Rb = 0.068, Lb = 0.34, COLOUR = 0x2979ff;
if (B.ok) {
  B.scene.fog = null;
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(Rb, Lb, 8, 24), new THREE.MeshPhysicalMaterial({ color: COLOUR, roughness: 0.25, clearcoat: 1 }));
  body.rotation.x = Math.PI / 2; bug.add(body);
  const tailMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(COLOUR).multiplyScalar(0.7), roughness: 0.5 });
  // the game's tails: exactly as in games/clownrun/clownrun.js, four chains of four segments, from the rear pole
  for (let i = 0; i < 4; i++) {
    const pivot = new THREE.Group(); pivot.position.set(Math.cos(i * 1.57) * Rb * 0.45, Math.sin(i * 1.57) * Rb * 0.45, -(Lb / 2 + Rb * 0.7)); bug.add(pivot);
    let parent = pivot; const segs = [];
    for (let k = 0; k < 4; k++) {
      const seg = new THREE.Group(); seg.position.z = k ? -0.045 : 0; parent.add(seg);
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.008, 0.05, 6), tailMat); m.rotation.x = Math.PI / 2; m.position.z = -0.022; seg.add(m);
      segs.push(seg); parent = seg;
    }
    tailsGame.push(segs);
  }
  // a real bacterium's: four rigid left-handed helices, bundled behind the cell, each turned by its motor as a whole
  class Helix extends THREE.Curve {
    constructor(a, pitch, len, phase) { super(); this.a = a; this.p = pitch; this.len = len; this.phase = phase; }
    getPoint(t, out = new THREE.Vector3()) { const s = t * this.len, w = (2 * Math.PI * s) / this.p + this.phase; return out.set(this.a * Math.cos(w), -this.a * Math.sin(w), -s); }
  }
  for (let i = 0; i < 4; i++) {
    const tail = new THREE.Mesh(new THREE.TubeGeometry(new Helix(0.028, 0.16, 1.1, (i * Math.PI) / 2), 360, 0.0055, 6), tailMat);
    tail.position.z = -(Lb / 2 + Rb * 0.6); tailsReal.add(tail);
  }
  bug.add(tailsReal); bug.position.z = 0.15;
  B.scene.add(bug);
  orbit($('bug3d'), bugView, 0.4, 4);
}
let mode = 'game', speed = 1, tGame = 0, last = performance.now();
document.querySelectorAll('input[name=mode]').forEach((r) => r.addEventListener('change', (e) => { mode = e.target.value; }));
$('speed').addEventListener('input', (e) => { speed = Number(e.target.value); $('speedv').textContent = '×' + speed; });

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (T.ok) { look(T, cam); T.render(); }
  if (B.ok) {
    tGame += dt * 1000 * speed;
    const real = mode === 'real';
    tailsGame.forEach((segs, i) => segs.forEach((seg, j) => {
      seg.visible = !real;
      seg.rotation.y = Math.sin(tGame / 55 - j * 0.9 + i * 1.3 + 1.7) * 0.5;   // the game's own two lines
      seg.rotation.x = Math.cos(tGame / 80 - j * 0.7 + i) * 0.2;
    }));
    tailsReal.visible = real;
    if (real) {
      // the motors turn the helices (shown slowed down: a real one turns about 100 times a second); the body turns the other way,
      // slower, as the turning force on it must balance
      tailsReal.children.forEach((t) => { t.rotation.z += dt * speed * 2 * Math.PI * 1.2; });
      bug.children[0].rotation.y -= dt * speed * 2 * Math.PI * 0.12;
    }
    look(B, bugView, new THREE.Vector3(0, 0, mode === 'real' ? -0.3 : -0.05)); B.render();
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
footer();
