// CCN Casual Games · tests of the Busy Lanes rules (node tests/busylanes-rules.test.mjs)
// Places worked out from the tick, hops, trees, a car, the river and a log, the limits, and the recorded games.
// © Computational Classnotes · CC BY-NC-SA 4.0
import fs from 'node:fs';
import * as K from '../games/busylanes/busylanes-rules.js';
let failures = 0; const fail = (m) => { failures++; console.error('FAIL', m); };
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// a place on a lane wraps round every WRAP, both ways
const lane = { dir: -1, speed: 40 };
if (K.placeAt(lane, 0, 0) !== 0 || K.placeAt(lane, 0, 100) !== -4000 || K.placeAt(lane, 0, 250) !== 8000) fail('placeAt wraps');
if (K.snap(1499) !== 1000 || K.snap(1500) !== 2000 || K.snap(-1500) !== -1000 || K.snap(-1501) !== -2000) fail('snap: half-way goes up');

// rows 0 and 1 are bare grass; the rows are the same for the same seed however far they are made
let s = K.start({}, 7);
if (s.rows[0].kind !== 'grass' || s.rows[1].trees.length !== 0) fail('the first rows are bare grass');
const a = K.start({}, 12345), b = K.start({}, 12345);
for (let i = 0; i < 200; i++) K.step(b, 0);
if (!eq(a.rows.slice(0, 21), b.rows.slice(0, 21))) fail('the rows depend on the seed only');

// hops: forward, sideways, not off the board, not more than BACK behind the furthest
s = K.start({}, 7); K.step(s, 1);
if (s.y !== 1 || s.best !== 1 || s.hops !== 1) fail('a hop forward');
s = K.start({}, 7); for (let i = 0; i < 6; i++) K.step(s, 2);
if (s.x !== K.W * K.CELL || s.hops !== K.W) fail('sideways to the edge and no further');
s = K.start({}, 7); K.step(s, 3);
if (s.y !== 0 || s.hops !== 0) fail('no hop behind row 0');

// a tree stops a hop
s = K.start({}, 7); s.rows[1] = { kind: 'grass', trees: [0] }; K.step(s, 1);
if (s.y !== 0) fail('a tree in the way');

// a car: standing on a road where a car passes
s = K.start({}, 7); s.rows[1] = { kind: 'road', dir: 1, speed: 50, things: [{ off: 0, len: 1000 }] }; K.step(s, 1);
if (!s.over || s.cause !== 'car') fail('hit by a car');
s = K.start({}, 7); s.rows[1] = { kind: 'road', dir: 1, speed: 50, things: [{ off: 6000, len: 1000 }] }; K.step(s, 1);
if (s.over) fail('a road with the car far away');

// the river: in the water, on a log (carried), carried past the edge
s = K.start({}, 7); s.rows[1] = { kind: 'river', dir: 1, speed: 30, things: [{ off: 6000, len: 2000 }] }; K.step(s, 1);
if (!s.over || s.cause !== 'river') fail('fell in the river');
s = K.start({}, 7); s.rows[1] = { kind: 'river', dir: 1, speed: 30, things: [{ off: -30, len: 3000 }] }; K.step(s, 1);
if (s.over || s.x !== 30) fail('on a log, carried along');
s = K.start({}, 7); s.x = 4000; s.rows[1] = { kind: 'river', dir: 1, speed: 100, things: [{ off: 3900, len: 3000 }] }; K.step(s, 1);
for (let i = 0; i < 10 && !s.over; i++) K.step(s, 0);
if (!s.over || s.cause !== 'carried') fail('carried past the edge');

// too slow
s = K.start({}, 7); for (let i = 0; i <= K.SLOW; i++) K.step(s, 0);
if (!s.over || s.cause !== 'slow') fail('too slow');

// the recorded games
const j = JSON.parse(fs.readFileSync(new URL('./busylanes-records.json', import.meta.url)));
for (const t of j.records) { const got = K.replay(t.record); for (const k of Object.keys(t.expect)) if (got[k] !== t.expect[k]) fail(`${t.name}: ${k}`); }
console.log(failures === 0 ? `True (${j.records.length} games)` : `False (${failures})`);
process.exit(failures ? 1 : 0);
