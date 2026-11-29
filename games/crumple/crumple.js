// CCN Casual Games · Crumple Crossing · the page. The rules (crumple-rules.js) run in ticks, 30 a second, on the kit's fixed clock:
// soft-body cars of nodes and plastic beams. This page only draws them: each open-source car model (models/README.md) is cut finer,
// embedded in its car's lattice (every vertex follows the eight nodes of its cell, trilinearly), and creased where the metal has
// flowed, so the dents, folds and torn-off parts drawn are exactly the ones the rules computed. Sparks, smoke and glass are for show.
// Each change of the controls is recorded with its tick; the finished run is kept as a record (docs/competitions.md).
// © Computational Classnotes · CC BY-NC-SA 4.0
import * as R from './crumple-rules.js';
import { THREE, PALETTE, stage, TickClock } from '../../kit/k3d.js';
import { GLTFLoader } from '../../kit/three/GLTFLoader.min.js';
import { RELEASE } from '../../kit/version.js';
import { freshSeed } from '../../kit/rng.js';
import { getPlayer } from '../../kit/player.js';
import { enqueue, flush, newRecordId } from '../../kit/queue.js';
import { timeLeft } from '../../kit/rounds.js';
import { showRounds, showMine } from '../../kit/play-common.js';
import { el, footer, cloudStatus, offlineReady } from '../../kit/ui.js';
import { play, loop, soundSwitch } from '../../kit/sound.js';

const $ = (id) => document.getElementById(id);
const describe = (p) => `${R.SCENES[p.scene - 1].name} · ${R.CARS[p.car].name}`;
const SKY = 0xbfd8ea;
const NARROW = matchMedia('(max-width: 700px)').matches;   // a phone held upright: a taller view
const st = stage($('scene'), { aspect: NARROW ? 4 / 5 : 16 / 10, fov: NARROW ? 62 : 55, background: SKY });
const g = { round: null, seed: 0, params: null, s: null, moves: [], done: false, started: false, input: [0, 0], replay: null, slow: false };

// ---------- the open-source models (models/README.md), each normalised to the cars' frame: y up, front toward +z, metres, standing on
// y = 0; a node "Body" and four wheel nodes WheelFL, WheelFR, WheelRL, WheelRR (L is +x, the driver's left), each wheel's node at its
// centre. The hubs of the rules run front −x, front +x, rear −x, rear +x.
const VIS = {
  sports:    { file: 'models/sports-car.glb', paints: [null, 0xe9e6df, 0x3a3e45, 0xfa8f2b, 0x1d4ea8, 0x0f7d55] },
  suv:       { file: 'models/suv.glb' },
  firetruck: { file: 'models/fire-truck.glb' },
  bus:       { file: 'models/bus.glb' },
};
const HUB_WHEELS = ['WheelFR', 'WheelFL', 'WheelRR', 'WheelRL'];
const loader = new GLTFLoader(), gltfCache = new Map();
const loadGltf = (file) => { if (!gltfCache.has(file)) gltfCache.set(file, loader.loadAsync(file)); return gltfCache.get(file); };

/** Materials: the model's own, drawn on both sides (a torn panel shows its inside); glass made plain and dark; paint by `paint`. */
function material(m, paint = null) {
  const name = ((m && m.name) || '').toLowerCase();
  if (/glass|window/.test(name)) return new THREE.MeshStandardMaterial({ color: 0x1c2733, roughness: 0.08, metalness: 0.4, transparent: true, opacity: 0.8, side: THREE.DoubleSide });
  let out = m && m.clone ? m.clone() : new THREE.MeshStandardMaterial({ color: 0x999999 });
  if (out.isMeshPhysicalMaterial) { out.transmission = 0; out.iridescence = 0; }
  if (paint !== null && name.startsWith('paint')) { out.color = new THREE.Color(paint); out.map = null; }
  out.side = THREE.DoubleSide; out.needsUpdate = true; return out;
}

/** The body's triangles, in the car's frame: positions, uvs, and each triangle's material index. */
function trianglesOf(gltf, paint) {
  const pos = [], uv = [], mat = [], mats = [], body = gltf.scene.getObjectByName('Body');
  gltf.scene.updateMatrixWorld(true);
  body.traverse((o) => {
    if (!o.isMesh) return;
    const geo = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld);
    const p = geo.attributes.position, t = geo.attributes.uv, mlist = Array.isArray(o.material) ? o.material : [o.material];
    const base = mats.length; mlist.forEach((m) => mats.push(material(m, paint)));
    const groupOf = (i) => { if (!geo.groups.length) return 0; const g = geo.groups.find((q) => i >= q.start && i < q.start + q.count); return g ? g.materialIndex : 0; };
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i)); uv.push(t ? t.getX(i) : 0, t ? t.getY(i) : 0);
      if (i % 3 === 0) mat.push(base + groupOf(i));
    }
  });
  return { pos, uv, mat, mats };
}

/** Cuts every triangle into four until no edge is longer than `max` metres, so the body can bend smoothly. */
function tessellate(T, max) {
  const pos = [], uv = [], mat = [];
  const L = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const mid = (a, b) => a.map((v, i) => (v + b[i]) / 2);
  const push = (p, u, m, depth) => {
    if (depth < 4 && Math.max(L(p[0], p[1]), L(p[1], p[2]), L(p[2], p[0])) > max) {
      const p01 = mid(p[0], p[1]), p12 = mid(p[1], p[2]), p20 = mid(p[2], p[0]), u01 = mid(u[0], u[1]), u12 = mid(u[1], u[2]), u20 = mid(u[2], u[0]);
      push([p[0], p01, p20], [u[0], u01, u20], m, depth + 1); push([p01, p[1], p12], [u01, u[1], u12], m, depth + 1);
      push([p20, p12, p[2]], [u20, u12, u[2]], m, depth + 1); push([p01, p12, p20], [u01, u12, u20], m, depth + 1);
      return;
    }
    for (let k = 0; k < 3; k++) { pos.push(...p[k]); uv.push(...u[k]); } mat.push(m);
  };
  for (let t = 0; t < T.mat.length; t++) {
    const p = [0, 1, 2].map((k) => T.pos.slice((t * 3 + k) * 3, (t * 3 + k) * 3 + 3)), u = [0, 1, 2].map((k) => T.uv.slice((t * 3 + k) * 2, (t * 3 + k) * 2 + 2));
    push(p, u, T.mat[t], 0);
  }
  return { ...T, pos, uv, mat };
}

