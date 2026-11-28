// Makes tests/sudoku-records.json and tests/nonogram-records.json from puzzles made by the kernel (sn-puzzles.json, written by
// the kernel run on the owner's Mac with the cloud blocked): games of every kind, with their results by the JavaScript rules.
// The kernel's own replays must give the same (tests/GamesKernelTests.nb). Usage: node tools/make_sudoku_nonogram_records.mjs <sn-puzzles.json>
// © Computational Classnotes · CC BY-NC-SA 4.0
import fs from 'node:fs';
import * as S from '../games/sudoku/sudoku-rules.js';
import * as N from '../games/nonograms/nonogram-rules.js';
const src = JSON.parse(fs.readFileSync(process.argv[2]));
const sud = [], non = [];
for (const p of src.sudoku) {
  const givens = p.givens.flat().join(''), sol = p.solution;
  const base = { game: 'sudoku', rules: 'CCNG 1.0a1', seed: p.seed, params: { level: p.level } };
  const blanks = []; p.givens.forEach((row, r) => row.forEach((d, c) => { if (!d) blanks.push([r, c, sol[r][c]]); }));
  const add = (name, moves) => sud.push({ name, givens, record: { ...base, moves }, expect: S.replay({ ...base, moves }, givens) });
  add(`${p.level} ${p.seed} perfect`, blanks);
  const wrong = blanks.slice(0, 3).map(([r, c, d]) => [r, c, (d % 9) + 1]);
  add(`${p.level} ${p.seed} three corrected`, wrong.concat(blanks));
  add(`${p.level} ${p.seed} erased and refilled`, [[blanks[0][0], blanks[0][1], 5 === blanks[0][2] ? 6 : 5], [blanks[0][0], blanks[0][1], 0]].concat(blanks));
  add(`${p.level} ${p.seed} unfinished`, blanks.slice(0, 10));
  add(`${p.level} ${p.seed} after the end`, blanks.concat([[blanks[0][0], blanks[0][1], 0]]));
  const gv = p.givens.flat().findIndex((d) => d > 0);
  add(`${p.level} ${p.seed} on a given`, [[Math.floor(gv / 9), gv % 9, 1]]);
  add(`${p.level} ${p.seed} same digit twice`, [blanks[0], blanks[0]]);
}
for (const p of src.nonogram) {
  const n = p.size, g = p.grid, clues = p.clues;
  const base = { game: 'nonogram', rules: 'CCNG 1.0a1', seed: p.seed, params: { size: n } };
  const fills = []; g.forEach((row, r) => row.forEach((v, c) => { if (v) fills.push([r, c, 1]); }));
  const empty = []; g.forEach((row, r) => row.forEach((v, c) => { if (!v) empty.push([r, c]); }));
  const add = (name, moves) => non.push({ name, clues, record: { ...base, moves }, expect: N.replay({ ...base, moves }, clues) });
  add(`${n} ${p.seed} perfect`, fills);
  add(`${n} ${p.seed} two mistakes undone`, empty.slice(0, 2).map(([r, c]) => [r, c, 1]).concat(empty.slice(0, 2).map(([r, c]) => [r, c, 0]), fills));
  add(`${n} ${p.seed} unfinished`, fills.slice(0, 3));
  add(`${n} ${p.seed} after the end`, fills.concat([[fills[0][0], fills[0][1], 0]]));
  add(`${n} ${p.seed} clear an empty square`, [[empty[0][0], empty[0][1], 0]]);
  add(`${n} ${p.seed} outside`, [[n, 0, 1]]);
}
fs.writeFileSync(new URL('../tests/sudoku-records.json', import.meta.url), JSON.stringify({ format: 'ccng-tests-1', rules: 'CCNG 1.0a1', records: sud }) + '\n');
fs.writeFileSync(new URL('../tests/nonogram-records.json', import.meta.url), JSON.stringify({ format: 'ccng-tests-1', rules: 'CCNG 1.0a1', records: non }) + '\n');
console.log(sud.length, 'sudoku records;', non.length, 'nonogram records');
