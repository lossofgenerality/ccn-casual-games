// CCN Casual Games Kit · the character description (no three.js here, so it is tested on its own and shared by every game).
// A character is a small JSON object: what the body's proportions are, how it is dressed, its face, hair and accessories, and an
// optional pose. Every game that shows a humanoid builds it from this description with kit/character.js; the Humanoid Laboratory
// (labs/character/) is where descriptions are made. The base figure (the rigged mesh) is never part of the description.
// normalise() is the one gate: whatever comes in (an old file, a hand-written one, a damaged one) leaves as a complete, valid
// description, with every number clamped to its range and every choice one of its listed values.
// © Computational Classnotes · CC BY-NC-SA 4.0

export const FORMAT = 'ccn-character';
export const FORMAT_VERSION = 1;

/** The body: factors of the base figure's own proportions (1 = as the base is). [min, max, default]. */
export const BODY = {
  height:    [0.55, 1.25, 1, 'Height'],          // the whole figure; 1 = 1.81 m
  head:      [0.75, 1.6, 1, 'Head size'],
  neck:      [0.6, 1.6, 1, 'Neck length'],
  shoulders: [0.75, 1.35, 1, 'Shoulder width'],
  torso:     [0.8, 1.3, 1, 'Torso length'],
  arms:      [0.8, 1.25, 1, 'Arm length'],
  legs:      [0.7, 1.3, 1, 'Leg length'],
  hips:      [0.75, 1.4, 1, 'Hip width'],
  build:     [0.8, 1.45, 1, 'Build (chest and waist)'],
  belly:     [0.9, 1.5, 1, 'Belly'],
  armGirth:  [0.75, 1.5, 1, 'Arm thickness'],
  legGirth:  [0.75, 1.5, 1, 'Leg thickness'],
};

/** The choices, each with its listed values (the first is the default) and the words shown for them. */
export const CHOICES = {
  pattern:  { plain: 'Plain', stripes: 'Stripes', dots: 'Dots', check: 'Check', harlequin: 'Harlequin' },
  sleeves:  { long: 'Long', short: 'Short', none: 'None' },
  topLength:{ waist: 'To the waist', coat: 'Coat, to the knee' },
  bottom:   { trousers: 'Trousers', shorts: 'Shorts', skirt: 'Skirt' },
  shoes:    { shoes: 'Shoes', boots: 'Boots', trainers: 'Trainers', clown: 'Clown shoes', bare: 'Bare feet' },
  hair:     { short: 'Short', bald: 'Bald', curls: 'Curls at the sides', afro: 'Afro', bun: 'Bun', ponytail: 'Ponytail', long: 'Long', spikes: 'Spikes', mohawk: 'Mohawk' },
  hat:      { none: 'None', cap: 'Cap', top: 'Top hat', bowler: 'Bowler', beanie: 'Beanie', hardhat: 'Hard hat', chef: "Chef's toque", crown: 'Crown', helmet: 'Fire helmet' },
  glasses:  { none: 'None', round: 'Round', square: 'Square', shades: 'Sunglasses', goggles: 'Goggles' },
  nose:     { none: 'As the face', button: 'Button', clown: 'Clown bulb' },
  mouth:    { smile: 'Smile', neutral: 'Neutral', grin: 'Grin', open: 'Open' },
  makeup:   { none: 'None', blush: 'Blush', freckles: 'Freckles', clown: 'Clown greasepaint' },
  // a VRM's own face (its file's expressions; kit/character-vrm.js), as it stands in the laboratory and in pictures
  expression: { neutral: 'Neutral', happy: 'Happy', relaxed: 'Relaxed', surprised: 'Surprised', sad: 'Sad', angry: 'Angry' },
  neckwear: { none: 'None', tie: 'Tie', bowtie: 'Bow tie', scarf: 'Scarf', ruff: 'Clown ruff' },
  back:     { none: 'None', backpack: 'Backpack', cape: 'Cape', tank: 'Air tank' },
  // the CC0 outfits for the shells (Quaternius, Modular Character Outfits - Fantasy), part by part, in their colour versions
  wear:     { none: 'None', 'peasant-1': 'Peasant', 'peasant-2': 'Peasant, second colours', 'ranger-1': 'Ranger', 'ranger-3': 'Ranger, third colours' },
  base:     { 'shell-female': 'Shell, female', 'shell-male': 'Shell, male', xbot: 'Mannequin (X Bot)', vrm: 'Your own VRM (.vrm file)' },
  // every motion of every base; each base plays those it has (MOTIONS_OF), and any other as idle
  motion:   { idle: 'Idle', walk: 'Walk', run: 'Run', sprint: 'Sprint', formal: 'Walk, formal', jump: 'Jump', dance: 'Dance', talk: 'Talk',
              wave: 'Reach out', punch: 'Punch', crouch: 'Crouch', sit: 'Sit', swim: 'Swim', agree: 'Nod', headShake: 'Shake the head',
              sad_pose: 'Sad', sneak_pose: 'Sneak', tpose: 'T-pose (no motion)' },
};

