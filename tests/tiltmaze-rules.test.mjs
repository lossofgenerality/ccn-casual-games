// CCN Casual Games · tests of the Tilt Maze rules (node tests/tiltmaze-rules.test.mjs)
// The maze is a tree (every cell reached, by one way only); the marble never passes through a wall, over many seeds of random
// tilting; a fall and the goal by hand; then the recorded games.
// © Computational Classnotes · CC BY-NC-SA 4.0
import fs from 'node:fs';
import * as T from '../games/tiltmaze/tiltmaze-rules.js';
import { Rng } from '../kit/rng.js';
let failures = 0; const fail = (m) => { failures++; console.error('FAIL', m); };
const rng = new Rng(99);
for (let seed = 1; seed <= 60; seed++) {
  const level = 1 + (seed % 20), s = T.start({ level }, seed), m = s.maze, n = m.n;
  let openings = 0;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { if (!T.wall(m, r, c, 1)) openings++; if (!T.wall(m, r, c, 2)) openings++; }
  if (openings !== n * n - 1) fail(`seed ${seed}: not a tree (${openings} openings)`);
  if (m.holes.some((k) => m.path.includes(k) || k === 1 || k === n)) fail(`seed ${seed}: a hole on the way or by the start`);
  let cell = 0;
  for (let t = 0; t < 3000 && !s.over; t++) {
    T.step(s, t % 20 === 0 ? [rng.below(201) - 100, rng.below(201) - 100] : null);
    if (s.event === 'fall') { cell = 0; continue; }
    const now = Math.floor(s.y / T.CELL) * n + Math.floor(s.x / T.CELL);
    if (now !== cell) {
      const r = Math.floor(cell / n), c = cell % n, d = now === cell + 1 ? 1 : now === cell - 1 ? 3 : now === cell + n ? 2 : now === cell - n ? 0 : -1;
      if (d < 0 || T.wall(m, r, c, d)) { fail(`seed ${seed} tick ${t}: through a wall from ${cell} to ${now}`); break; }
      cell = now;
    }
  }
}
// a fall by hand: a hole in the next cell, and the marble rolled into it
let s = T.start({ level: 1 }, 7); s.maze.east[0][0] = false; s.maze.holes = [1];
for (let t = 0; t < 40 && !s.event; t++) T.step(s, t === 0 ? [100, 0] : null);
if (s.event !== 'fall' || s.falls !== 1 || s.x !== 500 || s.y !== 500) fail('a fall');
// the goal by hand: the marble put beside it
s = T.start({ level: 1 }, 7); s.x = (s.maze.n - 1) * 1000 + 500 - 300; s.y = (s.maze.n - 1) * 1000 + 500; T.step(s, null);
if (!s.cleared) fail('the goal');
const j = JSON.parse(fs.readFileSync(new URL('./tiltmaze-records.json', import.meta.url)));
for (const t of j.records) { const got = T.replay(t.record); for (const k of Object.keys(t.expect)) if (got[k] !== t.expect[k]) fail(`${t.name}: ${k}`); }
console.log(failures === 0 ? `True (${j.records.length} games; 60 mazes tilted at random)` : `False (${failures})`);
process.exit(failures ? 1 : 0);
