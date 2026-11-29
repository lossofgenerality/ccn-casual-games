// Makes tests/blockbreaker-records.json: games of every kind, with their results by the JavaScript rules. The kernel's breakReplay must agree.
// © Computational Classnotes · CC BY-NC-SA 4.0
import fs from 'node:fs';
import * as B from '../games/blockbreaker/blockbreaker-rules.js';
import { Rng } from '../kit/rng.js';
const pick = new Rng(20261129);
const clone = (s) => ({ ...s, bricks: s.bricks.map((b) => ({ ...b })) });
/** Where the ball will cross the paddle's line, found by playing the ball on (the paddle held still) in a copy. */
function landing(s) { const c = clone(s); c.dir = 0; for (let i = 0; i < 600; i++) { B.step(c, 0); if (c.serving || c.over) return null; if (c.event === 'paddle' || c.y - B.RADIUS < B.PADDLE_Y) return c.x; } return null; }
// careful: meets the ball where it lands, with a part of the paddle chosen in turn; clumsy: the same, late; careless: moves at random
function play(params, seed, style, limit) {
  const s = B.start(params, seed), moves = []; let cur = 0, aim = 0, target = null, lag = 0;
  const pw = B.paddleWidth(s.level);
  while (!s.over && s.tick < limit) {
    let want = cur;
    if (style === 'careless') { if (pick.below(8) === 0) want = pick.below(3) - 1; }
    else {
      if (s.event === 'paddle' || s.event === 'serve') { target = null; aim = 1 + pick.below(6); }
      if (s.vy < 0 && target === null) { const x = landing(s); if (x !== null) target = x - (aim + 0.5) * pw / 8 + pw / 2; if (style === 'clumsy') lag = pick.below(14); }
      if (lag > 0) { lag--; want = 0; }
      else if (target !== null) { const d = target - s.px; want = Math.abs(d) < B.PADDLE_SPEED / 2 ? 0 : Math.sign(d); }
      else want = 0;
    }
    if (want !== cur) { moves.push([s.tick + 1, want]); cur = want; B.step(s, want); } else B.step(s, null);
  }
  return { moves, ticks: s.tick };
}
const records = [];
const add = (name, record) => records.push({ name, record, expect: B.replay(record) });
for (const level of [1, 3, 6, 10, 15, 20]) {
  const seed = pick.next(), base = { game: 'blockbreaker', rules: 'CCNG 1.0a1', seed, params: { level } };
  add(`level ${level} careful`, { ...base, ...play({ level }, seed, 'careful', 30000) });
  add(`level ${level} clumsy`, { ...base, ...play({ level }, seed, 'clumsy', 30000) });
  add(`level ${level} careless`, { ...base, ...play({ level }, seed, 'careless', 30000) });
  add(`level ${level} stopped`, { ...base, ...play({ level }, seed, 'careful', 300) });
  const c = play({ level }, seed, 'careless', 30000);
  add(`level ${level} ticks after the end`, { ...base, moves: c.moves, ticks: c.ticks + 1 });
}
const b = { game: 'blockbreaker', rules: 'CCNG 1.0a1', seed: 7, params: { level: 1 } };
add('a move of 2', { ...b, moves: [[1, 2]], ticks: 5 });
add('two moves at one tick', { ...b, moves: [[2, 1], [2, -1]], ticks: 5 });
add('a move after the last tick', { ...b, moves: [[9, 1]], ticks: 5 });
add('level 21', { ...b, params: { level: 21 }, moves: [], ticks: 1 });
if (process.argv[2] !== 'probe') fs.writeFileSync(new URL('../tests/blockbreaker-records.json', import.meta.url), JSON.stringify({ format: 'ccng-tests-1', rules: 'CCNG 1.0a1', records }) + '\n');
console.log(records.length, 'records');
for (const r of records) if (/careful|careless|clumsy/.test(r.name)) console.log(r.name, r.record.moves.length, r.record.ticks, JSON.stringify(r.expect));
