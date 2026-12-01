// CCN Casual Games Kit · a VRM character (VRoid Studio and other tools; VRM 0.x and 1.0), read with pixiv's three-vrm (MIT,
// kit/three-vrm), made to move with the shells' CC0 motions and used like any other character: in the Humanoid Laboratory (the same
// API as kit/character.js) and in the games (through kit/my-character.js).
//   · The motions are the Universal Animation Library's (CC0), made for the shells' skeleton; each is carried to the VRM's
//     "normalised" humanoid bones (which stand in the T-pose with no turns): a bone's turn at each key is taken relative to its rest,
//     in the world's axes (the parent's rest turn before it, the bone's own rest turn undone after it), and the hips' path is scaled
//     to the VRM's hip height. VRM 0.x faces the other way, so its turns and path are mirrored front to back.
//   · The VRM keeps its own face, materials, expressions and swaying hair and clothes (spring bones); in the laboratory its height
//     and a pose by hand can be set; body sculpting, outfits and accessories are for the shells.
//   · Its licence is read from the file (the VRM's own "meta") and shown: the person who loads it is responsible for using it as its
//     author allows.
// Requires an import map with "three" and "three/addons/".
// © Computational Classnotes · CC BY-NC-SA 4.0 (this code); three-vrm © pixiv Inc., MIT (kit/three-vrm/LICENSE).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { VRMLoaderPlugin, VRMUtils } from './three-vrm/three-vrm.module.min.js';
import { loadBase } from './character.js';
import { normalise } from './character-spec.js';

// the shells' bones (Quaternius) → the VRM's humanoid bones
const TO_VRM = { pelvis: 'hips', spine_01: 'spine', spine_02: 'chest', spine_03: 'upperChest', neck_01: 'neck', Head: 'head',
  clavicle_l: 'leftShoulder', upperarm_l: 'leftUpperArm', lowerarm_l: 'leftLowerArm', hand_l: 'leftHand',
  clavicle_r: 'rightShoulder', upperarm_r: 'rightUpperArm', lowerarm_r: 'rightLowerArm', hand_r: 'rightHand',
  thigh_l: 'leftUpperLeg', calf_l: 'leftLowerLeg', foot_l: 'leftFoot', ball_l: 'leftToes',
  thigh_r: 'rightUpperLeg', calf_r: 'rightLowerLeg', foot_r: 'rightFoot', ball_r: 'rightToes' };
// and the fingers, so that the hands close as the shells' do (without them a VRM ran with open, stiff hands)
for (const [side, S] of [['l', 'left'], ['r', 'right']]) {
  Object.assign(TO_VRM, { [`thumb_01_${side}`]: `${S}ThumbMetacarpal`, [`thumb_02_${side}`]: `${S}ThumbProximal`, [`thumb_03_${side}`]: `${S}ThumbDistal` });
  for (const [f, F] of [['index', 'Index'], ['middle', 'Middle'], ['ring', 'Ring'], ['pinky', 'Little']])
    Object.assign(TO_VRM, { [`${f}_01_${side}`]: `${S}${F}Proximal`, [`${f}_02_${side}`]: `${S}${F}Intermediate`, [`${f}_03_${side}`]: `${S}${F}Distal` });
}
// the kit's bone roles (as in kit/character.js) → the VRM's
export const VRM_ROLES = { Hips: 'hips', Spine: 'spine', Spine1: 'chest', Spine2: 'upperChest', Neck: 'neck', Head: 'head',
  LeftShoulder: 'leftShoulder', LeftArm: 'leftUpperArm', LeftForeArm: 'leftLowerArm', LeftHand: 'leftHand',
  RightShoulder: 'rightShoulder', RightArm: 'rightUpperArm', RightForeArm: 'rightLowerArm', RightHand: 'rightHand',
  LeftUpLeg: 'leftUpperLeg', LeftLeg: 'leftLowerLeg', LeftFoot: 'leftFoot', LeftToeBase: 'leftToes',
  RightUpLeg: 'rightUpperLeg', RightLeg: 'rightLowerLeg', RightFoot: 'rightFoot', RightToeBase: 'rightToes' };

/** The largest VRM file read (bytes). */
export const VRM_MAX_BYTES = 120 * 1048576;

