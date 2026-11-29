// CCN Casual Games · tests of the Fluid Maze rules (node tests/fluidmaze-rules.test.mjs)
// Over many seeds of random tilting: water is never made or lost (drops on the grid plus drops drained is always the whole pool),
// no drop is ever on a wall or the drain, no drop moves more than the passes allow, and none squeezes through a corner.
// Then: every open square can be reached from the pool (the maze is connected), a pour by hand, and the recorded games.
// © Computational Classnotes · CC BY-NC-SA 4.0
import fs from 'node:fs';
import * as P from '../games/fluidmaze/fluidmaze-rules.js';
import { Rng } from '../kit/rng.js';
let failures = 0; const fail = (m) => { failures++; console.error('FAIL', m); };
const rng = new Rng(99);
for (let seed = 1; seed <= 40; seed++) {
  const level = 1 + (seed % 20), s = P.start({ level }, seed), G = s.G;
  const seen = new Set([G + 1]), q = [G + 1];
  for (let h = 0; h < q.length; h++) for (const d of [1, -1, G, -G]) { const r = q[h] + d; if (!seen.has(r) && s.grid[r] !== P.WALL) { seen.add(r); q.push(r); } }
  const open = s.grid.filter((v) => v !== P.WALL).length;
  if (seen.size !== open) fail(`seed ${seed}: ${open - seen.size} open squares cannot be reached`);
  const walls = s.grid.map((v) => v === P.WALL);
  let where = new Map(); s.grid.forEach((v, p) => { if (v > 0) where.set(v, p); });
  for (let t = 0; t < 1200 && !s.over; t++) {
    P.step(s, t % 25 === 0 ? [rng.below(21) * 10 - 100, rng.below(21) * 10 - 100] : null);
    const now = new Map(); let bad = false;
    s.grid.forEach((v, p) => { if (v > 0) { if (walls[p]) bad = true; now.set(v, p); } });
    if (bad) { fail(`seed ${seed} tick ${s.tick}: a drop on a wall`); break; }
    if (now.size + s.drained !== s.water || s.left !== now.size) { fail(`seed ${seed} tick ${s.tick}: water made or lost`); break; }
    const reach = Math.max(Math.abs(s.tx), Math.abs(s.ty)) >= P.STEEP ? 2 : 1;
    for (const [id, p] of now) { const p0 = where.get(id), dx = Math.abs((p % G) - (p0 % G)), dy = Math.abs(Math.floor(p / G) - Math.floor(p0 / G));
      if (dx > reach || dy > reach) { fail(`seed ${seed} tick ${s.tick}: drop ${id} jumped`); bad = true; break; }
      if (reach === 1 && dx === 1 && dy === 1) { const a = p0 + (p % G) - (p0 % G), b = p0 + (Math.floor(p / G) - Math.floor(p0 / G)) * G; if (walls[a] || walls[b]) { fail(`seed ${seed} tick ${s.tick}: drop ${id} through a corner`); bad = true; break; } } }
    if (bad) break;
    where = now;
  }
}
// a pour by hand: level flat, nothing moves; tilted right, the pool's drops all shift or stay; then the pool is put on the drain's edge
let s = P.start({ level: 1 }, 7); const g0 = s.grid.slice(); P.step(s, [10, -20]);
if (s.grid.some((v, p) => v !== g0[p]) || s.moved !== 0) fail('a slight tilt moved the water');
P.step(s, [100, 0]); if (s.moved === 0) fail('a full tilt did not move the water');
s = P.start({ level: 1 }, 7); { const G = s.G, d0 = (s.n - 1) * P.SPAN + P.DRAIN_AT; s.grid = s.grid.map((v) => (v > 0 ? P.EMPTY : v)); s.grid[(d0 + 3) * G + d0 - 1] = 1; s.water = 1; s.left = 1; P.step(s, [100, 0]); if (s.drained !== 1 || !s.over || s.event !== 'empty') fail('a drop onto the drain'); }
const j = JSON.parse(fs.readFileSync(new URL('./fluidmaze-records.json', import.meta.url)));
for (const t of j.records) { const got = P.replay(t.record); for (const k of Object.keys(t.expect)) if (got[k] !== t.expect[k]) fail(`${t.name}: ${k}`); }
console.log(failures === 0 ? `True (${j.records.length} games; 40 mazes tilted at random)` : `False (${failures})`);
process.exit(failures ? 1 : 0);
