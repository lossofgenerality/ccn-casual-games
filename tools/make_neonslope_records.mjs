// Makes tests/neonslope-records.json: games of every kind, with their results by the JavaScript rules. The kernel's neonReplay must agree.
// © Computational Classnotes · CC BY-NC-SA 4.0
import fs from 'node:fs';
import * as N from '../games/neonslope/neonslope-rules.js';
import { Rng } from '../kit/rng.js';
const pick = new Rng(20261129);
// careful: steers for the safe window of the next row; late: the same, but reacts only when the row is near; careless: random steering
function play(seed, style, limit) {
  const s = N.start({}, seed), moves = []; let cur = 0;
  while (!s.over && s.tick < limit) {
    const next = Math.floor(s.z / N.ROW) + 1; N.row(s, next);
    let want = cur;
    if (style === 'careless') { if (pick.below(12) === 0) want = pick.below(3) - 1; }
    else {
      const ticksLeft = (next * N.ROW - s.z) / N.speedAt(s.tick + 1);
      const target = s.centres[next], d = target - s.x;
      want = (style === 'late' && ticksLeft > 4) ? 0 : Math.abs(d) <= N.sideAt(N.speedAt(s.tick + 1)) / 2 ? 0 : Math.sign(d);
    }
    if (want !== cur) { moves.push([s.tick + 1, want]); cur = want; N.step(s, want); } else N.step(s, null);
  }
  return { moves, ticks: s.tick };
}
const records = [];
const add = (name, record) => records.push({ name, record, expect: N.replay(record) });
for (let i = 0; i < 6; i++) {
  const seed = pick.next(), base = { game: 'neonslope', rules: 'CCNG 1.0a1', seed, params: {} };
  add(`run ${i + 1} careful`, { ...base, ...play(seed, 'careful', 1200 + 600 * i) });
  add(`run ${i + 1} late`, { ...base, ...play(seed, 'late', 30000) });
  add(`run ${i + 1} careless`, { ...base, ...play(seed, 'careless', 30000) });
  const c = play(seed, 'careless', 30000);
  add(`run ${i + 1} ticks after the end`, { ...base, moves: c.moves, ticks: c.ticks + 1 });
}
const b = { game: 'neonslope', rules: 'CCNG 1.0a1', seed: 7, params: {} };
add('a steer of 2', { ...b, moves: [[1, 2]], ticks: 5 });
add('two steers at one tick', { ...b, moves: [[2, 1], [2, -1]], ticks: 5 });
add('a steer after the last tick', { ...b, moves: [[9, 1]], ticks: 5 });
add('a choice given', { ...b, params: { level: 1 }, moves: [], ticks: 1 });
fs.writeFileSync(new URL('../tests/neonslope-records.json', import.meta.url), JSON.stringify({ format: 'ccng-tests-1', rules: 'CCNG 1.0a1', records }) + '\n');
console.log(records.length, 'records');
for (const r of records) if (/careful|careless|late/.test(r.name)) console.log(r.name, r.record.moves.length, r.record.ticks, JSON.stringify(r.expect));