/** The motions each base has (the rest are played as idle). */
export const MOTIONS_OF = {
  'shell-female': ['idle', 'walk', 'run', 'sprint', 'formal', 'jump', 'dance', 'talk', 'wave', 'punch', 'crouch', 'sit', 'swim', 'tpose'],
  'shell-male': ['idle', 'walk', 'run', 'sprint', 'formal', 'jump', 'dance', 'talk', 'wave', 'punch', 'crouch', 'sit', 'swim', 'tpose'],
  xbot: ['idle', 'walk', 'run', 'agree', 'headShake', 'sad_pose', 'sneak_pose', 'tpose'],
  // a VRM of the player's own (kept on the device), moving with the shells' motions (kit/character-vrm.js)
  vrm: ['idle', 'walk', 'run', 'sprint', 'formal', 'jump', 'dance', 'talk', 'wave', 'punch', 'crouch', 'sit', 'swim', 'tpose'],
};
/** Bases that keep their own look: only the height, the motion and a pose by hand are set (no sculpting, outfits or accessories). */
export const OWN_LOOK = new Set(['vrm']);
/** The parts of an outfit, each worn or not: [slot, words]. */
export const WEAR_SLOTS = [['body', 'Top'], ['arms', 'Sleeves and hands'], ['legs', 'Trousers'], ['feet', 'Shoes and boots'], ['hood', 'Hood'], ['shoulder', 'Pauldron']];
/** Bases whose clothes and face are painted by the studio; on the others (the shells) only the body and the accessories are made. */
export const PAINTED = new Set(['xbot']);

/** The colours of a description, and their defaults. */
export const COLOURS = {
  skin: '#e8b48f', eyes: '#2a63ff', brows: '#3a2414', lips: '#d22b4b', hair: '#3a2414',
  top: '#ff2e7a', top2: '#ffffff', bottom: '#1f6bff', bottom2: '#17202b', shoes: '#17202b', gloves: '#ffffff',
  hat: '#17202b', glasses: '#17202b', neckwear: '#ffc400', back: '#00b8a3', belt: '#17202b',
};

/** The bones that may be turned by hand in a pose (degrees about the bone's own x, y, z), grouped for the editor. */
export const POSE_BONES = {
  Body: ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head'],
  'Left arm': ['LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand'],
  'Right arm': ['RightShoulder', 'RightArm', 'RightForeArm', 'RightHand'],
  'Left leg': ['LeftUpLeg', 'LeftLeg', 'LeftFoot'],
  'Right leg': ['RightUpLeg', 'RightLeg', 'RightFoot'],
};
const POSE_SET = new Set(Object.values(POSE_BONES).flat());

/** A complete description with every value at its default: the start "from scratch". */
export function blank() {
  const body = {}; for (const [k, v] of Object.entries(BODY)) body[k] = v[2];
  const first = (c) => Object.keys(CHOICES[c])[0];
  return {
    format: FORMAT, version: FORMAT_VERSION, name: 'New character', base: 'shell-female',
    body, colours: { ...COLOURS },
    top: { pattern: 'plain', sleeves: first('sleeves'), length: first('topLength'), belt: false },
    bottom: { style: first('bottom'), pattern: 'plain' },
    shoes: first('shoes'), gloves: false,
    face: { mouth: first('mouth'), makeup: first('makeup'), nose: first('nose'), eyeSize: 1, expression: 'neutral', blink: true },
    hair: first('hair'), hat: first('hat'), glasses: first('glasses'), neckwear: first('neckwear'), back: first('back'),
    motion: first('motion'), pose: {}, wear: Object.fromEntries(WEAR_SLOTS.map(([k]) => [k, 'none'])),
  };
}

const num = (v, [lo, hi, d]) => { const x = Number(v); return Number.isFinite(x) ? Math.min(hi, Math.max(lo, Math.round(x * 1000) / 1000)) : d; };
const pick = (v, c, d) => (typeof v === 'string' && Object.hasOwn(CHOICES[c], v) ? v : d);
const colour = (v, d) => (typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v.trim()) ? v.trim().toLowerCase() : d);
const text = (v, d, n = 60) => (typeof v === 'string' && v.trim() ? v.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n) : d);

