// CCN Casual Games · Crumple Crossing · the race worlds, drawn (nothing here decides anything: the road's height, its walls and its
// ramps are the rules' own, crumple-rules.js, track()). Two worlds:
//   1. The Sunset Circuit: a long sweeping road over rolling hills at golden hour; kerbs, walls, a start gantry and a grandstand;
//      woods, a lake, far mountains, the sun low and warm.
//   2. The Monster Bowl: a dirt course in a stadium at dusk; earth ramps, berms, tiered stands full of people, floodlights.
// © Computational Classnotes · CC BY-NC-SA 4.0
import * as R from './crumple-rules.js';
import { THREE } from '../../kit/k3d.js';

const rnd = (() => { let a = 12345; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; })();
const canvasTex = (w, h, paint, repeat = true) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
};
const noise = (x, w, h, base, spread, n = 9000, size = 2) => { x.fillStyle = base; x.fillRect(0, 0, w, h); for (let k = 0; k < n; k++) { const v = (rnd() - 0.5) * spread; x.fillStyle = `rgba(${v > 0 ? 255 : 0},${v > 0 ? 240 : 0},${v > 0 ? 220 : 0},${Math.abs(v)})`; x.fillRect(rnd() * w, rnd() * h, size, size); } };

/** The sky: a dome shaded from deep blue overhead through gold to rose at the horizon, the sun low in it, and the warm fog. */
function sky(scene, { top, mid, low, sunDir, sunColour, fog, fogNear, fogFar }) {
  const geo = new THREE.SphereGeometry(1400, 48, 24), P = geo.attributes.position, cols = [];
  const cT = new THREE.Color(top), cM = new THREE.Color(mid), cL = new THREE.Color(low), sd = new THREE.Vector3(...sunDir).normalize(), sc = new THREE.Color(sunColour);
  for (let i = 0; i < P.count; i++) {
    const v = new THREE.Vector3(P.getX(i), P.getY(i), P.getZ(i)).normalize(), y = Math.max(0, v.y);
    const c = y > 0.25 ? cM.clone().lerp(cT, Math.min(1, (y - 0.25) / 0.6)) : cL.clone().lerp(cM, y / 0.25);
    const glow = Math.max(0, v.dot(sd)) ** 12; c.lerp(sc, glow * 0.8);
    cols.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  const dome = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
  dome.renderOrder = -1; scene.add(dome);
  const sun = new THREE.Mesh(new THREE.CircleGeometry(55, 48), new THREE.MeshBasicMaterial({ color: sunColour, fog: false, transparent: true, opacity: 0.95 }));
  sun.position.copy(sd.clone().multiplyScalar(1300)); sun.lookAt(0, 0, 0); scene.add(sun);
  return { fog: new THREE.Fog(fog, fogNear, fogFar), background: new THREE.Color(low), colours: { top, mid, low, sunColour } };
}

/** The nearest track sample to each of many points, and its distance: for the ground's shape round the road. */
function nearestTo(T, x, z) {
  let best = 0, bd = 1e18;
  for (let k = 0; k < T.n; k += 2) { const dx = x - T.x[k], dz = z - T.z[k], d = dx * dx + dz * dz; if (d < bd) { bd = d; best = k; } }
  return [best, Math.sqrt(bd)];
}

/** A ribbon along the track between two lateral offsets (a, b), at heights given by fy(sample, lat); uv: across, along (metres/scale). */
function ribbon(T, a, b, fy, mat, vScale = 10, step = 1) {
  const pos = [], uv = [], idx = [];
  const n = T.n;
  for (let q = 0; q <= n; q += step) {
    const i = q % n, nx = T.tz[i], nz = -T.tx[i];
    for (const [lat, u] of [[a, 0], [b, 1]]) { pos.push(T.x[i] + nx * lat, fy(i, lat), T.z[i] + nz * lat); uv.push(u, T.s[q] / vScale); }
  }
  const m = pos.length / 6;
  for (let q = 0; q < m - 1; q++) { const k = q * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, mat); mesh.receiveShadow = true; return mesh;
}

/** The road's height at a sample (with the ramps). */
const roadY = (T, i) => T.y[i] + R.rampHeight(T, T.s[i]);

/** The Sunset Circuit. Returns {group, sun, minimap points}. */
export function sunsetCircuit(scene) {
  const T = R.track('race'), group = new THREE.Group(); scene.add(group);
  const sunDir = [-0.55, 0.16, -0.82];
  const look = sky(group, { top: 0x2f4f8f, mid: 0xf2a65a, low: 0xffc48a, sunDir, sunColour: 0xffd9a0, fog: 0xf0b88a, fogNear: 220, fogFar: 1300 });
  // the ground: rolling hills, low round the road, rising to mountains far off; warm grass, golden in the low sun
  const N = 180, S = 1700, geo = new THREE.PlaneGeometry(S, S, N, N); geo.rotateX(-Math.PI / 2);
  const P = geo.attributes.position, cols = [], lake = [40, 60, 70];
  const height = (x, z) => {
    const r = Math.hypot(x, z);
    let h = 9 * Math.sin(x * 0.011 + 1.3) * Math.cos(z * 0.009) + 6 * Math.sin(x * 0.023) * Math.sin(z * 0.019 + 2) + 3 * Math.sin(x * 0.05 + z * 0.04);
    h += Math.max(0, r - 480) * 0.42 * (1 + 0.45 * Math.sin(Math.atan2(z, x) * 7 + 1));
    const ld = Math.hypot(x - lake[0], z - lake[1]); if (ld < lake[2] + 30) h = Math.min(h, -3 + Math.max(0, ld - lake[2]) * 0.2);
    const [k, d] = nearestTo(T, x, z), th = roadY(T, k) - 0.6, edge = T.halfW + 3;
    if (d < edge) h = th; else if (d < edge + 45) { const u = (d - edge) / 45, sm = u * u * (3 - 2 * u); h = th + (h - th) * sm; }
    return [h, d, ld];
  };
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), z = P.getZ(i), [h, , ld] = height(x, z);
    P.setY(i, h);
    const c = new THREE.Color(0x8fa84a).lerp(new THREE.Color(0xc9b25a), 0.5 + 0.5 * Math.sin(x * 0.03) * Math.cos(z * 0.025));
    if (h > 40) c.lerp(new THREE.Color(0x9a7f6a), Math.min(1, (h - 40) / 60)); if (h > 120) c.lerp(new THREE.Color(0xf2e6da), Math.min(1, (h - 120) / 60));
    if (ld < lake[2] + 8) c.lerp(new THREE.Color(0xd9c08a), 0.7);
    cols.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); geo.computeVertexNormals();
  const ground = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })); ground.receiveShadow = true; group.add(ground);
  const water = new THREE.Mesh(new THREE.CircleGeometry(lake[2] + 10, 64), new THREE.MeshStandardMaterial({ color: 0x3a6f9a, metalness: 0.9, roughness: 0.08 }));
  water.rotation.x = -Math.PI / 2; water.position.set(lake[0], -1.2, lake[1]); group.add(water);
  // the road: warm dark asphalt with white edge lines; red-and-white kerbs; walls with a red band
  const asphalt = canvasTex(256, 512, (x, w, h) => { noise(x, w, h, '#3b3936', 0.18, 14000, 2); x.fillStyle = '#f4efe6'; x.fillRect(10, 0, 8, h); x.fillRect(w - 18, 0, 8, h); x.fillStyle = 'rgba(244,239,230,0.9)'; x.fillRect(w / 2 - 3, 0, 6, h * 0.45); });
  group.add(ribbon(T, -T.halfW + 0.9, T.halfW - 0.9, (i) => roadY(T, i) + 0.02, new THREE.MeshStandardMaterial({ map: asphalt, roughness: 0.82, metalness: 0.05 }), 12));
  const kerbTex = canvasTex(64, 128, (x, w, h) => { x.fillStyle = '#e3241b'; x.fillRect(0, 0, w, h / 2); x.fillStyle = '#f7f3ea'; x.fillRect(0, h / 2, w, h / 2); });
  const kerbMat = new THREE.MeshStandardMaterial({ map: kerbTex, roughness: 0.6 });
  group.add(ribbon(T, T.halfW - 0.9, T.halfW, (i, lat) => roadY(T, i) + 0.02 + (lat > T.halfW - 0.5 ? 0.06 : 0.03), kerbMat, 3));
  group.add(ribbon(T, -T.halfW, -T.halfW + 0.9, (i, lat) => roadY(T, i) + 0.02 + (lat < -T.halfW + 0.5 ? 0.06 : 0.03), kerbMat, 3));
  const wallTex = canvasTex(256, 64, (x, w, h) => { x.fillStyle = '#f3ede3'; x.fillRect(0, 0, w, h); x.fillStyle = '#d62a1f'; x.fillRect(0, h * 0.55, w, h * 0.22); x.fillStyle = '#1b2430'; x.font = '900 30px Arial Black, sans-serif'; x.fillText('CCN', 20, 32); x.fillText('CCN', 150, 32); });
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.7, side: THREE.DoubleSide });
  for (const side of [1, -1]) {
    const w = side * (T.halfW + 0.15);
    const wall = new THREE.Mesh(wallGeometry(T, w, 1.1), wallMat); wall.castShadow = true; wall.receiveShadow = true; group.add(wall);
  }
  // the start: a chequered line, a gantry with lights, and a grandstand full of people
  const k0 = 0, nx = T.tz[k0], nz = -T.tx[k0], heading = Math.atan2(T.tx[k0], T.tz[k0]);
  const cheq = canvasTex(256, 32, (x, w, h) => { for (let a = 0; a < 16; a++) for (let b = 0; b < 2; b++) { x.fillStyle = (a + b) % 2 ? '#111' : '#fff'; x.fillRect(a * 16, b * 16, 16, 16); } }, false);
  const line = new THREE.Mesh(new THREE.PlaneGeometry(2 * T.halfW, 1.6), new THREE.MeshStandardMaterial({ map: cheq, roughness: 0.7 }));
  line.rotation.set(-Math.PI / 2, 0, heading + Math.PI / 2); line.position.set(T.x[k0], roadY(T, k0) + 0.04, T.z[k0]); group.add(line);
  const gantry = new THREE.Group(), steel = new THREE.MeshStandardMaterial({ color: 0x2b2f36, metalness: 0.8, roughness: 0.35 });
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.5, 8, 0.5), steel); p.position.set(s * (T.halfW + 1), 4, 0); gantry.add(p); }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(2 * T.halfW + 2.5, 1.4, 0.7), new THREE.MeshStandardMaterial({ color: 0xfa8f2b, metalness: 0.3, roughness: 0.4 })); beam.position.y = 7.6; gantry.add(beam);
  for (let q = 0; q < 5; q++) { const l = new THREE.Mesh(new THREE.CircleGeometry(0.32, 20), new THREE.MeshStandardMaterial({ color: 0x220000, emissive: 0xff2a1a, emissiveIntensity: 2 })); l.position.set(-3 + q * 1.5, 7.6, -0.36); l.rotation.y = Math.PI; gantry.add(l); }
  gantry.position.set(T.x[k0], roadY(T, k0), T.z[k0]); gantry.rotation.y = heading; group.add(gantry);
  group.add(grandstand(T.x[k0] + nx * (T.halfW + 9), roadY(T, k0), T.z[k0] + nz * (T.halfW + 9), heading + Math.PI / 2, 60, 9));
  // woods: warm-tinted pines and round trees, never on the road
  const pine = new THREE.ConeGeometry(2.4, 9, 7), round = new THREE.SphereGeometry(3, 8, 6), trunk = new THREE.CylinderGeometry(0.3, 0.4, 2.4, 6);
  const pines = new THREE.InstancedMesh(pine, new THREE.MeshStandardMaterial({ color: 0x4f6b35, roughness: 0.9 }), 1400);
  const rounds = new THREE.InstancedMesh(round, new THREE.MeshStandardMaterial({ color: 0x8a8f3a, roughness: 0.9 }), 700);
  const trunks = new THREE.InstancedMesh(trunk, new THREE.MeshStandardMaterial({ color: 0x5b3d24 }), 2100);
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), sc = new THREE.Vector3(); let np = 0, nr = 0, nt = 0;
  for (let tries = 0; tries < 6000 && (np < 1400 || nr < 700); tries++) {
    const x = (rnd() - 0.5) * 1100, z = (rnd() - 0.5) * 1100, [y, d, ld] = height(x, z);
    if (d < T.halfW + 12 || ld < lake[2] + 12) continue;
    const s = 0.7 + rnd() * 0.8; if (y > 70) continue;
    if (rnd() < 0.66 && np < 1400) { sc.set(s, s, s); m4.compose(new THREE.Vector3(x, y + 5.6 * s, z), q4, sc); pines.setMatrixAt(np++, m4); }
    else if (nr < 700) { sc.set(s, s * 0.9, s); m4.compose(new THREE.Vector3(x, y + 4 * s, z), q4, sc); rounds.setMatrixAt(nr++, m4); } else continue;
    sc.set(s, s, s); m4.compose(new THREE.Vector3(x, y + 1.2 * s, z), q4, sc); trunks.setMatrixAt(nt++, m4);
  }
  pines.count = np; rounds.count = nr; trunks.count = nt; pines.castShadow = rounds.castShadow = true;
  group.add(pines, rounds, trunks);
  return { group, sunDir, track: T, look, sunColour: 0xffc890, sunIntensity: 3.2, hemi: [0xffd2a8, 0x5a4a3a, 0.9] };
}

