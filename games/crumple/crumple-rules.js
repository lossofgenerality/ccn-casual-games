// CCN Casual Games · Crumple Crossing · the rules: soft-body cars that dent, fold, tear and shed their parts
//
// THE MODEL. Each car is a node-and-beam frame (a lattice of 7 × 3 × 3 point masses along its length, height and width, every two
// nodes of a cell joined by a beam), the way crash engineers and soft-body games model a body shell. The frame is solved by extended
// position-based dynamics (XPBD; Macklin, Müller and Chentanez, 2016) in 20 small steps a tick, so the stiff metal stays stable.
// Every beam is elastic and plastic:
//   1. stretched or squeezed by less than its yield, it springs back (elastic);
//   2. past its yield, its rest length flows to follow (plastic: the dent stays), the energy F_yield × flow is absorbed, and the beam
//      grows harder as it is worked (work hardening), so a fold resists more the further it goes;
//   3. squeezed, it can fold to a third of its length but no further (metal piles up, it does not vanish);
//   4. stretched past its breaking strain, it tears and is gone.
// The front and rear cells are crumple zones (soft, yield early); the cabin is a strong safety cell; the roof is between.
// The bumpers, bonnet, tailgate and doors are parts with their own nodes, welded to the frame by zero-length links. A weld breaks when
// the force through it passes its limit, so a hard knock tears a bumper off, a door's latch gives and it swings on its hinges, and a
// harder one takes the hinges too. The wheels hang on hub nodes by plastic links: they bend, and at a great force they come off.
// Tyres grip by friction (μ = 0.9 on the road) with a friction circle; the engine, brakes and steering act through the tyres only.
// The train and walls are immovable; cars collide with each other node against node.
//
// DETERMINISM. Only +, −, ×, ÷ and √ of IEEE doubles, in a fixed order, and xorshift32 for the seed: every engine computes the same
// numbers, so a record of the moves replays exactly. Moves are [tick, throttle, steer], each −1, 0 or 1, recorded when they change.
// © Computational Classnotes · CC BY-NC-SA 4.0
import { Rng } from '../../kit/rng.js';

export const GAME = 'crumple';
export const TICKS_PER_SECOND = 30;
export const SUBSTEPS = 20;
export const DT = 1 / (TICKS_PER_SECOND * SUBSTEPS);
export const MAX_TICKS = 30 * TICKS_PER_SECOND;    // 30 seconds a run
export const G = 9.81;
export const NX = 7, NY = 3, NZ = 3;               // lattice nodes along length, height, width
export const NODE_R = 0.32, NODE_R_LOW = 0.2;       // collision radius of a frame node, metres (the floor's nodes smaller)
export const MU_ROAD = 0.9, MU_SCRAPE = 0.55;       // tyre grip; metal scraping on the road

/** Materials of the frame, by zone: stiffness k (N/m), yield strain, hardening (stiffening per unit of plastic strain), tearing strain (plastic, in tension). */
export const ZONES = {
  crumple: { k: 2.0e6, yieldStrain: 0.008, harden: 4, tear: 0.35 },
  cabin:   { k: 3.0e6, yieldStrain: 0.03,  harden: 6, tear: 0.55 },
  roof:    { k: 2.4e6, yieldStrain: 0.016, harden: 5, tear: 0.45 },
  part:    { k: 1.6e6, yieldStrain: 0.012, harden: 4, tear: 0.40 },
  hub:     { k: 6.0e5, yieldStrain: 0.05,  harden: 2, tear: 0.16 },
};
export const WELD_K = 5e6;
export const HUB_BREAK = 38000;                     // newtons through one suspension link that snap it
export const MIN_FOLD = 0.33;                       // a squeezed beam folds to a third of its length, no shorter

/**
 * The cars. Lengths in metres in the car's own frame: z along its length (forward +), x across (+ to the driver's left), y up.
 * top: the roof line at each of the 7 cross-sections from the rear; wheels: [x, z] of each wheel's centre; R: wheel radius;
 * A: the engine's best acceleration (m/s²); vmax: top speed (m/s); stiff: how many times stiffer and stronger its frame is than a
 * car's (a truck's or a bus's heavy chassis). The drawings are the open-source models in models/.
 */
export const CARS = {
  sports:    { name: 'Sports car', rear: -1.94, front: 2.42, W: 2.10, clear: 0.28, top: [1.02, 1.12, 1.15, 1.15, 1.08, 0.93, 0.77], mass: 1450, stiff: 1, R: 0.38, wheels: [[-0.98, 1.49], [0.98, 1.49], [-0.98, -1.32], [0.98, -1.32]], A: 12, vmax: 75 },
  suv:       { name: 'SUV', rear: -2.44, front: 2.58, W: 2.30, clear: 0.45, top: [2.10, 2.15, 2.15, 2.12, 2.05, 1.62, 1.35], mass: 2200, stiff: 1.3, R: 0.47, wheels: [[-0.97, 1.82], [0.97, 1.82], [-0.97, -1.54], [0.97, -1.54]], A: 8.5, vmax: 55 },
  firetruck: { name: 'Fire truck', rear: -5.24, front: 4.71, W: 2.50, clear: 0.55, top: [2.40, 2.65, 2.68, 2.68, 2.68, 2.68, 2.10], mass: 14000, stiff: 4, R: 0.41, wheels: [[-0.99, 2.98], [0.99, 2.98], [-0.99, -1.30], [0.99, -1.30]], A: 4.5, vmax: 38 },
  bus:       { name: 'Bus', rear: -6.19, front: 6.29, W: 2.60, clear: 0.60, top: [3.45, 3.55, 3.60, 3.65, 3.65, 3.55, 3.45], mass: 12000, stiff: 3.5, R: 0.59, wheels: [[-1.09, 3.24], [1.09, 3.24], [-1.09, -2.76], [1.09, -2.76]], A: 4, vmax: 30 },
};
/** Parked cars are drawn from these; the oncoming truck of the head-on scene is the fire truck. */
export const PARKED_KEYS = ['sports', 'suv', 'sports'];
export const CAR_KEYS = Object.keys(CARS);

