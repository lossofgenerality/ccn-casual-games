// Makes tests/hanoi-records.json: recorded games of every kind, with their results by the JavaScript rules.
// The Wolfram rules must give the same results (tests/GamesKernelTests.nb).
import fs from 'node:fs';
import * as H from '../games/hanoi/hanoi-rules.js';
import { Rng, xorshift32 } from '../kit/rng.js';
const records = [];
const add = (name, record) => records.push({ name, record, expect: H.replay(record) });
function solveMoves(pos) { const ms = []; let p = pos; for (let m; (m = H.nextOptimalMove(p)); ) { ms.push(m); p = H.applyMove(p, m[0], m[1]); } return ms; }
const pick = new Rng(20261128);
for (let discs = 3; discs <= 8; discs++) for (const start of ['classic', 'scrambled']) {
  const seed = pick.next();
  const p0 = H.startPosition(discs, start, seed);
  const base = { game: 'hanoi', rules: 'CCNG 1.0a1', seed, params: { discs, start } };
  add(`${discs}-${start}-perfect`, { ...base, moves: solveMoves(p0) });
  // a wandering game: random legal moves, then the solution from wherever it ended
  let p = p0; const ms = [];
  for (let i = 0; i < 7 && !H.isSolved(p); i++) { const legal = []; for (let f = 0; f < 3; f++) for (let t = 0; t < 3; t++) if (H.isLegal(p, f, t)) legal.push([f, t]); const m = legal[pick.below(legal.length)]; ms.push(m); p = H.applyMove(p, m[0], m[1]); }
  add(`${discs}-${start}-wandering`, { ...base, moves: ms.concat(solveMoves(p)) });
  add(`${discs}-${start}-unfinished`, { ...base, moves: solveMoves(p0).slice(0, 2) });
}
const s = { game: 'hanoi', rules: 'CCNG 1.0a1', seed: 7, params: { discs: 3, start: 'classic' } };
add('illegal-larger-on-smaller', { ...s, moves: [[0, 2], [0, 2]] });
add('illegal-empty-peg', { ...s, moves: [[1, 2]] });
add('illegal-same-peg', { ...s, moves: [[0, 0]] });
add('move-after-solved', { ...s, moves: solveMoves([0, 0, 0]).concat([[2, 1]]) });
add('bad-discs', { ...s, params: { discs: 12, start: 'classic' }, moves: [] });
add('bad-start', { ...s, params: { discs: 3, start: 'upside-down' }, moves: [] });
add('no-moves', { ...s, moves: [] });
// the generator itself: 20 steps from three seeds
const rng = [1, 2463534242, 4294967295].map((seed) => { const out = []; let x = seed; for (let i = 0; i < 20; i++) out.push(x = xorshift32(x)); return { seed, first20: out }; });
fs.writeFileSync(new URL('../tests/hanoi-records.json', import.meta.url), JSON.stringify({ format: 'ccng-tests-1', rules: 'CCNG 1.0a1', xorshift32: rng, records }, null, 1) + '\n');
console.log(records.length, 'records');
