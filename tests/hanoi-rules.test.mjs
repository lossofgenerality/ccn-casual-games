// CCN Casual Games · tests of the Tower of Hanoi rules (node tests/hanoi-rules.test.mjs)
// 1. optimalMoves agrees with breadth-first search over every position, 3 to 6 discs.
// 2. nextOptimalMove lowers optimalMoves by exactly one from every unsolved position.
// 3. The recorded games in tests/hanoi-records.json replay to their stored results.
// © Computational Classnotes · CC BY-NC-SA 4.0
import fs from 'node:fs';
import * as H from '../games/hanoi/hanoi-rules.js';
let failures = 0;
const fail = (m) => { failures++; console.error('FAIL', m); };

function allPositions(n) {
  const out = [];
  for (let c = 0; c < 3 ** n; c++) { const p = []; let x = c; for (let d = 0; d < n; d++) { p.push(x % 3); x = Math.floor(x / 3); } out.push(p); }
  return out;
}
for (let n = 3; n <= 6; n++) {
  // BFS backwards from the solved position
  const key = (p) => p.join('');
  const dist = new Map([[key(new Array(n).fill(2)), 0]]);
  let frontier = [new Array(n).fill(2)];
  while (frontier.length) {
    const next = [];
    for (const p of frontier) for (let f = 0; f < 3; f++) for (let t = 0; t < 3; t++) if (H.isLegal(p, f, t)) {
      const q = H.applyMove(p, f, t); const k = key(q);
      if (!dist.has(k)) { dist.set(k, dist.get(key(p)) + 1); next.push(q); }
    }
    frontier = next;
  }
  for (const p of allPositions(n)) {
    const o = H.optimalMoves(p);
    if (o !== dist.get(key(p))) fail(`optimal ${key(p)}: ${o} vs ${dist.get(key(p))}`);
    if (!H.isSolved(p)) {
      const m = H.nextOptimalMove(p);
      if (!m || !H.isLegal(p, m[0], m[1]) || H.optimalMoves(H.applyMove(p, m[0], m[1])) !== o - 1) fail(`next ${key(p)}`);
    } else if (H.nextOptimalMove(p) !== null) fail('next on solved');
  }
}
const recs = JSON.parse(fs.readFileSync(new URL('./hanoi-records.json', import.meta.url)));
for (const r of recs.records) {
  const got = H.replay(r.record);
  for (const k of Object.keys(r.expect)) if (got[k] !== r.expect[k]) fail(`${r.name}: ${k} ${got[k]} vs ${r.expect[k]}`);
}
console.log(failures === 0 ? `True (${recs.records.length} recorded games)` : `False (${failures} failures)`);
process.exit(failures ? 1 : 0);
