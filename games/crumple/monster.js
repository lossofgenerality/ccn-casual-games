// CCN Casual Games · Crumple Crossing · the monster truck, CCN's own model, made in code (no free mid-poly monster truck could be
// found to reuse). Its proportions are Monster Jam's: 66-inch (1.68 m) tyres 43 inches (1.09 m) wide, about 12 feet (3.7 m) wide
// and 10½ to 12 feet tall, a fibreglass pickup body high over a tube chassis, straight axles, beadlock wheels.
// The model is laid out like the glTF vehicles (models/README.md): y up, front toward +z, metres, standing on y = 0; a group "Body"
// and four wheel groups WheelFL, WheelFR, WheelRL, WheelRR (L = +x), each centred on its own origin, placed at the wheel's centre.
// © Computational Classnotes · CC BY-NC-SA 4.0
import { THREE } from '../../kit/k3d.js';

/** The liveries: the player's three, and the rivals' (dark, mean). Names are CCN's own. */
export const MONSTER_LIVERIES = {
  'Kirakira King': { body: '#ff8a1f', flame: ['#fff27a', '#ffb000', '#e8380d'], trim: '#17202b', rim: 0xffc400, number: '7' },
  'Blue Thunder': { body: '#1f6bff', flame: ['#e9fbff', '#58d6ff', '#0b2f8f'], trim: '#0b0f18', rim: 0xd9dee6, number: '22' },
  'Sun Smasher': { body: '#ffd21f', flame: ['#ffffff', '#ff7a00', '#c2125a'], trim: '#2a1a10', rim: 0x17202b, number: '3' },
  'Rust Reaper': { body: '#1b1b1f', flame: ['#ffdf8a', '#ff3b1f', '#7a0a0a'], trim: '#5a0d0d', rim: 0x8a1010, number: '13', evil: true },
  'Bone Breaker': { body: '#3a1650', flame: ['#e9ffb0', '#7cff3b', '#1f6b0a'], trim: '#0d0614', rim: 0x2b2b2b, number: '66', evil: true },
  'Iron Jaw': { body: '#4a4f57', flame: ['#ffe2b0', '#ff5a1f', '#3a0d06'], trim: '#14161a', rim: 0x1b1b1b, number: '99', evil: true },
};

const R = 0.84, TW = 1.09, X = 1.28, ZF = 1.75, ZR = -1.75;

/** Concatenates non-indexed geometries (positions, normals, uvs) into one. */
function merge(geos) {
  const list = geos.map((g) => (g.index ? g.toNonIndexed() : g));
  const n = list.reduce((a, g) => a + g.attributes.position.count, 0), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
  let o = 0;
  for (const g of list) {
    g.computeVertexNormals();
    pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3);
    if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2);
    o += g.attributes.position.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return out;
}