/** Reads a .vrm (an ArrayBuffer): { vrm, gltf, meta, licence }. Each call makes a new, independent figure. */
export async function readVRM(bytes) {
  if (!bytes || bytes.byteLength < 20) throw new Error('This is not a VRM file.');
  if (bytes.byteLength > VRM_MAX_BYTES) throw new Error(`This file is larger than ${VRM_MAX_BYTES / 1048576} MB.`);
  const head = new Uint8Array(bytes, 0, 4);
  if (String.fromCharCode(...head) !== 'glTF') throw new Error('This is not a VRM file (a VRM is a binary glTF, .vrm or .glb).');
  const loader = new GLTFLoader(); loader.register((p) => new VRMLoaderPlugin(p));
  const gltf = await new Promise((ok, fail) => loader.parse(bytes, '', ok, fail));
  const vrm = gltf.userData.vrm;
  if (!vrm || !vrm.humanoid) throw new Error('This file has no VRM humanoid in it (it may be a plain glTF).');
  VRMUtils.removeUnnecessaryVertices(gltf.scene);
  if (VRMUtils.combineSkeletons) VRMUtils.combineSkeletons(gltf.scene);
  VRMUtils.rotateVRM0(vrm);                         // VRM 0.x faces −z: turned to face +z like every figure of the kit
  vrm.scene.traverse((o) => { o.frustumCulled = false; });
  return { vrm, gltf, meta: vrm.meta, licence: licenceOf(vrm.meta) };
}

/** The VRM's licence in plain words: { name, author, version, lines: [string], everyone: boolean, url }. */
export function licenceOf(m = {}) {
  if (m.metaVersion === '0') {
    const who = { OnlyAuthor: 'only its author', ExplicitlyLicensedPerson: 'only people its author has allowed', Everyone: 'everyone' }[m.allowedUserName] || 'not stated';
    const yes = (v) => (v === 'Allow' ? 'allowed' : v === 'Disallow' ? 'not allowed' : 'not stated');
    return { name: m.title || 'VRM character', author: m.author || 'not stated', version: 'VRM 0.x', everyone: m.allowedUserName === 'Everyone',
      url: m.otherPermissionUrl || m.otherLicenseUrl || '',
      lines: [`May be used as an avatar by: ${who}.`, `Violent use: ${yes(m.violentUssageName)}. Sexual use: ${yes(m.sexualUssageName)}. Commercial use: ${yes(m.commercialUssageName)}.`,
        `Licence: ${m.licenseName || 'not stated'}.`] };
  }
  const who = { onlyAuthor: 'only its author', onlySeparatelyLicensedPerson: 'only people its author has allowed', everyone: 'everyone' }[m.avatarPermission] || 'not stated';
  const com = { personalNonProfit: 'personal and non-profit only', personalProfit: 'personal, profit allowed', corporation: 'companies too' }[m.commercialUsage] || 'not stated';
  return { name: m.name || 'VRM character', author: (m.authors || []).join(', ') || 'not stated', version: 'VRM 1.0', everyone: m.avatarPermission === 'everyone',
    url: m.licenseUrl || '',
    lines: [`May be used as an avatar by: ${who}.`, `Use: ${com}. Violent: ${m.allowExcessivelyViolentUsage ? 'allowed' : 'not allowed'}. Sexual: ${m.allowExcessivelySexualUsage ? 'allowed' : 'not allowed'}.`,
      `Redistribution: ${m.allowRedistribution ? 'allowed' : 'not allowed'}. Changes: ${m.modification || 'not stated'}.`] };
}

/** The shells' motions carried to this VRM's normalised bones: { name: AnimationClip }. */
export async function vrmClips(vrm) {
  const shell = await loadBase('shell-female'), src = shell.gltf.scene; src.updateMatrixWorld(true);
  const v0 = vrm.meta?.metaVersion === '0', h = vrm.humanoid;
  const node = (r) => h.getNormalizedBoneNode(r);
  vrm.scene.updateMatrixWorld(true);
  const srcHips = src.getObjectByName('pelvis'), hipsTo = node('hips');
  const scale = hipsTo.getWorldPosition(new THREE.Vector3()).y / srcHips.getWorldPosition(new THREE.Vector3()).y;
  const q = new THREE.Quaternion(), pr = new THREE.Quaternion(), ri = new THREE.Quaternion(), v = new THREE.Vector3();
  const toParent = new THREE.Matrix4().copy(hipsTo.parent.matrixWorld).invert();
  const out = {};
  for (const [name, clip] of Object.entries(shell.clips)) {
    const tracks = [];
    for (const t of clip.tracks) {
      const [bone, prop] = t.name.split('.'), role = TO_VRM[bone], to = role && node(role), from = src.getObjectByName(bone);
      if (!to || !from) continue;
      if (prop === 'quaternion') {
        from.parent.getWorldQuaternion(pr); from.getWorldQuaternion(ri).invert();
        const vals = new Float32Array(t.values.length);
        for (let i = 0; i < t.values.length; i += 4) {
          q.fromArray(t.values, i).premultiply(pr).multiply(ri);
          if (v0) { q.x = -q.x; q.z = -q.z; }
          q.toArray(vals, i);
        }
        tracks.push(new THREE.QuaternionKeyframeTrack(`${to.uuid}.quaternion`, t.times, vals));
      } else if (prop === 'position' && role === 'hips') {
        const vals = new Float32Array(t.values.length);
        for (let i = 0; i < t.values.length; i += 3) {
          v.fromArray(t.values, i).applyMatrix4(from.parent.matrixWorld).multiplyScalar(scale);
          if (v0) { v.x = -v.x; v.z = -v.z; }
          v.applyMatrix4(toParent).toArray(vals, i);
        }
        tracks.push(new THREE.VectorKeyframeTrack(`${to.uuid}.position`, t.times, vals));
      }
    }
    out[name] = new THREE.AnimationClip(name, clip.duration, tracks);
  }
  return out;
}

