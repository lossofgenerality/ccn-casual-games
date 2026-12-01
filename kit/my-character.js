// CCN Casual Games Kit · "my character": the player's own character, made in the Humanoid Laboratory, played in the games.
// Kept on this device only (the browser's IndexedDB, database "ccn-my-character"; in memory for the visit where storage is refused),
// never sent anywhere. Two things are kept:
//   · 'vrm'    — the last .vrm file chosen in the laboratory: { bytes, fileName, savedAt };
//   · 'player' — the character the games use: { kind: 'glb' | 'vrm', bytes, name, height (scale of the figure), savedAt }:
//                a character on a shell as its whole .glb (outfit, accessories, sculpting and CC0 motions baked in), or a VRM file.
// A game asks loadMyCharacter(): null if there is none, else a figure ready to run:
//   { kind, name, model (THREE.Object3D, standing on y = 0, facing +z; in metres, or as tall as asked), height, clips: { idle, run, … },
//     (clips.run is the quick run a game wants: the shells' "sprint"; their slower jog is clips.jog),
//     bone(role) → the bone for a kit role (Hips, Spine2, Head, LeftArm, …, HeadTop_End, LeftToeBase), as kit/ragdoll.js asks,
//     tick(dt) after the game's mixer, each frame (a VRM's humanoid and face), licence (a VRM's, in plain words),
//     face: { set(mood) } — neutral, happy, relaxed, surprised, sad, angry, hurt, dizzy, won (a VRM's own expressions; blinking
//     by itself; nothing on a shell) }.
// © Computational Classnotes · CC BY-NC-SA 4.0
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const DB = 'ccn-my-character', ST = 'kept', memory = new Map();
let opening = null;
function db() {
  if (!opening) opening = new Promise((ok, fail) => {
    if (typeof indexedDB === 'undefined') { fail(new Error('no IndexedDB')); return; }
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(ST);
    r.onsuccess = () => ok(r.result); r.onerror = () => fail(r.error);
  });
  return opening;
}
async function put(key, value) {
  memory.set(key, value);
  try { const d = await db(); await new Promise((ok, fail) => { const t = d.transaction(ST, 'readwrite'); t.objectStore(ST).put(value, key); t.oncomplete = ok; t.onerror = () => fail(t.error); }); return true; }
  catch { return false; }                            // kept for this visit only
}
async function get(key) {
  try { const d = await db(); const v = await new Promise((ok, fail) => { const r = d.transaction(ST).objectStore(ST).get(key); r.onsuccess = () => ok(r.result); r.onerror = () => fail(r.error); }); if (v !== undefined) return v; }
  catch { /* storage refused */ }
  return memory.get(key) ?? null;
}
async function drop(key) {
  memory.delete(key);
  try { const d = await db(); await new Promise((ok) => { const t = d.transaction(ST, 'readwrite'); t.objectStore(ST).delete(key); t.oncomplete = ok; t.onerror = ok; }); } catch { /* nothing kept */ }
}

/** Keeps the .vrm chosen in the laboratory (true if kept on the device, false if for this visit only). */
export const keepVRMFile = (bytes, fileName) => put('vrm', { bytes, fileName, savedAt: Date.now() });
/** The .vrm chosen in the laboratory, or null. */
export const getVRMFile = () => get('vrm');
/** Makes a character the games' "my character". */
export const keepPlayer = (rec) => put('player', { ...rec, savedAt: Date.now() });
/** What is kept for the games, without loading it: { kind, name, height, savedAt, bytes } or null. */
export const getPlayer = () => get('player');
/** Forgets the games' character (the laboratory's own characters are not touched). */
export const forgetPlayer = () => drop('player');

// a figure with no face to move (a shell's): its moods do nothing
const NO_FACE = { set() {}, blinking() {}, update() {} };

// the kit's roles (Mixamo's names, as kit/ragdoll.js asks) on the shells' bones (Quaternius)
const ON_SHELL = { Hips: 'pelvis', Spine: 'spine_01', Spine1: 'spine_02', Spine2: 'spine_03', Neck: 'neck_01', Head: 'Head',
  LeftShoulder: 'clavicle_l', LeftArm: 'upperarm_l', LeftForeArm: 'lowerarm_l', LeftHand: 'hand_l', RightShoulder: 'clavicle_r', RightArm: 'upperarm_r', RightForeArm: 'lowerarm_r', RightHand: 'hand_r',
  LeftUpLeg: 'thigh_l', LeftLeg: 'calf_l', LeftFoot: 'foot_l', LeftToeBase: 'ball_l', RightUpLeg: 'thigh_r', RightLeg: 'calf_r', RightFoot: 'foot_r', RightToeBase: 'ball_r' };

