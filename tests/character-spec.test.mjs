// CCN Casual Games · tests of the character description (node tests/character-spec.test.mjs)
// 1. blank() is complete and normalise() leaves it unchanged; normalise() is idempotent.
// 2. Out-of-range numbers are clamped, unknown choices fall back, bad colours fall back, unknown bones are dropped; it never throws.
// 3. Every sample is valid, distinct, and named; "From scratch" is blank but for colours and name.
// 4. toText()/fromText() round-trip; files of another kind, or a newer version, are refused.
// 5. random(seed) is valid and repeatable.
// © Computational Classnotes · CC BY-NC-SA 4.0
import * as S from '../kit/character-spec.js';
import { SAMPLES } from '../kit/character-samples.js';
let failures = 0, checks = 0;
const ok = (c, m) => { checks++; if (!c) { failures++; console.error('FAIL', m); } };
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// 1
const b = S.blank();
ok(b.format === S.FORMAT && b.version === S.FORMAT_VERSION, 'blank format and version');
ok(eq(S.normalise(b), b), 'normalise(blank) is blank');
for (const k of Object.keys(S.BODY)) ok(b.body[k] === S.BODY[k][2], `blank body.${k} is the default`);
for (const k of Object.keys(S.COLOURS)) ok(/^#[0-9a-f]{6}$/.test(b.colours[k]), `blank colour ${k}`);
ok(eq(S.normalise(S.normalise({ body: { legs: 9 } })), S.normalise({ body: { legs: 9 } })), 'idempotent');

// 2
const odd = S.normalise({ name: '  <b>Al</b>\u0007 ', body: { legs: 9, head: -3, arms: 'x', torso: NaN }, colours: { top: 'red', skin: '#ABCDEF', hair: '#12345' },
  top: { pattern: 'paisley', sleeves: 'short', belt: 'yes' }, hair: 'toupee', hat: 'top', motion: 'tango',
  pose: { LeftArm: [0, 0, 400], Nowhere: [1, 2, 3], Head: [0, 0, 0], Spine: 'x' }, face: { eyeSize: 99 } });
ok(odd.body.legs === S.BODY.legs[1] && odd.body.head === S.BODY.head[0], 'clamped to range');
ok(odd.body.arms === 1 && odd.body.torso === 1, 'not numbers: defaults');
ok(odd.colours.top === S.COLOURS.top && odd.colours.skin === '#abcdef' && odd.colours.hair === S.COLOURS.hair, 'colours checked and lower-cased');
ok(odd.top.pattern === 'plain' && odd.top.sleeves === 'short' && odd.top.belt === false, 'choices checked; booleans strict');
ok(odd.hair === 'short' && odd.hat === 'top' && odd.motion === 'idle', 'unknown choices fall back to the first');
ok(eq(odd.pose, { LeftArm: [0, 0, 180] }), 'pose: unknown bones and zero turns dropped, angles clamped');
ok(odd.face.eyeSize === 1.8, 'eye size clamped');
ok(odd.name === 'bAl/b', 'name stripped of angle brackets and control characters');
for (const junk of [null, undefined, 3, 'x', [], { body: null, colours: 7, top: [], pose: 5 }]) {
  let r; try { r = S.normalise(junk); } catch (e) { r = null; }
  ok(r && eq(Object.keys(r), Object.keys(b)), `normalise(${JSON.stringify(junk)}) gives a whole description`);
}
ok(!Object.hasOwn(S.normalise({ hair: 'constructor' }), 'x') && S.normalise({ hair: 'constructor' }).hair === 'short', 'no prototype names as choices');

// 3
const ids = new Set(), names = new Set();
for (const s of SAMPLES) {
  ok(eq(S.normalise(s.spec), s.spec), `sample ${s.id} is normalised`);
  ok(s.label && s.spec.name, `sample ${s.id} is named`);
  ids.add(s.id); names.add(JSON.stringify(s.spec));
}
ok(ids.size === SAMPLES.length && names.size === SAMPLES.length, 'samples distinct');
ok(SAMPLES.length >= 10, 'at least ten samples');
const scratch = SAMPLES.find((s) => s.id === 'scratch').spec; ok(SAMPLES.find((s) => s.id === 'shell-female').spec.base === 'shell-female' && SAMPLES.find((s) => s.id === 'shell-male').spec.base === 'shell-male' && scratch.base === 'xbot', 'the shells and the mannequin as bases');
ok(S.normalise({}).base === 'shell-female' && S.normalise({ base: 'robot' }).base === 'shell-female' && S.normalise({ base: 'xbot' }).base === 'xbot', 'base checked');
ok(S.normalise({}).face.expression === 'neutral' && S.normalise({}).face.blink === true && S.normalise({ face: { expression: 'happy', blink: false } }).face.expression === 'happy' && S.normalise({ face: { blink: false } }).face.blink === false && S.normalise({ face: { expression: 'evil' } }).face.expression === 'neutral', 'a VRM face: expression and blinking checked');
ok(S.normalise({ base: 'vrm' }).base === 'vrm' && S.OWN_LOOK.has('vrm') && !S.PAINTED.has('vrm') && S.MOTIONS_OF.vrm.includes('run') && S.MOTIONS_OF.vrm.includes('idle'), 'a VRM base: its own look, the shells\' motions');
for (const [b, list] of Object.entries(S.MOTIONS_OF)) ok(list.every((m) => Object.hasOwn(S.CHOICES.motion, m)) && Object.hasOwn(S.CHOICES.base, b), `motions of ${b} are known`);
ok(eq(scratch.body, b.body) && scratch.hat === 'none' && scratch.top.pattern === 'plain', 'from scratch is the plain figure');

// 4
for (const s of SAMPLES) { const r = S.fromText(S.toText(s.spec)); ok(r.ok && eq(r.spec, s.spec), `round trip ${s.id}`); }
ok(!S.fromText('not json').ok, 'not JSON refused');
ok(!S.fromText(JSON.stringify({ format: 'something-else' })).ok, 'other format refused');
ok(!S.fromText(JSON.stringify({ ...b, version: 2 })).ok, 'newer version refused');
ok(S.fromText(JSON.stringify({ format: 'ccn-character' })).ok, 'a bare file of the right kind is filled in');

// 5
const r1 = S.random(42), r2 = S.random(42), r3 = S.random(43);
ok(eq(r1, r2) && !eq(r1, r3), 'random repeatable by seed');
for (let i = 1; i < 200; i++) ok(eq(S.normalise(S.random(i)), S.random(i)), `random(${i}) valid`);
ok(S.same(r1, JSON.parse(JSON.stringify(r1))) && !S.same(r1, r3), 'same()');

console.log(failures ? `${failures} of ${checks} checks FAILED` : `all ${checks} checks true`);
process.exit(failures ? 1 : 0);
