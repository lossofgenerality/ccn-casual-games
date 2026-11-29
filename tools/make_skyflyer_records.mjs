// Makes tests/skyflyer-records.json: flights of every kind, with their results by the JavaScript rules. The kernel's skyflyReplay must agree.
// © Computational Classnotes · CC BY-NC-SA 4.0
import fs from 'node:fs';
import * as F from '../games/skyflyer/skyflyer-rules.js';
import { Rng } from '../kit/rng.js';
const pick = new Rng(20261129);
const cl = (v) => Math.max(-100, Math.min(100, Math.round(v / 10) * 10));
// careful: steers for the next ring's middle; sloppy: the same, late and with a wobble; careless: steers at random
function play(params, seed, style, limit) {
  const s = F.start(params, seed), moves = []; let cur = [0, 0], lag = 0;
  while (!s.over && s.tick < limit) {
    let want = cur;
    if (style === 'careless') { if (pick.below(10) === 0) want = [cl(pick.below(201) - 100), cl(pick.below(201) - 100)]; }
    else if (lag > 0) lag--;
    else {
      const r = s.rings[s.next], ticks = Math.max(1, (r.z - s.z) / F.speedOf(s.level));
      want = [cl(((r.x - s.x) / ticks) * 100 / F.MAX_SIDE * 1.3 - s.vx * 0.5), cl(((r.y - s.y) / ticks) * 100 / F.MAX_SIDE * 1.3 - s.vy * 0.5)];
      if (style === 'sloppy') { want = [cl(want[0] + pick.below(81) - 40), cl(want[1] + pick.below(81) - 40)]; lag = pick.below(4); }
    }
    if (want[0] !== cur[0] || want[1] !== cur[1]) { moves.push([s.tick + 1, want[0], want[1]]); cur = want; F.step(s, want); } else F.step(s, null);
  }
  return { moves, ticks: s.tick };
}
const records = [];
const add = (name, record) => records.push({ name, record, expect: F.replay(record) });
for (const level of [1, 3, 6, 10, 14, 20]) {
  const seed = pick.next(), base = { game: 'skyflyer', rules: 'CCNG 1.0a1', seed, params: { level } };
  add(`level ${level} careful`, { ...base, ...play({ level }, seed, 'careful', 30000) });
  add(`level ${level} sloppy`, { ...base, ...play({ level }, seed, 'sloppy', 30000) });
  add(`level ${level} careless`, { ...base, ...play({ level }, seed, 'careless', 30000) });
  add(`level ${level} stopped`, { ...base, ...play({ level }, seed, 'careful', 200) });
  const c = play({ level }, seed, 'careful', 30000);
  add(`level ${level} ticks after the end`, { ...base, moves: c.moves, ticks: c.ticks + 1 });
}
const b = { game: 'skyflyer', rules: 'CCNG 1.0a1', seed: 7, params: { level: 1 } };
add('a steer of 101', { ...b, moves: [[1, 101, 0]], ticks: 5 });
add('two steers at one tick', { ...b, moves: [[2, 10, 0], [2, 0, 10]], ticks: 5 });
add('a steer after the last tick', { ...b, moves: [[9, 10, 0]], ticks: 5 });
add('level 0', { ...b, params: { level: 0 }, moves: [], ticks: 1 });
if (process.argv[2] !== 'probe') fs.writeFileSync(new URL('../tests/skyflyer-records.json', import.meta.url), JSON.stringify({ format: 'ccng-tests-1', rules: 'CCNG 1.0a1', records }) + '\n');
console.log(records.length, 'records');
for (const r of records) if (/careful|careless|sloppy/.test(r.name)) console.log(r.name, r.record.moves.length, r.record.ticks, JSON.stringify(r.expect));
