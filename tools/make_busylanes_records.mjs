// Makes tests/busylanes-records.json: games of every kind, with their results by the JavaScript rules. The kernel's busyReplay must agree.
// A bot plays: every few ticks it tries forward, then the side towards the middle, the other side, waiting, and back, and keeps the
// first after which it can still live: through the next `look` ticks, either without another move or with one more hop a few ticks
// later (two moves ahead: so it boards a log near the edge and hops on). careful: look 24; hasty: look 6; random: any move.
// © Computational Classnotes · CC BY-NC-SA 4.0
import fs from 'node:fs';
import * as K from '../games/busylanes/busylanes-rules.js';
import { Rng } from '../kit/rng.js';
const pick = new Rng(20261203);
function clone(s) { const c = { ...s, rows: s.rows.slice(), rng: new Rng(1) }; c.rng.state = s.rng.state; return c; }
const alive = (c) => !c.over || c.cause === 'time';
function survives(s, d, look, depth = 1) {
  const c = clone(s); K.step(c, d); if (!alive(c)) return false;
  const quiet = clone(c); for (let i = 0; i < look && alive(quiet); i++) K.step(quiet, 0);
  if (alive(quiet)) return true;
  if (depth === 0) return false;
  for (let w = 3; w <= 9; w += 3) {                 // or: wait w ticks, then one more hop, then live through `look` more
    const c2 = clone(c); for (let i = 0; i < w && alive(c2); i++) K.step(c2, 0);
    if (!alive(c2)) break;
    for (const d2 of [1, 2, 4]) if (survives(c2, d2, look, depth - 1)) return true;
  }
  return false;
}
export function play(seed, style, limit) {
  const s = K.start({}, seed), moves = []; let wait = 0;
  while (!s.over && s.tick < limit) {
    let d = 0;
    if (wait > 0) wait--;
    else if (style === 'random') { d = 1 + pick.below(4); if (pick.below(3) === 0) d = 1; wait = 3 + pick.below(6); }
    else {
      const look = style === 'careful' ? 24 : 6, mid = s.x > 0 ? [4, 2] : [2, 4];
      for (const c of [1, ...mid, 0, 3]) if (survives(s, c, look)) { d = c; break; }
      if (d) wait = style === 'careful' ? 5 + pick.below(4) : 3;
    }
    if (d) moves.push([s.tick + 1, d]);
    K.step(s, d);
  }
  return { moves, ticks: s.tick };
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const records = [];
  const add = (name, record) => records.push({ name, record, expect: K.replay(record) });
  for (let i = 0; i < 6; i++) {
    const seed = pick.next(), base = { game: 'busylanes', rules: 'CCNG 1.0a1', seed, params: {} };
    add(`game ${i + 1} careful`, { ...base, ...play(seed, 'careful', 6000 + 1500 * i) });
    add(`game ${i + 1} hasty`, { ...base, ...play(seed, 'hasty', 6000) });
    add(`game ${i + 1} random`, { ...base, ...play(seed, 'random', 6000) });
    add(`game ${i + 1} stopped`, { ...base, ...play(seed, 'careful', 240) });
    const c = play(seed, 'hasty', 6000);
    add(`game ${i + 1} ticks after the end`, { ...base, moves: c.moves, ticks: c.ticks + 1 });
  }
  const b = { game: 'busylanes', rules: 'CCNG 1.0a1', seed: 7, params: {} };
  add('two moves at one tick', { ...b, moves: [[5, 1], [5, 2]], ticks: 10 });
  add('moves out of order', { ...b, moves: [[9, 1], [5, 1]], ticks: 12 });
  add('a move after the last tick', { ...b, moves: [[20, 1]], ticks: 10 });
  add('a move that is not one', { ...b, moves: [[3, 5]], ticks: 10 });
  add('a choice given', { ...b, params: { level: 1 }, moves: [], ticks: 1 });
  add('no ticks', { ...b, moves: [], ticks: 0 });
  add('waiting too long', { ...b, moves: [], ticks: K.SLOW + 5 });
  fs.writeFileSync(new URL('../tests/busylanes-records.json', import.meta.url), JSON.stringify({ format: 'ccng-tests-1', rules: 'CCNG 1.0a1', records }) + '\n');
  console.log(records.length, 'records');
  for (const r of records) console.log(r.name.padEnd(28), String(r.record.moves.length).padStart(4), String(r.record.ticks).padStart(6), JSON.stringify(r.expect));
}
