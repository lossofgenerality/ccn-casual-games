// CCN Casual Games Kit · the humanoid character builder: a description (kit/character-spec.js) made into a rigged, animated figure.
// Three bases (kit/models/README.md): the shells, female and male (Quaternius' Universal Base Characters, CC0: plain human bodies
// with a generic face, a 65-bone humanoid rig, and the CC0 Universal Animation Library's motions), and the mannequin (the X Bot,
// Adobe Mixamo, with its own motion-captured clips). Each rig is reached through bone roles (Hips, Spine, Head, LeftArm and so on),
// so the same settings work on all three. A character is its base, changed in four ways, none of which edits the file:
//   1. lengths and widths on the skeleton: after the clips have set each bone, the bones' offsets from their parents are scaled
//      (leg, arm, torso and neck lengths, shoulder and hip widths), the head is scaled, and the hips are raised so that the feet stay
//      on the ground. The skeleton's rest pose has no rotations, so each offset's axes are the body's own axes.
//   2. thickness in the rest pose: in the vertex shader, before skinning, each point of the skin is moved away from (or towards)
//      the line of the bones that carry it, blended by its skin weights, so chest, belly, arms and legs swell or slim smoothly
//      and bend with the joints. Nothing is sheared, as a scaled bone would be.
//   3. (the mannequin only) clothes and face painted by the fragment shader from where each point lies in the rest pose: skin, top (with sleeves,
//      pattern and length), trousers, shorts or skirt, shoes, gloves, hair cap, brows, mouth and make-up. All are uniforms, so a
//      change of colour or choice redraws at once without rebuilding anything.
//   4. things fixed to bones: hats, glasses, neckwear, things on the back, hair shapes, clown shoes and noses (and on the mannequin
//      its eyes), made in code and placed at their rest-pose places, so that they move with the bones. They are drawn for the
//      mannequin and carried to each shell by the measured boxes of its head, chest, hips, hands and feet (and its own eyes).
// On the shells the face is their own and is not changed; their skin may be given another tone.
// Requires an import map with "three" and "three/addons/" (as every 3D page of the site has).
// © Computational Classnotes · CC BY-NC-SA 4.0 (this code); the shells and their motions CC0 (Quaternius); the X Bot under Mixamo's
// terms (kit/models/README.md).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { normalise, CHOICES, PAINTED } from './character-spec.js';
import { makeCloth } from './cloth.js';