/**
 * The parts that can come off: cells [i0..i1] × [j0..j1] × [k0..k1] of the lattice (i from the rear, j up, k across), the welds'
 * limits in newtons (hinge side, latch side), and which lattice index is the hinge side (`hinge`: ['i', n] means nodes with i = n).
 */
export const PARTS = [
  { id: 'front bumper', cells: [5, 5, 0, 0, 0, 1], hingeAt: null, hingeN: 15000, latchN: 15000 },
  { id: 'rear bumper',  cells: [0, 0, 0, 0, 0, 1], hingeAt: null, hingeN: 15000, latchN: 15000 },
  { id: 'bonnet',       cells: [5, 5, 1, 1, 0, 1], hingeAt: ['i', 5], hingeN: 20000, latchN: 7000 },
  { id: 'tailgate',     cells: [0, 0, 1, 1, 0, 1], hingeAt: ['j', 2], hingeN: 20000, latchN: 7000 },
  { id: 'right door',   cells: [2, 3, 0, 1, 0, 0], hingeAt: ['i', 4], hingeN: 24000, latchN: 8000 },
  { id: 'left door',    cells: [2, 3, 0, 1, 1, 1], hingeAt: ['i', 4], hingeN: 24000, latchN: 8000 },
];

/** The scenes: where the player starts, what stands in the way. */
export const SCENES = [
  { id: 1, name: 'Level crossing', train: true },
  { id: 2, name: 'Concrete wall', walls: [[-12, 0, 0, 12, 2.6, 2.0]] },
  { id: 3, name: 'Pile-up', parked: true, walls: [[-14, 0, 58, 14, 2.6, 60]] },
  { id: 4, name: 'The pillar', pillars: [[0.9, 0, 0.6, 6]] },
  { id: 5, name: 'Head-on', oncoming: 'firetruck' },
];
export const START_Z = -150;
export const TRAIN = { speed: 24, cars: 6, carLen: 19, gap: 1.2, halfW: 1.6, y0: 0.35, y1: 4.1, period: 16 * 30, enter: -200 };

// ------------------------------------------------------------------------------------------------------------------------------
export const tdiv = (a, b) => (a < 0 ? -Math.floor(-a / b) : Math.floor(a / b));
export function paramsOk(p) {
  return !!p && Number.isInteger(p.scene) && p.scene >= 1 && p.scene <= SCENES.length && CAR_KEYS.includes(p.car);
}

/** Lattice reference position of node (i, j, k) of a car spec, in the car's frame. */
export function refNode(spec, i, j, k) {
  const z = spec.rear + (i * (spec.front - spec.rear)) / (NX - 1);
  const x = -spec.W / 2 + (k * spec.W) / (NZ - 1);
  const top = spec.top[i], y = j === 0 ? spec.clear : j === 1 ? (spec.clear + top) / 2 : top;
  return [x, y, z];
}
export const latticeIndex = (i, j, k) => (i * NY + j) * NZ + k;

// ------------------------------------------------------------------------------------------------------------------------------
// the world: nodes and beams in flat arrays
function newWorld(cap = 2400, beamCap = 16000) {
  return {
    n: 0, x: new Float64Array(cap), y: new Float64Array(cap), z: new Float64Array(cap),
    px: new Float64Array(cap), py: new Float64Array(cap), pz: new Float64Array(cap),
    vx: new Float64Array(cap), vy: new Float64Array(cap), vz: new Float64Array(cap),
    w: new Float64Array(cap), r: new Float64Array(cap), grp: new Int32Array(cap), hub: new Int8Array(cap), car: new Int32Array(cap),
    b: 0, ba: new Int32Array(beamCap), bb: new Int32Array(beamCap), L0: new Float64Array(beamCap), Lor: new Float64Array(beamCap),
    alpha: new Float64Array(beamCap), a0: new Float64Array(beamCap), yl: new Float64Array(beamCap), hard: new Float64Array(beamCap), tear: new Float64Array(beamCap),
    pl: new Float64Array(beamCap), kind: new Int8Array(beamCap), lim: new Float64Array(beamCap), alive: new Uint8Array(beamCap),
    bcar: new Int32Array(beamCap), bcell: new Int32Array(beamCap), bpart: new Int32Array(beamCap),
  };
}
const KIND_FRAME = 0, KIND_WELD = 1, KIND_HUB = 2;

function addNode(W, x, y, z, mass, r, car, grp) {
  const i = W.n++;
  W.x[i] = W.px[i] = x; W.y[i] = W.py[i] = y; W.z[i] = W.pz[i] = z;
  W.w[i] = mass > 0 ? 1 / mass : 0; W.r[i] = r; W.car[i] = car; W.grp[i] = grp;
  return i;
}
function addBeam(W, a, b, zone, kind, car, cell, part, lim = 0, stiff = 1) {
  const i = W.b++, dx = W.x[b] - W.x[a], dy = W.y[b] - W.y[a], dz = W.z[b] - W.z[a];
  const L = Math.sqrt(dx * dx + dy * dy + dz * dz);
  W.ba[i] = a; W.bb[i] = b; W.L0[i] = L; W.Lor[i] = L; W.kind[i] = kind; W.alive[i] = 1;
  W.bcar[i] = car; W.bcell[i] = cell; W.bpart[i] = part; W.lim[i] = lim;
  if (kind === KIND_WELD) { W.alpha[i] = 1 / WELD_K; W.yl[i] = 0; W.hard[i] = 0; W.tear[i] = 0; }
  else { W.alpha[i] = W.a0[i] = 1 / (zone.k * stiff); W.yl[i] = zone.yieldStrain * L; W.hard[i] = zone.harden; W.tear[i] = zone.tear; }
  if (kind === KIND_WELD) W.a0[i] = W.alpha[i];
  return i;
}

