// CCN Casual Games · tests of the Neon Slope rules (node tests/neonslope-rules.test.mjs)
// Every row keeps its safe window free and in reach, over many seeds; a crossing by hand; then the recorded runs.
// © Computational Classnotes · CC BY-NC-SA 4.0
import fs from 'node:fs';
import * as N from '../games/neonslope/neonslope-rules.js';
let failures = 0; const fail = (m) => { failures++; console.error('FAIL', m); };
for (let seed = 1; seed <= 300; seed++) {
  const s = N.start({}, seed);
  for (let i = 0; i < 400; i++) {
    const blocks = N.row(s, i), c = s.centres[i];
    for (const [a, b] of blocks) {
      if (!(a < b && a >= -N.HALF && b <= N.HALF)) fail(`seed ${seed} row ${i}: a block out of the track`);
      if (b > c - 260 && a < c + 260) fail(`seed ${seed} row ${i}: a block in the safe window`);
    }
    if (i > 0 && Math.abs(c - s.centres[i - 1]) > 500) fail(`seed ${seed} row ${i}: the window moved too far`);
  }
}
// reach: even at the fastest, the ball steers more than 500 units between two rows
if (N.sideAt(600) * Math.floor(N.ROW / 600) <= 500 || N.sideAt(200) * Math.floor(N.ROW / 200) <= 500) fail('reach');
// a crossing by hand: a block right in front ends the run; one beside does not
let s = N.start({}, 7); N.row(s, 1); s.rows[1] = [[-200, 200]]; while (s.z < N.ROW) N.step(s); if (!s.over || s.hitRow !== 1) fail('a block in front');
s = N.start({}, 7); N.row(s, 1); s.rows[1] = [[-1000, -121]]; while (s.z < N.ROW) N.step(s); if (s.over) fail('a block beside');
s = N.start({}, 7); N.row(s, 1); s.rows[1] = [[-1000, -119]]; while (s.z < N.ROW) N.step(s); if (!s.over) fail('a block just touching');
const j = JSON.parse(fs.readFileSync(new URL('./neonslope-records.json', import.meta.url)));
for (const t of j.records) { const got = N.replay(t.record); for (const k of Object.keys(t.expect)) if (got[k] !== t.expect[k]) fail(`${t.name}: ${k}`); }
console.log(failures === 0 ? `True (${j.records.length} runs; 300 seeds × 400 rows)` : `False (${failures})`);
process.exit(failures ? 1 : 0);