const MIXAMO = Object.fromEntries(['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand',
  'RightShoulder', 'RightArm', 'RightForeArm', 'RightHand', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase', 'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase'].map((r) => [r, r]));
const QUATERNIUS = { Hips: 'pelvis', Spine: 'spine_01', Spine1: 'spine_02', Spine2: 'spine_03', Neck: 'neck_01', Head: 'Head',
  LeftShoulder: 'clavicle_l', LeftArm: 'upperarm_l', LeftForeArm: 'lowerarm_l', LeftHand: 'hand_l', RightShoulder: 'clavicle_r', RightArm: 'upperarm_r', RightForeArm: 'lowerarm_r', RightHand: 'hand_r',
  LeftUpLeg: 'thigh_l', LeftLeg: 'calf_l', LeftFoot: 'foot_l', LeftToeBase: 'ball_l', RightUpLeg: 'thigh_r', RightLeg: 'calf_r', RightFoot: 'foot_r', RightToeBase: 'ball_r' };
/** The bases: their files, their bone roles, and how tall they stand. */
export const BASES = {
  'shell-female': { url: new URL('./models/shell-female.glb', import.meta.url).href, motions: new URL('./models/shell-motions.json', import.meta.url).href, roles: QUATERNIUS, painted: false, exportable: true },
  'shell-male': { url: new URL('./models/shell-male.glb', import.meta.url).href, motions: new URL('./models/shell-motions.json', import.meta.url).href, roles: QUATERNIUS, painted: false, exportable: true },
  xbot: { url: new URL('./models/xbot.glb', import.meta.url).href, roles: MIXAMO, painted: true, exportable: false },
  // the player's own VRM, kept on the device (kit/my-character.js), built by kit/character-vrm.js
  vrm: { roles: {}, painted: false, exportable: false, own: true },
};
export const BASE_URL = BASES.xbot.url;
export const BASE_HEIGHT = 1.806;   // metres, the X Bot's height in its rest pose
// The mannequin's measured boxes (skin space, metres): the accessories are drawn for these and carried to each shell's own.
const XBOT_BOX = { head: [[-0.088, 1.5395, -0.1206], [0.088, 1.806, 0.1279]], chest: [[-0.1503, 1.2234, -0.1351], [0.1503, 1.5144, 0.1486]],
  hips: [[-0.1699, 0.8569, -0.1437], [0.1699, 1.0944, 0.1309]], foot: [[0.033, -0.0032, -0.0728], [0.1449, 0.1019, 0.177]], hand: [[0.7066, 1.4051, -0.1037], [0.8052, 1.4711, -0.0049]] };
const XBOT_EYES = new THREE.Vector3(0, 1.694, 0.106);   // between the mannequin's eyes
const loaded = {};
// ---- the CC0 outfits (Quaternius, Modular Character Outfits - Fantasy, Standard): each family's parts in one .glb, its pictures
// shared and loaded once. A part is known by its mesh's name; its slot by the part of the name.
const OUTFIT_DIR = new URL('./models/outfits/', import.meta.url).href;
const SLOT_OF = (name) => (/Head_Hood/.test(name) ? 'hood' : /Acc_Pauldron/.test(name) ? 'shoulder' : /_Arms/.test(name) ? 'arms'
  : /_Legs/.test(name) ? 'legs' : /_Feet/.test(name) ? 'feet' : /_Body/.test(name) ? 'body' : null);
const outfitFiles = {}, textures = {};
function loadOutfit(gender, family) {
  const key = gender + '_' + family;
  if (!outfitFiles[key]) outfitFiles[key] = new Promise((ok, fail) => new GLTFLoader().load(OUTFIT_DIR + key + '.glb', ok, undefined, fail));
  return outfitFiles[key];
}
function loadTexture(file, colour = true) {
  if (!textures[file]) textures[file] = new Promise((ok, fail) => new THREE.TextureLoader().load(OUTFIT_DIR + file, (t) => {
    t.flipY = false; if (colour) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; ok(t); }, undefined, fail));
  return textures[file];
}
/** A base, loaded once and shared (each character is a clone of it): { name, gltf, clips: {motion: AnimationClip}, height }. */
export function loadBase(name = 'xbot') {
  if (typeof name === 'string' && name.includes('/')) name = 'xbot';     // an old call with the mannequin's address
  if (name === 'vrm') return loadVRMBase();
  const conf = BASES[name] || BASES.xbot;
  if (!loaded[name]) loaded[name] = Promise.all([
    new Promise((ok, fail) => new GLTFLoader().load(conf.url, ok, undefined, fail)),
    conf.motions ? fetch(conf.motions).then((r) => { if (!r.ok) throw new Error('motions: ' + r.status); return r.json(); }) : null,
  ]).then(([gltf, mot]) => {
    const clips = {};
    if (mot) {
      // the CC0 library's turns, as they are; its pelvis movement scaled to this shell's hip height
      let pelvis = null; gltf.scene.traverse((o) => { if (o.name === conf.roles.Hips) pelvis = o; });
      const k = pelvis ? pelvis.position.length() / new THREE.Vector3(...mot.pelvisRest).length() : 1;
      for (const [key, c] of Object.entries(mot.clips)) {
        clips[key] = new THREE.AnimationClip(key, c.duration, c.tracks.map((t) => t.n.endsWith('.quaternion')
          ? new THREE.QuaternionKeyframeTrack(t.n, t.t, t.v) : new THREE.VectorKeyframeTrack(t.n, t.t, t.v.map((v) => v * k))));
      }
    } else for (const c of gltf.animations) clips[c.name] = c;
    const box = new THREE.Box3(); gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse((o) => { if (o.isSkinnedMesh) { o.geometry.computeBoundingBox(); box.union(o.geometry.boundingBox); } });
    return { name, conf, gltf, clips, height: box.max.y };
  });
  return loaded[name];
}

let VRM_LIGHT = { key: '', bytes: null };   // the lighter copy made on a phone, for this file
/** The VRM base: the file chosen in the laboratory (read afresh for each character, as a VRM cannot be cloned). */
async function loadVRMBase() {
  const [{ getVRMFile }, vrmKit] = await Promise.all([import('./my-character.js'), import('./character-vrm.js')]);
  const f = await getVRMFile();
  if (!f || !f.bytes) throw new Error('No VRM file is chosen yet: choose one with “Your own .vrm file…”.');
  // on a phone the laboratory shows a lighter copy (pictures at most 512 pixels, as the games; the file itself is kept as it is)
  let bytes = f.bytes;
  if (vrmKit.smallDevice()) {
    const key = `${f.fileName}|${f.savedAt}`;
    if (VRM_LIGHT.key !== key) VRM_LIGHT = { key, bytes: vrmKit.shrinkVRM(f.bytes, 512).then((r) => r.bytes) };
    bytes = await VRM_LIGHT.bytes;
  }
  return { name: 'vrm', conf: BASES.vrm, bytes, original: f.bytes, fileName: f.fileName, make: vrmKit.makeVRMCharacter, height: 1.6 };
}

const PATTERN = Object.fromEntries(Object.keys(CHOICES.pattern).map((k, i) => [k, i]));
const opt = (c, v) => Object.keys(CHOICES[c]).indexOf(v);
const col = (h) => new THREE.Color(h);

// ---------------------------------------------------------------- 2. thickness: which bones swell with which setting
const GIRTH = {
  Hips: (b) => b.build * (0.5 + 0.5 * b.hips), Spine: (b) => b.build * b.belly, Spine1: (b) => b.build * (1 + (b.belly - 1) * 0.6),
  Spine2: (b) => b.build, Neck: (b) => 1 + (b.build - 1) * 0.5,
  LeftShoulder: (b) => 1 + (b.build - 1) * 0.5, RightShoulder: (b) => 1 + (b.build - 1) * 0.5,
  LeftArm: (b) => b.armGirth, RightArm: (b) => b.armGirth, LeftForeArm: (b) => 1 + (b.armGirth - 1) * 0.8, RightForeArm: (b) => 1 + (b.armGirth - 1) * 0.8,
  LeftUpLeg: (b) => b.legGirth * (1 + (b.hips - 1) * 0.3), RightUpLeg: (b) => b.legGirth * (1 + (b.hips - 1) * 0.3),
  LeftLeg: (b) => 1 + (b.legGirth - 1) * 0.8, RightLeg: (b) => 1 + (b.legGirth - 1) * 0.8,
};
// the segments that lengthen (the bone whose child is moved by LENGTHS), and the bones widened sideways with their children
const SEGMENT = { LeftUpLeg: (b) => b.legs, RightUpLeg: (b) => b.legs, LeftLeg: (b) => b.legs, RightLeg: (b) => b.legs,
  LeftArm: (b) => b.arms, RightArm: (b) => b.arms, LeftForeArm: (b) => b.arms, RightForeArm: (b) => b.arms,
  Spine: (b) => b.torso, Spine1: (b) => b.torso, Spine2: (b) => b.torso, Neck: (b) => b.neck };
const WIDTH = { Hips: (b) => b.hips, Spine2: (b) => b.shoulders };
// the child that gives each bone's line (its axis); bones not listed keep their shape
const AXIS_CHILD = { Hips: 'Spine', Spine: 'Spine1', Spine1: 'Spine2', Spine2: 'Neck', Neck: 'Head', LeftShoulder: 'LeftArm', RightShoulder: 'RightArm',
  LeftArm: 'LeftForeArm', RightArm: 'RightForeArm', LeftForeArm: 'LeftHand', RightForeArm: 'RightHand', LeftUpLeg: 'LeftLeg', RightUpLeg: 'RightLeg', LeftLeg: 'LeftFoot', RightLeg: 'RightFoot' };

// ---------------------------------------------------------------- 3. the painted skin, clothes and face
const VERT_PARS = (n) => `varying vec3 vRest;\nuniform vec3 ccA[${n}]; uniform vec3 ccU[${n}]; uniform float ccF[${n}]; uniform float ccL[${n}]; uniform float ccN[${n}]; uniform float ccX[${n}];\n`;
const VERT_BODY = `#include <begin_vertex>
  vRest = position;
  #ifdef USE_SKINNING
  { vec3 dsp = vec3(0.0);
    for (int k = 0; k < 4; k++) { int i = int(skinIndex[k]); float w = skinWeight[k];
      vec3 p = position - ccA[i]; vec3 u = ccU[i]; float d = dot(p, u); vec3 r = p - d * u;
      // thickness about the bone's line; length along it (as far as the next joint, beyond which the whole extension); width sideways
      dsp += w * (r * (ccF[i] - 1.0) + u * clamp(d, 0.0, ccN[i]) * (ccL[i] - 1.0) + vec3(p.x * (ccX[i] - 1.0), 0.0, 0.0)); }
    transformed += dsp; }
  #endif`;
const FRAG_PARS = `varying vec3 vRest;
uniform vec3 cSkin, cEyes, cBrows, cLips, cHair, cTop, cTop2, cBottom, cBottom2, cShoes, cGloves, cBelt;
uniform float uTopPat, uBotPat, uSleeves, uTopLen, uBottom, uShoes, uGloves, uBelt, uHair, uMouth, uMakeup;
float ccPattern(float kind, vec3 q, bool left) {
  if (kind < 0.5) return 0.0;                                            // plain
  if (kind < 1.5) return step(0.5, fract(q.y * 14.0));                   // stripes
  if (kind < 2.5) return step(length(fract(q * 13.0) - 0.5), 0.27);      // dots
  if (kind < 3.5) return mod(floor(q.x * 14.0) + floor(q.y * 14.0) + floor(q.z * 14.0), 2.0); // check
  return (left ? 1.0 : 0.0);                                             // harlequin: one half each colour, with dots of the other
}
`;
const FRAG_BODY = `#include <color_fragment>
  vec3 q = vRest; float ax = abs(q.x); bool left = q.x > 0.0; vec3 col = cSkin; float glow = 0.0;
  bool head = q.y > 1.465 && ax < (q.y > 1.55 ? 0.115 : 0.07);
  bool hand = ax > 0.69;
  bool arm = !head && ax > 0.19 && q.y > 1.25;
  if (head) {
    // the hair cap: painted over the crown and down the back, unless bald; a clown's crown is bald
    float back = smoothstep(0.03, -0.02, q.z);
    float line = mix(1.735, 1.60, back);
    if (uHair > 0.5 && q.y > line && !(uMakeup > 2.5 && q.y > 1.74)) { col = cHair; }
    else if (q.z > 0.04) {
      if (uMakeup > 2.5) { float paint = 1.0 - smoothstep(1.76, 1.785, q.y); col = mix(cSkin, vec3(1.0, 0.98, 0.95), paint); glow = 0.15 * paint; }
      // the mouth: smile, neutral line, grin or open
      float ys = 1.622 + (uMouth < 0.5 ? 2.6 : uMouth < 1.5 ? 0.3 : 3.6) * q.x * q.x, wid = (uMouth > 1.5 ? 0.05 : 0.035), th = (uMouth > 2.5 ? 0.009 : 0.0028);
      if (uMakeup > 2.5) { wid = 0.066; float t2 = 0.004 + 0.011 * max(0.0, 1.0 - pow(q.x / 0.062, 2.0)); if (ax < wid && abs(q.y - (1.622 + 3.2 * q.x * q.x)) < t2) { col = vec3(1.0, 0.04, 0.16); glow = 0.05; } }
      else if (ax < wid && abs(q.y - ys) < th) col = (uMouth > 2.5 ? vec3(0.12, 0.02, 0.04) : cLips);
      // brows
      float ex = ax - 0.036;
      if (abs(ex) < 0.02 && abs(q.y - (uMakeup > 2.5 ? 1.733 - 9.0 * ex * ex : 1.718 - 3.0 * ex * ex)) < 0.0035) col = (uMakeup > 2.5 ? vec3(0.04, 0.24, 1.0) : cBrows);
      // cheeks: blush or clown's pink; freckles
      if ((uMakeup > 0.5 && uMakeup < 1.5 || uMakeup > 2.5) && length(vec2(ax - 0.058, q.y - 1.645)) < 0.017) col = mix(col, vec3(1.0, 0.42, 0.6), 0.75);
      if (uMakeup > 1.5 && uMakeup < 2.5 && ax > 0.03 && ax < 0.08 && abs(q.y - 1.655) < 0.016) { vec2 f = fract(vec2(q.x, q.y) * 160.0) - 0.5; if (length(f) < 0.22) col = mix(cSkin, vec3(0.45, 0.25, 0.12), 0.7); }
    }
  }
  else if (hand) { if (uGloves > 0.5) col = cGloves; }
  else {
    // the top: the torso from the waist (or, for a coat, the knee) to the neck, and the arms as far as the sleeves go
    float sleeve = uSleeves < 0.5 ? 0.69 : uSleeves < 1.5 ? 0.33 : 0.0;
    float waist = uTopLen > 0.5 ? 0.62 : 0.985;
    bool top = arm ? ax < sleeve : q.y > waist;
    // trousers, shorts or skirt (the skirt is also a cone fixed to the hips)
    float hem = uBottom < 0.5 ? 0.11 : uBottom < 1.5 ? 0.66 : 0.56;
    bool bottom = !arm && q.y > hem && q.y <= 1.0;
    bool belt = uBelt > 0.5 && !arm && abs(q.y - 1.0) < 0.022;
    float shoeTop = uShoes < 0.5 ? 0.105 : uShoes < 1.5 ? 0.33 : uShoes < 2.5 ? 0.12 : uShoes < 3.5 ? 0.13 : -1.0;
    if (q.y < shoeTop) col = cShoes;
    else if (belt) col = cBelt;
    else if (top) { float p = ccPattern(uTopPat, q, left); if (uTopPat > 3.5) { vec3 f = fract(q * 13.0) - 0.5; float dot2 = step(length(f), 0.27); col = left ? mix(cTop2, cTop, dot2) : mix(cTop, cTop2, dot2); } else col = mix(cTop, cTop2, p); }
    else if (bottom) { float p = ccPattern(uBotPat, q, left); if (uBotPat > 3.5) col = left ? cBottom2 : cBottom; else col = mix(cBottom, cBottom2, p); }
  }
  diffuseColor.rgb = col;`;

/** The painted material (standard, or toon for the 2D look), with its uniforms and the bones' thickness data. */
function paintedMaterial(style, n) {
  const U = {
    ccA: { value: Array.from({ length: n }, () => new THREE.Vector3()) }, ccU: { value: Array.from({ length: n }, () => new THREE.Vector3(0, 1, 0)) },
    ccF: { value: new Array(n).fill(1) }, ccL: { value: new Array(n).fill(1) }, ccN: { value: new Array(n).fill(0) }, ccX: { value: new Array(n).fill(1) },
  };
  for (const k of ['cSkin', 'cEyes', 'cBrows', 'cLips', 'cHair', 'cTop', 'cTop2', 'cBottom', 'cBottom2', 'cShoes', 'cGloves', 'cBelt']) U[k] = { value: new THREE.Color() };
  for (const k of ['uTopPat', 'uBotPat', 'uSleeves', 'uTopLen', 'uBottom', 'uShoes', 'uGloves', 'uBelt', 'uHair', 'uMouth', 'uMakeup']) U[k] = { value: 0 };
  const m = style === 'toon' ? new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: toonRamp() }) : new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, metalness: 0 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = VERT_PARS(n) + sh.vertexShader.replace('#include <begin_vertex>', VERT_BODY);
    sh.fragmentShader = FRAG_PARS + sh.fragmentShader.replace('#include <color_fragment>', FRAG_BODY)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * glow;');
  };
  m.customProgramCacheKey = () => 'ccn-character-' + style + '-' + n;
  m.userData.U = U;
  return m;
}
/** The skin tone baked into a copy of a texture, by the same rule as the shader (in linear light), for the exported figure. */
function toneTexture(map, tone) {
  const img = map.image, cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
  const g = cv.getContext('2d'); g.drawImage(img, 0, 0); const im = g.getImageData(0, 0, cv.width, cv.height), D = im.data;
  const lin = (x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4), srgb = (x) => (x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055);
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, T = [tone.r, tone.g, tone.b];
  for (let i = 0; i < D.length; i += 4) {
    const c = [lin(D[i] / 255), lin(D[i + 1] / 255), lin(D[i + 2] / 255)];
    const sat = Math.max(...c) - Math.min(...c), lum = 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2], k = sm(0.05, 0.12, sat) * sm(0.06, 0.16, lum);
    for (let j = 0; j < 3; j++) D[i + j] = Math.round(255 * srgb(c[j] + (Math.min(1, c[j] * T[j]) - c[j]) * k));
  }
  g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.flipY = map.flipY; t.colorSpace = map.colorSpace; t.wrapS = map.wrapS; t.wrapT = map.wrapT; t.channel = map.channel; return t;
}
/** A shell's own material, kept (its textures and face), with the thickness and length shader added and, on the body, a new skin
 *  tone: the texture's skin is multiplied by the chosen tone over the texture's own average tone; dark, grey parts (the underwear,
 *  the lips' line) are left. In toon style the same map on a toon material. */