/** The pairs of corners of a cell (28), as offsets [di, dj, dk] of both ends. */
const CORNERS = []; for (let a = 0; a < 8; a++) CORNERS.push([a >> 2 & 1, a >> 1 & 1, a & 1]);
const PAIRS = []; for (let a = 0; a < 8; a++) for (let b = a + 1; b < 8; b++) PAIRS.push([CORNERS[a], CORNERS[b]]);
const zoneOf = (i, j) => (i === 0 || i === NX - 2 ? ZONES.crumple : j === 1 ? ZONES.roof : ZONES.cabin);
const cellIndex = (i, j, k) => (i * (NY - 1) + j) * (NZ - 1) + k;
export const CELLS = (NX - 1) * (NY - 1) * (NZ - 1);

/**
 * Builds a car in the world at (px, pz), heading (hx, hz) ∈ {(0,1), (0,−1), (1,0), (−1,0)}; ctrl is what drives it.
 * Returns the car: its frame nodes, parts (each with nodes, welds, and whether it is off), hubs, and running totals.
 */
function buildCar(W, s, key, px, pz, hx, hz, ctrl) {
  const spec = CARS[key], ci = s.cars.length, base = W.n;
  const toWorld = ([lx, ly, lz]) => [px + lx * hz + lz * hx, ly, pz - lx * hx + lz * hz];
  // the mass sits low, as in a real car (floor pan, engine, axles): half in the floor's nodes, a third at the belt, the rest in the roof
  const SHARE = [0.52, 0.33, 0.15], frameMass = (j) => (spec.mass * 0.82 * SHARE[j]) / (NX * NZ);
  for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) for (let k = 0; k < NZ; k++) {
    const [x, y, z] = toWorld(refNode(spec, i, j, k)); addNode(W, x, y, z, frameMass(j), j === 0 ? NODE_R_LOW : NODE_R, ci, ci);
  }
  const node = (i, j, k) => base + latticeIndex(i, j, k);
  // the frame's beams, once each, in a fixed order
  const seen = new Set(), beams0 = W.b;
  for (let i = 0; i < NX - 1; i++) for (let j = 0; j < NY - 1; j++) for (let k = 0; k < NZ - 1; k++) {
    for (const [p, q] of PAIRS) {
      const a = node(i + p[0], j + p[1], k + p[2]), b = node(i + q[0], j + q[1], k + q[2]);
      const key2 = a < b ? a * 65536 + b : b * 65536 + a;
      if (seen.has(key2)) continue; seen.add(key2);
      addBeam(W, a, b, zoneOf(i, j), KIND_FRAME, ci, cellIndex(i, j, k), -1, 0, spec.stiff);
    }
  }
  // the parts: their own nodes, beams within, and welds to the frame
  const parts = [];
  for (const P of PARTS) {
    const [i0, i1, j0, j1, k0, k1] = P.cells, map = new Map(), pid = s.partCount++;
    for (let i = i0; i <= i1 + 1; i++) for (let j = j0; j <= j1 + 1; j++) for (let k = k0; k <= k1 + 1; k++) {
      const o = node(i, j, k), n = addNode(W, W.x[o], W.y[o], W.z[o], 4, W.r[o] * 0.8, ci, ci);
      map.set(latticeIndex(i, j, k), n);
    }
    const seenP = new Set(), pb0 = W.b;
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (let k = k0; k <= k1; k++) for (const [p, q] of PAIRS) {
      const a = map.get(latticeIndex(i + p[0], j + p[1], k + p[2])), b = map.get(latticeIndex(i + q[0], j + q[1], k + q[2]));
      const key2 = a < b ? a * 65536 + b : b * 65536 + a;
      if (seenP.has(key2)) continue; seenP.add(key2);
      addBeam(W, a, b, ZONES.part, KIND_FRAME, ci, cellIndex(i, j, k), pid, 0, spec.stiff);
    }
    const welds = [];
    for (const [li, n] of map) {
      const i = Math.floor(li / (NY * NZ)), j = Math.floor(li / NZ) % NY;
      const onHinge = P.hingeAt && (P.hingeAt[0] === 'i' ? i === P.hingeAt[1] : j === P.hingeAt[1]);
      welds.push(addBeam(W, base + li, n, null, KIND_WELD, ci, -1, pid, (onHinge ? P.hingeN : P.latchN) * (1 + (spec.stiff - 1) / 3)));   // a heavy chassis holds its panels a little harder
    }
    parts.push({ id: P.id, pid, nodes: [...map.values()], map, welds, beams: [pb0, W.b], off: false });
  }
  // the wheels: a hub node each, on plastic links to the nearest frame nodes below and at the belt
  const hubs = [];
  spec.wheels.forEach(([wx, wz], h) => {
    const [x, y, z] = toWorld([wx, spec.R, wz]), n = addNode(W, x, y, z, 30 * spec.stiff, spec.R, ci, ci); W.hub[n] = 1;
    const iz = Math.round(((wz - spec.rear) * (NX - 1)) / (spec.front - spec.rear)), kz = wx < 0 ? 0 : NZ - 1;
    const near = [...new Set([node(iz, 0, kz), node(iz, 1, kz), node(iz, 0, 1), node(Math.max(0, iz - 1), 0, kz), node(Math.min(NX - 1, iz + 1), 0, kz)])];
    const links = near.map((o) => addBeam(W, o, n, ZONES.hub, KIND_HUB, ci, -1, -1, HUB_BREAK * spec.stiff, spec.stiff));
    hubs.push({ node: n, front: h < 2, links, off: false, spin: 0 });
  });
  const car = { key, spec, ci, base, frame: [beams0, beams0], parts, hubs, ctrl, steer: 0, node, mass: spec.mass,
    energy: 0, partsOff: 0, wheelsOff: 0, cell: new Float64Array(CELLS), firstHit: 0 };
  car.frame = [beams0, beams0 + seen.size]; car.end = W.n; car.b0 = beams0; car.b1 = W.b; car.asleep = false; car.still = 0;
  s.cars.push(car);
  return car;
}

