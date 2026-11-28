// Makes tests/spiraldrop-records.json: games of every kind, with their results by the JavaScript rules. The kernel's spiralReplay must agree.
// © Computational Classnotes · CC BY-NC-SA 4.0
import fs from 'node:fs';
import * as P from '../games/spiraldrop/spiraldrop-rules.js';
import { Rng } from '../kit/rng.js';
const pick = new Rng(20261128);
const wrap = (a) => ((a % P.FULL) + P.FULL + P.FULL / 2) % P.FULL - P.FULL / 2;   // -18000 .. 17999
// careful: turns the next platform's gap under the ball at up to `speed` a tick; slow: the same at a third of the speed, waiting
// one bounce in three on a safe part; careless: turns at random
function play(params, seed, style, limit) {
  const s = P.start(params, seed), moves = [], speed = style === 'slow' ? 600 : 1500;
  let wait = 0;
  while (!s.over && s.tick < limit) {
    let turn = 0;
    if (s.passed < s.platforms.length) {
      const p = s.platforms[s.passed], gapN = p.parts.filter((x) => x === 1).length;
      if (style === 'careless') { if (pick.below(6) === 0) turn = (pick.below(2) ? 1 : -1) * (300 + pick.below(1200)); }
      else {
        // ticks until the ball reaches the next platform, if the tower is not turned
        let y = s.y, vy = s.vy, k = 0; const level = (s.passed + 1) * P.GAP;
        while (y < level && k < 200) { vy = Math.min(P.MAX_FALL, vy + P.GRAVITY); y += vy; k++; }
        const reach = Math.max(0, k - 1) * speed, dist = (j) => wrap(-p.offset - j * P.SECTOR - P.SECTOR / 2 - s.turn);
        const parts = p.parts.map((x, j) => ({ x, j, d: dist(j) }));
        const gaps = parts.filter((q) => q.x === 1 && Math.abs(q.d) <= reach).sort((a, b) => Math.abs(a.d) - Math.abs(b.d));
        const safe = parts.filter((q) => q.x === 0).sort((a, b) => Math.abs(a.d) - Math.abs(b.d));
        const aim = (style === 'slow' && wait > 0 && safe.length) || !gaps.length ? safe[0] : gaps[0];
        turn = Math.max(-speed, Math.min(speed, aim.d));
      }
    }
    if (turn) moves.push([s.tick + 1, turn]);
    P.step(s, turn);
    if (s.event === 'through' || s.event === 'smash') wait = style === 'slow' && pick.below(3) === 0 ? 1 : 0;
    if (s.event === 'bounce') wait = 0;
  }
  return { moves, ticks: s.tick };
}
const records = [];
const add = (name, record) => records.push({ name, record, expect: P.replay(record) });
for (const level of [1, 2, 5, 8, 12, 16, 20]) {
  const seed = pick.next(), base = { game: 'spiraldrop', rules: 'CCNG 1.0a1', seed, params: { level } };
  add(`level ${level} careful`, { ...base, ...play({ level }, seed, 'careful', 30000) });
  add(`level ${level} slow`, { ...base, ...play({ level }, seed, 'slow', 30000) });
  add(`level ${level} careless`, { ...base, ...play({ level }, seed, 'careless', 3000) });
  add(`level ${level} stopped`, { ...base, ...play({ level }, seed, 'careful', 60) });
  const c = play({ level }, seed, 'careful', 30000);
  add(`level ${level} ticks after the end`, { ...base, moves: c.moves, ticks: c.ticks + 1 });
}
const b = { game: 'spiraldrop', rules: 'CCNG 1.0a1', seed: 7, params: { level: 1 } };
add('a turn too large', { ...b, moves: [[1, 1801]], ticks: 5 });
add('a turn of 0', { ...b, moves: [[1, 0]], ticks: 5 });
add('two turns at one tick', { ...b, moves: [[2, 10], [2, 10]], ticks: 5 });
add('a turn after the last tick', { ...b, moves: [[9, 10]], ticks: 5 });
add('level 0', { ...b, params: { level: 0 }, moves: [], ticks: 1 });
fs.writeFileSync(new URL('../tests/spiraldrop-records.json', import.meta.url), JSON.stringify({ format: 'ccng-tests-1', rules: 'CCNG 1.0a1', records }) + '\n');
console.log(records.length, 'records');
for (const r of records) if (/careful|careless|slow/.test(r.name)) console.log(r.name, r.record.moves.length, r.record.ticks, JSON.stringify(r.expect));
