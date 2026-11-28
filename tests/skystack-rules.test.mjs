// CCN Casual Games · tests of the Sky Stack rules (node tests/skystack-rules.test.mjs)
// A cut by hand, a perfect drop, a miss, the turn at the ends, and the recorded games.
// © Computational Classnotes · CC BY-NC-SA 4.0
import fs from 'node:fs';
import * as K from '../games/skystack/skystack-rules.js';
let failures = 0; const fail = (m) => { failures++; console.error('FAIL', m); };
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
let s = K.start({}, 7); s.axis = 0; s.pos = 200 - s.speed * s.dir; K.step(s, true);
if (!eq(s.top, [200, 1000, 0, 1000]) || !eq(s.cut, { from: 1000, to: 1200 }) || s.height !== 1) fail('a cut of 200 along x');
s = K.start({}, 7); s.axis = 1; s.pos = -10 - s.speed * s.dir; K.step(s, true);
if (!eq(s.top, [0, 1000, 0, 1000]) || !s.cut.perfect || s.perfects !== 1) fail('a perfect drop');
s = K.start({}, 7); s.axis = 0; s.pos = 1000 - s.speed * s.dir; K.step(s, true);
if (!s.over || s.height !== 0) fail('a miss');
s = K.start({}, 7); s.pos = K.REACH - 5; s.dir = 1; s.speed = 40; K.step(s);
if (s.pos !== K.REACH - 35 || s.dir !== -1) fail('the turn at the end');
const j = JSON.parse(fs.readFileSync(new URL('./skystack-records.json', import.meta.url)));
for (const t of j.records) { const got = K.replay(t.record); for (const k of Object.keys(t.expect)) if (got[k] !== t.expect[k]) fail(`${t.name}: ${k}`); }
console.log(failures === 0 ? `True (${j.records.length} games)` : `False (${failures})`);
process.exit(failures ? 1 : 0);
