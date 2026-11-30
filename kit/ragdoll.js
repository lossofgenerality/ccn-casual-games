// CCN Casual Games · kit · a ragdoll for a humanoid with a Mixamo skeleton (the X Bot and any Mixamo character), or any rig whose
// bones are found by role (opts.bone: the shells, a VRM), with no physics
// library: eighteen points on his bones, held together by sticks of fixed length (Verlet integration), falling with gravity, lying
// on the ground, thrown by a blow. After each step his bones are turned to lie along the points, so the skinned body and anything
// fixed to its bones follow. The look only: nothing here touches a game's rules, its records or its replays.
//
// When to ragdoll is a game's choice, made with ragdollOnLoss(mode, lives, left):
//   'every' — at every life lost (he lies there a while, then gets up: release());
//   'last'  — only at the last life lost;
//   'auto'  — every life lost for a game of nine lives or more (a cat's, a zombie's), otherwise only the last.
// A page may let ?ragdoll=every|last|auto choose, for trying the modes: ragdollMode(fallback).
// © Computational Classnotes · CC BY-NC-SA 4.0
import { THREE } from './k3d.js';

export const RAGDOLL_MODES = ['every', 'last', 'auto'];
/** Whether a life lost (leaving `left` of `lives`) should throw him as a ragdoll, in the given mode. */
export function ragdollOnLoss(mode, lives, left) {
  if (mode === 'every') return true;
  if (mode === 'last') return left <= 0;
  return lives >= 9 || left <= 0;
}
/** The mode named in the page's address (?ragdoll=…), or the fallback. */
export function ragdollMode(fallback = 'auto') {
  let q = null; try { q = new URLSearchParams(location.search).get('ragdoll'); } catch { /* no address */ }
  return RAGDOLL_MODES.includes(q) ? q : fallback;
}

// the points, on Mixamo bones; the sticks between them (the limbs, and braces that keep the chest and the pelvis whole)
const POINTS = {
  hips: 'Hips', chest: 'Spine2', head: 'Head', top: 'HeadTop_End',
  lArm: 'LeftArm', lElbow: 'LeftForeArm', lHand: 'LeftHand', rArm: 'RightArm', rElbow: 'RightForeArm', rHand: 'RightHand',
  lHip: 'LeftUpLeg', lKnee: 'LeftLeg', lFoot: 'LeftFoot', lToe: 'LeftToeBase', rHip: 'RightUpLeg', rKnee: 'RightLeg', rFoot: 'RightFoot', rToe: 'RightToeBase',
};
const STICKS = [
  ['hips', 'chest'], ['chest', 'head'], ['head', 'top'],
  ['chest', 'lArm'], ['lArm', 'lElbow'], ['lElbow', 'lHand'], ['chest', 'rArm'], ['rArm', 'rElbow'], ['rElbow', 'rHand'],
  ['hips', 'lHip'], ['lHip', 'lKnee'], ['lKnee', 'lFoot'], ['lFoot', 'lToe'], ['hips', 'rHip'], ['rHip', 'rKnee'], ['rKnee', 'rFoot'], ['rFoot', 'rToe'],
  // braces
  ['lArm', 'rArm'], ['lHip', 'rHip'], ['lArm', 'hips'], ['rArm', 'hips'], ['lArm', 'lHip'], ['rArm', 'rHip'], ['lHip', 'chest'], ['rHip', 'chest'],
  ['head', 'lArm'], ['head', 'rArm'], ['top', 'chest'], ['lKnee', 'lToe'], ['rKnee', 'rToe'],
];
// the least a joint may close to (as a share of its length at the start): an elbow or a knee never folds flat
const LIMITS = [['lArm', 'lHand', 0.45], ['rArm', 'rHand', 0.45], ['lHip', 'lFoot', 0.5], ['rHip', 'rFoot', 0.5], ['lFoot', 'hips', 0.35], ['rFoot', 'hips', 0.35], ['lHand', 'hips', 0.2], ['rHand', 'hips', 0.2]];
// bones turned to lie along two points (an arm from the shoulder to the elbow), and bones set by a whole frame of two directions
const AIMS = [['LeftArm', 'lArm', 'lElbow'], ['LeftForeArm', 'lElbow', 'lHand'], ['RightArm', 'rArm', 'rElbow'], ['RightForeArm', 'rElbow', 'rHand'],
  ['LeftUpLeg', 'lHip', 'lKnee'], ['LeftLeg', 'lKnee', 'lFoot'], ['LeftFoot', 'lFoot', 'lToe'], ['RightUpLeg', 'rHip', 'rKnee'], ['RightLeg', 'rKnee', 'rFoot'], ['RightFoot', 'rFoot', 'rToe'],
  ['Head', 'head', 'top']];
