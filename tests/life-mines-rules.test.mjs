// CCN Casual Games · tests of the Game of Life and Mines rules (node tests/life-mines-rules.test.mjs)
// 1. Life: known behaviour (a blinker returns after 2, a glider moves one square diagonally in 4) and the recorded cases.
// 2. Mines: the recorded boards and games; every perfect game scores 1000 × mines; no board has a mine at its start.
// © Computational Classnotes · CC BY-NC-SA 4.0
import fs from 'node:fs';
import * as L from '../games/life/life-rules.js';
import * as M from '../games/mines/mines-rules.js';
let failures = 0; const fail = (m) => { failures++; console.error('FAIL', m); };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const blink = L.fromCells(10, 10, [[5, 4], [5, 5], [5, 6]]);
if (!same(L.liveCells(L.run(blink, 2).grid), L.liveCells(blink))) fail('blinker');
const gl = L.fromCells(10, 10, L.PATTERNS.glider.cells);
if (!same(L.liveCells(L.run(gl, 4).grid), L.PATTERNS.glider.cells.map(([r, c]) => [r + 1, c + 1]).sort((a, b) => a[0] - b[0] || a[1] - b[1]))) fail('glider');
const life = JSON.parse(fs.readFileSync(new URL('./life-records.json', import.meta.url)));
for (const t of life.cases) { const r = L.run(L.fromCells(t.rows, t.cols, t.cells), t.steps); if (!same(L.liveCells(r.grid), t.expect.cells) || !same(r.population, t.expect.population)) fail(t.name); }
const mines = JSON.parse(fs.readFileSync(new URL('./mines-records.json', import.meta.url)));
for (const t of mines.boards) {
  const b = M.board(t.params, t.seed);
  if (!same(Array.from(b.mine), t.mines) || !same(Array.from(b.count), t.counts) || b.start !== t.start) fail('board ' + t.seed);
  if (b.start >= 0 && b.mine[b.start]) fail('mine at start');
}
for (const r of mines.records) {
  const got = M.replay(r.record);
  for (const k of Object.keys(r.expect)) if (got[k] !== r.expect[k]) fail(`${r.name}: ${k} ${got[k]} vs ${r.expect[k]}`);
  if (r.name.endsWith('perfect') && got.score !== 1000 * r.record.params.mines) fail(`${r.name}: perfect score ${got.score}`);
}
console.log(failures === 0 ? `True (${life.cases.length} life cases, ${mines.boards.length} boards, ${mines.records.length} mines games)` : `False (${failures})`);
process.exit(failures ? 1 : 0);