/** A wall standing on the road's edge at lateral offset w, `height` metres tall, with a top. */
function wallGeometry(T, w, height) {
  const pos = [], uv = [], idx = [];
  for (let q = 0; q <= T.n; q++) {
    const i = q % T.n, x = T.x[i] + T.tz[i] * w, z = T.z[i] - T.tx[i] * w, y = roadY(T, i);
    const u = (w < 0 ? -T.s[q] : T.s[q]) / 8;   // the lettering reads the right way from the road on both sides
    pos.push(x, y - 0.8, z, x, y + height, z); uv.push(u, 0, u, 1);
  }
  for (let q = 0; q < T.n; q++) { const k = q * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

/** A grandstand: tiers of seats with a crowd in warm colours, and a roof. */
function grandstand(x, y, z, rot, length, tiers) {
  const g = new THREE.Group(), concrete = new THREE.MeshStandardMaterial({ color: 0xd8cfc2, roughness: 0.9 });
  for (let t = 0; t < tiers; t++) { const b = new THREE.Mesh(new THREE.BoxGeometry(length, 0.6, 1.2), concrete); b.position.set(0, 0.6 + t * 0.75, t * 1.2); b.receiveShadow = true; g.add(b); }
  const crowd = new THREE.InstancedMesh(new THREE.BoxGeometry(0.45, 0.8, 0.35), new THREE.MeshStandardMaterial({ roughness: 0.8 }), length * tiers * 2);
  const cols = [0xfa8f2b, 0xff2e7a, 0xffc400, 0x1f6bff, 0xf2ede4, 0x00b8a3, 0xd62a1f, 0x7a2cff], m4 = new THREE.Matrix4(); let c = 0;
  for (let t = 0; t < tiers; t++) for (let p = 0; p < length * 2; p++) { if (rnd() < 0.18) continue; m4.makeTranslation(-length / 2 + p * 0.5 + rnd() * 0.1, 1.3 + t * 0.75, t * 1.2 + 0.1); crowd.setMatrixAt(c, m4); crowd.setColorAt(c, new THREE.Color(cols[(rnd() * cols.length) | 0])); c++; }
  crowd.count = c; g.add(crowd);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(length + 2, 0.3, tiers * 1.2 + 2), new THREE.MeshStandardMaterial({ color: 0xfa8f2b, metalness: 0.4, roughness: 0.4 }));
  roof.position.set(0, tiers * 0.75 + 4, tiers * 0.6); roof.castShadow = true; g.add(roof);
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.4, tiers * 0.75 + 4, 0.4), concrete); p.position.set(s * length / 2, (tiers * 0.75 + 4) / 2, tiers * 1.2 + 0.5); g.add(p); }
  g.position.set(x, y, z); g.rotation.y = rot; return g;
}