// ------------------------------------------------------------------------------------------------------------------------------
/** A new game: the scene, the player's car, and whatever stands in the way (drawn from the seed: parked cars, train timing). */
export function start(params, seed) {
  if (!paramsOk(params)) throw new Error('bad params');
  const rng = new Rng(seed), scene = SCENES[params.scene - 1];
  const s = { tick: 0, params, seed, scene, W: newWorld(), cars: [], partCount: 0, walls: (scene.walls || []).slice(), pillars: (scene.pillars || []).slice(),
    train: null, over: false, reason: '', events: [], impactSpeed: 0, maxSpeed: 0, throttle: 0, steerIn: 0 };
  buildCar(s.W, s, params.car, 0, START_Z, 0, 1, { player: true });
  // the train's front reaches the crossing about 5.7 seconds in (± 0.7 second) and takes 5 seconds to pass, so a sports car flat out
  // (there in about 6.3 seconds) meets its front carriages and a truck (about 8.8 seconds) its last; it comes again every 16 seconds
  if (scene.train) s.train = { phase: (TRAIN.period + 80 + rng.below(40) - 20) % TRAIN.period, x: 0 };
  if (scene.parked) {
    // six cars left anyhow across the road, far enough apart not to touch until they are hit
    const spots = [[-3.0, 0, 1, 0], [2.8, 5, -1, 0], [-0.5, 13, 0, 1], [3.2, 22, 0, -1], [-3.0, 30, 1, 0], [1.0, 38, 1, 0]];
    for (const [x, z, hx, hz] of spots) buildCar(s.W, s, PARKED_KEYS[rng.below(PARKED_KEYS.length)], x + (rng.below(60) - 30) / 100, z + (rng.below(100) - 50) / 100, hx, hz, { parked: true });
  }
  if (scene.oncoming) buildCar(s.W, s, scene.oncoming, -0.4 + rng.below(80) / 100, 160, 0, -1, { auto: true, throttle: 1 });
  trainAt(s);
  return s;
}

/** The train's carriages now: [x0, x1] along the rails (z = 0 is the rails' centre line). */
function trainAt(s) {
  if (!s.train) return;
  const ph = (s.tick + s.train.phase) % TRAIN.period;
  s.train.x = TRAIN.enter + (TRAIN.speed * ph) / TICKS_PER_SECOND;   // the front of the locomotive
}
export function trainBoxes(s, x = s.train ? s.train.x : 0) {
  const out = [];
  for (let c = 0; c < TRAIN.cars; c++) { const x1 = x - c * (TRAIN.carLen + TRAIN.gap); out.push([x1 - TRAIN.carLen, x1]); }
  return out;
}

// ------------------------------------------------------------------------------------------------------------------------------
const STEER_STEPS = 8;
/** The car's frame directions now, from its cabin nodes: forward (on the road), across, and speed forward. */
export function carFrame(s, car) {
  const W = s.W, n = car.node;
  const r0 = n(1, 0, 1), f0 = n(NX - 2, 0, 1), l0 = n(3, 0, 0), q0 = n(3, 0, NZ - 1);
  let fx = W.x[f0] - W.x[r0], fz = W.z[f0] - W.z[r0]; const fl = Math.sqrt(fx * fx + fz * fz) || 1; fx /= fl; fz /= fl;
  const cx = (W.x[l0] + W.x[q0]) / 2, cy = (W.y[l0] + W.y[q0]) / 2, cz = (W.z[l0] + W.z[q0]) / 2;
  const vx = (W.vx[r0] + W.vx[f0]) / 2, vz = (W.vz[r0] + W.vz[f0]) / 2;
  return { fx, fz, cx, cy, cz, speed: vx * fx + vz * fz, vx, vz };
}

/** Tyres: grip, drive, brake and steer, as impulses on each wheel's hub and the frame nodes it hangs from. */
function tyres(s, car) {
  const W = s.W, spec = car.spec, fr = carFrame(s, car), c = car.ctrl;
  const throttle = c.player ? s.throttle : c.auto ? c.throttle : 0;
  const vf = fr.speed, mq = spec.mass / 4, slip = MU_ROAD * mq * G * DT;
  // steering, softer at speed: the sine of the wheels' angle, and its cosine by √
  const sn = (0.5 * car.steer) / STEER_STEPS / (1 + (vf * vf) / 900), cs = Math.sqrt(1 - sn * sn);
  let drive = 0;
  if (throttle > 0) drive = vf < spec.vmax ? spec.A * (1 - vf / spec.vmax) : 0;
  else if (throttle < 0) drive = vf > 0.5 ? -11 : vf > -8 ? -4 : 0;
  for (const h of car.hubs) {
    if (h.off) continue;
    const n = h.node; if (W.y[n] > spec.R + 0.04) continue;           // in the air: no grip
    let dx = fr.fx, dz = fr.fz;
    if (h.front) { const rx = fr.fz, rz = -fr.fx; dx = fr.fx * cs + rx * sn; dz = fr.fz * cs + rz * sn; }
    const lx = dz, lz = -dx;
    // the group: the hub and the nodes it hangs from (still linked)
    let gm = 1 / W.w[n], gvx = W.vx[n] / W.w[n], gvz = W.vz[n] / W.w[n]; const grp = [n];
    for (const b of h.links) if (W.alive[b]) { const o = W.ba[b]; gm += 1 / W.w[o]; gvx += W.vx[o] / W.w[o]; gvz += W.vz[o] / W.w[o]; grp.push(o); }
    gvx /= gm; gvz /= gm;
    const vl = gvx * lx + gvz * lz, vlong = gvx * dx + gvz * dz;
    let jl = -gm * vl, jf = 0;
    if (c.parked) jf = -gm * vlong;                                     // the handbrake holds
    else if (drive < 0 && vlong > 0.5) jf = Math.max(-gm * vlong, mq * drive * DT);
    else jf = mq * (drive + (vlong > 0 ? -0.15 : 0.15)) * DT;            // drive, and a little rolling drag
    const jm = Math.sqrt(jl * jl + jf * jf);
    if (jm > slip) { jl *= slip / jm; jf *= slip / jm; }
    const ix = (jl * lx + jf * dx) / gm, iz = (jl * lz + jf * dz) / gm;
    for (const o of grp) { W.vx[o] += ix; W.vz[o] += iz; }
    h.spin += vlong * DT / spec.R;
  }
}

