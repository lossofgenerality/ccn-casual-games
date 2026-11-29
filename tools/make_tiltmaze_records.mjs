// Makes tests/tiltmaze-records.json: games of every kind, with their results by the JavaScript rules. The kernel's tiltReplay must agree.
// © Computational Classnotes · CC BY-NC-SA 4.0
import fs from 'node:fs';
import * as T from '../games/tiltmaze/tiltmaze-rules.js';
import { Rng } from '../kit/rng.js';
const pick = new Rng(20261129);
/** The way from start to goal, cell by cell (the maze is a tree, so it is the only way). */
export function way(m) {
  const n = m.n, prev = new Map([[0, -1]]), q = [0];
  while (q.length) { const k = q.shift(), r = Math.floor(k / n), c = k % n;
    [[-1, 0, 0], [0, 1, 1], [1, 0, 2], [0, -1, 3]].forEach(([dr, dc, d]) => { const j = (r + dr) * n + c + dc; if (!T.wall(m, r, c, d) && !prev.has(j)) { prev.set(j, k); q.push(j); } }); }
  const out = []; for (let k = n * n - 1; k !== -1; k = prev.get(k)) out.unshift(k); return out;
}
// careful: steers for the centre of the next cell on the way; shaky: the same with a lag and a wobble; careless: tilts at random
function play(params, seed, style, limit) {
  const s = T.start(params, seed), moves = [], w = way(s.maze), n = s.maze.n; let i = 1, cur = [0, 0], lag = 0;
  const cl = (v) => Math.max(-100, Math.min(100, v));
  while (!s.over && s.tick < limit) {
    let want = cur;
    if (style === 'careless') { if (pick.below(15) === 0) want = [pick.below(201) - 100, pick.below(201) - 100]; }
    else if (lag > 0) lag--;
    else {
      const k = w[Math.min(i, w.length - 1)], cx = (k % n) * T.CELL + 500, cy = Math.floor(k / n) * T.CELL + 500;
      if (Math.abs(cx - s.x) < 160 && Math.abs(cy - s.y) < 160 && i < w.length - 1) i++;
      want = [cl(Math.trunc((cx - s.x) / 6 - s.vx * 3)), cl(Math.trunc((cy - s.y) / 6 - s.vy * 3))];
      if (style === 'shaky') { want = [cl(want[0] + pick.below(41) - 20), cl(want[1] + pick.below(41) - 20)]; lag = pick.below(3); }
    }
    if (s.event === 'fall') i = 1;
    if (want[0] !== cur[0] || want[1] !== cur[1]) { moves.push([s.tick + 1, want[0], want[1]]); cur = want; T.step(s, want); } else T.step(s, null);
  }
  return { moves, ticks: s.tick };
}
const records = [];
const add = (name, record) => records.push({ name, record, expect: T.replay(record) });
for (const level of [1, 2, 4, 7, 10, 14, 17, 20]) {
  const seed = pick.next(), base = { game: 'tiltmaze', rules: 'CCNG 1.0a1', seed, params: { level } };
  add(`level ${level} careful`, { ...base, ...play({ level }, seed, 'careful', 30000) });
  add(`level ${level} shaky`, { ...base, ...play({ level }, seed, 'shaky', 30000) });
  add(`level ${level} careless`, { ...base, ...play({ level }, seed, 'careless', 1500) });
  const c = play({ level }, seed, 'careful', 30000);
  add(`level ${level} ticks after the end`, { ...base, moves: c.moves, ticks: c.ticks + 1 });
}
const b = { game: 'tiltmaze', rules: 'CCNG 1.0a1', seed: 7, params: { level: 1 } };
add('a tilt of 101', { ...b, moves: [[1, 101, 0]], ticks: 5 });
add('two tilts at one tick', { ...b, moves: [[2, 10, 0], [2, 0, 10]], ticks: 5 });
add('a tilt after the last tick', { ...b, moves: [[9, 10, 0]], ticks: 5 });
add('level 21', { ...b, params: { level: 21 }, moves: [], ticks: 1 });
if (process.argv[2] !== 'probe') fs.writeFileSync(new URL('../tests/tiltmaze-records.json', import.meta.url), JSON.stringify({ format: 'ccng-tests-1', rules: 'CCNG 1.0a1', records }) + '\n');
console.log(records.length, 'records');
for (const r of records) if (/careful|careless|shaky/.test(r.name)) console.log(r.name, r.record.moves.length, r.record.ticks, JSON.stringify(r.expect));
