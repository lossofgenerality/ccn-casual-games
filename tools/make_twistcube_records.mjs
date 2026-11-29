// Makes tests/twistcube-records.json: games of every kind, with their results by the JavaScript rules. The kernel's twistReplay must agree.
// © Computational Classnotes · CC BY-NC-SA 4.0
import fs from 'node:fs';
import * as T from '../games/twistcube/twistcube-rules.js';
import { Rng } from '../kit/rng.js';
const pick = new Rng(20261129);
const randomMoves = (k) => Array.from({ length: k }, () => T.FACES[pick.below(6)] + ['', "'", '2'][pick.below(3)]);
const records = [];
const add = (name, record) => records.push({ name, record, expect: T.replay(record) });
for (const size of [2, 3]) for (let i = 0; i < 6; i++) {
  const seed = pick.next(), base = { game: 'twistcube', rules: 'CCNG 1.0a1', seed, params: { size } };
  const back = T.scramble(size, seed).slice().reverse().map(T.inverse);
  add(`${size} game ${i + 1} undone`, { ...base, moves: back });
  const wander = randomMoves(4 + i);                                    // a few moves astray, then back, then the way home
  add(`${size} game ${i + 1} wandering`, { ...base, moves: [...wander, ...wander.slice().reverse().map(T.inverse), ...back] });
  add(`${size} game ${i + 1} unsolved`, { ...base, moves: randomMoves(10 + i) });
  if (i === 0) {
    add(`${size} a move after solving`, { ...base, moves: [...back, 'U'] });
    add(`${size} a bad move`, { ...base, moves: ['U', 'X', 'R'] });
    add(`${size} no moves`, { ...base, moves: [] });
  }
}
add('size 4', { game: 'twistcube', rules: 'CCNG 1.0a1', seed: 7, params: { size: 4 }, moves: [] });
add('"U3" is not a move', { game: 'twistcube', rules: 'CCNG 1.0a1', seed: 7, params: { size: 3 }, moves: ['U3'] });
fs.writeFileSync(new URL('../tests/twistcube-records.json', import.meta.url), JSON.stringify({ format: 'ccng-tests-1', rules: 'CCNG 1.0a1', records }) + '\n');
console.log(records.length, 'records');
for (const r of records) console.log(r.name, r.record.moves.length, JSON.stringify(r.expect));