// ------------------------------------------------------------------------------------------------------------------------------
/** One small step of the world: the cars that are awake (a parked car untouched for a while sleeps until something comes near). */
function substep(s) {
  const W = s.W, dt = DT, dt2 = dt * dt, cars = s.cars;
  s.box = cars.map((c) => carBox(W, c));
  for (const c of cars) if (c.asleep && cars.some((o) => o !== c && !o.asleep && overlap(s.box[c.ci], s.box[o.ci]))) wake(s, c);
  if (s.looseNodes.length) for (const c of cars) if (c.asleep && looseNear(s, c)) wake(s, c);
  const awake = cars.filter((c) => !c.asleep);
  for (const car of awake) tyres(s, car);
  for (const car of awake) for (let i = car.base; i < car.end; i++) {
    W.vy[i] -= G * dt;
    W.px[i] = W.x[i]; W.py[i] = W.y[i]; W.pz[i] = W.z[i];
    W.x[i] += W.vx[i] * dt; W.y[i] += W.vy[i] * dt; W.z[i] += W.vz[i] * dt;
  }
  for (const car of awake) for (let b = car.b0; b < car.b1; b++) if (W.alive[b]) solveBeam(s, W, b, dt2);
  collide(s, awake);
  // velocities from the positions, and damping of the frame's ringing along each beam
  for (const car of awake) {
    for (let i = car.base; i < car.end; i++) { W.vx[i] = (W.x[i] - W.px[i]) / dt; W.vy[i] = (W.y[i] - W.py[i]) / dt; W.vz[i] = (W.z[i] - W.pz[i]) / dt; }
    for (let b = car.b0; b < car.b1; b++) {
      if (!W.alive[b] || W.kind[b] === KIND_WELD) continue;
      const a = W.ba[b], c = W.bb[b];
      let dx = W.x[c] - W.x[a], dy = W.y[c] - W.y[a], dz = W.z[c] - W.z[a];
      const L = Math.sqrt(dx * dx + dy * dy + dz * dz); if (L < 1e-9) continue; dx /= L; dy /= L; dz /= L;
      const rel = (W.vx[c] - W.vx[a]) * dx + (W.vy[c] - W.vy[a]) * dy + (W.vz[c] - W.vz[a]) * dz;
      const wa = W.w[a], wc = W.w[c], j = (0.12 * rel) / (wa + wc);
      W.vx[a] += dx * j * wa; W.vy[a] += dy * j * wa; W.vz[a] += dz * j * wa;
      W.vx[c] -= dx * j * wc; W.vy[c] -= dy * j * wc; W.vz[c] -= dz * j * wc;
    }
  }
}
function wake(s, c) { c.asleep = false; c.still = 0; }
function looseNear(s, c) {
  const W = s.W, bx = s.box[c.ci];
  return s.looseNodes.some((i) => W.car[i] !== c.ci && W.x[i] > bx[0] && W.x[i] < bx[3] && W.y[i] > bx[1] && W.y[i] < bx[4] && W.z[i] > bx[2] && W.z[i] < bx[5]);
}

/** A beam: elastic, plastic, folding and tearing; a weld: holding until its limit. */
function solveBeam(s, W, b, dt2) {
  if (!W.alive[b]) return;
  const a = W.ba[b], c = W.bb[b], wa = W.w[a], wc = W.w[c], ws = wa + wc;
  let dx = W.x[c] - W.x[a], dy = W.y[c] - W.y[a], dz = W.z[c] - W.z[a];
  const L = Math.sqrt(dx * dx + dy * dy + dz * dz);
  if (W.kind[b] === KIND_WELD) {
    if (L < 1e-9) return;
    const lam = -L / (ws + W.alpha[b] / dt2), force = -lam / dt2;
    if (force > W.lim[b]) { W.alive[b] = 0; s.events.push({ type: 'weld', car: W.bcar[b], part: W.bpart[b], x: W.x[a], y: W.y[a], z: W.z[a] }); return; }
    dx /= L; dy /= L; dz /= L;
    W.x[a] -= dx * lam * wa; W.y[a] -= dy * lam * wa; W.z[a] -= dz * lam * wa;
    W.x[c] += dx * lam * wc; W.y[c] += dy * lam * wc; W.z[c] += dz * lam * wc;
    return;
  }
  if (L < 1e-9) return;
  let C = L - W.L0[b];
  const yl = W.yl[b];
  if (C > yl || C < -yl) {                              // past the yield: the rest length flows to follow
    const flow = C > 0 ? C - yl : C + yl, Lor = W.Lor[b];
    let L0 = W.L0[b] + flow;
    if (L0 < MIN_FOLD * Lor) L0 = MIN_FOLD * Lor;       // folded flat: no shorter
    const moved = L0 > W.L0[b] ? L0 - W.L0[b] : W.L0[b] - L0;
    if (moved > 0) {
      const e = (yl / (W.alpha[b] + ws * dt2)) * moved; // the energy the metal takes (the beam's force at yield × the flow), joules
      W.L0[b] = L0; W.pl[b] += moved / Lor;
      // work hardening: the worked metal grows stiffer, so its yield force rises while its springing back stays small (up to 4 ×)
      const a = W.alpha[b] / (1 + W.hard[b] * (moved / Lor)), amin = W.a0[b] / 4; W.alpha[b] = a > amin ? a : amin;
      const car = s.cars[W.bcar[b]]; car.energy += e; if (W.bcell[b] >= 0) car.cell[W.bcell[b]] += moved / Lor;
      s.tickEnergy += e;
      if (W.L0[b] > Lor && W.pl[b] > W.tear[b]) {       // stretched too far: it tears
        W.alive[b] = 0; s.events.push({ type: 'tear', car: W.bcar[b], x: W.x[a], y: W.y[a], z: W.z[a] }); return;
      }
    }
    C = L - W.L0[b];
  }
  const lam = -C / (ws + W.alpha[b] / dt2);
  if (W.kind[b] === KIND_HUB && (lam > 0 ? lam : -lam) / dt2 > W.lim[b]) {   // a blow too hard for the suspension: it snaps
    W.alive[b] = 0; s.events.push({ type: 'tear', car: W.bcar[b], x: W.x[a], y: W.y[a], z: W.z[a] }); return;
  }
  dx /= L; dy /= L; dz /= L;
  W.x[a] -= dx * lam * wa; W.y[a] -= dy * lam * wa; W.z[a] -= dz * lam * wa;
  W.x[c] += dx * lam * wc; W.y[c] += dy * lam * wc; W.z[c] += dz * lam * wc;
}