/** The livery painted on a canvas: the body colour, flames licking back from the nose, a pin-stripe, the number and "CCN". */
function liveryTexture(L) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d');
  // two panels: the top for the left side (+x), the bottom for the right; the lettering mirrored on the left, so both read right
  panel(x, L, 0, true); panel(x, L, 256, false);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function panel(x, L, y0, mirror) {
  x.save(); x.translate(0, y0);
  x.fillStyle = L.body; x.fillRect(0, 0, 1024, 256);
  // flames: from the front (right of the canvas, u = 1) back along the sides
  for (let layer = 0; layer < 3; layer++) {
    x.fillStyle = L.flame[2 - layer];
    const reach = [560, 470, 380][layer], th = [150, 110, 70][layer];
    x.beginPath(); x.moveTo(1024, 128 - th);
    for (let k = 0; k <= 7; k++) {
      const tip = 1024 - reach * (0.55 + 0.45 * ((k * 37) % 7) / 6), y = 128 - th + (k + 0.5) * ((2 * th) / 8);
      x.quadraticCurveTo(tip + 120, y - 30, tip, y); x.quadraticCurveTo(tip + 140, y + 6, 1024 - 40, y + th / 8);
    }
    x.lineTo(1024, 128 + th); x.closePath(); x.fill();
  }
  x.fillStyle = L.trim; x.fillRect(0, 214, 1024, 14); x.fillRect(0, 30, 1024, 8);
  const text = (str, cx, size, fill) => {
    x.save(); x.translate(cx, 130); if (mirror) x.scale(-1, 1);
    x.font = `900 ${size}px "Inter", "Arial Black", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.lineWidth = 12; x.strokeStyle = L.trim; x.strokeText(str, 0, 0); x.fillStyle = fill; x.fillText(str, 0, 0); x.restore();
  };
  text(L.number, 430, 120, '#ffffff'); text('CCN', 170, 52, L.flame[0]);
  x.restore();
}

/** The fibreglass body: a lofted pickup (bed, cab, bonnet), its sections rounded boxes; the glass where the cab's windows are. */
function bodyGeometry() {
  const NZ = 64, NA = 40, z0 = -2.95, z1 = 2.95;
  const smooth = (a, b, t) => { const u = Math.min(1, Math.max(0, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
  const top = (z) => { const cab = smooth(-0.55, -0.15, z) * (1 - smooth(0.85, 1.3, z)); return 2.82 + 0.78 * cab - 0.14 * smooth(1.6, 2.95, z) - 0.06 * (1 - smooth(-2.95, -2.6, z)); };
  const bottom = (z) => 1.78 + 0.06 * Math.abs(z) / 3;
  const half = (z) => 1.42 - 0.12 * smooth(2.2, 2.95, z) - 0.1 * (1 - smooth(-2.95, -2.75, z)) - 0.14 * smooth(-0.55, -0.2, z) * (1 - smooth(0.85, 1.25, z)) * 0;
  const pos = [], uv = [], glass = [];
  const P = (iz, ia) => {
    const z = z0 + ((z1 - z0) * iz) / NZ, a = (ia / NA) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), e = 0.35;
    const w = half(z), yt = top(z), yb = bottom(z), yc = (yt + yb) / 2, h = (yt - yb) / 2;
    const cabTop = smooth(-0.55, -0.2, z) * (1 - smooth(0.85, 1.25, z)), wr = w * (1 - 0.16 * cabTop * Math.max(0, s));   // the cab tapers in
    return [wr * Math.sign(c) * Math.abs(c) ** e, yc + h * Math.sign(s) * Math.abs(s) ** e, z];
  };
  for (let iz = 0; iz < NZ; iz++) for (let ia = 0; ia < NA; ia++) {
    const q = [P(iz, ia), P(iz + 1, ia), P(iz + 1, ia + 1), P(iz, ia + 1)];
    for (const tri of [[0, 1, 2], [0, 2, 3]]) {
      const cz = (q[tri[0]][2] + q[tri[1]][2] + q[tri[2]][2]) / 3, cy = (q[tri[0]][1] + q[tri[1]][1] + q[tri[2]][1]) / 3, cx = (q[tri[0]][0] + q[tri[1]][0] + q[tri[2]][0]) / 3;
      const isGlass = cz > -0.3 && cz < 1.12 && cy > 3.0 && cy < 3.52 && (Math.abs(cx) > 0.6 || (cz > 0.75 || cz < -0.2));
      const vb = cx >= 0 ? 0.5 : 0;   // the left side's panel, or the right's
      for (const k of tri) { pos.push(...q[k]); uv.push((q[k][2] - z0) / (z1 - z0), vb + 0.5 * Math.min(1, Math.max(0, (q[k][1] - 1.75) / 1.9))); }
      glass.push(isGlass ? 1 : 0);
    }
  }
  // the ends: caps at the tailgate and the nose
  for (const [iz, flip] of [[0, true], [NZ, false]]) {
    const ctr = (() => { const p = P(iz, 0), q = P(iz, NA / 2); return [0, (p[1] + q[1]) / 2 + (P(iz, NA / 4)[1] - P(iz, (3 * NA) / 4)[1]) * 0, p[2]]; })();
    const yc = (P(iz, NA / 4)[1] + P(iz, (3 * NA) / 4)[1]) / 2; ctr[1] = yc;
    for (let ia = 0; ia < NA; ia++) {
      const a = P(iz, ia), b = P(iz, ia + 1), t = flip ? [ctr, b, a] : [ctr, a, b];
      for (const v of t) { pos.push(...v); uv.push(iz ? 0.999 : 0.001, 0.25); }
      glass.push(0);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  // material groups: paint (0), glass (1), triangles in order
  const order = [...glass.keys()].sort((p, q) => glass[p] - glass[q]), pos2 = new Float32Array(pos.length), uv2 = new Float32Array(uv.length);
  order.forEach((t, k) => { pos2.set(pos.slice(t * 9, t * 9 + 9), k * 9); uv2.set(uv.slice(t * 6, t * 6 + 6), k * 6); });
  const ng = glass.filter((v) => !v).length, out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos2, 3)); out.setAttribute('uv', new THREE.BufferAttribute(uv2, 2));
  out.addGroup(0, ng * 3, 0); out.addGroup(ng * 3, (glass.length - ng) * 3, 1); out.computeVertexNormals();
  return out;
}

/** The chassis under the body: tube frame rails and cross members, the roll cage's hoop showing through the glass, a blower on the
 *  bonnet, exhaust stacks, and the four shock towers. */
function chassis(chrome, black, frame) {
  const g = new THREE.Group();
  const tube = (a, b, r, m) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length();
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, 12), m); mesh.position.copy(A).add(B).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); g.add(mesh);
  };
  for (const x of [-0.62, 0.62]) { tube([x, 1.42, -2.6], [x, 1.42, 2.6], 0.07, frame); tube([x, 1.42, 2.6], [x * 0.8, 1.62, 2.95], 0.06, frame); }
  for (const z of [-2.3, -1.2, 0, 1.2, 2.3]) tube([-0.62, 1.42, z], [0.62, 1.42, z], 0.055, frame);
  for (const [x, z] of [[-1, ZF], [1, ZF], [-1, ZR], [1, ZR]]) {               // four shocks a corner, chrome bodies on black springs
    for (const dz of [-0.33, -0.11, 0.11, 0.33]) { tube([x * 0.95, 0.95, z + dz], [x * 0.66, 1.75, z + dz * 0.8], 0.06, chrome); tube([x * 0.95, 0.95, z + dz], [x * 0.84, 1.3, z + dz * 0.9], 0.085, black); }
  }
  tube([-0.75, 2.8, 0.3], [-0.75, 3.4, 0.3], 0.05, black); tube([0.75, 2.8, 0.3], [0.75, 3.4, 0.3], 0.05, black); tube([-0.75, 3.4, 0.3], [0.75, 3.4, 0.3], 0.05, black);
  const blower = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.32, 0.75), chrome); blower.position.set(0, 2.9, 1.95); g.add(blower);
  const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.2, 0.5), black); scoop.position.set(0, 3.13, 2.0); g.add(scoop);
  for (const x of [-0.55, 0.55]) tube([x, 2.5, -0.42], [x, 3.95, -0.45], 0.08, chrome);
  return g;
}

/** A 66-inch tyre: a fat lathe-turned carcass with chevron lugs; a beadlock wheel; half the straight axle running in to the middle. */
function wheel(side, rimColour, black, chrome) {
  const g = new THREE.Group();
  const prof = [];
  for (let k = 0; k <= 24; k++) {
    const t = k / 24, a = (t - 0.5) * Math.PI, w = TW / 2;
    prof.push(new THREE.Vector2(0.5 + (R - 0.08 - 0.5) * (0.35 + 0.65 * Math.cos(a) ** 0.35), w * Math.sin(a)));
  }
  const carcass = new THREE.LatheGeometry(prof, 64); carcass.rotateZ(Math.PI / 2);
  const lugs = [];
  for (let k = 0; k < 30; k++) for (const s2 of [-1, 1]) {
    const b = new THREE.BoxGeometry(0.42, 0.11, 0.17); b.rotateY(s2 * 0.45); b.translate(s2 * 0.22, R - 0.05, 0); b.rotateX((k / 30) * Math.PI * 2 + (s2 > 0 ? 0.1 : 0)); lugs.push(b);
  }
  const rubber = new THREE.Mesh(merge([carcass, ...lugs]), black); rubber.castShadow = true; g.add(rubber);
  const rimMat = new THREE.MeshPhysicalMaterial({ color: rimColour, metalness: 0.7, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.1 });
  const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.47, TW * 0.62, 32), rimMat); dish.rotation.z = Math.PI / 2; g.add(dish);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.045, 10, 40), chrome); ring.rotation.y = Math.PI / 2; ring.position.x = side * TW * 0.31; g.add(ring);
  for (let k = 0; k < 16; k++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.06, 6), chrome); const a = (k / 16) * Math.PI * 2; b.rotation.z = Math.PI / 2; b.position.set(side * TW * 0.33, Math.cos(a) * 0.47, Math.sin(a) * 0.47); g.add(b); }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.2, 16), chrome); hub.rotation.z = Math.PI / 2; hub.position.x = side * TW * 0.34; g.add(hub);
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, X, 12), black); axle.rotation.z = Math.PI / 2; axle.position.x = -side * X / 2; g.add(axle);
  return g;
}

/** A monster truck in the given livery: {scene} laid out like the glTF vehicles. */
export function monsterModel(name) {
  const L = MONSTER_LIVERIES[name] || MONSTER_LIVERIES['Kirakira King'];
  const scene = new THREE.Group(), body = new THREE.Group(); body.name = 'Body'; scene.add(body);
  const paint = new THREE.MeshPhysicalMaterial({ name: 'monster-paint', map: liveryTexture(L), metalness: 0.35, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.06 });
  const glass = new THREE.MeshPhysicalMaterial({ name: 'monster-window', color: 0x10161f, metalness: 0.6, roughness: 0.05, clearcoat: 1 });
  const chrome = new THREE.MeshStandardMaterial({ name: 'chrome', color: 0xe6e9ee, metalness: 1, roughness: 0.12 });
  const black = new THREE.MeshStandardMaterial({ name: 'tire', color: 0x141414, metalness: 0.1, roughness: 0.85 });
  const frame = new THREE.MeshStandardMaterial({ name: 'frame', color: new THREE.Color(L.trim), metalness: 0.6, roughness: 0.4 });
  body.add(new THREE.Mesh(bodyGeometry(), [paint, glass]));
  body.add(chassis(chrome, black, frame));
  for (const [nm, x, z] of [['WheelFL', X, ZF], ['WheelFR', -X, ZF], ['WheelRL', X, ZR], ['WheelRR', -X, ZR]]) {
    const w = wheel(Math.sign(x), L.rim, black, chrome); w.name = nm; w.position.set(x, R, z); scene.add(w);
  }
  return { scene, evil: !!L.evil };
}
