// Makes tests/ringtower-records.json: games of every kind, with their results by the JavaScript rules. The kernel's ringReplay must agree.
// © Computational Classnotes · CC BY-NC-SA 4.0
import fs from 'node:fs';
import * as R from '../games/ringtower/ringtower-rules.js';
import { Rng } from '../kit/rng.js';
const pick = new Rng(20261128);
function clone(s) { const c = { ...s, rings: s.rings.map((r) => ({ ...r })), arcs: s.arcs.map((a) => ({ ...a })), flying: s.flying.slice(), rng: new Rng(1) }; c.rng.state = s.rng.state; return c; }
function play(params, seed, style, limit) {
  const s = R.start(params, seed), moves = [];
  while (!s.over && s.tick < limit) {
    let fire = false;
    if (R.canFire(s)) {
      if (style === 'careless') fire = true;
      else { const f = clone(s); for (let k = 0; k <= R.FLIGHT; k++) R.step(f, false); fire = !R.guardCovers(f) && !(style === 'patient' && pick.below(3) === 0); }
    }
    if (fire) moves.push(s.tick + 1);
    R.step(s, fire);
  }
  return { moves, ticks: s.tick };
}
const records = [];
const add = (name, record) => records.push({ name, record, expect: R.replay(record) });
for (const level of [1, 2, 3, 5, 8, 12, 20]) {
  const seed = pick.next(), base = { game: 'ringtower', rules: 'CCNG 1.0a1', seed, params: { level } };
  add(`level ${level} careful`, { ...base, ...play({ level }, seed, 'careful', 30000) });
  add(`level ${level} patient`, { ...base, ...play({ level }, seed, 'patient', 30000) });
  add(`level ${level} careless`, { ...base, ...play({ level }, seed, 'careless', 30000) });
  add(`level ${level} stopped`, { ...base, ...play({ level }, seed, 'careful', 90) });
  const c = play({ level }, seed, 'careless', 30000);
  add(`level ${level} ticks after the end`, { ...base, moves: c.moves, ticks: c.ticks + 1 });
}
const b = { game: 'ringtower', rules: 'CCNG 1.0a1', seed: 7, params: { level: 1 } };
add('shots too close', { ...b, moves: [1, 3], ticks: 10 });
add('shots out of order', { ...b, moves: [9, 5], ticks: 12 });
add('a shot after the last tick', { ...b, moves: [20], ticks: 10 });
add('level 21', { ...b, params: { level: 21 }, moves: [], ticks: 1 });
fs.writeFileSync(new URL('../tests/ringtower-records.json', import.meta.url), JSON.stringify({ format: 'ccng-tests-1', rules: 'CCNG 1.0a1', records }) + '\n');
console.log(records.length, 'records');
for (const r of records) if (/careful|careless|patient/.test(r.name)) console.log(r.name, r.record.moves.length, r.record.ticks, JSON.stringify(r.expect));
