// CCN Casual Games · tests of the Doubles and Snake rules (node tests/doubles-snake-rules.test.mjs)
// Known behaviour of a slide and of a tick, and the recorded games.
// © Computational Classnotes · CC BY-NC-SA 4.0
import fs from 'node:fs';
import * as D from '../games/doubles/doubles-rules.js';
import * as S from '../games/snake/snake-rules.js';
let failures = 0; const fail = (m) => { failures++; console.error('FAIL', m); };
const r = D.slide([2, 2, 2, 2, 4, 0, 4, 0, 2, 2, 4, 4, 0, 0, 0, 8], 3);
if (JSON.stringify(r.board) !== JSON.stringify([4, 4, 0, 0, 8, 0, 0, 0, 4, 8, 0, 0, 8, 0, 0, 0]) || r.gained !== 28) fail('slide left');
const s = S.start({ size: 15 }, 9); S.step(s); if (JSON.stringify(s.body[0]) !== '[7,8]' || s.body.length !== 3) fail('tick');
for (const f of ['doubles', 'snake']) {
  const j = JSON.parse(fs.readFileSync(new URL(`./${f}-records.json`, import.meta.url)));
  for (const t of j.records) { const got = (f === 'doubles' ? D : S).replay(t.record); for (const k of Object.keys(t.expect)) if (got[k] !== t.expect[k]) fail(`${f} ${t.name}: ${k}`); }
}
console.log(failures === 0 ? 'True' : `False (${failures})`);
process.exit(failures ? 1 : 0);
