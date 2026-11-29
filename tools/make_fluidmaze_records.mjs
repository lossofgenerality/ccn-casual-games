// Makes tests/fluidmaze-records.json: games of every kind, with their results by the JavaScript rules. The kernel's fluidReplay must agree.
// © Computational Classnotes · CC BY-NC-SA 4.0
import fs from 'node:fs';
import * as P from '../games/fluidmaze/fluidmaze-rules.js';
import { Rng } from '../kit/rng.js';
import { distances, planner, bot } from './fluid_bot.mjs';
const pick = new Rng(20261129);
// careful: looks ahead every 10 ticks; hasty: the simple vote, held 30 ticks, with half tilts sometimes; careless: tilts at random
function play(params, seed, style, stopAt = Infinity) {
  const s = P.start(params, seed), d = distances(s), moves = []; let cur = [0, 0], last = -99;
  while (!s.over && s.tick < stopAt) {
    let want = cur;
    if (style === 'careful' && s.tick % 10 === 0) want = planner(s, d, 20);
    else if (style === 'hasty' && s.tick - last >= 30) { want = bot(s, d, { amp: pick.below(2) ? 100 : 50 }); last = s.tick; }
    else if (style === 'careless' && pick.below(12) === 0) want = [pick.below(21) * 10 - 100, pick.below(21) * 10 - 100];
    if (want[0] !== cur[0] || want[1] !== cur[1]) { moves.push([s.tick + 1, want[0], want[1]]); cur = want; P.step(s, want); } else P.step(s, null);
  }
  return { moves, ticks: s.tick };
}
const records = [];
const add = (name, record) => records.push({ name, record, expect: P.replay(record) });
for (const level of [1, 2, 5, 8, 11, 14, 17, 20]) {
  const seed = pick.next(), base = { game: 'fluidmaze', rules: 'CCNG 1.0a1', seed, params: { level } };
  const c = play({ level }, seed, 'careful');
  add(`level ${level} careful`, { ...base, ...c });
  add(`level ${level} hasty`, { ...base, ...play({ level }, seed, 'hasty') });
  add(`level ${level} careless, stopped by hand`, { ...base, ...play({ level }, seed, 'careless', 600) });
  add(`level ${level} a tick after the end`, { ...base, moves: c.moves, ticks: c.ticks + 1 });
}
const b = { game: 'fluidmaze', rules: 'CCNG 1.0a1', seed: 7, params: { level: 1 } };
add('a tilt of -101', { ...b, moves: [[1, -101, 0]], ticks: 5 });
add('two tilts at one tick', { ...b, moves: [[2, 10, 0], [2, 0, 10]], ticks: 5 });
add('a tilt after the last tick', { ...b, moves: [[9, 10, 0]], ticks: 5 });
add('a tilt of 30.5', { ...b, moves: [[1, 30.5, 0]], ticks: 5 });
add('past the time allowed', { ...b, moves: [], ticks: P.limitOf(1) + 1 });
add('level 0', { ...b, params: { level: 0 }, moves: [], ticks: 1 });
fs.writeFileSync(new URL('../tests/fluidmaze-records.json', import.meta.url), JSON.stringify({ format: 'ccng-tests-1', rules: 'CCNG 1.0a1', records }) + '\n');
console.log(records.length, 'records');
for (const r of records) console.log(r.name.padEnd(40), r.record.moves.length, r.record.ticks, JSON.stringify(r.expect));
