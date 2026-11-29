// CCN Casual Games Kit · cloth: a sheet of fabric as a grid of points held by sticks (Verlet integration, the same method as
// kit/ragdoll.js), its top row pinned to points that move with a body, hanging under gravity, swinging with the body, kept out of
// the body by capsules round its bones, with a little air moving it. For capes (the owner, 29 November 2026, 23:39: "do the cape as
// fabric"), banners, flags. The look only.
// © Computational Classnotes · CC BY-NC-SA 4.0
import { THREE } from './k3d.js';

const STEP = 1 / 120;

/**
 * makeCloth({ cols, rows, length, widthTop, widthBottom, pins, capsules, ground, down, back, colour material })
 *   pins(out): fills out (an array of `cols` Vector3, world space) with where the top row is now;
 *   capsules(): [{ a: Vector3, b: Vector3, r }] in world space, the body to keep out of;
 *   ground(): the height of the floor in world space (or -Infinity);
 *   back(): a unit Vector3, the body's backward direction (where the cloth first hangs);
 *   gravity: metres per second² (9.8); stiffness passes; air: strength of the moving air.
 * Returns { mesh, step(dt), settle(n), dispose() }. The mesh's points are in world space: add it to the scene (or to a group with
 * no transform of its own).
 */
export function makeCloth(o) {
  const C = o.cols ?? 11, R = o.rows ?? 16, L = o.length ?? 1, wT = o.widthTop ?? 0.34, wB = o.widthBottom ?? 0.7;
  const N = C * R, pos = new Float32Array(N * 3), prev = new Float32Array(N * 3);
  const sticks = [];   // [i, j, rest]
  const at = (c, r) => r * C + c;
  const width = (r) => wT + (wB - wT) * (r / (R - 1)), dv = L / (R - 1);
  const flat = (c, r) => [(c / (C - 1) - 0.5) * width(r), -r * dv];   // the cloth's own flat layout (across, down)
  const link = (a, b) => { const [x1, y1] = flat(a % C, Math.floor(a / C)), [x2, y2] = flat(b % C, Math.floor(b / C)); sticks.push([a, b, Math.hypot(x2 - x1, y2 - y1)]); };
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
    if (c + 1 < C) link(at(c, r), at(c + 1, r));                       // across
    if (r + 1 < R) link(at(c, r), at(c, r + 1));                       // down
    if (c + 1 < C && r + 1 < R) { link(at(c, r), at(c + 1, r + 1)); link(at(c + 1, r), at(c, r + 1)); }   // shear
    if (c + 2 < C) link(at(c, r), at(c + 2, r));                       // bend
    if (r + 2 < R) link(at(c, r), at(c, r + 2));
  }
  // the mesh: a grid of two triangles a square, seen from both sides
  const geo = new THREE.BufferGeometry(), idx = [], uv = new Float32Array(N * 2);
  for (let r = 0; r < R - 1; r++) for (let c = 0; c < C - 1; c++) { const a = at(c, r), b = at(c + 1, r), d = at(c, r + 1), e = at(c + 1, r + 1); idx.push(a, d, b, b, d, e); }
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { uv[at(c, r) * 2] = c / (C - 1); uv[at(c, r) * 2 + 1] = 1 - r / (R - 1); }
  geo.setIndex(idx); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  const mesh = new THREE.Mesh(geo, o.material); mesh.frustumCulled = false; mesh.name = 'cloth';
  const pins = Array.from({ length: C }, () => new THREE.Vector3()), v = new THREE.Vector3(), w = new THREE.Vector3(), ab = new THREE.Vector3();
  const g = o.gravity ?? 9.8, passes = o.stiffness ?? 10, airK = o.air ?? 0.35, thick = o.thickness ?? 0.018;
  let acc = 0, t = 0, placed = false;

  function place() {   // hanging straight down behind the body from where the pins are
    o.pins(pins); const back = o.back();
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
      const k = at(c, r) * 3, [x] = flat(c, r), top = pins[c], spread = x - flat(c, 0)[0];
      w.set(0, -r * dv, 0).addScaledVector(back, 0.04 + r * 0.02);
      // spread sideways as the cape widens: along the line through the pins
      ab.copy(pins[C - 1]).sub(pins[0]).normalize().multiplyScalar(spread);
      v.copy(top).add(w).add(ab);
      pos[k] = prev[k] = v.x; pos[k + 1] = prev[k + 1] = v.y; pos[k + 2] = prev[k + 2] = v.z;
    }
    placed = true;
  }
  function sub(h, damp = 0.985) {
    t += h;
    o.pins(pins);
    const back = o.back(), air = airK * (0.6 + 0.4 * Math.sin(t * 1.7) * Math.sin(t * 0.63 + 1));
    for (let i = 0; i < N; i++) {
      const k = i * 3, r = Math.floor(i / C);
      if (r === 0) { const p = pins[i % C]; prev[k] = pos[k]; prev[k + 1] = pos[k + 1]; prev[k + 2] = pos[k + 2]; pos[k] = p.x; pos[k + 1] = p.y; pos[k + 2] = p.z; continue; }
      const vx = (pos[k] - prev[k]) * damp, vy = (pos[k + 1] - prev[k + 1]) * damp, vz = (pos[k + 2] - prev[k + 2]) * damp;
      prev[k] = pos[k]; prev[k + 1] = pos[k + 1]; prev[k + 2] = pos[k + 2];
      pos[k] += vx + back.x * air * h * h; pos[k + 1] += vy - g * h * h; pos[k + 2] += vz + back.z * air * h * h;
    }
    const caps = o.capsules(), floor = o.ground ? o.ground() : -Infinity;
    for (let it = 0; it < passes; it++) {
      for (const [a, b, rest] of sticks) {
        const ka = a * 3, kb = b * 3, ra = a < C, rb = b < C;
        const dx = pos[kb] - pos[ka], dy = pos[kb + 1] - pos[ka + 1], dz = pos[kb + 2] - pos[ka + 2], d = Math.hypot(dx, dy, dz) || 1e-9;
        const f = (d - rest) / d, wa = ra ? 0 : rb ? 1 : 0.5, wb = rb ? 0 : ra ? 1 : 0.5;
        pos[ka] += dx * f * wa; pos[ka + 1] += dy * f * wa; pos[ka + 2] += dz * f * wa;
        pos[kb] -= dx * f * wb; pos[kb + 1] -= dy * f * wb; pos[kb + 2] -= dz * f * wb;
      }
      for (let i = C; i < N; i++) {   // out of the body, and above the floor
        const k = i * 3; v.set(pos[k], pos[k + 1], pos[k + 2]);
        for (const cp of caps) {
          ab.subVectors(cp.b, cp.a); const len2 = ab.lengthSq() || 1e-9;
          const s = Math.min(1, Math.max(0, w.subVectors(v, cp.a).dot(ab) / len2));
          w.copy(cp.a).addScaledVector(ab, s);        // the nearest point of the bone's line
          const dd = v.distanceTo(w), rr = cp.r + thick;
          if (dd < rr) { if (dd < 1e-6) v.y += rr; else v.sub(w).multiplyScalar(rr / dd).add(w); }
        }
        if (v.y < floor + thick) v.y = floor + thick;
        pos[k] = v.x; pos[k + 1] = v.y; pos[k + 2] = v.z;
      }
    }
  }
  function show() { geo.attributes.position.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere(); }
  return {
    mesh,
    /** One frame: the time since the last (seconds); 0 (a still picture) lets the cloth settle where the body now is. */
    step(dt) {
      if (!placed) { place(); for (let i = 0; i < 160; i++) sub(STEP, 0.9); }
      if (!(dt > 0)) { for (let i = 0; i < 40; i++) sub(STEP, 0.85); show(); return; }
      acc = Math.min(acc + dt, 0.1);
      while (acc >= STEP) { sub(STEP); acc -= STEP; }
      show();
    },
    settle(n = 120) { if (!placed) place(); for (let i = 0; i < n; i++) sub(STEP, 0.88); show(); },
    reset() { placed = false; },
    dispose() { mesh.removeFromParent(); geo.dispose(); },
  };
}