/**
 * Bones a rig may lack, made as points fixed to their parent bone: the top of the head (above the head bone by a share of the
 * height) and the toes (in front of the foot). Done in the model's rest pose.
 */
function addMissing(bone, model, H) {
  model.updateMatrixWorld(true);
  const put = (role, parentRole, offset) => {
    if (bone(role) || !bone(parentRole)) return;
    const p = bone(parentRole), o = new THREE.Object3D(); o.name = 'ccn-' + role;
    const w = p.getWorldPosition(new THREE.Vector3()).add(offset);
    p.add(o); o.position.copy(p.worldToLocal(w)); extra[role] = o;
  };
  const extra = {};
  put('HeadTop_End', 'Head', new THREE.Vector3(0, 0.12 * H, 0));
  put('LeftToeBase', 'LeftFoot', new THREE.Vector3(0, -0.02 * H, 0.08 * H));
  put('RightToeBase', 'RightFoot', new THREE.Vector3(0, -0.02 * H, 0.08 * H));
  return extra;
}

/**
 * The games' character, built and ready to run; null if none is kept or it cannot be read. With { height }, it is made that tall in
 * the game's units (a VRM's outlines scaled with it); without, it is in metres.
 */
export async function loadMyCharacter({ height = null } = {}) {
  const rec = await getPlayer(); if (!rec || !rec.bytes) return null;
  try {
    const me = rec.kind === 'vrm' ? await fromVRM(rec) : await fromGLB(rec);
    if (height) { const k = height / me.height; me.resize(k); me.height = height; }
    // a game's run: the shells' CC0 "sprint" (a quick stride, 0.83 s, its planted foot at about 2.8 m/s), not their "run", a slow
    // bounding jog (1.17 s, the hips rising and falling 25 cm) that looked like skipping beside a running clown (B29)
    if (me.clips.sprint) { me.clips.jog = me.clips.run; me.clips.run = me.clips.sprint; }
    return me;
  }
  catch (e) { console.warn('my character could not be read:', e); return null; }
}
async function fromGLB(rec) {
  const gltf = await new Promise((ok, fail) => new GLTFLoader().parse(rec.bytes, '', ok, fail));
  const model = gltf.scene, by = {};
  model.traverse((o) => { if (o.isBone || o.type === 'Object3D') by[o.name] = by[o.name] || o; if (o.isMesh) o.frustumCulled = false; });
  const roleBone = (r) => by[ON_SHELL[r] || r] || by['mixamorig' + r] || by['mixamorig:' + r] || null;
  const box = new THREE.Box3().setFromObject(model), H = box.max.y || 1.7;
  const extra = addMissing(roleBone, model, H), bone = (r) => extra[r] || roleBone(r);
  const clips = Object.fromEntries(gltf.animations.map((c) => [c.name, c]));
  return { kind: 'glb', name: rec.name || 'My character', model, height: H, clips, bone, tick() {}, licence: null, face: NO_FACE, resize(k) { model.scale.multiplyScalar(k); } };
}
async function fromVRM(rec) {
  const { readVRM, vrmClips, vrmHeight, scaleVRM, swayWith, makeFace, VRM_ROLES } = await import('./character-vrm.js');
  const { vrm, licence } = await readVRM(rec.bytes);
  const model = new THREE.Group(); model.add(vrm.scene); scaleVRM(vrm, model, rec.height || 1);
  // the raw bones (those the skin follows): the ragdoll turns these, after the humanoid has copied the clip onto them
  const raw = (r) => (VRM_ROLES[r] ? vrm.humanoid.getRawBoneNode(VRM_ROLES[r]) : null);
  const H = vrmHeight(vrm) * (rec.height || 1);
  const extra = addMissing(raw, model, H), bone = (r) => extra[r] || raw(r);
  const face = makeFace(vrm);
  swayWith(vrm, model);                      // the hair and cloth sway with the figure's own motions, not with the game's world
  return { kind: 'vrm', name: rec.name || licence.name, model, mixerRoot: vrm.scene, height: H, clips: await vrmClips(vrm), bone, vrm, licence, face,
    resize(k) { scaleVRM(vrm, model, model.scale.x * k); swayWith(vrm, model); },
    /** after the game's mixer: everything a VRM does each frame (vrm.update): the normalised bones onto the skin's bones, the
     *  eyes, the expressions, the constraints, the materials' own step (B30: without it, MToon parts cut out of a picture, such as
     *  a hair ornament, were drawn with their see-through part black), and the swaying hair and cloth: sized with the figure
     *  (scaleVRM) and reckoned in the figure's own space (swayWith), as at first, at a quarter of its size and carried round the
     *  donut, they were flung out like spines. A long pause (over 1/20 s) is taken as 1/20 s, so the hair does not jump. */
    tick(dt) {
      const t = Math.min(dt, 0.05);
      face.update(t);
      vrm.update(t);
    } };
}