/**
 * Sets the VRM's size (a scale on `holder`, the object that carries it) and keeps its outlines in step (B28). A VRM's MToon outline
 * in world units ("worldCoordinates") keeps the same width in metres whatever the figure's scale, so a figure drawn at a quarter of
 * its size had outlines four times as thick for its size: thin parts (a hair ornament, an earring) were buried in black slabs.
 * The outline's width is scaled with the figure.
 */
export function scaleVRM(vrm, holder, k) {
  holder.scale.setScalar(k);
  vrm.scene.traverse((o) => {
    for (const m of [].concat(o.material || [])) {
      if (!m.isMToonMaterial || !m.isOutline || m.outlineWidthMode !== 'worldCoordinates') continue;
      if (m.userData.ccnOutline === undefined) m.userData.ccnOutline = m.outlineWidthFactor;
      m.outlineWidthFactor = m.userData.ccnOutline * k;
    }
  });
  // The swaying hair and cloth (spring bones) work in metres too: a joint's stiffness and gravity move its tip by so many metres a
  // second, and its own and its colliders' radii are in metres, so a figure at a quarter of its size swung four times as wildly
  // for its size and its hair passed through its head. They are scaled with the figure, and started afresh from the new size.
  const sb = vrm.springBoneManager; if (!sb) return;
  for (const j of sb.joints) {
    const was = SPRING_WAS.get(j) || { stiffness: j.settings.stiffness, gravityPower: j.settings.gravityPower, hitRadius: j.settings.hitRadius };
    SPRING_WAS.set(j, was);
    j.settings.stiffness = was.stiffness * k; j.settings.gravityPower = was.gravityPower * k; j.settings.hitRadius = was.hitRadius * k;
  }
  for (const c of sb.colliders) {
    const sh = c.shape; if (sh.radius === undefined) continue;
    if (!SPRING_WAS.has(sh)) SPRING_WAS.set(sh, sh.radius);
    sh.radius = SPRING_WAS.get(sh) * k;
  }
  vrm.scene.updateMatrixWorld(true); sb.reset();
}
const SPRING_WAS = new WeakMap();      // each spring joint's and collider's own settings, as in the file

/**
 * Lets a VRM's hair and cloth sway with the figure, not with the world: their swing is reckoned in `center`'s space (the object
 * that carries the figure), so the figure being carried, turned and set on a curved ground (Clown Run's donut) does not fling them;
 * only the figure's own motions do. Null gives the world back.
 */
export function swayWith(vrm, center) {
  const sb = vrm.springBoneManager; if (!sb) return;
  for (const j of sb.joints) j.center = center;
  vrm.scene.updateMatrixWorld(true); sb.reset();
}

/**
 * A VRM's face, driven by mood, from the file's own expressions: { set(mood), blinking(on), update(dt) }, update() before
 * vrm.update (or the expression manager's update) each frame. The moods: neutral, happy, relaxed, surprised, sad, angry (the file's
 * expressions of those names; VRM 0.x's joy, fun and sorrow are read by three-vrm as happy, relaxed and sad, and its "Surprised",
 * a name of its own, is found too), and two for games: hurt (a wince: eyes squeezed, a sad mouth) and dizzy (surprised, eyes half
 * shut, mouth round). Moods ease in and out over about 0.15 s; the eyes blink by themselves every 2 to 6 s unless the mood holds
 * them. An expression the file lacks is left out.
 */
