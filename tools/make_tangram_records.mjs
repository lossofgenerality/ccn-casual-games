// Makes tests/tangram-records.json from silhouettes made by the kernel (tg-puzzles.json, written by the kernel run on the owner's Mac
// with the cloud blocked): placements with their corners, and games of every kind with their results by the JavaScript rules.
// The kernel must give the same corners (tgPlace) and the same results (tangramReplay). Usage: node tools/make_tangram_records.mjs <tg-puzzles.json>
// © Computational Classnotes · CC BY-NC-SA 4.0
import fs from 'node:fs';
import * as T from '../games/tangram/tangram-rules.js';
import { Rng } from '../kit/rng.js';
const src = JSON.parse(fs.readFileSync(process.argv[2]));
const pick = new Rng(42);
const placements = [];
for (let piece = 0; piece <= 6; piece++) for (let k = 0; k < 8; k++) for (const flip of piece === 6 ? [0, 1] : [0]) {
  const m = [piece, k, flip, pick.below(9) - 4, pick.below(9) - 4, pick.below(9) - 4, pick.below(9) - 4];
  placements.push({ move: m, corners: T.place(m) });
}
const records = [];
const add = (name, record, outline) => records.push({ name, outline, record, expect: T.replay(record, outline) });
const sq = src.square, base = { game: 'tangram', rules: 'CCNG 1.0a1' };
add('square perfect', { ...base, seed: 1, params: { kind: 'square' }, moves: sq.solution }, sq.outline);
add('square, the small triangles swapped', { ...base, seed: 1, params: { kind: 'square' }, moves: sq.solution.map((m) => (m[0] === 4 ? [5, ...m.slice(1)] : m[0] === 5 ? [4, ...m.slice(1)] : m)) }, sq.outline);
add('square, a piece moved twice', { ...base, seed: 1, params: { kind: 'square' }, moves: [[3, 0, 0, 0, 0, 0, 0], ...sq.solution] }, sq.outline);
add('square, a piece one unit off', { ...base, seed: 1, params: { kind: 'square' }, moves: sq.solution.map((m) => (m[0] === 3 ? [3, 0, 0, 3, 0, 1, 0] : m)) }, sq.outline);
add('square, six pieces', { ...base, seed: 1, params: { kind: 'square' }, moves: sq.solution.slice(0, 6) }, sq.outline);
add('square, a flipped triangle', { ...base, seed: 1, params: { kind: 'square' }, moves: [[4, 0, 1, 0, 0, 0, 0]] }, sq.outline);
add('square, too far', { ...base, seed: 1, params: { kind: 'square' }, moves: [[4, 0, 0, 300, 0, 0, 0]] }, sq.outline);
for (const s of src.shapes) {
  add(`shape ${s.seed} perfect`, { ...base, seed: s.seed, params: { kind: 'shape' }, moves: s.solution }, s.outline);
  add(`shape ${s.seed} turned piece`, { ...base, seed: s.seed, params: { kind: 'shape' }, moves: s.solution.map((m) => (m[0] === 2 ? [2, (m[1] + 2) % 8, ...m.slice(2)] : m)) }, s.outline);
  add(`shape ${s.seed} reversed order`, { ...base, seed: s.seed, params: { kind: 'shape' }, moves: s.solution.slice().reverse() }, s.outline);
}
add('a bad kind', { ...base, seed: 1, params: { kind: 'circle' }, moves: [] }, sq.outline);
fs.writeFileSync(new URL('../tests/tangram-records.json', import.meta.url), JSON.stringify({ format: 'ccng-tests-1', rules: 'CCNG 1.0a1', placements, records }) + '\n');
console.log(placements.length, 'placements;', records.length, 'records');
for (const r of records) if (/square|101|bad/.test(r.name)) console.log(r.name, JSON.stringify(r.expect));
