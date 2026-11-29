// CCN Casual Games · tests of the Twist Cube rules (node tests/twistcube-rules.test.mjs)
// The cube's known behaviour, then the recorded games.
// © Computational Classnotes · CC BY-NC-SA 4.0
import fs from 'node:fs';
import * as T from '../games/twistcube/twistcube-rules.js';
let failures = 0; const fail = (m) => { failures++; console.error('FAIL', m); };
const apply = (n, ms) => { const c = T.solved(n); for (const m of ms) T.turn(c, m); return c; };
const same = (a, b) => JSON.stringify(a.stickers.map((s) => [s.pos, s.normal, s.colour]).sort()) === JSON.stringify(b.stickers.map((s) => [s.pos, s.normal, s.colour]).sort());
for (const n of [2, 3]) {
  if (T.solved(n).stickers.length !== 6 * n * n) fail(`${n}: sticker count`);
  for (const f of T.FACES) {
    if (!same(apply(n, [f, f, f, f]), T.solved(n))) fail(`${n}: ${f} four times`);
    if (!same(apply(n, [f, f + "'"]), T.solved(n))) fail(`${n}: ${f} then ${f}'`);
    if (!same(apply(n, [f + '2']), apply(n, [f, f]))) fail(`${n}: ${f}2 is ${f} twice`);
    if (T.isSolved(apply(n, [f]))) fail(`${n}: ${f} leaves it solved`);
  }
  const sexy = ['R', 'U', "R'", "U'"];
  if (!same(apply(n, [].concat(...Array(6).fill(sexy))), T.solved(n))) fail(`${n}: (R U R' U') six times`);
  if (same(apply(n, [].concat(...Array(3).fill(sexy))), T.solved(n))) fail(`${n}: (R U R' U') three times`);
}
// a clockwise turn of U, seen from above, carries the front's top row to the left (the usual convention)
const c = apply(3, ['U']); const s = c.stickers.find((x) => x.normal.join() === '-1,0,0' && x.pos[1] === 2 && x.pos[2] === 0);
if (!s || s.colour !== T.FACES.indexOf('F')) fail("U carries the front's top row to the left");
const j = JSON.parse(fs.readFileSync(new URL('./twistcube-records.json', import.meta.url)));
for (const t of j.records) { const got = T.replay(t.record); for (const k of Object.keys(t.expect)) if (got[k] !== t.expect[k]) fail(`${t.name}: ${k}`); }
console.log(failures === 0 ? `True (${j.records.length} games)` : `False (${failures})`);
process.exit(failures ? 1 : 0);