/** The Monster Bowl: a dirt course with earth ramps and berms in a stadium at dusk. */
export function monsterBowl(scene) {
  const T = R.track('monster'), group = new THREE.Group(); scene.add(group);
  const sunDir = [0.6, 0.12, 0.78];
  const look = sky(group, { top: 0x1a1a3a, mid: 0x7a3a5a, low: 0xff8a4a, sunDir, sunColour: 0xffb070, fog: 0x6a3a40, fogNear: 180, fogFar: 900 });
  const dirt = canvasTex(512, 512, (x, w, h) => { noise(x, w, h, '#7a4f2e', 0.22, 26000, 3); for (let k = 0; k < 60; k++) { x.strokeStyle = 'rgba(40,24,12,0.35)'; x.lineWidth = 3; x.beginPath(); const yy = rnd() * h; x.moveTo(0, yy); x.bezierCurveTo(w / 3, yy + 20, (2 * w) / 3, yy - 20, w, yy); x.stroke(); } });
  const dirtMat = new THREE.MeshStandardMaterial({ map: dirt, roughness: 0.97 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(420, 260), new THREE.MeshStandardMaterial({ map: dirt.clone(), roughness: 1, color: 0xb08a6a }));
  floor.material.map.repeat.set(20, 12); floor.rotation.x = -Math.PI / 2; floor.position.y = -0.05; floor.receiveShadow = true; group.add(floor);
  group.add(ribbon(T, -T.halfW, T.halfW, (i) => roadY(T, i) + 0.03, dirtMat, 14));
  // the ramps' sides, and earth berms along both edges
  for (const side of [1, -1]) {
    const berm = ribbon(T, side > 0 ? T.halfW : -T.halfW - 4, side > 0 ? T.halfW + 4 : -T.halfW, (i, lat) => roadY(T, i) + (Math.abs(lat) < T.halfW + 0.5 ? 1.6 : 0.1), dirtMat, 8);
    group.add(berm);
    const side2 = new THREE.Mesh(wallGeometry(T, side * T.halfW, 1.6), new THREE.MeshStandardMaterial({ map: dirt, roughness: 1, side: THREE.DoubleSide })); group.add(side2);
  }
  // tyre stacks marking the ramps, and the stadium: tiered stands round the floor, a crowd, a roof ring, floodlight towers
  const tyre = new THREE.InstancedMesh(new THREE.TorusGeometry(0.45, 0.2, 8, 16), new THREE.MeshStandardMaterial({ color: 0x171717, roughness: 0.9 }), 400), m4 = new THREE.Matrix4(); let nt = 0;
  for (const [s0, up, top] of T.ramps) for (const side of [-1, 1]) {
    let k = 0; while (T.s[k] < s0 + up + top / 2 && k < T.n - 1) k++;
    for (let h = 0; h < 4; h++) { m4.makeRotationX(Math.PI / 2).setPosition(T.x[k] + T.tz[k] * side * (T.halfW + 1.2), roadY(T, k) + 0.25 + h * 0.42, T.z[k] - T.tx[k] * side * (T.halfW + 1.2)); tyre.setMatrixAt(nt++, m4); }
  }
  tyre.count = nt; group.add(tyre);
  const stands = new THREE.Group(), concrete = new THREE.MeshStandardMaterial({ color: 0x5a5560, roughness: 0.9 });
  const crowd = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.85, 0.4), new THREE.MeshStandardMaterial({ roughness: 0.8 }), 26000);
  const cols = [0xfa8f2b, 0xff2e7a, 0xffc400, 0x1f6bff, 0xf2ede4, 0x00b8a3, 0xd62a1f, 0x7a2cff, 0x3a3a3a]; let nc = 0;
  const seats = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.7, 1.7), concrete, 16 * 220), dummy = new THREE.Object3D(); let ns = 0;
  for (let t = 0; t < 16; t++) {
    const ax = 175 + t * 1.6, az = 112 + t * 1.6, y = 1 + t * 1.1;
    for (let k = 0; k < 220; k++) {
      const a = (k / 220) * Math.PI * 2, x = Math.cos(a) * ax, z = Math.sin(a) * az;
      dummy.position.set(x, y, z); dummy.lookAt(0, y, 0); dummy.scale.set(1, 1, (2 * Math.PI * Math.max(ax, az)) / 220 + 0.3); dummy.rotateY(Math.PI / 2); dummy.updateMatrix(); seats.setMatrixAt(ns++, dummy.matrix);
      for (let p = 0; p < 7; p++) { if (rnd() < 0.15) continue; const b = a + (p / 7 - 0.5) * (2 * Math.PI / 220); m4.makeTranslation(Math.cos(b) * ax, y + 0.75, Math.sin(b) * az); crowd.setMatrixAt(nc, m4); crowd.setColorAt(nc, new THREE.Color(cols[(rnd() * cols.length) | 0])); nc++; }
    }
  }
  crowd.count = nc; seats.count = ns; stands.add(seats, crowd); group.add(stands);
  const roof = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 6, 120), new THREE.MeshStandardMaterial({ color: 0x2a2a33, metalness: 0.7, roughness: 0.4 }));
  roof.scale.set(205, 132, 30); roof.rotation.x = Math.PI / 2; roof.position.y = 30; group.add(roof);
  const lamps = [];
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2 + 0.2, x = Math.cos(a) * 200, z = Math.sin(a) * 128;
    const pole = new THREE.Mesh(new THREE.BoxGeometry(1, 40, 1), new THREE.MeshStandardMaterial({ color: 0x33333a, metalness: 0.8 })); pole.position.set(x, 20, z); group.add(pole);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(8, 4, 0.6), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff0d0, emissiveIntensity: 3 })); panel.position.set(x, 41, z); panel.lookAt(0, 0, 0); group.add(panel);
    if (k % 2 === 0) { const sp = new THREE.SpotLight(0xffe2b0, 4000, 420, 0.55, 0.6, 1.6); sp.position.set(x, 41, z); sp.target.position.set(x * 0.2, 0, z * 0.2); group.add(sp, sp.target); lamps.push(sp); }
  }
  return { group, sunDir, track: T, look, sunColour: 0xffc08a, sunIntensity: 2.4, hemi: [0xd0a0d8, 0x5a3420, 1.15] };
}
