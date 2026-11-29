// CCN Casual Games · tests of the Sky Flyer rules (node tests/skyflyer-rules.test.mjs)
// The rings within reach of one another and inside the sky, over many seeds; rings flown by hand; then the recorded flights.
// © Computational Classnotes · CC BY-NC-SA 4.0
import fs from 'node:fs';
import * as F from '../games/skyflyer/skyflyer-rules.js';
let failures = 0; const fail = (m) => { failures++; console.error('FAIL', m); };
for (let seed = 1; seed <= 400; seed++) {
  const level = 1 + (seed % 20), s = F.start({ level }, seed), d = F.driftOf(level);
  let px = 0, py = 1500;
  s.rings.forEach((r, i) => {
    if (Math.abs(r.x - px) > d || Math.abs(r.y - py) > d) fail(`seed ${seed} ring ${i}: out of reach`);
    if (Math.abs(r.x) > F.X_MAX - 600 || r.y < F.Y_MIN + 400 || r.y > F.Y_MAX - 400) fail(`seed ${seed} ring ${i}: outside the sky`);
    if (r.z !== (i + 1) * F.GAP) fail(`seed ${seed} ring ${i}: not ${F.GAP} on`);
    px = r.x; py = r.y;
  });
}
// reach: between two rings the plane can move further than the drift, even at level 20
for (const level of [1, 20]) {
  const s = F.start({ level }, 1); s.rings[0] = { x: F.driftOf(level), y: 1500, z: F.GAP };
  while (!s.event) F.step(s, s.tick === 0 ? [100, 0] : null);
  if (s.x < F.driftOf(level)) fail(`level ${level}: cannot reach a ring at the full drift`);
}
// rings by hand: through the middle, through the edge, and a miss
const fly = (dx) => { const s = F.start({ level: 1 }, 1); s.rings[0] = { x: dx, y: 1500, z: F.GAP }; while (!s.event) F.step(s, null); return [s.event, s.points]; };
const R = F.ringRadius(1) - F.PLANE;
if (JSON.stringify(fly(0)) !== JSON.stringify(['centre', 150])) fail('the middle');
if (JSON.stringify(fly(R)) !== JSON.stringify(['through', 100])) fail('the edge');
if (fly(R + 1)[0] !== 'miss') fail('a miss');
const j = JSON.parse(fs.readFileSync(new URL('./skyflyer-records.json', import.meta.url)));
for (const t of j.records) { const got = F.replay(t.record); for (const k of Object.keys(t.expect)) if (got[k] !== t.expect[k]) fail(`${t.name}: ${k}`); }
console.log(failures === 0 ? `True (${j.records.length} flights; 400 courses)` : `False (${failures})`);
process.exit(failures ? 1 : 0);