const FRAMES = [['Hips', ['hips', 'chest'], ['rHip', 'lHip']], ['Spine2', ['chest', 'head'], ['rArm', 'lArm']]];
const ORDER = ['Hips', 'Spine2', 'Head', 'LeftArm', 'LeftForeArm', 'RightArm', 'RightForeArm', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'RightUpLeg', 'RightLeg', 'RightFoot'];

const V = () => new THREE.Vector3();
const STEP = 1 / 120;

/**
 * A ragdoll for the Mixamo-boned model `model`, inside `holder` (the object a game places on its ground; the ragdoll works in the
 * holder's own space, so a holder that moves carries him along). Options:
 *   height  — his height in the holder's units (for the size of the points; default 1.8);
 *   gravity — (pointInHolder, out) → out, the pull in holder units per second² (default straight down, 9.8 per metre of a 1.8 tall man);
 *   ground  — (pointInHolder, radius) → null, or { to: Vector3, normal: Vector3 }: where a point under the ground is pushed back to
 *             (default the holder's floor, y = 0);
 *   friction (0..1, a share of the sliding lost each 1/120 s, default 0.12), bounce (default 0.15).
 * Methods: start({ push, spin }) throws him (push: a Vector3 in holder units per second; spin: how much the top goes faster than the
 * feet); update(dt) after the mixer, each frame; release(seconds) lets the animation take him back, blending; stop() at once.
 */
