// CCN Casual Games · tests of the Ring Tower rules (node tests/ringtower-rules.test.mjs)
// The guard check at known angles, and the recorded games.
// © Computational Classnotes · CC BY-NC-SA 4.0
import fs from 'node:fs';
import * as R from '../games/ringtower/ringtower-rules.js';
let failures = 0; const fail = (m) => { failures++; console.error('FAIL', m); };
const s = R.start({ level: 1 }, 7); s.arcs = [{ offset: 0, width: 4000 }];
for (const [angle, want] of [[0, true], [35999, true], [32001, true], [32000, false], [31999, false], [1, false]]) { s.angle = angle; if (R.guardCovers(s) !== want) fail(`guard at ${angle}`); }
const j = JSON.parse(fs.readFileSync(new URL('./ringtower-records.json', import.meta.url)));
for (const t of j.records) { const got = R.replay(t.record); for (const k of Object.keys(t.expect)) if (got[k] !== t.expect[k]) fail(`${t.name}: ${k}`); }
console.log(failures === 0 ? `True (${j.records.length} games)` : `False (${failures})`);
process.exit(failures ? 1 : 0);
