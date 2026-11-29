// Makes tests/kirakirahop-records.json: games of every kind, with their results by the JavaScript rules. The kernel's hopReplay must agree.
// © Computational Classnotes · CC BY-NC-SA 4.0
import fs from 'node:fs';
import * as K from '../games/kirakirahop/kirakirahop-rules.js';
import { Rng } from '../kit/rng.js';
import { bot } from './hop_bot.mjs';
const pick = new Rng(20261129);
function play(params, seed, skill, stopAt = Infinity) {
  const s = K.start(params, seed), r = new Rng(((seed ^ 0x5bd1e995) >>> 0) || 1), moves = []; let cur = [0, 0];
  while (!s.over && s.tick < Math.min(stopAt, K.MAX_TICKS)) {
    const w = bot(s, r, skill); let input = null;
    if (w[0] !== cur[0] || w[1] !== cur[1]) { input = w; cur = w; moves.push([s.tick + 1, w[0], w[1]]); }
    K.step(s, input);
  }
  return { moves, ticks: s.tick };
}
const records = [];
const add = (name, record) => records.push({ name, record, expect: K.replay(record) });
for (const level of [1, 3, 6, 9, 12, 15, 18, 20]) {
  const seed = pick.next(), base = { game: 'kirakirahop', rules: 'CCNG 1.0a1', seed, params: { level } };
  const c = play({ level }, seed, 1);
  add(`level ${level} careful`, { ...base, ...c });
  add(`level ${level} hasty`, { ...base, ...play({ level }, seed, 0.9) });
  add(`level ${level} careless, stopped by hand`, { ...base, ...play({ level }, seed, 0.6, 400) });
  add(`level ${level} a tick after the end`, { ...base, moves: c.moves, ticks: c.ticks + 1 });
}
const b = { game: 'kirakirahop', rules: 'CCNG 1.0a1', seed: 7, params: { level: 1 } };
add('a steer of 101', { ...b, moves: [[1, 101, 0]], ticks: 5 });
add('go of 2', { ...b, moves: [[1, 0, 2]], ticks: 5 });
add('two inputs at one tick', { ...b, moves: [[2, 10, 0], [2, 0, 1]], ticks: 5 });
add('an input after the last tick', { ...b, moves: [[9, 10, 0]], ticks: 5 });
add('standing still until the Gloom', { ...b, moves: [], ticks: 400 });
add('level 21', { ...b, params: { level: 21 }, moves: [], ticks: 1 });
fs.writeFileSync(new URL('../tests/kirakirahop-records.json', import.meta.url), JSON.stringify({ format: 'ccng-tests-1', rules: 'CCNG 1.0a1', records }) + '\n');
console.log(records.length, 'records');
for (const r of records) console.log(r.name.padEnd(36), r.record.moves.length, r.record.ticks, JSON.stringify(r.expect));