export function makeRagdoll(model, holder, opts = {}) {
  const H = opts.height ?? 1.8, friction = opts.friction ?? 0.12, bounce = opts.bounce ?? 0.15;
  const G = (9.8 * H) / 1.8;
  const gravity = opts.gravity || ((p, out) => out.set(0, -G, 0));
  const ground = opts.ground || ((p, r) => (p.y < r ? { to: V().set(p.x, r, p.z), normal: V().set(0, 1, 0) } : null));
  // the bones by their Mixamo role; another rig gives its own finder (opts.bone, as kit/my-character.js does for the shells and VRMs)
  const bone = opts.bone || ((n) => model.getObjectByName('mixamorig' + n) || model.getObjectByName('mixamorig:' + n));
  const bones = {}; for (const n of new Set([...Object.values(POINTS), ...ORDER])) bones[n] = bone(n);
  const ok = Object.values(bones).every(Boolean);
  const names = Object.keys(POINTS), idx = Object.fromEntries(names.map((n, i) => [n, i]));
  const pos = names.map(V), prev = names.map(V), rad = names.map((n) => H * (n === 'head' || n === 'top' ? 0.06 : n === 'chest' || n === 'hips' ? 0.07 : 0.035));
  const sticks = STICKS.map(([a, b]) => [idx[a], idx[b], 0]), limits = LIMITS.map(([a, b, k]) => [idx[a], idx[b], k]);
  const aim0 = {}, frame0 = {}, inv = new THREE.Matrix4(), m4 = new THREE.Matrix4(), tq = new THREE.Quaternion(), pq = new THREE.Quaternion();
  const tv = V(), tw = V(), gv = V(), sv = V(), ts = V();
  let active = false, releasing = 0, releaseFor = 0, acc = 0;
  const held = new Map();   // bone → its local quaternion (and the hips its position) when released, to blend from

  /** a bone's place and turn in the holder's space */
  const inHolder = (b, outP, outQ) => {
    m4.multiplyMatrices(inv, b.matrixWorld); m4.decompose(outP || tv, outQ || tq, ts);
  };
  const basis = (up, side, out) => {
    const y = tv.copy(up).normalize(), x = tw.copy(side).addScaledVector(y, -side.dot(y)).normalize(), z = sv.crossVectors(x, y);
    m4.makeBasis(x, y, z); return out.setFromRotationMatrix(m4);
  };
  const dirOf = (a, b, out) => out.subVectors(pos[idx[b]], pos[idx[a]]).normalize();

  function start({ push = V(), spin = 0.6 } = {}) {
    if (!ok) return false;
    holder.updateMatrixWorld(true); inv.copy(holder.matrixWorld).invert();
    names.forEach((n, i) => { inHolder(bones[POINTS[n]], pos[i]); });
    sticks.forEach((s) => { s[2] = pos[s[0]].distanceTo(pos[s[1]]); });
    limits.forEach((l) => { l[3] = pos[l[0]].distanceTo(pos[l[1]]) * l[2]; });
    for (const [b, a, c] of AIMS) { const q = new THREE.Quaternion(); inHolder(bones[b], null, q); aim0[b] = { q, d: dirOf(a, c, V()) }; }
    for (const [b, [ua, ub], [sa, sb]] of FRAMES) {
      const q = new THREE.Quaternion(); inHolder(bones[b], null, q);
      const f = basis(V().subVectors(pos[idx[ub]], pos[idx[ua]]), V().subVectors(pos[idx[sb]], pos[idx[sa]]), new THREE.Quaternion());
      frame0[b] = { q, f: f.invert() };
    }
    const low = Math.min(...pos.map((p) => p.y));
    pos.forEach((p, i) => {
      const k = (p.y - low) / H, v = V().copy(push).multiplyScalar(1 + spin * k);
      // hands, feet, elbows and knees flung each their own way, so that the limbs splay
      const loose = /Hand|Foot|Toe|Elbow|Knee/i.test(names[i]) ? 1.1 : 0.15;
      v.x += (Math.random() - 0.5) * loose * H; v.y += (Math.random() - 0.3) * loose * 0.6 * H; v.z += (Math.random() - 0.5) * loose * H;
      prev[i].copy(p).addScaledVector(v, -STEP);
    });
    active = true; releasing = 0; acc = 0; held.clear();
    return true;
  }

  function simulate() {
    for (let i = 0; i < pos.length; i++) {
      const p = pos[i], q = prev[i];
      gv.subVectors(p, q).multiplyScalar(0.995); q.copy(p); gravity(p, sv); p.add(gv).addScaledVector(sv, STEP * STEP);
    }
    for (let it = 0; it < 12; it++) {
      for (const [a, b, len] of sticks) {
        const pa = pos[a], pb = pos[b]; tv.subVectors(pb, pa); const d = tv.length() || 1e-9, k = ((d - len) / d) * 0.5;
        pa.addScaledVector(tv, k); pb.addScaledVector(tv, -k);
      }
      for (const [a, b, , least] of limits) {
        const pa = pos[a], pb = pos[b]; tv.subVectors(pb, pa); const d = tv.length() || 1e-9; if (d >= least) continue;
        const k = ((d - least) / d) * 0.5; pa.addScaledVector(tv, k); pb.addScaledVector(tv, -k);
      }
      for (let i = 0; i < pos.length; i++) { const hit = ground(pos[i], rad[i]); if (hit) pos[i].copy(hit.to); }
    }
    // on the ground: the motion of the step, its part along the ground slowed by friction, its part into the ground turned back a little
    for (let i = 0; i < pos.length; i++) {
      const hit = ground(pos[i], rad[i] * 1.05); if (!hit) continue;
      const p = pos[i], q = prev[i]; gv.subVectors(p, q); const into = gv.dot(hit.normal);
      tw.copy(gv).addScaledVector(hit.normal, -into).multiplyScalar(1 - friction);
      q.copy(p).sub(tw).addScaledVector(hit.normal, into < 0 ? into * bounce : 0);
    }
  }

  /** turns the bones, from the hips down, to lie along the points */
  function pose() {
    holder.updateMatrixWorld(true); inv.copy(holder.matrixWorld).invert();
    const want = new THREE.Quaternion();
    for (const b of ORDER) {
      const B = bones[b];
      if (aim0[b] && !frame0[b]) {
        const [, a, c] = AIMS.find((x) => x[0] === b);
        want.setFromUnitVectors(aim0[b].d, dirOf(a, c, sv)).multiply(aim0[b].q);
      } else {
        const [, [ua, ub], [sa, sb]] = FRAMES.find((x) => x[0] === b);
        basis(tw.subVectors(pos[idx[ub]], pos[idx[ua]]).clone(), V().subVectors(pos[idx[sb]], pos[idx[sa]]), want);
        want.multiply(frame0[b].f).multiply(frame0[b].q);
      }
      inHolder(B.parent, null, pq);
      B.quaternion.copy(pq.invert().multiply(want));
      if (b === 'Hips') { tv.copy(pos[idx.hips]).applyMatrix4(holder.matrixWorld); B.parent.worldToLocal(B.position.copy(tv)); }
      B.updateMatrixWorld(true);
    }
  }

  function update(dt) {
    if (!active) return;
    if (releasing > 0) {
      // the mixer has just set his animated pose: blend from the pose he lay in towards it, then let go
      releasing = Math.max(0, releasing - dt); const t = 1 - releasing / releaseFor, e = t * t * (3 - 2 * t);
      for (const [B, h] of held) { tq.copy(B.quaternion); B.quaternion.slerpQuaternions(h.q, tq, e); if (h.p) { tv.copy(B.position); B.position.lerpVectors(h.p, tv, e); } }
      model.updateMatrixWorld(true);
      if (releasing === 0) { active = false; held.clear(); }
      return;
    }
    acc = Math.min(acc + dt, 0.1);
    while (acc >= STEP) { simulate(); acc -= STEP; }
    pose();
  }

  function release(seconds = 0.45) {
    if (!active || releasing > 0) return;
    held.clear();
    model.traverse((o) => { if (o.isBone) held.set(o, { q: o.quaternion.clone(), p: o.name.endsWith('Hips') ? o.position.clone() : null }); });
    releasing = releaseFor = Math.max(0.01, seconds);
  }
  function stop() { active = false; releasing = 0; held.clear(); }
  /** where his hips are, in the holder's space (for a camera that follows him) */
  const hips = () => pos[idx.hips];

  return { ok, start, update, release, stop, hips, get active() { return active; }, get lying() { return active && releasing === 0; } };
}