/** Contacts: the road, walls, pillars, the train, and other cars. Position-based, with friction. */
function collide(s, awake) {
  const W = s.W, dt = DT;
  for (const car of awake) for (let i = car.base; i < car.end; i++) {
    const r = W.r[i];
    if (W.y[i] < r) {                                      // the road
      const d = r - W.y[i]; W.y[i] = r;
      if (!(W.hub[i] && s.hubOn[i])) friction(W, i, d, W.hub[i] ? 0.25 : MU_SCRAPE, 0, 3);
    }
    for (const [x0, y0, z0, x1, y1, z1] of s.walls) boxPush(s, W, i, x0, y0, z0, x1, y1, z1, 0, 0.6);
    for (const [cx, cz, pr, ph] of s.pillars) {
      const dx = W.x[i] - cx, dz = W.z[i] - cz, d2 = dx * dx + dz * dz, rr = pr + r;
      if (d2 < rr * rr && W.y[i] < ph) {
        const d = Math.sqrt(d2) || 1e-9, pen = rr - d; W.x[i] += (dx / d) * pen; W.z[i] += (dz / d) * pen;
        friction(W, i, pen, 0.6, 0, -1); hit(s, i, pen);
      }
    }
    if (s.train) {
      const v = TRAIN.speed * dt;
      for (const [x0, x1] of s.trainBoxes) boxPush(s, W, i, x0, TRAIN.y0, -TRAIN.halfW, x1, TRAIN.y1, TRAIN.halfW, v, 0.7);
    }
  }
  // car against car, node against node: for each two cars whose boxes overlap, only their nodes inside the overlap, on a grid of
  // 1-metre cells; loose parts against any other car they lie near
  const cars = s.cars; if (cars.length < 2 && !s.looseNodes.length) return;
  const box = s.box, mark = s.mark && s.mark.length >= W.n ? s.mark : (s.mark = new Int32Array(W.n + 512));
  const stamp = (s.markStamp = (s.markStamp || 0) + 1), list = [];
  const take = (c, I) => { for (let i = c.base; i < c.end; i++) if (mark[i] !== stamp && W.x[i] > I[0] && W.x[i] < I[3] && W.y[i] > I[1] && W.y[i] < I[4] && W.z[i] > I[2] && W.z[i] < I[5]) { mark[i] = stamp; list.push(i); } };
  for (let a = 0; a < cars.length; a++) for (let b = a + 1; b < cars.length; b++) {
    if (cars[a].asleep && cars[b].asleep) continue;
    const A = box[a], B = box[b]; if (!overlap(A, B)) continue;
    const I = [Math.max(A[0], B[0]) - 0.7, Math.max(A[1], B[1]) - 0.7, Math.max(A[2], B[2]) - 0.7, Math.min(A[3], B[3]) + 0.7, Math.min(A[4], B[4]) + 0.7, Math.min(A[5], B[5]) + 0.7];
    take(cars[a], I); take(cars[b], I);
  }
  for (const i of s.looseNodes) for (const c of cars) {
    if (c.asleep || c.ci === W.car[i]) continue;
    const bx = box[c.ci];
    if (W.x[i] > bx[0] && W.x[i] < bx[3] && W.y[i] > bx[1] && W.y[i] < bx[4] && W.z[i] > bx[2] && W.z[i] < bx[5]) { if (mark[i] !== stamp) { mark[i] = stamp; list.push(i); } take(c, [W.x[i] - 1.5, W.y[i] - 1.5, W.z[i] - 1.5, W.x[i] + 1.5, W.y[i] + 1.5, W.z[i] + 1.5]); }
  }
  if (list.length < 2) return;
  const cell = 1.0, size = 4096, head = s.gridHead || (s.gridHead = new Int32Array(size)), next = s.gridNext && s.gridNext.length >= W.n ? s.gridNext : (s.gridNext = new Int32Array(W.n + 512));
  head.fill(-1);
  const hash = (ix, iy, iz) => (((ix * 73856093) ^ (iy * 19349663) ^ (iz * 83492791)) >>> 0) % size;
  for (const i of list) { const h = hash(Math.floor(W.x[i] / cell), Math.floor(W.y[i] / cell), Math.floor(W.z[i] / cell)); next[i] = head[h]; head[h] = i; }
  const seenCell = s.seenCell || (s.seenCell = new Int32Array(size));
  for (const i of list) {
    const ix = Math.floor(W.x[i] / cell), iy = Math.floor(W.y[i] / cell), iz = Math.floor(W.z[i] / cell);
    const st = (s.cellStamp = (s.cellStamp || 0) + 1);
    for (let ox = -1; ox <= 1; ox++) for (let oy = -1; oy <= 1; oy++) for (let oz = -1; oz <= 1; oz++) {
      const hc = hash(ix + ox, iy + oy, iz + oz); if (seenCell[hc] === st) continue; seenCell[hc] = st;
      for (let j = head[hc]; j >= 0; j = next[j]) {
        if (j <= i || W.car[j] === W.car[i]) continue;            // a car's own loose parts pass through it
        pairPush(s, W, i, j);
      }
    }
  }
}
/** Two nodes of different groups that overlap: pushed apart by their masses, with friction between them. */
function pairPush(s, W, i, j) {
    const dx = W.x[j] - W.x[i], dy = W.y[j] - W.y[i], dz = W.z[j] - W.z[i], rr = W.r[i] + W.r[j], d2 = dx * dx + dy * dy + dz * dz;
    if (d2 >= rr * rr || d2 < 1e-12) return;
    const d = Math.sqrt(d2), pen = rr - d, wi = W.w[i], wj = W.w[j], ws = wi + wj; if (ws === 0) return;
    const nx = dx / d, ny = dy / d, nz = dz / d;
    W.x[i] -= nx * pen * (wi / ws); W.y[i] -= ny * pen * (wi / ws); W.z[i] -= nz * pen * (wi / ws);
    W.x[j] += nx * pen * (wj / ws); W.y[j] += ny * pen * (wj / ws); W.z[j] += nz * pen * (wj / ws);
    // friction between the two: damp their sliding past each other
    const rx = (W.x[j] - W.px[j]) - (W.x[i] - W.px[i]), ry = (W.y[j] - W.py[j]) - (W.y[i] - W.py[i]), rz = (W.z[j] - W.pz[j]) - (W.z[i] - W.pz[i]);
    const rn = rx * nx + ry * ny + rz * nz, tx = rx - rn * nx, ty = ry - rn * ny, tz = rz - rn * nz, tl = Math.sqrt(tx * tx + ty * ty + tz * tz);
    if (tl > 1e-12) {
      const f = Math.min(1, (0.5 * pen) / tl);
      W.x[i] += tx * f * (wi / ws); W.y[i] += ty * f * (wi / ws); W.z[i] += tz * f * (wi / ws);
      W.x[j] -= tx * f * (wj / ws); W.y[j] -= ty * f * (wj / ws); W.z[j] -= tz * f * (wj / ws);
    }
    hit(s, i, pen); hit(s, j, pen);
}
function carBox(W, car) {
  let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
  const from = car.base, to = car.base + NX * NY * NZ;
  for (let i = from; i < to; i++) { if (W.x[i] < x0) x0 = W.x[i]; if (W.x[i] > x1) x1 = W.x[i]; if (W.y[i] < y0) y0 = W.y[i]; if (W.y[i] > y1) y1 = W.y[i]; if (W.z[i] < z0) z0 = W.z[i]; if (W.z[i] > z1) z1 = W.z[i]; }
  const m = 0.5; return [x0 - m, y0 - m, z0 - m, x1 + m, y1 + m, z1 + m];
}
const overlap = (a, b) => a[0] < b[3] && b[0] < a[3] && a[1] < b[4] && b[1] < a[4] && a[2] < b[5] && b[2] < a[5];

