// CCN Casual Games · tests of the Sudoku and Nonogram rules on the device (node tests/sudoku-nonogram-rules.test.mjs)
// The recorded games replay to their stored results; every perfect game scores 100 × blanks (Sudoku) or 100 × squares (Nonograms).
// © Computational Classnotes · CC BY-NC-SA 4.0
import fs from 'node:fs';
import * as S from '../games/sudoku/sudoku-rules.js';
import * as N from '../games/nonograms/nonogram-rules.js';
let failures = 0; const fail = (m) => { failures++; console.error('FAIL', m); };
const sud = JSON.parse(fs.readFileSync(new URL('./sudoku-records.json', import.meta.url)));
for (const t of sud.records) {
  const got = S.replay(t.record, t.givens);
  for (const k of Object.keys(t.expect)) if (got[k] !== t.expect[k]) fail(`${t.name}: ${k}`);
  if (t.name.endsWith('perfect') && got.score !== 100 * got.optimal) fail(`${t.name}: perfect score ${got.score}`);
}
const non = JSON.parse(fs.readFileSync(new URL('./nonogram-records.json', import.meta.url)));
for (const t of non.records) {
  const got = N.replay(t.record, t.clues);
  for (const k of Object.keys(t.expect)) if (got[k] !== t.expect[k]) fail(`${t.name}: ${k}`);
  if (t.name.endsWith('perfect') && got.score !== 100 * t.record.params.size ** 2) fail(`${t.name}: perfect score ${got.score}`);
}
if (JSON.stringify(N.clue([1, 1, 0, 1, 1, 1])) !== '[2,3]' || JSON.stringify(N.clue([0, 0])) !== '[]') fail('clue');
console.log(failures === 0 ? `True (${sud.records.length} sudoku, ${non.records.length} nonogram games)` : `False (${failures})`);
process.exit(failures ? 1 : 0);