/** Any object in, a complete and valid description out (see the head of this file). Never throws. */
export function normalise(input) {
  const s = input && typeof input === 'object' ? input : {}, d = blank(), o = blank();
  o.name = text(s.name, d.name);
  o.base = pick(s.base, 'base', d.base);
  for (const k of Object.keys(BODY)) o.body[k] = num(s.body?.[k], BODY[k]);
  for (const k of Object.keys(COLOURS)) o.colours[k] = colour(s.colours?.[k], d.colours[k]);
  o.top = { pattern: pick(s.top?.pattern, 'pattern', 'plain'), sleeves: pick(s.top?.sleeves, 'sleeves', d.top.sleeves), length: pick(s.top?.length, 'topLength', d.top.length), belt: s.top?.belt === true };
  o.bottom = { style: pick(s.bottom?.style, 'bottom', d.bottom.style), pattern: pick(s.bottom?.pattern, 'pattern', 'plain') };
  o.shoes = pick(s.shoes, 'shoes', d.shoes); o.gloves = s.gloves === true;
  o.face = { mouth: pick(s.face?.mouth, 'mouth', d.face.mouth), makeup: pick(s.face?.makeup, 'makeup', d.face.makeup), nose: pick(s.face?.nose, 'nose', d.face.nose), eyeSize: num(s.face?.eyeSize, [0.6, 1.8, 1]),
    expression: pick(s.face?.expression, 'expression', 'neutral'), blink: s.face?.blink !== false };
  for (const k of ['hair', 'hat', 'glasses', 'neckwear', 'back', 'motion']) o[k] = pick(s[k], k, d[k]);
  o.wear = Object.fromEntries(WEAR_SLOTS.map(([k]) => [k, pick(s.wear?.[k], 'wear', 'none')]));
  o.pose = {};
  if (s.pose && typeof s.pose === 'object') for (const [b, r] of Object.entries(s.pose)) {
    if (!POSE_SET.has(b) || !Array.isArray(r)) continue;
    const rot = [0, 1, 2].map((i) => num(r[i], [-180, 180, 0]));
    if (rot.some((x) => x !== 0)) o.pose[b] = rot;
  }
  return o;
}

/** Two descriptions the same? (Used for undo, and to tell whether there are unsaved changes.) */
export const same = (a, b) => JSON.stringify(normalise(a)) === JSON.stringify(normalise(b));

/** A description as the text of a .ccnchar.json file. */
export const toText = (s) => JSON.stringify(normalise(s), null, 2) + '\n';

/** A description from the text of a file: { ok, spec, error }. A file of another kind is refused, not guessed at. */
export function fromText(t) {
  let j; try { j = JSON.parse(t); } catch { return { ok: false, error: 'The file is not JSON.' }; }
  if (!j || j.format !== FORMAT) return { ok: false, error: 'The file is not a CCN character (its "format" is not "ccn-character").' };
  if (Number(j.version) > FORMAT_VERSION) return { ok: false, error: `The file is of a newer version (${j.version}) than this studio reads (${FORMAT_VERSION}).` };
  return { ok: true, spec: normalise(j) };
}

/** A random character, from a seed (so that "Surprise me" can be repeated); the same seed gives the same character. */
export function random(seed = Date.now()) {
  let a = (seed >>> 0) || 1; const r = () => { a ^= a << 13; a >>>= 0; a ^= a >>> 17; a ^= a << 5; a >>>= 0; return a / 4294967296; };
  const one = (c) => { const k = Object.keys(CHOICES[c]); return k[Math.floor(r() * k.length)]; };
  const bold = ['#ff2e7a', '#1f6bff', '#00b8a3', '#ffc400', '#ff7a00', '#7a2cff', '#00c853', '#ff0a2a', '#17202b', '#ffffff'];
  const skins = ['#f6d3b8', '#e8b48f', '#c98e66', '#a0673f', '#7a4a2a', '#4f2f1c'], hairs = ['#17120e', '#3a2414', '#7b4a1e', '#d8a24a', '#ff8a00', '#e8e2d6', '#ff2e7a', '#1f6bff'];
  const c = () => bold[Math.floor(r() * bold.length)], s = blank(), b = (k) => { const [lo, hi] = BODY[k]; return 1 + (r() - 0.5) * (hi - lo) * 0.5; };
  for (const k of Object.keys(BODY)) s.body[k] = b(k);
  Object.assign(s.colours, { skin: skins[Math.floor(r() * skins.length)], hair: hairs[Math.floor(r() * hairs.length)], top: c(), top2: c(), bottom: c(), bottom2: c(), shoes: c(), hat: c(), neckwear: c(), back: c() });
  s.top.pattern = one('pattern'); s.top.sleeves = one('sleeves'); s.bottom.style = one('bottom'); s.shoes = one('shoes');
  s.hair = one('hair'); s.hat = r() < 0.5 ? 'none' : one('hat'); s.glasses = r() < 0.6 ? 'none' : one('glasses');
  s.neckwear = r() < 0.5 ? 'none' : one('neckwear'); s.face.mouth = one('mouth'); s.name = 'Surprise ' + (seed % 10000); s.base = 'xbot';
  return normalise(s);
}