export function makeFace(vrm) {
  const em = vrm?.expressionManager;
  if (!em) return { set() {}, blinking() {}, update() {} };
  const has = (n) => !!em.getExpression(n);
  const find = (...names) => names.find(has) || null;
  const X = {
    happy: find('happy', 'joy'), relaxed: find('relaxed', 'fun'), surprised: find('surprised', 'Surprised'),
    sad: find('sad', 'sorrow'), angry: find('angry'), blink: find('blink'), oh: find('oh', 'o'), aa: find('aa', 'a'),
  };
  const MOODS = {
    neutral: {}, happy: { happy: 1 }, relaxed: { relaxed: 1 }, surprised: { surprised: 1 }, sad: { sad: 1 }, angry: { angry: 1 },
    hurt: { blink: 0.75, sad: 0.6 }, dizzy: { surprised: 0.45, blink: 0.45, oh: 0.5 }, won: { happy: 1, aa: 0.35 },
  };
  const now = {}, want = {};
  for (const k of Object.keys(X)) if (X[k]) now[k] = 0;
  let mood = 'neutral', blinkOn = true, nextBlink = 1 + Math.random() * 3, blinkT = -1;
  return {
    get mood() { return mood; },
    set(m) { if (MOODS[m]) mood = m; },
    blinking(on) { blinkOn = !!on; },
    update(dt) {
      const goal = MOODS[mood];
      for (const k of Object.keys(now)) want[k] = goal[k] || 0;
      // a blink of 0.16 s, unless the mood holds the eyes
      if (blinkOn && !goal.blink && X.blink) {
        nextBlink -= dt;
        if (nextBlink <= 0 && blinkT < 0) { blinkT = 0; nextBlink = 2 + Math.random() * 4; }
        if (blinkT >= 0) { blinkT += dt; want.blink = Math.max(want.blink, Math.sin(Math.min(1, blinkT / 0.16) * Math.PI)); if (blinkT >= 0.16) blinkT = -1; }
      } else blinkT = -1;
      const ease = Math.min(1, dt / 0.15);
      for (const k of Object.keys(now)) {
        now[k] = k === 'blink' && blinkT >= 0 ? want[k] : now[k] + (want[k] - now[k]) * ease;
        em.setValue(X[k], now[k]);
      }
    },
  };
}

/**
 * A lighter copy of a VRM for a phone or a game: each picture inside it no larger than `max` pixels on its longer side (halved
 * until it fits, so a power of two stays one), the rest of the file (meshes, bones, expressions, licence) byte for byte. A VRoid
 * character's 130 pictures took about 600 MB of graphics memory once drawn, more than a phone's browser allows; at 512 pixels
 * about 100 MB, and in a game the figure is drawn a few hundred pixels tall, so nothing is lost to the eye. The pictures are
 * read one at a time, so the copy can be made on a phone too. → { bytes, shrunk (pictures made smaller), before, after (bytes) }.
 * The person's own file is not changed: this copy is kept beside it, on the device.
 */
export async function shrinkVRM(bytes, max = 512) {
  // in a worker, off the page (B31: in the laboratory, drawing the figure, the page took minutes); a copy of the bytes goes to it
  const w = new Worker(new URL('./vrm-shrink-worker.js', import.meta.url));
  try {
    return await new Promise((ok, no) => {
      w.onmessage = ({ data }) => (data.error ? no(new Error(data.error)) : ok({ bytes: data.bytes, shrunk: data.shrunk, before: data.before, after: data.after }));
      w.onerror = (e) => no(new Error(e.message || 'the worker failed'));
      const copy = bytes.slice(0); w.postMessage({ id: 1, bytes: copy, max }, [copy]);
    });
  } finally { w.terminate(); }
}

/** A phone or a tablet, as far as a page can tell without asking about the device itself: a touch screen as the main pointer
 *  (the player-safety audit forbids reading the device's memory or other traits: B31, point 8). */
export const smallDevice = () => typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;

/** The VRM's height standing (metres), from its skin. */
export function vrmHeight(vrm) {
  const box = new THREE.Box3(); vrm.scene.updateMatrixWorld(true);
  vrm.scene.traverse((o) => { if (o.isMesh) { o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox.clone(); if (!o.isSkinnedMesh) b.applyMatrix4(o.matrixWorld); box.union(b); } });
  const head = vrm.humanoid.getNormalizedBoneNode('head').getWorldPosition(new THREE.Vector3()).y;
  // a skinned mesh's box is in its own space; the head bone gives a floor for odd files
  return Math.max(box.max.y, head + 0.08);
}