/** Pushes node i out of a box (moving along x at `vx` metres a step), by the shortest way, with friction. */
function boxPush(s, W, i, x0, y0, z0, x1, y1, z1, vx, mu) {
  const r = W.r[i], X = W.x[i], Y = W.y[i], Z = W.z[i];
  if (X < x0 - r || X > x1 + r || Y < y0 - r || Y > y1 + r || Z < z0 - r || Z > z1 + r) return;
  const d = [X - (x0 - r), x1 + r - X, Y - (y0 - r), y1 + r - Y, Z - (z0 - r), z1 + r - Z];
  let m = 0; for (let q = 1; q < 6; q++) if (d[q] < d[m]) m = q;
  const pen = d[m];
  if (m === 0) W.x[i] -= pen; else if (m === 1) W.x[i] += pen; else if (m === 2) W.y[i] -= pen; else if (m === 3) W.y[i] += pen; else if (m === 4) W.z[i] -= pen; else W.z[i] += pen;
  friction(W, i, pen, mu, vx, m);
  hit(s, i, pen);
}

/** Friction at a contact: the sliding this step (relative to a surface moving `vx` along x), less its part along the contact's axis
 * (0 to 5: −x, +x, −y, +y, −z, +z; −1 for none), is cut by μ × the push. */
function friction(W, i, pen, mu, vx, axis) {
  let tx = W.x[i] - W.px[i] - vx, ty = W.y[i] - W.py[i], tz = W.z[i] - W.pz[i];
  if (axis === 0 || axis === 1) tx = 0; else if (axis === 2 || axis === 3) ty = 0; else if (axis === 4 || axis === 5) tz = 0;
  const tl = Math.sqrt(tx * tx + ty * ty + tz * tz); if (tl < 1e-12) return;
  const f = Math.min(1, (mu * pen) / tl);
  W.x[i] -= tx * f; W.y[i] -= ty * f; W.z[i] -= tz * f;
}

/** Marks the first heavy contact of the player's car, to keep its speed at the moment of impact. */
function hit(s, i, pen) {
  if (pen < 0.01 || s.impactSpeed) return;
  const car = s.cars[s.W.car[i]]; if (!car.ctrl.player || s.W.hub[i]) return;
  s.impactPending = true;
}

// ------------------------------------------------------------------------------------------------------------------------------
export const moveOk = (t, th, st) => Number.isInteger(t) && [-1, 0, 1].includes(th) && [-1, 0, 1].includes(st);

/**
 * One tick (a thirtieth of a second): the player's controls (or null for no change), then twenty small steps. throttle: 1 drive,
 * 0 coast, −1 brake (and reverse once stopped); steer: 1 left, 0 straight, −1 right.
 */
