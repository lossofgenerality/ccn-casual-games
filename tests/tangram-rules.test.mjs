// CCN Casual Games · tests of the Tangram rules on the device (node tests/tangram-rules.test.mjs)
// Every piece, turn and flip gives the recorded corners; every recorded game replays to its stored result; the pieces' areas
// add to 16 and each placed piece keeps its area exactly (in the lattice, by the shoelace formula on c + d·√2/2).
// © Computational Classnotes · CC BY-NC-SA 4.0
import fs from 'node:fs';
import * as T from '../games/tangram/tangram-rules.js';
let failures = 0; const fail = (m) => { failures++; console.error('FAIL', m); };
const j = JSON.parse(fs.readFileSync(new URL('./tangram-records.json', import.meta.url)));
for (const p of j.placements) {
  if (JSON.stringify(T.place(p.move)) !== JSON.stringify(p.corners)) fail('place ' + p.move);
  const pts = T.place(p.move).map(T.num); let a = 0; for (let i = 0; i < pts.length; i++) { const q = pts[(i + 1) % pts.length]; a += pts[i][0] * q[1] - q[0] * pts[i][1]; }
  if (Math.abs(a / 2 - T.AREA[p.move[0]]) > 1e-9) fail('area or orientation ' + p.move);
}
if (T.AREA.reduce((x, y) => x + y) !== 16) fail('total area');
for (const r of j.records) { const got = T.replay(r.record, r.outline); for (const k of Object.keys(r.expect)) if (got[k] !== r.expect[k]) fail(`${r.name}: ${k}`); }
console.log(failures === 0 ? `True (${j.placements.length} placements, ${j.records.length} games)` : `False (${failures})`);
process.exit(failures ? 1 : 0);