const SHELL_SKIN = new THREE.Color('#c98e66');
function shellMaterial(orig, style, n, body, hide = false) {
  const U = {
    ccA: { value: Array.from({ length: n }, () => new THREE.Vector3()) }, ccU: { value: Array.from({ length: n }, () => new THREE.Vector3(0, 1, 0)) },
    ccF: { value: new Array(n).fill(1) }, ccL: { value: new Array(n).fill(1) }, ccN: { value: new Array(n).fill(0) }, ccX: { value: new Array(n).fill(1) },
    cTone: { value: new THREE.Color(1, 1, 1) },
  };
  const m = style === 'toon'
    ? new THREE.MeshToonMaterial({ map: orig.map, normalMap: orig.normalMap, color: orig.color, gradientMap: toonRamp(), transparent: orig.transparent, alphaTest: orig.alphaTest, side: orig.side })
    : orig.clone();
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = VERT_PARS(n) + sh.vertexShader.replace('#include <begin_vertex>', VERT_BODY);
    if (body) sh.fragmentShader = 'uniform vec3 cTone;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
  { vec3 c = diffuseColor.rgb; float sat = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b)); float lum = dot(c, vec3(0.3, 0.59, 0.11));
    float skin = smoothstep(0.05, 0.12, sat) * smoothstep(0.06, 0.16, lum);
    diffuseColor.rgb = mix(c, clamp(c * cTone, 0.0, 1.0), skin); }`);
    // the skin under an outfit's cloth is not drawn: each vertex carries ccHide (1 under the cloth, 0 in the open), and the
    // fragments past halfway are dropped, so the edge runs between the vertices, along the cloth's own rim
    if (hide) {
      sh.vertexShader = 'attribute float ccHide; varying float vHide;\n' + sh.vertexShader.replace('void main() {', 'void main() {\n  vHide = ccHide;');
      sh.fragmentShader = 'varying float vHide;\n' + sh.fragmentShader.replace('void main() {', 'void main() {\n  if (vHide > 0.5) discard;');
    }
  };
  m.customProgramCacheKey = () => 'ccn-shell-' + style + '-' + n + (body ? '-body' : '') + (hide ? '-hide' : '');
  m.userData.U = U;
  return m;
}
let ramp = null;
function toonRamp() {
  if (ramp) return ramp;
  const d = new Uint8Array([90, 170, 255]); ramp = new THREE.DataTexture(d, 3, 1, THREE.RedFormat);
  ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true; return ramp;
}
const thingMat = (style, colour, o = {}) => style === 'toon'
  ? new THREE.MeshToonMaterial({ color: colour, gradientMap: toonRamp(), ...o.std })
  : new THREE.MeshStandardMaterial({ color: colour, roughness: o.rough ?? 0.45, metalness: o.metal ?? 0, ...o.std });

/**
 * Makes a character. `gltf` is the base (from loadBase()); `spec` any description (it is normalised).
 * @returns {{ root: THREE.Group, apply(spec):void, setStyle(style):void, setMotion(name, fade?):void, update(dt):void,
 *            bones: Object<string,THREE.Bone>, spec: object, height():number, dispose():void }}
 *   root stands on y = 0, facing +z. update(dt) must be called every frame (it runs the clip and then the proportions and pose).
 */
/** Which of the skin's vertices lie under the cloth (1) or in the open (0), in the rest pose: from each vertex a short line along
 *  its normal, from 6 cm inside the skin to 7 cm out (the shells are in places fuller than the cloth made for them), is tested against the cloth's triangles (kept in a grid of 4 cm cells);
 *  then a hole of a vertex or two, open but nearly ringed by covered ones (an armpit, a crease), is closed. */
function underCloth(skin, cloths) {
  const P = skin.attributes.position, N = skin.attributes.normal, nv = P.count, C = 0.04, IN = 0.06, OUT = 0.07;
  const tri = []; for (const g of cloths) { const q = g.attributes.position, ix = g.index;
    const at = (k) => (ix ? ix.getX(k) : k), cnt = ix ? ix.count : q.count;
    for (let k = 0; k < cnt; k += 3) for (const j of [at(k), at(k + 1), at(k + 2)]) tri.push(q.getX(j), q.getY(j), q.getZ(j)); }
  const T = new Float32Array(tri), nt = T.length / 9, grid = new Map(), key = (x, y, z) => x + ',' + y + ',' + z;
  for (let t = 0; t < nt; t++) {
    const o = t * 9, lo = [0, 1, 2].map((a) => Math.floor(Math.min(T[o + a], T[o + 3 + a], T[o + 6 + a]) / C)), hi = [0, 1, 2].map((a) => Math.floor(Math.max(T[o + a], T[o + 3 + a], T[o + 6 + a]) / C));
    for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) { const k = key(x, y, z); (grid.get(k) || grid.set(k, []).get(k)).push(t); }
  }
  const out = new Float32Array(nv), seen = new Set();
  for (let i = 0; i < nv; i++) {
    const ox = P.getX(i) - N.getX(i) * IN, oy = P.getY(i) - N.getY(i) * IN, oz = P.getZ(i) - N.getZ(i) * IN, dx = N.getX(i), dy = N.getY(i), dz = N.getZ(i), L = IN + OUT;
    const ex = ox + dx * L, ey = oy + dy * L, ez = oz + dz * L; seen.clear(); let hit = false;
    for (let x = Math.floor(Math.min(ox, ex) / C); x <= Math.floor(Math.max(ox, ex) / C) && !hit; x++)
      for (let y = Math.floor(Math.min(oy, ey) / C); y <= Math.floor(Math.max(oy, ey) / C) && !hit; y++)
        for (let z = Math.floor(Math.min(oz, ez) / C); z <= Math.floor(Math.max(oz, ez) / C) && !hit; z++)
          for (const t of grid.get(key(x, y, z)) || []) { if (seen.has(t)) continue; seen.add(t);
            const o = t * 9, e1x = T[o + 3] - T[o], e1y = T[o + 4] - T[o + 1], e1z = T[o + 5] - T[o + 2], e2x = T[o + 6] - T[o], e2y = T[o + 7] - T[o + 1], e2z = T[o + 8] - T[o + 2];
            const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz;
            if (Math.abs(det) < 1e-12) continue; const f = 1 / det, sx = ox - T[o], sy = oy - T[o + 1], sz = oz - T[o + 2];
            const u = f * (sx * px + sy * py + sz * pz); if (u < 0 || u > 1) continue;
            const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, v = f * (dx * qx + dy * qy + dz * qz); if (v < 0 || u + v > 1) continue;
            const d = f * (e2x * qx + e2y * qy + e2z * qz); if (d >= 0 && d <= L) { hit = true; break; } }
    out[i] = hit ? 1 : 0;
  }
  // close small holes: vertices at the same place (the texture's seams) agree, and an open vertex ringed by covered ones is covered
  const ix = skin.index, nb = Array.from({ length: nv }, () => []);
  if (ix) for (let k = 0; k < ix.count; k += 3) { const a = ix.getX(k), b = ix.getX(k + 1), c = ix.getX(k + 2); nb[a].push(b, c); nb[b].push(a, c); nb[c].push(a, b); }
  const same = new Map(); for (let i = 0; i < nv; i++) { const k = P.getX(i).toFixed(4) + ',' + P.getY(i).toFixed(4) + ',' + P.getZ(i).toFixed(4); (same.get(k) || same.set(k, []).get(k)).push(i); }
  for (const g of same.values()) if (g.length > 1) { const m = Math.max(...g.map((i) => out[i])); for (const i of g) out[i] = m; for (const i of g) for (const j of g) if (i !== j) nb[i].push(...nb[j]); }
  for (let pass = 0; pass < 2; pass++) { const add = [];
    for (let i = 0; i < nv; i++) if (!out[i] && nb[i].length) { let c = 0; for (const j of nb[i]) c += out[j]; if (c / nb[i].length > 0.75) add.push(i); }
    for (const i of add) out[i] = 1; }
  return out;
}
export function makeCharacter(asset, spec, { style = 'standard' } = {}) {
  if (asset && asset.make) return asset.make(asset, spec, { style });   // a VRM (kit/character-vrm.js)
  if (asset && asset.scene) asset = { name: 'xbot', conf: BASES.xbot, gltf: asset, clips: Object.fromEntries(asset.animations.map((c) => [c.name, c])), height: BASE_HEIGHT };
  const { conf, gltf } = asset, painted = conf.painted;
  const model = SkeletonUtils.clone(gltf.scene), root = new THREE.Group();
  root.add(model); root.name = 'ccn-character';
  const meshes = []; model.traverse((o) => { if (o.isSkinnedMesh) { meshes.push(o); o.frustumCulled = false; } });
  meshes.sort((a, b) => b.geometry.attributes.position.count - a.geometry.attributes.position.count);
  const bodyMesh = meshes[0], skel = bodyMesh.skeleton, n = skel.bones.length;
  if (!painted) {   // the shell's body gets its own geometry (the clone shares the asset's) to carry ccHide, which outfits set
    bodyMesh.geometry = bodyMesh.geometry.clone();
    bodyMesh.geometry.setAttribute('ccHide', new THREE.BufferAttribute(new Float32Array(bodyMesh.geometry.attributes.position.count), 1));
  }
  const originals = new Map(meshes.map((m) => [m, m.material]));
  // the bones by role (Hips, Spine, Head, LeftArm …), whatever the rig calls them
  const byName = {}; for (const b of skel.bones) byName[b.name.replace(/^mixamorig:?/, '')] = b;
  const bones = {}; for (const [role, name] of Object.entries(conf.roles)) if (byName[name]) bones[role] = byName[name];
  for (const [nm, b] of Object.entries(byName)) if (!bones[nm]) bones[nm] = b;    // every other bone under its own name
  // each bone's place in the rest pose, in the skin's own space (metres): from its inverse bind matrix
  const bindInv = new THREE.Matrix4().copy(bodyMesh.bindMatrix).invert();
  const restAt = skel.bones.map((b, i) => new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().copy(bindInv).multiply(new THREE.Matrix4().copy(skel.boneInverses[i]).invert())));
  const idx = (role) => skel.bones.indexOf(bones[role]);
  const rest = skel.bones.map((b) => ({ p: b.position.clone(), q: b.quaternion.clone(), s: b.scale.clone() }));
  const mixer = new THREE.AnimationMixer(model), acts = {};
  for (const [key, clip] of Object.entries(asset.clips)) acts[key] = mixer.clipAction(clip);
  let current = null, cur = normalise(spec), materials = new Map(), thingsList = [], styleNow = style;

  // the shell's own boxes (head, chest, hips, a hand, a foot) and eyes, measured from its skin, to carry the accessories to it
  const boxes = painted ? null : measureBoxes();
  function measureBoxes() {
    const G = { head: ['Head'], chest: ['Spine2', 'Spine1'], hips: ['Hips'], foot: ['LeftFoot', 'LeftToeBase'], hand: ['LeftHand'] }, out = {};
    const which = new Map(); for (const [g, roles] of Object.entries(G)) for (const r of roles) if (bones[r]) which.set(skel.bones.indexOf(bones[r]), g);
    const P = bodyMesh.geometry.attributes.position, I = bodyMesh.geometry.attributes.skinIndex, W = bodyMesh.geometry.attributes.skinWeight;
    for (let i = 0; i < P.count; i++) {
      let best = 0, bw = -1; for (let k = 0; k < 4; k++) { const w = W.getComponent(i, k); if (w > bw) { bw = w; best = I.getComponent(i, k); } }
      const g = which.get(best); if (!g) continue;
      const b = out[g] || (out[g] = new THREE.Box3()); b.expandByPoint(new THREE.Vector3(P.getX(i), P.getY(i), P.getZ(i)));
    }
    const eyes = meshes.find((m) => /eye/i.test(m.name) && !/brow/i.test(m.name));
    if (eyes) { eyes.geometry.computeBoundingBox(); const c = eyes.geometry.boundingBox.getCenter(new THREE.Vector3()); c.z = eyes.geometry.boundingBox.max.z; out.eyes = c; }
    return out;
  }
  /** Carries a point drawn for the mannequin to this base: through the matching boxes (mirrored for the right side), or the eyes. */
  const GROUP_OF = { Head: 'head', Neck: 'chest', Spine2: 'chest', Spine1: 'chest', Spine: 'chest', Hips: 'hips', LeftFoot: 'foot', RightFoot: 'foot', LeftHand: 'hand', RightHand: 'hand' };
  function carry(role, p, group) {
    if (!boxes) return { p, k: 1 };
    if (group === 'eyes' && boxes.eyes && boxes.head) {
      const kh = (boxes.head.max.y - boxes.head.min.y) / (XBOT_BOX.head[1][1] - XBOT_BOX.head[0][1]);
      return { p: p.clone().sub(XBOT_EYES).multiplyScalar(kh).add(boxes.eyes), k: kh };
    }
    const g = group || GROUP_OF[role] || 'chest', B = boxes[g], X = XBOT_BOX[g]; if (!B) return { p, k: 1 };
    const mirror = p.x < 0 && (g === 'foot' || g === 'hand'), q = p.clone(); if (mirror) q.x = -q.x;
    const k = [0, 1, 2].map((a) => (B.max.getComponent(a) - B.min.getComponent(a)) / (X[1][a] - X[0][a]));
    const out = new THREE.Vector3(...[0, 1, 2].map((a) => B.min.getComponent(a) + (q.getComponent(a) - X[0][a]) * k[a]));
    if (mirror) out.x = -out.x;
    return { p: out, k: (k[0] + k[1] + k[2]) / 3 };
  }

  /** Each skinned mesh's bones' places at rest, in its own skin space (the outfits' parts have skeletons of their own order). */
  const restOf = (mesh) => { const sk = mesh.skeleton, bi = new THREE.Matrix4().copy(mesh.bindMatrix).invert();
    return sk.bones.map((b, i) => new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().copy(bi).multiply(new THREE.Matrix4().copy(sk.boneInverses[i]).invert()))); };
  const idxIn = (mesh, role) => mesh.skeleton.bones.indexOf(bones[role]);
  function setupMorph(mesh, U) {
    const at = restOf(mesh);
    for (const [name, c] of Object.entries(AXIS_CHILD)) {
      const i = idxIn(mesh, name), j = idxIn(mesh, c); if (i < 0 || j < 0) continue;
      U.ccA.value[i].copy(at[i]); U.ccU.value[i].copy(at[j]).sub(at[i]).normalize(); U.ccN.value[i] = at[j].distanceTo(at[i]);
    }
  }
  function materialFor(mesh) {
    const m = painted ? paintedMaterial(styleNow, n)
      : shellMaterial(originals.get(mesh), styleNow, mesh.skeleton.bones.length, mesh === bodyMesh || mesh.userData.skin, mesh === bodyMesh);
    setupMorph(mesh, m.userData.U); m.userData.mesh = mesh; mesh.material = m; materials.set(mesh, m); return m;
  }
  function buildMaterials() {
    for (const m of materials.values()) m.dispose();
    materials = new Map();
    for (const mesh of meshes) materialFor(mesh);
    for (const mesh of worn) materialFor(mesh);
  }

  // ---- 5. outfits on a shell: each worn part is bound to the shell's own bones (by name), keeping the part's own bind, so it moves,
  // animates and takes the sculpting with the body; the shell's skin under it is hidden: a skin vertex is under the cloth when a
  // short line out of the skin along its normal meets one of the parts' triangles (B26: boxes cut the neck above the collar).
  let worn = [], hide = null, dressing = Promise.resolve(), wearKey = '';
  const gender = asset.name === 'shell-male' ? 'male' : 'female';
  const COVERS = new Set(['body', 'arms', 'legs', 'feet']);     // the slots whose cloth hides the skin (not the hood, nor the pauldron)
  function setHide(h) { hide = h; const a = bodyMesh.geometry.attributes.ccHide; if (!a) return; a.array.fill(0); if (h) a.array.set(h); a.needsUpdate = true; }
  function undress() { for (const m of worn) { m.removeFromParent(); materials.get(m)?.dispose(); materials.delete(m); m.geometry.dispose(); } worn = []; setHide(null); }
  function dress(s) {
    if (painted) return dressing;
    const key = JSON.stringify(s.wear); if (key === wearKey) return dressing; wearKey = key;
    const want = Object.entries(s.wear).filter(([, v]) => v !== 'none');
    dressing = Promise.all(want.map(([slot, v]) => { const [family, look] = v.split('-');
      return Promise.all([loadOutfit(gender, family), loadTexture(`${family}-${look}.jpg`), loadTexture(`${family}-normal.jpg`, false), loadTexture(`regular-${gender}-skin.jpg`)])
        .then(([g, map, normalMap, skinMap]) => ({ slot, g, map, normalMap, skinMap })); }))
      .then((parts) => {
        if (wearKey !== key) return;                // changed again meanwhile
        undress(); const cloth = [];
        for (const { slot, g, map, normalMap, skinMap } of parts) {
          g.scene.traverse((o) => {
            if (!o.isSkinnedMesh || SLOT_OF(o.name) !== slot && SLOT_OF(o.parent?.name || '') !== slot) return;
            const skinPart = /Regular/.test(o.material.name);
            const mat = new THREE.MeshStandardMaterial({ map: skinPart ? skinMap : map, normalMap: skinPart ? null : normalMap, roughness: 0.8, metalness: 0, side: THREE.DoubleSide });
            mat.name = o.material.name;
            const sk = new THREE.Skeleton(o.skeleton.bones.map((b) => byName[b.name]), o.skeleton.boneInverses.map((m) => m.clone()));
            if (sk.bones.some((b) => !b)) return;
            const m = new THREE.SkinnedMesh(o.geometry.clone(), mat); m.name = o.name; m.frustumCulled = false; m.userData.skin = skinPart; m.userData.slot = slot;
            bodyMesh.parent.add(m); m.bind(sk, bodyMesh.bindMatrix);
            originals.set(m, mat); worn.push(m); materialFor(m);
            if (COVERS.has(slot) && !skinPart) cloth.push(m.geometry);
          });
        }
        setHide(cloth.length ? underCloth(bodyMesh.geometry, cloth) : null);
        paint(cur);
      });
    return dressing;
  }

  /** A thing made at its rest-pose place in the skin's space (metres), fixed to a bone so that it moves with it.
   *  Places are given for the mannequin; on a shell they are carried to its own head, chest, hips, hands, feet or eyes. */
  const tmpM = new THREE.Matrix4();
  function fix(geo, colour, boneName, x, y, z, o = {}) {
    const mesh = new THREE.Mesh(geo, o.mat || thingMat(styleNow, colour, o));
    const i = idx(boneName); if (i < 0) return mesh;
    const { p, k } = carry(boneName, new THREE.Vector3(x, y, z), o.group);
    const sc = new THREE.Vector3(...(o.scale || [1, 1, 1])).multiplyScalar(k);
    const place = new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.rot || [0, 0, 0]))), sc);
    tmpM.copy(skel.boneInverses[i]).multiply(bodyMesh.bindMatrix).multiply(place);
    tmpM.decompose(mesh.position, mesh.quaternion, mesh.scale);
    bones[boneName].add(mesh); thingsList.push(mesh); return mesh;
  }
  // ---- the cape as fabric (the owner, 29 November 2026, 23:39: "do the cape as fabric")
  let cape = null, capeAnchors = [];
  /** A point fixed to a bone, at a rest-pose place given for the mannequin (carried to a shell's own body, as fix() does). */
  function anchor(boneName, x, y, z) {
    const o = new THREE.Object3D(), i = idx(boneName); if (i < 0) return null;
    const { p } = carry(boneName, new THREE.Vector3(x, y, z));
    new THREE.Matrix4().copy(skel.boneInverses[i]).multiply(bodyMesh.bindMatrix).multiply(new THREE.Matrix4().setPosition(p)).decompose(o.position, o.quaternion, o.scale);
    bones[boneName].add(o); capeAnchors.push(o); return o;
  }
  function makeCape(s, colour) {
    // five points across the upper back, from shoulder to shoulder, a little behind the neck
    const A = [[-0.175, 1.435, -0.035], [-0.1, 1.45, -0.095], [0, 1.445, -0.118], [0.1, 1.45, -0.095], [0.175, 1.435, -0.035]].map(([x, y, z]) => anchor('Spine2', x, y, z));
    if (A.some((a) => !a)) return;
    const k = asset.height / BASE_HEIGHT, a = new THREE.Vector3(), b = new THREE.Vector3(), up = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
    const W = () => root.getWorldScale(sc).x * k, pt = (role, out) => (bones[role] ? bones[role].getWorldPosition(out) : null);
    const CAPS = [['Hips', 'Spine2', 0.135, 'build'], ['Spine2', 'Neck', 0.115, 'build'], ['LeftUpLeg', 'LeftLeg', 0.085, 'legGirth'], ['RightUpLeg', 'RightLeg', 0.085, 'legGirth'],
      ['LeftLeg', 'LeftFoot', 0.06, 'legGirth'], ['RightLeg', 'RightFoot', 0.06, 'legGirth'], ['LeftArm', 'LeftForeArm', 0.05, 'armGirth'], ['RightArm', 'RightForeArm', 0.05, 'armGirth'],
      ['LeftForeArm', 'LeftHand', 0.045, 'armGirth'], ['RightForeArm', 'RightHand', 0.045, 'armGirth']];
    const caps = CAPS.filter(([x, y]) => bones[x] && bones[y]).map(() => ({ a: new THREE.Vector3(), b: new THREE.Vector3(), r: 0 }));
    const head = { a: new THREE.Vector3(), b: new THREE.Vector3(), r: 0 }, back = new THREE.Vector3();
    const cols = 11, mat = thingMat(styleNow, colour, { std: { side: THREE.DoubleSide }, rough: 0.75 });
    const pinsAt = [0, 0.25, 0.5, 0.75, 1];
    cape = makeCloth({
      cols, rows: 16, length: 1.02 * W(), widthTop: 0.36 * W(), widthBottom: 0.74 * W(), material: mat, thickness: 0.016 * W(),
      pins(out) {   // the top row, spread along the five points
        const P = A.map((o) => o.getWorldPosition(new THREE.Vector3()));
        for (let c = 0; c < cols; c++) { const t = c / (cols - 1), j = Math.min(3, Math.floor(t * 4)), f = (t - pinsAt[j]) / 0.25; out[c].copy(P[j]).lerp(P[j + 1], f); }
      },
      capsules() {
        const w = W(), b2 = cur.body; let i = 0;
        for (const [x, y, r0, girth] of CAPS) { if (!bones[x] || !bones[y]) continue; const c = caps[i++]; pt(x, c.a); pt(y, c.b); c.r = r0 * w * (b2[girth] || 1); }
        pt('Head', head.a); bones.Head.getWorldQuaternion(q); up.set(0, 1, 0).applyQuaternion(q); head.b.copy(head.a).addScaledVector(up, 0.14 * w * b2.head); head.a.addScaledVector(up, 0.05 * w * b2.head); head.r = 0.1 * w * b2.head;
        return [...caps, head];
      },
      ground() { return root.getWorldPosition(a).y; },
      back() { root.getWorldQuaternion(q); return back.set(0, 0, -1).applyQuaternion(q); },
      air: 0.35,
    });
    // the cloth's points are in world space: its mesh is carried by the root, undone each frame (kept in step in update())
    cape.mesh.matrixAutoUpdate = false; root.add(cape.mesh);
    b.set(0, 0, 0);
  }
  function stepCape(dt) {
    if (!cape) return;
    root.updateMatrixWorld(true);
    cape.step(dt);
    cape.mesh.matrix.copy(root.matrixWorld).invert(); cape.mesh.matrixWorldNeedsUpdate = true;
  }
  const S = (r, w = 18, h = 14) => new THREE.SphereGeometry(r, w, h);
  const Cyl = (r1, r2, h, seg = 24, open = false) => new THREE.CylinderGeometry(r1, r2, h, seg, 1, open);
  const Dome = (r) => new THREE.SphereGeometry(r, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2);

  function clearThings() {
    for (const m of thingsList) { m.parent?.remove(m); m.geometry.dispose(); m.material.dispose?.(); }
    thingsList = [];
    if (cape) { cape.mesh.material.dispose(); cape.dispose(); cape = null; } for (const a of capeAnchors) a.removeFromParent(); capeAnchors = [];
  }
  /** 4. the things fixed to bones (rebuilt when the description changes in what is fixed, not in colours alone). */
  function buildThings(s) {
    clearThings(); const C = s.colours, e = s.face.eyeSize;
    // eyes, with irises and a glint (the mannequin only; a shell's face is its own)
    if (painted) for (const sx of [-1, 1]) {
      fix(S(0.02 * e, 20, 16), 0xffffff, 'Head', 0.035 * sx, 1.696, 0.106, { scale: [1, 1.2, 0.7], rough: 0.25 });
      fix(S(0.011 * e, 14, 12), C.eyes, 'Head', 0.035 * sx, 1.694, 0.117 + 0.003 * (e - 1), { rough: 0.2 });
      fix(S(0.0058 * e, 10, 8), 0x0a0a0a, 'Head', 0.035 * sx, 1.694, 0.124 + 0.004 * (e - 1), { rough: 0.1 });
      fix(S(0.0025, 6, 5), 0xffffff, 'Head', 0.032 * sx, 1.698, 0.13 + 0.004 * (e - 1));
    }
    if (painted && s.face.nose === 'button') fix(S(0.013), C.skin, 'Head', 0, 1.66, 0.118, { rough: 0.6 });
    if (s.face.nose === 'clown') fix(S(0.03, 24, 18), 0xff0a2a, 'Head', 0, 1.655, 0.13, { rough: 0.2, group: 'eyes' });
    // hair shapes (the cap itself is painted)
    const H = C.hair, hairMat = thingMat(styleNow, H, { rough: 0.85 });
    const hairBit = (geo, x, y, z, o = {}) => fix(geo, H, 'Head', x, y, z, { ...o, mat: hairMat });
    if (s.hair === 'curls') for (let i = 0; i < 26; i++) {
      const a = Math.PI * (0.18 + 0.46 * (i % 13) / 12) * (i < 13 ? 1 : -1), r = 0.1 + 0.012 * (i % 3);
      hairBit(S(0.03 + 0.008 * (i % 2), 12, 10), Math.sin(a) * r, 1.665 + 0.035 * ((i * 7) % 3) / 2, -Math.cos(a) * r * 0.95 + 0.02);
    }
    if (s.hair === 'afro') hairBit(S(0.15, 28, 20), 0, 1.76, -0.02, { scale: [1, 0.85, 0.95] });
    if (s.hair === 'bun') { hairBit(S(0.1, 24, 18), 0, 1.72, -0.012, { scale: [1, 0.75, 1.02] }); hairBit(S(0.05), 0, 1.80, -0.06); }
    if (s.hair === 'short') hairBit(S(0.1, 24, 18), 0, 1.715, -0.015, { scale: [1.01, 0.72, 1.04] });
    if (s.hair === 'ponytail') { hairBit(S(0.1, 24, 18), 0, 1.715, -0.015, { scale: [1.01, 0.72, 1.04] }); hairBit(Cyl(0.03, 0.012, 0.24, 12), 0, 1.6, -0.12, { rot: [0.35, 0, 0] }); }
    if (s.hair === 'long') { hairBit(S(0.1, 24, 18), 0, 1.715, -0.015, { scale: [1.02, 0.74, 1.05] }); hairBit(Cyl(0.11, 0.13, 0.3, 24), 0, 1.56, -0.05, { scale: [1, 1, 0.6] }); }
    if (s.hair === 'spikes') for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; hairBit(new THREE.ConeGeometry(0.025, 0.09, 8), Math.sin(a) * 0.06, 1.77, Math.cos(a) * 0.06 - 0.01, { rot: [Math.cos(a) * 0.6, 0, -Math.sin(a) * 0.6] }); }
    if (s.hair === 'mohawk') for (let i = 0; i < 8; i++) hairBit(new THREE.ConeGeometry(0.02, 0.1 - Math.abs(i - 3.5) * 0.006, 8), 0, 1.775 - Math.abs(i - 3.5) * 0.012, 0.07 - i * 0.025, { rot: [-0.3 + i * 0.09, 0, 0] });
    // hats
    const hc = C.hat;
    if (s.hat === 'cap') { fix(Dome(0.104), hc, 'Head', 0, 1.715, -0.012); fix(Cyl(0.07, 0.07, 0.008, 20), hc, 'Head', 0, 1.722, 0.08, { scale: [1, 1, 0.9] }); }
    if (s.hat === 'top') { fix(Cyl(0.13, 0.13, 0.012, 28), hc, 'Head', 0, 1.775, -0.01); fix(Cyl(0.088, 0.095, 0.17, 28), hc, 'Head', 0, 1.865, -0.01); fix(Cyl(0.097, 0.097, 0.024, 28), 0xff0a2a, 'Head', 0, 1.795, -0.01); }
    if (s.hat === 'bowler') { fix(Cyl(0.13, 0.13, 0.01, 28), hc, 'Head', 0, 1.77, -0.01); fix(Dome(0.1), hc, 'Head', 0, 1.772, -0.01, { scale: [1, 0.95, 1] }); }
    if (s.hat === 'beanie') { fix(Dome(0.108), hc, 'Head', 0, 1.71, -0.012, { scale: [1, 1.05, 1.04] }); fix(S(0.035), 0xffffff, 'Head', 0, 1.83, -0.012); }
    if (s.hat === 'hardhat') { fix(Dome(0.112), hc, 'Head', 0, 1.725, -0.01, { rough: 0.3 }); fix(Cyl(0.135, 0.135, 0.01, 28), hc, 'Head', 0, 1.727, -0.005, { rough: 0.3 }); }
    if (s.hat === 'chef') { fix(Cyl(0.1, 0.1, 0.06, 28), hc, 'Head', 0, 1.775, -0.01); fix(S(0.12, 24, 16), hc, 'Head', 0, 1.88, -0.01, { scale: [1, 0.85, 1], rough: 0.9 }); }
    if (s.hat === 'crown') { fix(Cyl(0.098, 0.098, 0.05, 28, true), hc, 'Head', 0, 1.79, -0.01, { metal: 0.8, rough: 0.25, std: { side: THREE.DoubleSide } }); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; fix(new THREE.ConeGeometry(0.018, 0.05, 6), hc, 'Head', Math.sin(a) * 0.095, 1.835, Math.cos(a) * 0.095 - 0.01, { metal: 0.8, rough: 0.25 }); fix(S(0.009), 0xff0a2a, 'Head', Math.sin(a) * 0.098, 1.79, Math.cos(a) * 0.098 - 0.01); } }
    if (s.hat === 'helmet') { fix(Dome(0.118), hc, 'Head', 0, 1.722, -0.02, { rough: 0.25 }); fix(Cyl(0.16, 0.13, 0.012, 28), hc, 'Head', 0, 1.722, -0.05, { scale: [1, 1, 1.25], rough: 0.25 }); fix(new THREE.BoxGeometry(0.05, 0.06, 0.01), 0xffc400, 'Head', 0, 1.79, 0.105, { metal: 0.6 }); }
    // glasses
    const gc = C.glasses;
    if (s.glasses !== 'none') {
      const lens = s.glasses === 'shades' ? 0x111111 : s.glasses === 'goggles' ? 0x7fd0ff : 0xdff3ff;
      for (const sx of [-1, 1]) {
        if (s.glasses === 'square') fix(new THREE.BoxGeometry(0.04, 0.03, 0.004), lens, 'Head', 0.034 * sx, 1.692, 0.118, { std: { transparent: true, opacity: 0.35 }, group: 'eyes' });
        else fix(new THREE.CylinderGeometry(0.02, 0.02, 0.004, 20), lens, 'Head', 0.034 * sx, 1.692, 0.118, { rot: [Math.PI / 2, 0, 0], std: s.glasses === 'shades' ? {} : { transparent: true, opacity: 0.35 }, group: 'eyes' });
        fix(new THREE.TorusGeometry(s.glasses === 'goggles' ? 0.024 : 0.021, s.glasses === 'goggles' ? 0.006 : 0.0025, 8, 24), gc, 'Head', 0.034 * sx, 1.692, 0.119, { ...(s.glasses === 'square' ? { scale: [1.05, 0.8, 1] } : {}), group: 'eyes' });
        fix(Cyl(0.002, 0.002, 0.1, 6), gc, 'Head', 0.056 * sx, 1.695, 0.07, { rot: [Math.PI / 2, 0, 0], group: 'eyes' });
      }
      fix(Cyl(0.0025, 0.0025, 0.026, 6), gc, 'Head', 0, 1.695, 0.12, { rot: [0, 0, Math.PI / 2], group: 'eyes' });
      if (s.glasses === 'goggles') fix(new THREE.TorusGeometry(0.105, 0.007, 8, 32), gc, 'Head', 0, 1.692, -0.01, { rot: [Math.PI / 2, 0, 0] });
    }
    // neckwear
    const nc = C.neckwear;
    if (s.neckwear === 'tie') { fix(new THREE.ConeGeometry(0.02, 0.034, 4), nc, 'Spine2', 0, 1.445, 0.12, { rot: [Math.PI, Math.PI / 4, 0] }); fix(new THREE.BoxGeometry(0.04, 0.26, 0.008), nc, 'Spine2', 0, 1.31, 0.158, { rot: [-0.2, 0, 0] }); }
    if (s.neckwear === 'bowtie') for (const sx of [-1, 1]) fix(new THREE.ConeGeometry(0.022, 0.045, 4), nc, 'Spine2', 0.022 * sx, 1.445, 0.1, { rot: [0, 0, sx * Math.PI / 2] });
    if (s.neckwear === 'scarf') { fix(new THREE.TorusGeometry(0.072, 0.03, 10, 24), nc, 'Neck', 0, 1.475, -0.015, { rot: [Math.PI / 2, 0, 0], scale: [1, 0.85, 1], rough: 0.9 }); fix(new THREE.BoxGeometry(0.05, 0.2, 0.02), nc, 'Spine2', 0.04, 1.36, 0.1, { rot: [-0.15, 0, 0.1], rough: 0.9 }); }
    if (s.neckwear === 'ruff') for (let row = 0; row < 2; row++) for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2 + row * 0.16, r = 0.125 - row * 0.03;
      fix(S(0.034 - row * 0.008, 10, 8), (i + row) % 2 ? 0xffffff : nc, row ? 'Neck' : 'Spine2', Math.sin(a) * r, 1.49 + row * 0.03, Math.cos(a) * r * 0.85 - 0.015, { scale: [1, 0.55, 1] });
    }
    // on the back
    const bc = C.back;
    if (s.back === 'backpack') { fix(new THREE.BoxGeometry(0.28, 0.36, 0.14), bc, 'Spine2', 0, 1.25, -0.17, { rough: 0.8 }); fix(new THREE.BoxGeometry(0.2, 0.12, 0.05), bc, 'Spine1', 0, 1.13, -0.25, { rough: 0.8 }); }
    if (s.back === 'tank') for (const sx of [-1, 1]) fix(Cyl(0.065, 0.065, 0.46, 20), bc, 'Spine2', 0.07 * sx, 1.2, -0.17, { metal: 0.6, rough: 0.3 });
    // the cape: fabric (kit/cloth.js), pinned across the shoulders; the stiff shape is kept, hidden, for the exported figure only
    if (s.back === 'cape') { fix(new THREE.CylinderGeometry(0.18, 0.4, 1.12, 24, 1, true, Math.PI * 0.6, Math.PI * 0.8), bc, 'Spine2', 0, 0.9, -0.03, { std: { side: THREE.DoubleSide }, rough: 0.7 }).visible = false; makeCape(s, bc); }
    // skirt
    if (s.bottom.style === 'skirt') fix(new THREE.CylinderGeometry(0.16, 0.33, 0.48, 32, 1, true), C.bottom, 'Hips', 0, 0.8, 0.0, { std: { side: THREE.DoubleSide }, rough: 0.7 });
    // shoes: clown shoes are long bulbs; the others are painted on the feet
    if (s.shoes === 'clown') for (const [sx, side] of [[1, 'Left'], [-1, 'Right']]) fix(S(0.1, 22, 16), C.shoes, side + 'Foot', 0.082 * sx, 0.055, 0.12, { scale: [0.75, 0.5, 2.1], rough: 0.2 });
    // gloves get cuffs on a clown
    if (s.gloves && s.neckwear === 'ruff') for (const [sx, side] of [[1, 'Left'], [-1, 'Right']]) fix(new THREE.TorusGeometry(0.05, 0.02, 8, 18), 0xffffff, side + 'Hand', 0.705 * sx, 1.438, -0.05, { rot: [0, Math.PI / 2, 0] });
  }

  /** 3. the uniforms of the painted material, from the description. */
  function paint(s) {
    for (const m of materials.values()) paintOne(m.userData.U, s, m.userData.mesh);
  }
  function paintOne(U, s, mesh) {
    const C = s.colours;
    if (!painted) {    // a shell, or an outfit's part: the skin tone, and the thickness and lengths
      U.cTone.value.set(C.skin).multiply(new THREE.Color(1 / SHELL_SKIN.r, 1 / SHELL_SKIN.g, 1 / SHELL_SKIN.b));
      const ix = (r) => idxIn(mesh, r);
      for (const [name, f] of Object.entries(GIRTH)) { const i = ix(name); if (i >= 0) U.ccF.value[i] = f(s.body); }
      for (const [name, f] of Object.entries(SEGMENT)) { const i = ix(name); if (i >= 0) U.ccL.value[i] = f(s.body); }
      for (const [name, f] of Object.entries(WIDTH)) { const i = ix(name); if (i >= 0) U.ccX.value[i] = f(s.body); }
      return;
    }
    U.cSkin.value.set(C.skin); U.cEyes.value.set(C.eyes); U.cBrows.value.set(C.brows); U.cLips.value.set(C.lips); U.cHair.value.set(C.hair);
    U.cTop.value.set(C.top); U.cTop2.value.set(C.top2); U.cBottom.value.set(C.bottom); U.cBottom2.value.set(C.bottom2);
    U.cShoes.value.set(C.shoes); U.cGloves.value.set(C.gloves); U.cBelt.value.set(C.belt);
    U.uTopPat.value = PATTERN[s.top.pattern]; U.uBotPat.value = PATTERN[s.bottom.pattern];
    U.uSleeves.value = opt('sleeves', s.top.sleeves); U.uTopLen.value = opt('topLength', s.top.length); U.uBottom.value = opt('bottom', s.bottom.style);
    U.uShoes.value = s.shoes === 'bare' ? 4 : s.shoes === 'clown' ? 3 : opt('shoes', s.shoes); U.uGloves.value = s.gloves ? 1 : 0; U.uBelt.value = s.top.belt ? 1 : 0;
    U.uHair.value = (s.hair === 'bald' || s.hair === 'curls') ? 0 : 1; U.uMouth.value = opt('mouth', s.face.mouth); U.uMakeup.value = opt('makeup', s.face.makeup);
    for (const [name, f] of Object.entries(GIRTH)) { const i = idx(name); if (i >= 0) U.ccF.value[i] = f(s.body); }
    // each segment is stretched as its child bone is moved (LENGTHS below), so that no joint opens; widths likewise sideways
    for (const [name, f] of Object.entries(SEGMENT)) { const i = idx(name); if (i >= 0) U.ccL.value[i] = f(s.body); }
    for (const [name, f] of Object.entries(WIDTH)) { const i = idx(name); if (i >= 0) U.ccX.value[i] = f(s.body); }
  }

  // 1. lengths and widths, applied after the clip has set the bones: [bone, along what, factor of the body]. "all" scales the whole
  // offset from the parent; "up" and "side" only its part along the body's up or sideways, found in the parent's own axes at rest
  // (the mannequin's bones are not turned at rest, the shells' are: so the axes are worked out, not assumed).
  const LENGTHS = [
    ['LeftLeg', 'all', (b) => b.legs], ['RightLeg', 'all', (b) => b.legs], ['LeftFoot', 'all', (b) => b.legs], ['RightFoot', 'all', (b) => b.legs],
    ['LeftForeArm', 'all', (b) => b.arms], ['RightForeArm', 'all', (b) => b.arms], ['LeftHand', 'all', (b) => b.arms], ['RightHand', 'all', (b) => b.arms],
    ['Spine1', 'up', (b) => b.torso], ['Spine2', 'up', (b) => b.torso], ['Neck', 'up', (b) => b.torso],
    ['Head', 'up', (b) => b.neck],
    ['LeftShoulder', 'side', (b) => b.shoulders], ['RightShoulder', 'side', (b) => b.shoulders],
    ['LeftShoulder', 'up', (b) => b.torso], ['RightShoulder', 'up', (b) => b.torso],   // the shoulders ride up with the stretched chest
    ['LeftUpLeg', 'side', (b) => b.hips], ['RightUpLeg', 'side', (b) => b.hips],
  ];
  model.updateMatrixWorld(true);
  const WORLD = { up: new THREE.Vector3(0, 1, 0), side: new THREE.Vector3(1, 0, 0) }, qp = new THREE.Quaternion(), sp = new THREE.Vector3();
  const along = (bone, axis) => { bone.parent.matrixWorld.decompose(new THREE.Vector3(), qp, sp); return WORLD[axis].clone().applyQuaternion(qp.clone().invert()).normalize(); };
  const lengths = LENGTHS.filter(([r]) => bones[r]).map(([r, axis, f]) => [bones[r], axis === 'all' ? null : along(bones[r], axis), f]);
  // the hips are raised by as much as the legs are lengthened, so the feet stay on the ground; in the hips' parent's own units
  const wp = (r) => bones[r].getWorldPosition(new THREE.Vector3());
  const legLen = wp('LeftUpLeg').distanceTo(wp('LeftLeg')) + wp('LeftLeg').distanceTo(wp('LeftFoot'));
  bones.Hips.parent.matrixWorld.decompose(new THREE.Vector3(), qp, sp);
  const hipsUp = WORLD.up.clone().applyQuaternion(qp.clone().invert()).divideScalar(sp.y || 1);
  const e = new THREE.Euler(), qo = new THREE.Quaternion(), D = Math.PI / 180;
  function shape() {
    const b = cur.body;
    for (const [bone, u, f] of lengths) { const k = f(b); if (!u) bone.position.multiplyScalar(k); else bone.position.addScaledVector(u, bone.position.dot(u) * (k - 1)); }
    bones.Hips.position.addScaledVector(hipsUp, (b.legs - 1) * legLen);
    bones.Head.scale.multiplyScalar(b.head);
    for (const [name, r] of Object.entries(cur.pose)) { const bone = bones[name]; if (!bone) continue; e.set(r[0] * D, r[1] * D, r[2] * D); bone.quaternion.multiply(qo.setFromEuler(e)); }
    root.scale.setScalar(b.height);
  }
  function toRest() { skel.bones.forEach((bone, i) => { bone.position.copy(rest[i].p); bone.quaternion.copy(rest[i].q); bone.scale.copy(rest[i].s); }); }
  // The mixer writes a bone's value only when the clip's value has changed since its last write; so the bones are put back to
  // what the clip last gave before each run of the mixer, and the proportions and the pose are applied afresh on top every frame.
  // (Without this, the head's scale was multiplied again on each frame the clip left it unchanged: the head throbbed.)
  const base = skel.bones.map((b, i) => ({ p: rest[i].p.clone(), q: rest[i].q.clone(), s: rest[i].s.clone() }));
  function runMixer(dt) {
    skel.bones.forEach((bone, i) => { bone.position.copy(base[i].p); bone.quaternion.copy(base[i].q); bone.scale.copy(base[i].s); });
    mixer.update(dt);
    skel.bones.forEach((bone, i) => { base[i].p.copy(bone.position); base[i].q.copy(bone.quaternion); base[i].s.copy(bone.scale); });
  }

  const api = {
    root, bones, mixer, actions: acts,
    get spec() { return cur; },
    /** Applies a description: paint at once; things fixed to bones rebuilt only if what is fixed has changed. */
    apply(next) {
      const s = normalise(next), was = cur; cur = s;
      paint(s);
      const key = (x) => JSON.stringify([x.hair, x.hat, x.glasses, x.neckwear, x.back, x.shoes, x.gloves, x.bottom.style, x.face.nose, x.face.eyeSize, x.colours]);
      if (!thingsList.length || key(was) !== key(s)) buildThings(s);
      if (was.motion !== s.motion || !current) api.setMotion(s.motion);
      dress(s);
    },
    /** 'standard' (shaded) or 'toon' (flat bands of light, for the 2D look). */
    setStyle(st) { if (st === styleNow) return; styleNow = st; buildMaterials(); paint(cur); buildThings(cur); },
    get style() { return styleNow; },
    /** Plays a clip by name ('tpose' stops all clips), fading from the last one. */
    setMotion(name, fade = 0.3) {
      if (name !== 'tpose' && !acts[name]) name = acts.idle ? 'idle' : 'tpose';     // a motion this base has not: idle
      if (name === 'tpose') { mixer.stopAllAction(); current = null; toRest(); base.forEach((b, i) => { b.p.copy(rest[i].p); b.q.copy(rest[i].q); b.s.copy(rest[i].s); }); return; }
      const next = acts[name]; if (current === next) return;
      next.enabled = true; next.setEffectiveWeight(1); next.paused = false; next.reset().play();
      if (current) next.crossFadeFrom(current, fade, true);
      current = next;
    },
    /** Freezes or runs the clip (for posing on a frame of it). */
    setPaused(p) { if (current) current.paused = p; },
    get paused() { return !!current?.paused; },
    /** Moves the clip to a time (seconds; for the sprite sheet). */
    seek(t) { if (!current) return; current.time = t % current.getClip().duration; runMixer(0); },
    clipLength() { return current ? current.getClip().duration : 0; },
    update(dt) { if (current) runMixer(current.paused ? 0 : dt); else toRest(); shape(); stepCape(dt); },
    /** The figure's height now, in metres (root scale included). */
    base: asset.name, exportable: !!conf.exportable, baseHeight: asset.height,
    /** A promise kept when the outfit asked for last is worn (its parts load once, on first use). */
    get dressed() { return dressing; },
    height() { return asset.height * cur.body.height * (1 + (cur.body.legs - 1) * 0.49 + (cur.body.torso - 1) * 0.199 + (cur.body.neck - 1) * 0.053 + (cur.body.head - 1) * 0.116); },
    /**
     * The character as a .glb file (an ArrayBuffer), for any engine: the shells only (CC0; the mannequin may not be given out).
     * Baked into its rest pose (the T-pose): the thickness and lengths are made part of the skin and the skeleton (each point
     * moved as in the shader, then carried by the lengthened skeleton, which becomes the new rest), the head's size into its bone,
     * the skin tone into the material, the accessories as meshes on their bones, the height into the root; with the base's motions
     * (CC0), their pelvis movement raised as the legs are lengthened. The pose turns are not baked.
     */
    async exportGLB() {
      if (!conf.exportable) throw new Error('This base may not be exported (only the shells, which are CC0).');
      const { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js');
      await dressing;                                  // the outfit asked for, worn
      const copy = SkeletonUtils.clone(gltf.scene), holder = new THREE.Group(); holder.name = cur.name || 'CCN character'; holder.add(copy);
      const meshes2 = []; copy.traverse((o) => { if (o.isSkinnedMesh) meshes2.push(o); });
      meshes2.sort((a2, b2) => b2.geometry.attributes.position.count - a2.geometry.attributes.position.count);
      const skel2 = meshes2[0].skeleton, by2 = new Map(skel2.bones.map((b2) => [b2.name, b2]));
      // the pairs to bake: each of the shell's skins, and each worn part of an outfit, bound to the copy's bones
      const pairs = meshes2.map((m2, mi) => [meshes[mi], m2]);
      for (const live of worn) {
        const sk = new THREE.Skeleton(live.skeleton.bones.map((bn) => by2.get(bn.name)), live.skeleton.boneInverses.map((mx) => mx.clone()));
        const m2 = new THREE.SkinnedMesh(live.geometry, live.material); m2.name = live.name;
        meshes2[0].parent.add(m2); m2.bind(sk, live.bindMatrix); pairs.push([live, m2]);
      }
      // the shell's skin under the outfit is left out of the file (the triangles mostly under the cloth, as the shader draws them)
      if (hide) {
        const g0 = meshes2[0].geometry = meshes2[0].geometry.clone(), idx0 = g0.index; g0.deleteAttribute('ccHide');
        const keep = []; for (let t = 0; t < idx0.count; t += 3) { const a = idx0.getX(t), b2 = idx0.getX(t + 1), c = idx0.getX(t + 2); if (hide[a] + hide[b2] + hide[c] < 2) keep.push(a, b2, c); }
        g0.setIndex(keep);
      }
      // the rest skeleton with the lengths and the head's size
      const b = cur.body;
      for (const [bone, u, f] of lengths) { const t = by2.get(bone.name), k = f(b); if (!u) t.position.multiplyScalar(k); else t.position.addScaledVector(u, t.position.dot(u) * (k - 1)); }
      by2.get(bones.Hips.name).position.addScaledVector(hipsUp, (b.legs - 1) * legLen);
      by2.get(bones.Head.name).scale.multiplyScalar(b.head);
      copy.updateMatrixWorld(true);
      // each skin: moved as the shader moves it, then carried by the new rest skeleton
      const v = new THREE.Vector3(), w = new THREE.Vector3(), nrm = new THREE.Vector3(), r = new THREE.Vector3(), d = new THREE.Vector3();
      for (const [live, m2] of pairs) {
        const U = materials.get(live).userData.U;
        const g = m2.geometry = (m2 === meshes2[0] && hide) ? m2.geometry : m2.geometry.clone(), P = g.attributes.position, N = g.attributes.normal, I = g.attributes.skinIndex, W = g.attributes.skinWeight;
        for (let i = 0; i < P.count; i++) {
          v.fromBufferAttribute(P, i); d.set(0, 0, 0);
          for (let k2 = 0; k2 < 4; k2++) {
            const j = I.getComponent(i, k2), wt = W.getComponent(i, k2); if (!wt) continue;
            const A = U.ccA.value[j], u = U.ccU.value[j]; w.copy(v).sub(A); const dd = w.dot(u); r.copy(w).addScaledVector(u, -dd);
            d.addScaledVector(r, wt * (U.ccF.value[j] - 1)).addScaledVector(u, wt * Math.min(Math.max(dd, 0), U.ccN.value[j]) * (U.ccL.value[j] - 1));
            d.x += wt * w.x * (U.ccX.value[j] - 1);
          }
          v.add(d);
          if (N) { nrm.fromBufferAttribute(N, i).multiplyScalar(0.001).add(v); m2.applyBoneTransform(i, nrm); }
          m2.applyBoneTransform(i, v); P.setXYZ(i, v.x, v.y, v.z);
          if (N) { nrm.sub(v).normalize(); N.setXYZ(i, nrm.x, nrm.y, nrm.z); }
        }
        P.needsUpdate = true; if (N) N.needsUpdate = true; g.computeBoundingBox(); g.computeBoundingSphere();
        const mat = originals.get(live).clone(); if ((live === bodyMesh || live.userData.skin) && mat.map) mat.map = toneTexture(mat.map, U.cTone.value); m2.material = mat;
      }
      skel2.calculateInverses(); for (const m2 of meshes2) m2.bind(skel2, m2.matrixWorld);
      for (const [live, m2] of pairs) if (!meshes.includes(live)) { m2.skeleton.calculateInverses(); m2.bind(m2.skeleton, m2.matrixWorld); }
      // the accessories, on the same bones, where they are on the character
      for (const t of thingsList) {
        const target = by2.get(t.parent.name); if (!target) continue;
        const c = new THREE.Mesh(t.geometry.clone(), t.material.clone()); c.position.copy(t.position); c.quaternion.copy(t.quaternion); c.scale.copy(t.scale);
        c.name = 'accessory'; target.add(c);
      }
      holder.scale.setScalar(b.height);
      // the motions, their pelvis raised with the legs
      const lift = hipsUp.clone().multiplyScalar((b.legs - 1) * legLen);
      const clips = Object.entries(asset.clips).map(([key, clip]) => {
        const c = clip.clone(); c.name = key;
        for (const t of c.tracks) if (t.name === bones.Hips.name + '.position') for (let i = 0; i < t.values.length; i += 3) { t.values[i] += lift.x; t.values[i + 1] += lift.y; t.values[i + 2] += lift.z; }
        return c;
      });
      return new GLTFExporter().parseAsync(holder, { binary: true, animations: clips });
    },
    dispose() { undress(); clearThings(); for (const m of materials.values()) m.dispose(); mixer.stopAllAction(); root.removeFromParent(); },
  };
  buildMaterials(); cur = normalise(spec); paint(cur); buildThings(cur); api.setMotion(cur.motion); dress(cur); api.update(0);
  return api;
}