/** Where a point of the car's frame sits in the lattice: cell (i, j, k) and the fractions within it (may run past 0 to 1). */
function latticeCoords(spec, x, y, z, clampTo = null) {
  const cz = ((z - spec.rear) * (R.NX - 1)) / (spec.front - spec.rear), cx = ((x + spec.W / 2) * (R.NZ - 1)) / spec.W;
  let i = Math.floor(cz), k = Math.floor(cx);
  const [i0, i1, , , k0, k1] = clampTo || [0, R.NX - 2, 0, R.NY - 2, 0, R.NZ - 2];
  i = Math.max(i0, Math.min(i1, i)); k = Math.max(k0, Math.min(k1, k));
  const fu = cz - i, fw = cx - k;
  const h = (ii, jj) => R.refNode(spec, ii, jj, 0)[1];
  const hy = (jj) => h(i, jj) * (1 - fu) + h(i + 1, jj) * fu;
  const [, , j0, j1] = clampTo || [0, 0, 0, R.NY - 2];
  let j = y < hy(1) ? 0 : 1; j = Math.max(j0, Math.min(j1, j));
  const fv = (y - hy(j)) / (hy(j + 1) - hy(j) || 1);
  return { i, j, k, fu, fv, fw };
}

/** Which part a triangle belongs to (index into R.PARTS), or −1 for the body; by its centre and which way it faces. */
function ownerOf(spec, c, nrm) {
  const L = latticeCoords(spec, c[0], c[1], c[2]), cellLen = (spec.front - spec.rear) / (R.NX - 1);
  const inCells = (P) => L.i >= P.cells[0] && L.i <= P.cells[1] && L.j >= P.cells[2] && L.j <= P.cells[3] && L.k >= P.cells[4] && L.k <= P.cells[5];
  for (let p = 0; p < R.PARTS.length; p++) {
    const P = R.PARTS[p]; if (!inCells(P)) continue;
    if (P.id === 'front bumper' && (nrm[2] > 0.3 || c[2] > spec.front - 0.45 * cellLen)) return p;
    if (P.id === 'rear bumper' && (nrm[2] < -0.3 || c[2] < spec.rear + 0.45 * cellLen)) return p;
    if (P.id === 'bonnet' && nrm[1] > 0.4) return p;
    if (P.id === 'tailgate' && nrm[2] < -0.4) return p;
    if (P.id === 'right door' && nrm[0] < -0.5 && c[0] < -spec.W / 2 + 0.55) return p;
    if (P.id === 'left door' && nrm[0] > 0.5 && c[0] > spec.W / 2 - 0.55) return p;
  }
  return -1;
}

/** A smooth, repeatable crease pattern: a direction and size of creasing for each point of the car's frame. */
const crease = (x, y, z) => [Math.sin(9.1 * x + 3.7 * y) * Math.sin(7.3 * z + 1.3), Math.sin(8.3 * y + 2.9 * z) * Math.sin(6.1 * x + 0.7), Math.sin(9.7 * z + 2.3 * x) * Math.sin(7.9 * y + 2.1)];

/**
 * One car's drawing, bound to its lattice in the world: a mesh for the body and one for each part, each vertex tied to eight nodes
 * (the body's own, or the part's) with trilinear weights. update() moves every vertex from the nodes, then creases by the damage.
 */
async function carDrawing(car, n) {
  const vis = VIS[car.key], gltf = await loadGltf(vis.file), spec = car.spec;
  const paint = vis.paints ? vis.paints[n % vis.paints.length] : null;
  const T = tessellate(trianglesOf(gltf, paint), Math.max(0.26, (spec.front - spec.rear) / 18));
  const owners = R.PARTS.map(() => []), body = [];
  for (let t = 0; t < T.mat.length; t++) {
    const a = T.pos.slice(t * 9, t * 9 + 3), b = T.pos.slice(t * 9 + 3, t * 9 + 6), c = T.pos.slice(t * 9 + 6, t * 9 + 9);
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const nr = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], nl = Math.hypot(...nr) || 1;
    const o = ownerOf(spec, [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3], nr.map((v) => v / nl));
    (o < 0 ? body : owners[o]).push(t);
  }
  const group = new THREE.Group(), pieces = [];
  const build = (tris, nodeOf, clamp) => {
    if (!tris.length) return null;
    tris.sort((p, q) => T.mat[p] - T.mat[q]);
    const nv = tris.length * 3, pos = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), ref = new Float32Array(nv * 3);
    const nodes = new Int32Array(nv * 8), lat = new Int32Array(nv * 8), fr = new Float32Array(nv * 3), glass = [];
    const geo = new THREE.BufferGeometry(); let start = 0, cur = T.mat[tris[0]];
    tris.forEach((t, q) => {
      if (T.mat[t] !== cur) { geo.addGroup(start * 3, (q - start) * 3, cur); start = q; cur = T.mat[t]; }
      if (T.mats[T.mat[t]].transparent) glass.push(q);
      for (let k = 0; k < 3; k++) {
        const v = q * 3 + k, P = T.pos.slice((t * 3 + k) * 3, (t * 3 + k) * 3 + 3);
        ref.set(P, v * 3); uv[v * 2] = T.uv[(t * 3 + k) * 2]; uv[v * 2 + 1] = T.uv[(t * 3 + k) * 2 + 1];
        const L = latticeCoords(spec, P[0], P[1], P[2], clamp);
        fr.set([L.fu, L.fv, L.fw], v * 3);
        let c = 0;
        for (let di = 0; di < 2; di++) for (let dj = 0; dj < 2; dj++) for (let dk = 0; dk < 2; dk++, c++) {
          const li = R.latticeIndex(L.i + di, L.j + dj, L.k + dk); lat[v * 8 + c] = li; nodes[v * 8 + c] = nodeOf(li);
        }
      }
    });
    geo.addGroup(start * 3, (tris.length - start) * 3, cur);
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    const mesh = new THREE.Mesh(geo, T.mats); mesh.frustumCulled = false; group.add(mesh);
    const piece = { mesh, geo, nodes, lat, fr, ref, nv, glass, broken: new Uint8Array(tris.length) };
    pieces.push(piece); return piece;
  };
  build(body, (li) => car.base + li, null);
  R.PARTS.forEach((P, p) => build(owners[p], (li) => car.parts[p].map.get(li), P.cells));
  // the wheels: the model's wheel meshes, one on each hub
  const wheels = car.hubs.map((h, w) => {
    const src = gltf.scene.getObjectByName(HUB_WHEELS[w]), m = new THREE.Group();
    if (src) { const inv = new THREE.Matrix4().makeTranslation(-src.position.x, -src.position.y, -src.position.z);
      src.traverse((o) => { if (o.isMesh) { const c = new THREE.Mesh(o.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)), Array.isArray(o.material) ? o.material.map((q) => material(q)) : material(o.material)); m.add(c); } }); }
    group.add(m); return { m, tumble: new THREE.Quaternion(), spinAxis: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize() };
  });
  return { car, group, pieces, wheels, glassDone: new Uint8Array(R.CELLS), still: 0 };
}

