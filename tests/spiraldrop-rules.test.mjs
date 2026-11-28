// CCN Casual Games · tests of the Spiral Drop rules (node tests/spiraldrop-rules.test.mjs)
// The part under the ball, a fall through, a bounce, a red landing, a smash, the base; and the recorded games.
// © Computational Classnotes · CC BY-NC-SA 4.0
import fs from 'node:fs';
import * as P from '../games/spiraldrop/spiraldrop-rules.js';
let failures = 0; const fail = (m) => { failures++; console.error('FAIL', m); };
const flat = (parts) => ({ offset: 0, parts });
const all = (x) => new Array(P.SECTORS).fill(x);
const fallTo = (s) => { for (let k = 0; k < 400 && !s.event; k++) P.step(s); return s.event; };
let s = P.start({ level: 1 }, 7);
s.platforms = [flat(all(0))]; s.platforms[0].parts[23] = 1;               // the gap is part 23: from 345 to 360 degrees
for (const [turn, want] of [[0, 0], [1, 1], [1500, 1], [1501, 0], [35999, 0]]) { s.turn = turn; if (P.partUnder(s, 0) !== want) fail(`part under at ${turn}`); }
s.turn = 0; s.platforms[0].parts = all(0); if (fallTo(s) !== 'bounce' || s.y !== 1000 || s.vy !== -P.BOUNCE) fail('a bounce');
s = P.start({ level: 1 }, 7); s.platforms = [flat(all(2))]; if (fallTo(s) !== 'red' || !s.over || !s.hitRed) fail('a red landing');
s = P.start({ level: 1 }, 7); s.platforms = [flat(all(1)), flat(all(1)), flat(all(1)), flat(all(2))];
for (const want of ['through', 'through', 'through', 'smash']) { s.event = null; if (fallTo(s) !== want) fail(`a run: ${want}`); }
if (s.points !== 10 + 20 + 30 + 50 || s.streak !== 0) fail('points of a run');
s.event = null; if (fallTo(s) !== 'cleared' || !s.cleared) fail('the base');
if (P.turnOk(0) || P.turnOk(1801) || !P.turnOk(-1800)) fail('turns allowed');
const j = JSON.parse(fs.readFileSync(new URL('./spiraldrop-records.json', import.meta.url)));
for (const t of j.records) { const got = P.replay(t.record); for (const k of Object.keys(t.expect)) if (got[k] !== t.expect[k]) fail(`${t.name}: ${k}`); }
console.log(failures === 0 ? `True (${j.records.length} games)` : `False (${failures})`);
process.exit(failures ? 1 : 0);
