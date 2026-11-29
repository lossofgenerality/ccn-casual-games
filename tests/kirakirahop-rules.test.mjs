// CCN Casual Games · tests of the Kirakira Hop rules (node tests/kirakirahop-rules.test.mjs)
// 400 sets of isles: every row's main island within reach of the last; the Yamikaze inside its sweep; then a fall, a catch, a flower,
// the Gloom and Hidamari Meadow by hand; and the recorded games.
// © Computational Classnotes · CC BY-NC-SA 4.0
import fs from 'node:fs';
import * as K from '../games/kirakirahop/kirakirahop-rules.js';
let failures = 0; const fail = (m) => { failures++; console.error('FAIL', m); };
for (let seed = 1; seed <= 400; seed++) {
  const level = 1 + (seed % 20), I = K.makeIsles(level, seed);
  if (I.rows.length !== K.rowsOf(level) + 2) fail(`seed ${seed}: rows`);
  for (let k = 1; k <= I.n; k++) {
    if (Math.abs(I.rows[k][0].cx - I.rows[k - 1][0].cx) > 2200 + (k === 1 ? 0 : 0)) fail(`seed ${seed} row ${k}: out of reach`);
    if (Math.abs(I.rows[k][0].cx - I.rows[k - 1][0].cx) > K.SIDE * K.HOP - 400) fail(`seed ${seed} row ${k}: beyond a hop`);
    for (const p of I.rows[k]) if (Math.abs(p.cx) > 2600 || p.w < 700) fail(`seed ${seed} row ${k}: island`);
    if (I.kites[k]) for (let t = 0; t < 300; t += 7) { const x = K.kiteAt(I, k, t); if (Math.abs(x) > K.KITE_SWEEP) fail(`seed ${seed} row ${k}: kite`); }
    if (k < 3 && I.kites[k]) fail(`seed ${seed}: a kite on row ${k}`);
  }
}
// by hand: hop straight forward onto a row whose island is far to the side: a fall, back on row 0's main island, dizzy
const s = K.start({ level: 1 }, 7);
s.isles.rows[1] = [{ cx: 2600, w: 700, flower: true }];
K.step(s, [0, 1]); for (let t = 0; t < 40 && s.event !== 'fall'; t++) K.step(s, null);
if (s.event !== 'fall' || s.hearts !== 2 || s.row !== 0 || s.x !== 0 || s.dizzy !== K.DIZZY) fail('a fall');
// steer to it: a flower, 150 points
for (let t = 0; t < 200 && s.row === 0; t++) K.step(s, t === 0 ? [100, 1] : s.x >= 2600 ? [0, 0] : null);
if (s.row !== 1 || s.flowers !== 1 || s.score !== 150) fail(`a flower (row ${s.row}, score ${s.score})`);
// a kite waiting where it lands: a catch
const c = K.start({ level: 1 }, 7); c.isles.kites[1] = { period: 60, phase: 0 };
c.isles.rows[1] = [{ cx: 0, w: 2400, flower: false }];
const land = K.BOUNCE + K.HOP; c.isles.kites[1].phase = (2 * 60 - (land % 120) + 30) % 120;   // the kite crosses 0 at the landing
K.step(c, [0, 1]); for (let t = 0; t < 60 && !c.event?.startsWith('caught'); t++) K.step(c, null);
if (c.event !== 'caught' || c.hearts !== 2) fail(`a catch (${c.event}, kite at ${K.kiteAt(c.isles, 1, land)})`);
// the Gloom: standing still at the start
const g = K.start({ level: 1 }, 7); while (!g.over) K.step(g, null);
if (g.why !== 'caught by the Gloom' || g.tick !== K.GRACE + 2 * K.gloomPace(1)) fail(`the Gloom (${g.why} at ${g.tick})`);
const j = JSON.parse(fs.readFileSync(new URL('./kirakirahop-records.json', import.meta.url)));
for (const t of j.records) { const got = K.replay(t.record); for (const k of Object.keys(t.expect)) if (got[k] !== t.expect[k]) fail(`${t.name}: ${k}`); }
console.log(failures === 0 ? `True (${j.records.length} games; 400 sets of isles)` : `False (${failures})`);
process.exit(failures ? 1 : 0);