const nodeDamage = new Float32Array(R.NX * R.NY * R.NZ);
/** Moves a car's drawing to its nodes (between the last tick's place `P` and this tick's, by `a`), creased by the damage. */
function updateDrawing(d, P, a) {
  const W = g.s.W, car = d.car;
  if (car.asleep && d.still > 2) return; d.still = car.asleep ? d.still + 1 : 0;
  // damage at each lattice node: the plastic strain of the cells around it, eased so a light dent creases lightly
  nodeDamage.fill(0);
  for (let i = 0; i < R.NX; i++) for (let j = 0; j < R.NY; j++) for (let k = 0; k < R.NZ; k++) {
    let sum = 0, cnt = 0;
    for (let di = -1; di <= 0; di++) for (let dj = -1; dj <= 0; dj++) for (let dk = -1; dk <= 0; dk++) {
      const ci = i + di, cj = j + dj, ck = k + dk;
      if (ci < 0 || cj < 0 || ck < 0 || ci >= R.NX - 1 || cj >= R.NY - 1 || ck >= R.NZ - 1) continue;
      sum += car.cell[(ci * (R.NY - 1) + cj) * (R.NZ - 1) + ck]; cnt++;
    }
    const v = cnt ? sum / cnt : 0; nodeDamage[R.latticeIndex(i, j, k)] = Math.min(1, v * 0.35);
  }
  const X = (q) => P.x[q] + (W.x[q] - P.x[q]) * a, Y = (q) => P.y[q] + (W.y[q] - P.y[q]) * a, Z = (q) => P.z[q] + (W.z[q] - P.z[q]) * a;
  for (const pc of d.pieces) {
    const pos = pc.geo.attributes.position.array, { nodes, lat, fr, ref } = pc;
    for (let v = 0; v < pc.nv; v++) {
      const fu = fr[v * 3], fv = fr[v * 3 + 1], fw = fr[v * 3 + 2];
      let x = 0, y = 0, z = 0, dmg = 0, c = 0;
      for (let di = 0; di < 2; di++) for (let dj = 0; dj < 2; dj++) for (let dk = 0; dk < 2; dk++, c++) {
        const w = (di ? fu : 1 - fu) * (dj ? fv : 1 - fv) * (dk ? fw : 1 - fw), q = nodes[v * 8 + c];
        x += w * X(q); y += w * Y(q); z += w * Z(q); dmg += w * nodeDamage[lat[v * 8 + c]];
      }
      if (dmg > 0.003) { const cr = crease(ref[v * 3], ref[v * 3 + 1], ref[v * 3 + 2]), A = 0.1 * dmg; x += cr[0] * A; y += cr[1] * A; z += cr[2] * A; }
      pos[v * 3] = x; pos[v * 3 + 1] = y; pos[v * 3 + 2] = z;
    }
    // glass: where the metal round a window has flowed far enough, the pane shatters
    for (const q of pc.glass) {
      const v = q * 3, ci = cellOf(pc, v);
      if (!pc.broken[q] && car.cell[ci] > 0.06) { pc.broken[q] = 1; if (!d.glassDone[ci]) { d.glassDone[ci] = 1; fx.glass(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]); play('break', 0.9); } }
      if (pc.broken[q]) for (let k = 1; k < 3; k++) { pos[(v + k) * 3] = pos[v * 3]; pos[(v + k) * 3 + 1] = pos[v * 3 + 1]; pos[(v + k) * 3 + 2] = pos[v * 3 + 2]; }
    }
    pc.geo.attributes.position.needsUpdate = true; pc.geo.computeVertexNormals();
  }
  // the wheels, on their hubs: upright to the car (or tumbling once off), turned with the steering, spinning with the road
  const fr0 = R.carFrame(g.s, car), up = carUp(car, P, a), fwd = new THREE.Vector3(fr0.fx, 0, fr0.fz);
  const side = new THREE.Vector3().crossVectors(up, fwd).normalize(); fwd.crossVectors(side, up).normalize();
  const basis = new THREE.Matrix4().makeBasis(side, up, fwd), qCar = new THREE.Quaternion().setFromRotationMatrix(basis);
  car.hubs.forEach((h, w) => {
    const wd = d.wheels[w], q = h.node;
    wd.m.position.set(X(q), Y(q), Z(q));
    if (h.off) { wd.tumble.multiply(new THREE.Quaternion().setFromAxisAngle(wd.spinAxis, 0.25)); wd.m.quaternion.copy(wd.tumble); return; }
    const steer = h.front ? (0.5 * car.steer) / 8 : 0;
    wd.m.quaternion.copy(qCar).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), steer)).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), h.spin));
    wd.tumble.copy(wd.m.quaternion);
  });
}
function cellOf(pc, v) { const l0 = pc.lat[v * 8]; const i = Math.floor(l0 / (R.NY * R.NZ)), j = Math.floor(l0 / R.NZ) % R.NY, k = l0 % R.NZ; return (Math.min(i, R.NX - 2) * (R.NY - 1) + Math.min(j, R.NY - 2)) * (R.NZ - 1) + Math.min(k, R.NZ - 2); }
function carUp(car, P, a) {
  const W = g.s.W, n = car.node, p = (q) => new THREE.Vector3(P.x[q] + (W.x[q] - P.x[q]) * a, P.y[q] + (W.y[q] - P.y[q]) * a, P.z[q] + (W.z[q] - P.z[q]) * a);
  const f = p(n(R.NX - 2, 0, 1)).sub(p(n(1, 0, 1))), sd = p(n(3, 0, 0)).sub(p(n(3, 0, R.NZ - 1)));
  return new THREE.Vector3().crossVectors(f, sd).normalize();
}

