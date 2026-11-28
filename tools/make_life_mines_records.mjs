// Makes tests/life-records.json and tests/mines-records.json: cases with their results by the JavaScript rules.
// The CCN Cloud's kernel must give the same results (tests/GamesKernelTests.nb).
// © Computational Classnotes · CC BY-NC-SA 4.0
import fs from 'node:fs';
import * as L from '../games/life/life-rules.js';
import * as M from '../games/mines/mines-rules.js';
import { Rng } from '../kit/rng.js';
const pick = new Rng(20261128);

// ---------- Life: random boards and every pattern, run on the torus ----------
const life = [];
for (const [rows, cols, density, steps] of [[8, 8, 30, 20], [12, 20, 35, 40], [20, 12, 25, 60], [30, 30, 30, 100], [16, 16, 50, 7]]) {
  const cells = []; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (pick.below(100) < density) cells.push([r, c]);
  const res = L.run(L.fromCells(rows, cols, cells), steps);
  life.push({ name: `random ${rows}x${cols} for ${steps}`, rows, cols, cells, steps, expect: { cells: L.liveCells(res.grid), population: res.population } });
}
for (const [key, p] of Object.entries(L.PATTERNS)) {
  const rows = 40, cols = 40, cells = p.cells.map(([r, c]) => [r + 2, c + 2]);
  const res = L.run(L.fromCells(rows, cols, cells), 50);
  life.push({ name: `${key} for 50`, rows, cols, cells, steps: 50, expect: { cells: L.liveCells(res.grid), population: res.population } });
}
fs.writeFileSync(new URL('../tests/life-records.json', import.meta.url), JSON.stringify({ format: 'ccng-tests-1', rules: 'CCNG 1.0a1', cases: life }) + '\n');

// ---------- Mines: boards, and games of every kind ----------
const boards = [], records = [];
const add = (name, record) => records.push({ name, record, expect: M.replay(record) });
function perfect(b) {     // one click per open area and per lone number, after the start
  const n = b.rows * b.cols, open = new Uint8Array(n); M.uncover(b, open, b.start); const ms = [];
  for (let k = 0; k < n; k++) if (!b.mine[k] && b.count[k] === 0 && !open[k]) { ms.push([Math.floor(k / b.cols), k % b.cols]); M.uncover(b, open, k); }
  for (let k = 0; k < n; k++) if (!b.mine[k] && !open[k]) { ms.push([Math.floor(k / b.cols), k % b.cols]); M.uncover(b, open, k); }
  return ms;
}
function slow(b) {        // every safe square one by one, in reading order, skipping those already uncovered
  const n = b.rows * b.cols, open = new Uint8Array(n); M.uncover(b, open, b.start); const ms = [];
  for (let k = 0; k < n; k++) if (!b.mine[k] && !open[k] && b.count[k] > 0) { ms.push([Math.floor(k / b.cols), k % b.cols]); M.uncover(b, open, k); }
  for (let k = 0; k < n; k++) if (!b.mine[k] && !open[k]) { ms.push([Math.floor(k / b.cols), k % b.cols]); M.uncover(b, open, k); }
  return ms;
}
for (const level of Object.keys(M.LEVELS)) for (let t = 0; t < 4; t++) {
  const params = { rows: M.LEVELS[level].rows, cols: M.LEVELS[level].cols, mines: M.LEVELS[level].mines };
  const seed = pick.next(); const b = M.board(params, seed);
  boards.push({ params, seed, mines: Array.from(b.mine), counts: Array.from(b.count), start: b.start, clicksNeeded: b.start < 0 ? null : M.clicksNeeded(b) });
  const base = { game: 'mines', rules: 'CCNG 1.0a1', seed, params };
  if (b.start < 0) { add(`${level} ${t} no start`, { ...base, moves: [] }); continue; }
  add(`${level} ${t} perfect`, { ...base, moves: perfect(b) });
  add(`${level} ${t} slow`, { ...base, moves: slow(b) });
  const mk = b.mine.indexOf(1); const p = perfect(b);
  add(`${level} ${t} a mine`, { ...base, moves: p.slice(0, 2).concat([[Math.floor(mk / b.cols), mk % b.cols]]) });
  add(`${level} ${t} unfinished`, { ...base, moves: p.slice(0, 3) });
  add(`${level} ${t} after the end`, { ...base, moves: p.slice(0, 2).concat([[Math.floor(mk / b.cols), mk % b.cols], p[2] || [0, 0]]) });
  add(`${level} ${t} the start again`, { ...base, moves: [[Math.floor(b.start / b.cols), b.start % b.cols]] });
}
const s = { game: 'mines', rules: 'CCNG 1.0a1', seed: 99, params: { rows: 9, cols: 9, mines: 10 } };
add('outside the board', { ...s, moves: [[9, 0]] });
add('not whole numbers', { ...s, moves: [[1.5, 2]] });
add('bad parameters', { ...s, params: { rows: 9, cols: 9, mines: 80 }, moves: [] });
add('no moves', { ...s, moves: [] });
fs.writeFileSync(new URL('../tests/mines-records.json', import.meta.url), JSON.stringify({ format: 'ccng-tests-1', rules: 'CCNG 1.0a1', boards, records }) + '\n');
console.log(life.length, 'life cases;', boards.length, 'boards;', records.length, 'mines records');