export function step(s, throttle = null, steer = null) {
  if (s.over) return s;
  s.tick++;
  if (throttle !== null) s.throttle = throttle;
  if (steer !== null) s.steerIn = steer;
  s.events = []; s.tickEnergy = 0;
  for (const car of s.cars) {                                 // the steering wheel turns a step a tick toward where it is held
    const want = car.ctrl.player ? s.steerIn * STEER_STEPS : 0;
    car.steer += want > car.steer ? 1 : want < car.steer ? -1 : 0;
  }
  const W = s.W;
  s.hubOn = s.hubOn && s.hubOn.length >= W.n ? s.hubOn : new Uint8Array(W.n);
  for (const car of s.cars) for (const h of car.hubs) s.hubOn[h.node] = h.off ? 0 : 1;
  s.looseNodes = s.looseNodes || [];
  const fr0 = carFrame(s, s.cars[0]);
  const speedBefore = Math.abs(fr0.speed);
  for (let k = 0; k < SUBSTEPS; k++) {
    trainSub(s, k);
    substep(s);
  }
  // what came off this tick
  for (const car of s.cars) {
    for (const p of car.parts) if (!p.off && p.welds.every((b) => !W.alive[b])) {
      p.off = true; car.partsOff++; for (const nd of p.nodes) W.grp[nd] = 1000 + p.pid; s.looseNodes.push(...p.nodes);
      s.events.push({ type: 'off', car: car.ci, part: p.id, x: W.x[p.nodes[0]], y: W.y[p.nodes[0]], z: W.z[p.nodes[0]] });
    }
    for (const h of car.hubs) if (!h.off && h.links.every((b) => !W.alive[b])) {
      h.off = true; car.wheelsOff++; W.grp[h.node] = 2000 + h.node; s.looseNodes.push(h.node);
      s.events.push({ type: 'wheel', car: car.ci, x: W.x[h.node], y: W.y[h.node], z: W.z[h.node] });
    }
  }
  // a parked car that has stood still for a second goes to sleep (its nodes are left alone until something comes near)
  for (const car of s.cars) {
    if (!car.ctrl.parked || car.asleep) continue;
    let v2 = 0; for (let i = car.base; i < car.end; i++) { const q = W.vx[i] * W.vx[i] + W.vy[i] * W.vy[i] + W.vz[i] * W.vz[i]; if (q > v2) v2 = q; }
    car.still = v2 < 0.0025 ? car.still + 1 : 0;
    if (car.still >= TICKS_PER_SECOND) { car.asleep = true; for (let i = car.base; i < car.end; i++) W.vx[i] = W.vy[i] = W.vz[i] = 0; }
  }
  const fr = carFrame(s, s.cars[0]);
  if (s.impactPending && !s.impactSpeed) s.impactSpeed = Math.round(speedBefore * 3.6);
  s.impactPending = false;
  s.maxSpeed = Math.max(s.maxSpeed, Math.round(Math.abs(fr.speed) * 3.6));
  if (s.tickEnergy > 0) s.events.push({ type: 'crush', energy: s.tickEnergy });
  if (s.tick >= MAX_TICKS) { s.over = true; s.reason = 'time'; }
  return s;
}
function trainSub(s, k) {
  if (!s.train) { s.trainBoxes = []; return; }
  const ph = (s.tick - 1 + s.train.phase) % TRAIN.period;
  s.train.x = TRAIN.enter + (TRAIN.speed * (ph + (k + 1) / SUBSTEPS)) / TICKS_PER_SECOND;
  s.trainBoxes = trainBoxes(s);
}

/** Ends the run where it is (the player's "End"), at a tick boundary. */
export function stop(s) { if (!s.over) { s.over = true; s.reason = 'stopped'; } return s; }

/** Damage of every car: metal energy in kJ, parts and wheels off. */
export function damage(s) {
  let energy = 0, parts = 0, wheels = 0;
  for (const c of s.cars) { energy += c.energy; parts += c.partsOff; wheels += c.wheelsOff; }
  return { kJ: Math.floor(energy / 1000), parts, wheels };
}
/** The score: a point for every kilojoule the metal of every car absorbed, 300 for each part torn off, 400 for each wheel. */
export const score = (s) => { const d = damage(s); return d.kJ + 300 * d.parts + 400 * d.wheels; };

/**
 * Replays a record and judges it: {valid, score, reason, kJ, parts, wheels, impact (km/h at the first impact), ticks}.
 * A record: {game, seed, params: {scene, car}, moves: [[tick, throttle, steer], …], ticks}.
 */
export function replay(record) {
  const bad = (reason) => ({ valid: false, score: 0, reason, kJ: 0, parts: 0, wheels: 0, impact: 0, ticks: 0 });
  if (!record || record.game !== GAME) return bad('not a Crumple Crossing record');
  if (!paramsOk(record.params)) return bad('bad params');
  if (!Number.isInteger(record.seed) || record.seed < 1 || record.seed > 0xffffffff) return bad('bad seed');
  const ticks = record.ticks, moves = record.moves || [];
  if (!Number.isInteger(ticks) || ticks < 1 || ticks > MAX_TICKS) return bad('bad length');
  let last = 0;
  for (const m of moves) {
    if (!Array.isArray(m) || m.length !== 3 || !moveOk(...m)) return bad('bad move');
    if (m[0] <= last || m[0] > ticks) return bad(`move at tick ${m[0]} out of order`);
    last = m[0];
  }
  const s = start(record.params, record.seed);
  let mi = 0;
  while (s.tick < ticks) {
    const t = s.tick + 1;
    if (mi < moves.length && moves[mi][0] === t) { step(s, moves[mi][1], moves[mi][2]); mi++; } else step(s);
  }
  if (!s.over) stop(s);
  const d = damage(s);
  return { valid: true, score: score(s), reason: s.reason, kJ: d.kJ, parts: d.parts, wheels: d.wheels, impact: s.impactSpeed, ticks: s.tick };
}