// ---------- effects, for show only: sparks, smoke, glass ----------
function effects(scene) {
  const N = 1400, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), vel = new Float32Array(N * 3), life = new Float32Array(N), kind = new Uint8Array(N);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const dot = document.createElement('canvas'); dot.width = dot.height = 32; const c2 = dot.getContext('2d'); const gr = c2.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, '#fff'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c2.fillStyle = gr; c2.fillRect(0, 0, 32, 32);
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.22, map: new THREE.CanvasTexture(dot), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  pts.frustumCulled = false; scene.add(pts); let at = 0;
  const smokeMat = new THREE.MeshBasicMaterial({ color: 0x777777, transparent: true, opacity: 0.35, depthWrite: false }), smokeGeo = new THREE.SphereGeometry(0.5, 8, 6), smoke = [];
  const shardGeo = new THREE.BoxGeometry(0.07, 0.01, 0.06), shardMat = new THREE.MeshStandardMaterial({ color: 0xcfe8ff, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.8 }), shards = [];
  const spawn = (x, y, z, vx, vy, vz, l, k) => { const i = at; at = (at + 1) % N; pos.set([x, y, z], i * 3); vel.set([vx, vy, vz], i * 3); life[i] = l; kind[i] = k; };
  return {
    sparks(x, y, z, n, speed = 7) { for (let q = 0; q < n; q++) spawn(x, y, z, (Math.random() - 0.5) * speed, Math.random() * speed * 0.8, (Math.random() - 0.5) * speed, 0.35 + Math.random() * 0.5, 0); },
    smoke(x, y, z) { if (smoke.length > 40) { const o = smoke.shift(); scene.remove(o); } const m = new THREE.Mesh(smokeGeo, smokeMat.clone()); m.position.set(x, y, z); m.userData = { life: 2.2, v: 0.6 + Math.random() * 0.6 }; scene.add(m); smoke.push(m); },
    glass(x, y, z) { for (let q = 0; q < 26; q++) { const m = new THREE.Mesh(shardGeo, shardMat); m.position.set(x, y, z); m.userData = { v: new THREE.Vector3((Math.random() - 0.5) * 5, Math.random() * 3, (Math.random() - 0.5) * 5), life: 2.5 }; scene.add(m); shards.push(m); } },
    update(dt) {
      for (let i = 0; i < N; i++) {
        if (life[i] <= 0) { col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = 0; continue; }
        life[i] -= dt; vel[i * 3 + 1] -= 9.8 * dt;
        for (let k = 0; k < 3; k++) pos[i * 3 + k] += vel[i * 3 + k] * dt;
        if (pos[i * 3 + 1] < 0.02) { pos[i * 3 + 1] = 0.02; vel[i * 3 + 1] *= -0.3; vel[i * 3] *= 0.6; vel[i * 3 + 2] *= 0.6; }
        const f = Math.max(0, Math.min(1, life[i] * 2)); col[i * 3] = f; col[i * 3 + 1] = 0.55 * f * f + 0.1 * f; col[i * 3 + 2] = 0.12 * f * f * f;
      }
      geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
      for (let i = smoke.length - 1; i >= 0; i--) { const m = smoke[i], u = m.userData; u.life -= dt; m.position.y += u.v * dt; m.scale.multiplyScalar(1 + dt * 0.8); m.material.opacity = Math.max(0, 0.35 * u.life / 2.2); if (u.life <= 0) { scene.remove(m); smoke.splice(i, 1); } }
      for (let i = shards.length - 1; i >= 0; i--) { const m = shards[i], u = m.userData; u.life -= dt; u.v.y -= 9.8 * dt; m.position.addScaledVector(u.v, dt); if (m.position.y < 0.01) { m.position.y = 0.01; u.v.set(0, 0, 0); } m.rotation.x += 9 * dt; m.rotation.z += 7 * dt; if (u.life <= 0) { scene.remove(m); shards.splice(i, 1); } }
    },
    clear() { life.fill(0); smoke.splice(0).forEach((m) => scene.remove(m)); shards.splice(0).forEach((m) => scene.remove(m)); },
  };
}