/**
 * A VRM character for the Humanoid Laboratory, with the API of kit/character.js's makeCharacter: root, bones (the kit's roles),
 * apply, setStyle, setMotion, setPaused, paused, seek, clipLength, update, base, exportable (false: the VRM keeps its own file),
 * baseHeight, dressed, height(), dispose(). asset is loadBase('vrm')'s: { name: 'vrm', bytes }.
 */
export function makeVRMCharacter(asset, spec) {
  const root = new THREE.Group(); root.name = 'ccn-character';
  let cur = normalise(spec), vrm = null, mixer = null, acts = {}, current = null, gone = false, baseH = 1.6, face = null;
  const bones = {}, e = new THREE.Euler(), qo = new THREE.Quaternion(), D = Math.PI / 180;
  let kept = [];                                    // [node, position, quaternion]: the clip's last values on each normalised bone
  function runMixer(dt) {
    for (const [n, p, q] of kept) { n.position.copy(p); n.quaternion.copy(q); }
    mixer.update(dt);
    for (const [n, p, q] of kept) { p.copy(n.position); q.copy(n.quaternion); }
  }
  const api = {
    root, bones, base: 'vrm', exportable: false, licence: null, meta: null,
    get baseHeight() { return baseH; },
    get spec() { return cur; },
    apply(next) { const s = normalise(next), was = cur; cur = s; if (was.motion !== s.motion || !current) api.setMotion(s.motion); },
    setStyle() {}, get style() { return 'standard'; },
    setMotion(name, fade = 0.3) {
      if (!mixer) return;
      if (name !== 'tpose' && !acts[name]) name = 'idle';
      if (name === 'tpose') { mixer.stopAllAction(); current = null; vrm.humanoid.resetNormalizedPose(); for (const [n, p, q] of kept) { p.copy(n.position); q.copy(n.quaternion); } return; }
      const nx = acts[name]; if (current === nx) return;
      nx.enabled = true; nx.setEffectiveWeight(1); nx.paused = false; nx.reset().play();
      if (current) nx.crossFadeFrom(current, fade, true);
      current = nx;
    },
    setPaused(p) { if (current) current.paused = p; },
    get paused() { return !!current?.paused; },
    seek(t) { if (!current) return; current.time = t % current.getClip().duration; runMixer(0); },
    clipLength() { return current ? current.getClip().duration : 0; },
    update(dt) {
      if (!vrm) return;
      // as in kit/character.js (B21): the bones are put back to the clip's last values before each run of the mixer, which writes
      // only what has changed, and the pose by hand is added afresh on top
      if (current) runMixer(current.paused ? 0 : dt); else vrm.humanoid.resetNormalizedPose();
      for (const [name, r] of Object.entries(cur.pose)) { const b = bones[name]; if (!b) continue; e.set(r[0] * D, r[1] * D, r[2] * D); b.quaternion.multiply(qo.setFromEuler(e)); }
      if (root.scale.x !== cur.body.height) scaleVRM(vrm, root, cur.body.height);
      face.set(cur.face.expression); face.blinking(cur.face.blink); face.update(dt);
      vrm.update(dt);
    },
    height() { return baseH * cur.body.height; },
    dressed: null,
    dispose() { gone = true; mixer?.stopAllAction(); root.removeFromParent(); if (vrm) VRMUtils.deepDispose(vrm.scene); },
  };
  api.dressed = (async () => {
    const r = await readVRM(asset.bytes); if (gone) { VRMUtils.deepDispose(r.vrm.scene); return; }
    vrm = r.vrm; api.licence = r.licence; api.meta = r.meta; api.vrm = vrm; face = makeFace(vrm);
    for (const [role, v] of Object.entries(VRM_ROLES)) { const n = vrm.humanoid.getNormalizedBoneNode(v); if (n) bones[role] = n; }
    baseH = vrmHeight(vrm);
    kept = Object.keys(vrm.humanoid.humanBones).map((k) => vrm.humanoid.getNormalizedBoneNode(k)).filter(Boolean).map((n) => [n, n.position.clone(), n.quaternion.clone()]);
    mixer = new THREE.AnimationMixer(vrm.scene);
    for (const [k, c] of Object.entries(await vrmClips(vrm))) acts[k] = mixer.clipAction(c);
    root.add(vrm.scene); api.setMotion(cur.motion); api.update(0);
  })();
  return api;
}
