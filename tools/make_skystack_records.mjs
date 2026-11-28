// Makes tests/skystack-records.json: games of every kind, with their results by the JavaScript rules. The kernel's skyReplay must agree.
// © Computational Classnotes · CC BY-NC-SA 4.0
import fs from 'node:fs';
import * as K from '../games/skystack/skystack-rules.js';
import { Rng } from '../kit/rng.js';
const pick = new Rng(20261128);
function clone(s) { const c = { ...s, top: s.top.slice(), rng: new Rng(1) }; c.rng.state = s.rng.state; return c; }
// careful: drops at the tick where the slab is nearest exact; shaky: within a few ticks of it; careless: drops at random ticks
function play(seed, style, limit, maxHeight = 400) {
  const s = K.start({}, seed), moves = [];
  let plan = null;
  while (!s.over && s.tick < limit && s.height < maxHeight) {
    if (plan === null) {
      if (style === 'careless') plan = s.tick + 1 + pick.below(90);
      else {
        const f = clone(s); let best = Infinity, at = 0;
        for (let k = 1; k <= 120; k++) { K.step(f, false); if (Math.abs(f.pos) < best) { best = Math.abs(f.pos); at = s.tick + k; } }
        plan = style === 'shaky' ? Math.max(s.tick + 1, at + pick.below(5) - 2) : at;
      }
    }
    const drop = s.tick + 1 === plan;
    if (drop) { moves.push(plan); plan = null; }
    K.step(s, drop);
  }
  return { moves, ticks: s.tick };
}
const records = [];
const add = (name, record) => records.push({ name, record, expect: K.replay(record) });
for (let i = 0; i < 6; i++) {
  const seed = pick.next(), base = { game: 'skystack', rules: 'CCNG 1.0a1', seed, params: {} };
  add(`game ${i + 1} careful`, { ...base, ...play(seed, 'careful', 30000, 60 + 40 * i) });
  add(`game ${i + 1} shaky`, { ...base, ...play(seed, 'shaky', 30000) });
  add(`game ${i + 1} careless`, { ...base, ...play(seed, 'careless', 30000) });
  add(`game ${i + 1} stopped`, { ...base, ...play(seed, 'shaky', 200) });
  const c = play(seed, 'careless', 30000);
  add(`game ${i + 1} ticks after the end`, { ...base, moves: c.moves, ticks: c.ticks + 1 });
}
const b = { game: 'skystack', rules: 'CCNG 1.0a1', seed: 7, params: {} };
add('two drops at one tick', { ...b, moves: [5, 5], ticks: 10 });
add('drops out of order', { ...b, moves: [9, 5], ticks: 12 });
add('a drop after the last tick', { ...b, moves: [20], ticks: 10 });
add('a choice given', { ...b, params: { level: 1 }, moves: [], ticks: 1 });
add('no ticks', { ...b, moves: [], ticks: 0 });
fs.writeFileSync(new URL('../tests/skystack-records.json', import.meta.url), JSON.stringify({ format: 'ccng-tests-1', rules: 'CCNG 1.0a1', records }) + '\n');
console.log(records.length, 'records');
for (const r of records) if (/careful|careless|shaky/.test(r.name)) console.log(r.name, r.record.moves.length, r.record.ticks, JSON.stringify(r.expect));