// ---------- the world: ground, road, railway, walls, pillar, train ----------
const world = new THREE.Group(), carsGroup = new THREE.Group(); let fx = null, train = null, crossingLights = [], barrierArms = [];
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o });
function stripes(a, b, n = 8) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64; const x = c.getContext('2d');
  for (let i = 0; i < n; i++) { x.fillStyle = i % 2 ? a : b; x.beginPath(); const w = 128 / n; x.moveTo(i * w - 64, 64); x.lineTo(i * w - 64 + w, 64); x.lineTo(i * w + w, 0); x.lineTo(i * w, 0); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function buildWorld(s) {
  world.clear();
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(800, 800), std(0x7da35a)); ground.rotation.x = -Math.PI / 2; world.add(ground);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(12, 340), std(0x3b3f45, { roughness: 0.95 })); road.rotation.x = -Math.PI / 2; road.position.set(0, 0.01, -20); world.add(road);
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xf1f1e6 });
  for (let z = -185; z < 145; z += 9) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 4.5), lineMat); m.rotation.x = -Math.PI / 2; m.position.set(0, 0.02, z); world.add(m); }
  for (const x of [-5.7, 5.7]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 340), lineMat); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.02, -20); world.add(m); }
  const start = new THREE.Mesh(new THREE.PlaneGeometry(12, 0.5), new THREE.MeshBasicMaterial({ color: PALETTE.orange })); start.rotation.x = -Math.PI / 2; start.position.set(0, 0.025, R.START_Z + 3); world.add(start);
  // scenery: trees and sheds, far from the road
  const treeGeo = new THREE.ConeGeometry(1.6, 5, 7), trunkGeo = new THREE.CylinderGeometry(0.22, 0.28, 1.4, 6), leaf = std(0x2f6b3a), bark = std(0x6b4a2b);
  for (let q = 0; q < 70; q++) {
    const side = q % 2 ? 1 : -1, x = side * (14 + ((q * 37) % 60)), z = -190 + ((q * 53) % 330);
    if (s.scene.train && Math.abs(z) < 8) continue;
    const t = new THREE.Mesh(treeGeo, leaf); t.position.set(x, 3.6, z); world.add(t); const tr = new THREE.Mesh(trunkGeo, bark); tr.position.set(x, 0.7, z); world.add(tr);
  }
  const shedMat = [std(0xd9c3a5), std(0xb5543a), std(0x8aa0b4)];
  for (let q = 0; q < 10; q++) { const b = new THREE.Mesh(new THREE.BoxGeometry(8, 5 + (q % 3) * 2, 10), shedMat[q % 3]); b.position.set((q % 2 ? 1 : -1) * (34 + (q * 11) % 30), b.geometry.parameters.height / 2, -160 + q * 32); world.add(b); }
  const concrete = std(0xb8b4ac, { roughness: 0.95 }), hazard = new THREE.MeshStandardMaterial({ map: stripes('#f2c14e', '#17202b'), roughness: 0.7 });
  for (const [x0, y0, z0, x1, y1, z1] of s.walls) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), concrete); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); world.add(m);
    const band = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, 0.5), hazard); band.material.map.repeat.set((x1 - x0) / 1.2, 1); band.position.set((x0 + x1) / 2, y1 - 0.35, z0 - 0.01); band.rotation.y = Math.PI; world.add(band);
  }
  for (const [cx, cz, r, h] of s.pillars) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 24), concrete); m.position.set(cx, h / 2, cz); world.add(m);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.01, r + 0.01, 1.2, 24, 1, true), hazard); ring.material.map.repeat.set(4, 1); ring.position.set(cx, 1, cz); world.add(ring);
  }
  crossingLights = []; barrierArms = [];
  if (s.scene.train) {
    const ballast = new THREE.Mesh(new THREE.BoxGeometry(800, 0.25, 4.2), std(0x8d8577)); ballast.position.set(0, 0.0, 0); world.add(ballast);
    const sleepers = new THREE.InstancedMesh(new THREE.BoxGeometry(0.25, 0.12, 2.6), std(0x5a4632), 1200), mtx = new THREE.Matrix4();
    for (let q = 0; q < 1200; q++) { mtx.makeTranslation(-400 + q * 0.667, 0.16, 0); sleepers.setMatrixAt(q, mtx); } world.add(sleepers);
    for (const z of [-0.72, 0.72]) { const rail = new THREE.Mesh(new THREE.BoxGeometry(800, 0.14, 0.08), std(0x9aa3ad, { metalness: 0.8, roughness: 0.35 })); rail.position.set(0, 0.28, z); world.add(rail); }
    const deck = new THREE.Mesh(new THREE.BoxGeometry(12, 0.3, 4.4), std(0x45494f)); deck.position.set(0, 0.02, 0); world.add(deck);
    for (const [x, z, dir] of [[-6.6, -3.6, 1], [6.6, 3.6, -1]]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 3.2, 8), std(0xf1f1e6)); post.position.set(x, 1.6, z); world.add(post);
      const cross = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.2, 0.04), std(0xffffff)); cross.position.set(x, 3.0, z); cross.rotation.z = 0.8; world.add(cross);
      const cross2 = cross.clone(); cross2.rotation.z = -0.8; world.add(cross2);
      for (const dx of [-0.32, 0.32]) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 8), new THREE.MeshStandardMaterial({ color: 0x400000, emissive: 0xff2a1a, emissiveIntensity: 0 })); l.position.set(x + dx, 2.3, z - 0.1 * dir); world.add(l); crossingLights.push(l); }
      const arm = new THREE.Group(); arm.position.set(x, 1.0, z);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.12, 0.08), new THREE.MeshStandardMaterial({ map: stripes('#ff0000', '#ffffff', 10), roughness: 0.6 })); bar.material.map.repeat.set(5, 1); bar.position.x = dir * 2.8; arm.add(bar); world.add(arm); barrierArms.push({ arm, dir });
    }
    train = trainDrawing(); world.add(train);
  } else train = null;
}
function trainDrawing() {
  const t = new THREE.Group(), body = std(PALETTE.orange, { roughness: 0.5, metalness: 0.3 }), ink = std(PALETTE.ink, { roughness: 0.5 }), glass = std(0x1d2b3a, { roughness: 0.15, metalness: 0.4 }), wheel = std(0x2b2b2b, { metalness: 0.7 });
  const W = R.TRAIN.halfW * 2, H = R.TRAIN.y1 - R.TRAIN.y0;
  for (let c = 0; c < R.TRAIN.cars; c++) {
    const car = new THREE.Group(), L = R.TRAIN.carLen;
    const shell = new THREE.Mesh(new THREE.BoxGeometry(L, H, W), body); shell.position.set(-L / 2, R.TRAIN.y0 + H / 2, 0); car.add(shell);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(L + 0.02, 0.35, W + 0.02), ink); stripe.position.set(-L / 2, R.TRAIN.y0 + 1.1, 0); car.add(stripe);
    const win = new THREE.Mesh(new THREE.BoxGeometry(L - 2, 0.8, W + 0.03), glass); win.position.set(-L / 2, R.TRAIN.y0 + 2.4, 0); car.add(win);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(L - 0.4, 0.25, W - 0.5), ink); roof.position.set(-L / 2, R.TRAIN.y1 + 0.1, 0); car.add(roof);
    for (const x of [-2.5, -L + 2.5]) for (const z of [-0.72, 0.72]) for (const dx of [-0.9, 0.9]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.12, 14), wheel); w.rotation.x = Math.PI / 2; w.position.set(x + dx, 0.42, z); car.add(w); }
    if (c === 0) { const nose = new THREE.Mesh(new THREE.BoxGeometry(1.4, H * 0.7, W), body); nose.position.set(0.5, R.TRAIN.y0 + H * 0.35, 0); car.add(nose); const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff2c0, emissiveIntensity: 1.4 })); lamp.position.set(1.2, R.TRAIN.y0 + 1.2, 0); car.add(lamp); }
    car.position.x = -c * (R.TRAIN.carLen + R.TRAIN.gap); t.add(car);
  }
  return t;
}

if (st.ok) {
  st.scene.fog = new THREE.Fog(SKY, 60, 260); st.camera.far = 600; st.camera.updateProjectionMatrix();
  st.scene.add(world); st.scene.add(carsGroup); fx = effects(st.scene);
  const sun = new THREE.DirectionalLight(0xfff1dc, 1.2); sun.position.set(-30, 60, -20); st.scene.add(sun);
  // reflections for the paint and chrome: a soft sky over a green ground, rendered once into an environment map
  const env = new THREE.Scene(), dome = new THREE.SphereGeometry(50, 32, 16), cols = [], P = dome.attributes.position;
  for (let i = 0; i < P.count; i++) { const y = P.getY(i) / 50, c = y > 0 ? new THREE.Color(0xbfd8ea).lerp(new THREE.Color(0x5f8fc0), y) : new THREE.Color(0x6f8f55); cols.push(c.r, c.g, c.b); }
  dome.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  env.add(new THREE.Mesh(dome, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(6, 16, 8), new THREE.MeshBasicMaterial({ color: 0xffffff })); lamp.position.set(-20, 35, -15); env.add(lamp);
  st.scene.environment = new THREE.PMREMGenerator(st.renderer).fromScene(env, 0.02).texture; st.scene.environmentIntensity = 0.9;
} else { $('scene').hidden = true; $('no3d').hidden = false; }

// ---------- a game ----------
const clock = new TickClock(R.TICKS_PER_SECOND, tick, draw);
let drawings = [], prev = null, buildId = 0;
const engine = loop('roll'), scrape = loop('wind');

async function newGame({ round = null, seed = null, params = null, replay = null } = {}) {
  clock.stop();
  g.round = round; g.params = params || { scene: Number($('scenePick').value), car: $('carPick').value }; g.seed = seed || freshSeed();
  g.s = R.start(g.params, g.seed); g.moves = []; g.done = false; g.started = false; g.input = [0, 0]; g.replay = replay; g.slow = !!replay;
  g.cam = null; g.shake = 0; g.lastEnergy = 0;
  if (params) { $('scenePick').value = String(params.scene); $('carPick').value = params.car; }
  $('play-h').textContent = replay ? 'Watching again, slowly' : round ? `Round ${round.id}` : `Free play · ${describe(g.params)}`;
  $('go').textContent = replay ? '▶ Watch' : '▶ Start'; $('end').disabled = true; if (!replay) $('result').replaceChildren();
  clock.ms = 1000 / (replay ? R.TICKS_PER_SECOND / 4 : R.TICKS_PER_SECOND);
  savePrev(); hud();
  if (!st.ok) return;
  const id = ++buildId; buildWorld(g.s); fx.clear(); carsGroup.clear(); drawings = [];
  $('note').textContent = 'Loading the cars…'; $('note').classList.add('show');
  const made = await Promise.all(g.s.cars.map((c, n) => carDrawing(c, n + g.seed)));
  if (id !== buildId) return;
  drawings = made; made.forEach((d) => carsGroup.add(d.group)); $('note').classList.remove('show');
  draw(0);
}
function savePrev() { const W = g.s.W; prev = { x: W.x.slice(0, W.n), y: W.y.slice(0, W.n), z: W.z.slice(0, W.n), train: g.s.train ? g.s.train.x : 0 }; }
function run() { if (g.done && !g.replay) { newGame({ params: g.params }).then(run); return; } if (clock.running) return; g.started = true; $('end').disabled = false; $('go').textContent = '⏸ Pause'; clock.start(); }
function pause() { clock.stop(); $('go').textContent = '▶ Go on'; draw(0); engine.stop(); scrape.stop(); }
function note(text) { const n = $('note'); n.textContent = text; n.classList.add('show'); setTimeout(() => n.classList.remove('show'), 900); }

/** The controls held now: [throttle, steer]. */
function wanted() {
  const k = input.keys, b = input.btn;
  const th = (k.up || b.up ? 1 : 0) - (k.down || b.down ? 1 : 0), sr = (k.left || b.left ? 1 : 0) - (k.right || b.right ? 1 : 0);
  return [th, sr];
}

function tick() {
  const s = g.s;
  savePrev();
  if (g.replay) {
    const m = g.replay.moves.find((q) => q[0] === s.tick + 1);
    if (m) R.step(s, m[1], m[2]); else R.step(s);
    if (s.tick >= g.replay.ticks) R.stop(s);
  } else {
    const [th, sr] = wanted();
    if (th !== g.input[0] || sr !== g.input[1]) { g.input = [th, sr]; g.moves.push([s.tick + 1, th, sr]); R.step(s, th, sr); } else R.step(s);
  }
  if (st.ok) reactTo(s);
  hud();
  if (s.over) finish();
}

/** Sounds, sparks and shaking for what happened this tick. */
function reactTo(s) {
  const W = s.W;
  let tears = 0;
  for (const e of s.events) {
    if (e.type === 'crush') { const k = Math.min(1, e.energy / 60000); if (e.energy > 2500) { play(k > 0.5 ? 'crash' : 'hit', k); g.shake = Math.max(g.shake, Math.min(0.6, k)); } }
    else if (e.type === 'tear' && tears++ < 6) { fx.sparks(e.x, e.y, e.z, 14, 8); play('break', 0.5); }
    else if (e.type === 'weld') fx.sparks(e.x, e.y, e.z, 8, 6);
    else if (e.type === 'off') { fx.sparks(e.x, e.y, e.z, 40, 10); fx.smoke(e.x, e.y, e.z); play('break', 1); if (e.car === 0) note(`The ${e.part} is off!`); }
    else if (e.type === 'wheel') { fx.sparks(e.x, e.y, e.z, 40, 10); play('crash'); if (e.car === 0) note('A wheel is off!'); }
  }
  // metal scraping the road: sparks where a frame node drags along it fast
  let scraping = 0;
  for (const c of s.cars) if (!c.asleep) for (let i = c.base; i < c.base + R.NX * R.NY * R.NZ; i++) {
    if (W.y[i] <= W.r[i] + 0.005) { const v = Math.hypot(W.vx[i], W.vz[i]); if (v > 4) { scraping = Math.max(scraping, v); if (Math.random() < 0.3) fx.sparks(W.x[i], 0.05, W.z[i], 3, 4); } }
  }
  scrape.set(Math.min(1, scraping / 25));
  const fr = R.carFrame(s, s.cars[0]); engine.set(Math.min(1, 0.15 + Math.abs(fr.speed) / 45) * (s.cars[0].hubs.some((h) => !h.off) ? 1 : 0));
  if (s.train && Math.abs(s.train.x) < 160 && s.tick % 30 === 0 && s.train.x < 10) play('fall');
  const energy = R.damage(s).kJ; if (energy - g.lastEnergy > 40 && Math.random() < 0.5) fx.smoke(fr.cx, fr.cy + 0.5, fr.cz); g.lastEnergy = energy;
}

let lastFrame = performance.now();
function draw(alpha) {
  if (!st.ok || !g.s || !prev) return;
  const s = g.s, now = performance.now(), dt = Math.min(0.05, (now - lastFrame) / 1000); lastFrame = now;
  const a = clock.running && !s.over ? alpha : 1;
  for (const d of drawings) updateDrawing(d, prev, a);
  if (train) { train.position.x = prev.train + (s.train.x - prev.train) * a; }
  // the crossing: lights flash and arms come down while the train is near
  const near = s.train && s.train.x > -120 && s.train.x - R.TRAIN.cars * (R.TRAIN.carLen + R.TRAIN.gap) < 20;
  crossingLights.forEach((l, i) => { l.material.emissiveIntensity = near ? ((Math.floor(now / 450) + i) % 2 ? 2.2 : 0.05) : 0; });
  barrierArms.forEach(({ arm, dir }) => { const target = near ? 0 : dir * 1.45; arm.rotation.z += (target - arm.rotation.z) * Math.min(1, dt * 3); });
  camera(dt, a);
  fx.update(dt); st.resize(); st.render();
}

/** The camera: behind the player's car, or alongside, or above (C to change); it shakes with a heavy blow. */
const CAMS = ['chase', 'side', 'above'];
function camera(dt, a) {
  const s = g.s, fr = R.carFrame(s, s.cars[0]), W = s.W, n = s.cars[0].node(3, 1, 1);
  const cx = prev.x[n] + (W.x[n] - prev.x[n]) * a, cy = prev.y[n] + (W.y[n] - prev.y[n]) * a, cz = prev.z[n] + (W.z[n] - prev.z[n]) * a;
  const mode = CAMS[g.camMode || 0];
  if (!g.cam || g.cam.mode !== mode) g.cam = { mode, fx: fr.fx, fz: fr.fz, pos: new THREE.Vector3(cx, cy + 4, cz - 10) };
  const k = Math.min(1, dt * 3);
  if (Math.abs(fr.speed) > 1) { g.cam.fx += (fr.fx - g.cam.fx) * k; g.cam.fz += (fr.fz - g.cam.fz) * k; }
  const l = Math.hypot(g.cam.fx, g.cam.fz) || 1, fx0 = g.cam.fx / l, fz0 = g.cam.fz / l;
  let want;
  if (mode === 'chase') want = new THREE.Vector3(cx - fx0 * 10, 3.6, cz - fz0 * 10);
  else if (mode === 'side') want = new THREE.Vector3(cx + fz0 * 11, 2.4, cz - fx0 * 11 + fz0 * 2);
  else want = new THREE.Vector3(cx - fx0 * 3, 22, cz - fz0 * 3);
  g.cam.pos.lerp(want, Math.min(1, dt * 4));
  st.camera.position.copy(g.cam.pos);
  if (g.shake > 0.01) { st.camera.position.x += (Math.random() - 0.5) * g.shake; st.camera.position.y += (Math.random() - 0.5) * g.shake; g.shake *= Math.pow(0.02, dt); }
  st.camera.lookAt(cx + fx0 * 3, Math.max(0.8, cy), cz + fz0 * 3);
}

function hud() {
  const s = g.s, d = R.damage(s), fr = R.carFrame(s, s.cars[0]);
  $('speed').textContent = `${Math.round(Math.abs(fr.speed) * 3.6)} km/h`;
  $('energy').textContent = `Metal: ${d.kJ} kJ`;
  $('parts').textContent = `Off: ${d.parts} part${d.parts === 1 ? '' : 's'}, ${d.wheels} wheel${d.wheels === 1 ? '' : 's'}`;
  $('score').textContent = `Score: ${R.score(s)}`;
  $('time').textContent = `${Math.max(0, Math.ceil((R.MAX_TICKS - s.tick) / R.TICKS_PER_SECOND))} s`;
}

async function finish() {
  if (g.done) return;
  clock.stop(); g.done = true; engine.stop(); scrape.stop(); $('end').disabled = true;
  const s = g.s, d = R.damage(s);
  if (g.replay) { $('go').textContent = '▶ Play again'; g.replay = null; draw(0); return; }
  $('go').textContent = '▶ Play again';
  const record = { format: 'ccng-record-1', game: R.GAME, rules: RELEASE, round: g.round ? g.round.id : null, seed: g.seed, params: g.params, moves: g.moves, ticks: s.tick };
  const sc = R.score(s);   // the rules are exact, so this is what replaying the record gives (tests/crumple-rules.test.mjs)
  const p = getPlayer();
  await enqueue({ ...record, player: p.id, nickname: p.nickname, recordId: newRecordId(), deviceScore: sc, finishedOnDevice: new Date().toISOString() });
  const what = s.impactSpeed ? `First impact at ${s.impactSpeed} km/h (top speed ${s.maxSpeed} km/h). The metal of every car took ${d.kJ} kJ; ${d.parts} part${d.parts === 1 ? '' : 's'} and ${d.wheels} wheel${d.wheels === 1 ? '' : 's'} came off.`
    : `No crash this time (top speed ${s.maxSpeed} km/h).`;
  const again = el('button', { class: 'quiet', onclick: () => newGame({ seed: record.seed, params: record.params, replay: record }).then(() => { g.camMode = 1; run(); }) }, '▶ Watch again, slowly');
  $('result').replaceChildren(el('div', { class: 'card' }, el('p', {}, what),
    el('p', {}, 'Score on this device: ', el('span', { class: 'score' }, String(sc))), el('div', { class: 'row' }, again),
    el('p', { class: 'muted small' }, g.round ? 'Sending to the CCN Cloud, which replays the run and gives the score that counts…' : 'Free play is not ranked.')));
  draw(0);
  const r = await flush();
  if (r.unreachable && g.round) $('result').append(el('p', { class: 'small' }, `Kept on this device until the CCN Cloud can be reached. It counts only if it arrives before the round closes (${timeLeft(g.round.closes)} left).`));
  showMine(R.GAME, $('mine'), describe);
}

// ---------- controls: arrow keys or WASD; the four buttons on a phone; C changes the camera; Space pauses ----------
const input = { keys: { up: 0, down: 0, left: 0, right: 0 }, btn: { up: 0, down: 0, left: 0, right: 0 } };
const begin = () => { if (!g.done && !clock.running && g.s && !g.started && drawings.length) run(); };
for (const [id, side] of [['left-btn', 'left'], ['right-btn', 'right'], ['up-btn', 'up'], ['down-btn', 'down']]) {
  const b = $(id);
  b.addEventListener('pointerdown', (e) => { input.btn[side] = 1; try { b.setPointerCapture(e.pointerId); } catch {} begin(); e.preventDefault(); });
  const up = () => { input.btn[side] = 0; };
  b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('contextmenu', (e) => e.preventDefault());
}
const KEYS = { ArrowUp: 'up', w: 'up', W: 'up', ArrowDown: 'down', s: 'down', S: 'down', ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right' };
addEventListener('keydown', (e) => {
  if (e.target.closest && e.target.closest('input, select, dialog, button, a')) return;
  if (e.key in KEYS) { input.keys[KEYS[e.key]] = 1; begin(); e.preventDefault(); }
  else if (e.key === ' ') { clock.running ? pause() : run(); e.preventDefault(); }
  else if (e.key === 'c' || e.key === 'C') { g.camMode = ((g.camMode || 0) + 1) % CAMS.length; draw(0); }
});
addEventListener('keyup', (e) => { if (e.key in KEYS) input.keys[KEYS[e.key]] = 0; });
addEventListener('blur', () => { for (const k in input.keys) input.keys[k] = 0; for (const k in input.btn) input.btn[k] = 0; });
$('cam').addEventListener('click', () => { g.camMode = ((g.camMode || 0) + 1) % CAMS.length; draw(0); });
R.SCENES.forEach((sc) => $('scenePick').append(el('option', { value: sc.id }, sc.name)));
R.CAR_KEYS.forEach((k) => $('carPick').append(el('option', { value: k }, R.CARS[k].name)));
$('scenePick').addEventListener('change', () => newGame());
$('carPick').addEventListener('change', () => newGame());
$('go').addEventListener('click', () => (clock.running ? pause() : run()));
$('end').addEventListener('click', () => { if (g.started && !g.done) { R.stop(g.s); finish(); } });
document.addEventListener('visibilitychange', () => { if (document.hidden && clock.running) pause(); });
addEventListener('resize', () => draw(0));
footer(); offlineReady('../../'); soundSwitch();
newGame(); showMine(R.GAME, $('mine'), describe);
cloudStatus($('cloud'), () => { showRounds(R.GAME, $('rounds'), describe, (round) => { newGame({ round, seed: round.seed, params: round.params }); $('play').scrollIntoView({ behavior: 'smooth' }); }, 'Crumple Crossing'); showMine(R.GAME, $('mine'), describe); });
