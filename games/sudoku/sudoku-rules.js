// CCN Casual Games · Sudoku · the rules on the device
// Puzzles are made only by the CCN Cloud (sudokuPuzzle in the kernel): each can be solved by reasoning alone, so its solution is
// unique. The device never holds the solution: a full grid that breaks no rule is the solution. The CCN Cloud's replay
// (sudokuReplay) decides the score; tests/sudoku-records.json holds games whose results must agree in both.
// © Computational Classnotes · CC BY-NC-SA 4.0

export const GAME = 'sudoku';
export const LEVELS = { easy: { name: 'Easy', givens: 40 }, medium: { name: 'Medium', givens: 32 }, hard: { name: 'Hard', givens: 24 } };

/** The grid from the CCN Cloud's string of 81 digits (0 for empty): grid[r][c]. */
export function parseGivens(s) {
  if (typeof s !== 'string' || !/^[0-9]{81}$/.test(s)) throw new Error('givens');
  return Array.from({ length: 9 }, (_, r) => Array.from({ length: 9 }, (_, c) => Number(s[r * 9 + c])));
}

/** The squares that clash: the same digit twice in a row, column or box. Returns a Set of r * 9 + c. */
export function clashes(g) {
  const bad = new Set();
  const units = [];
  for (let i = 0; i < 9; i++) {
    units.push(Array.from({ length: 9 }, (_, j) => [i, j]));
    units.push(Array.from({ length: 9 }, (_, j) => [j, i]));
    units.push(Array.from({ length: 9 }, (_, j) => [3 * Math.floor(i / 3) + Math.floor(j / 3), 3 * (i % 3) + (j % 3)]));
  }
  for (const u of units) {
    const seen = new Map();
    for (const [r, c] of u) { const d = g[r][c]; if (!d) continue; if (seen.has(d)) { bad.add(r * 9 + c); bad.add(seen.get(d)); } else seen.set(d, r * 9 + c); }
  }
  return bad;
}

/** True when every square is filled and nothing clashes. */
export function isSolved(g) {
  return g.every((row) => row.every((d) => d > 0)) && clashes(g).size === 0;
}

/** The score: floor(100 × empties² ÷ moves) when solved; a perfect game scores 100 × empties. */
export function score(empties, moves, solved) {
  return solved && moves > 0 ? Math.floor((100 * empties * empties) / moves) : 0;
}

/**
 * Replays a record against the puzzle's givens (as the device knows them). Moves are [row, col, digit], digit 0 to erase;
 * pencil notes are not moves.
 */
export function replay(record, givensString) {
  const out = { valid: false, solved: false, moves: 0, optimal: 0, score: 0, reason: '' };
  let givens;
  try { givens = parseGivens(givensString); if (!record.params || !LEVELS[record.params.level]) throw new Error('level'); } catch { out.reason = 'bad parameters'; return out; }
  const g = givens.map((r) => r.slice());
  const empties = givens.flat().filter((d) => d === 0).length; out.optimal = empties;
  if (!Array.isArray(record.moves)) { out.reason = 'no moves'; return out; }
  for (let i = 0; i < record.moves.length; i++) {
    const m = record.moves[i];
    if (isSolved(g)) { out.reason = `move ${i + 1} after the puzzle was solved`; return out; }
    if (!Array.isArray(m) || m.length !== 3 || !m.every(Number.isInteger) || m[0] < 0 || m[0] > 8 || m[1] < 0 || m[1] > 8 || m[2] < 0 || m[2] > 9 ||
        givens[m[0]][m[1]] !== 0 || g[m[0]][m[1]] === m[2]) { out.reason = `illegal move at ${i + 1}`; return out; }
    g[m[0]][m[1]] = m[2];
  }
  out.valid = true; out.moves = record.moves.length; out.solved = isSolved(g);
  out.score = score(empties, out.moves, out.solved);
  out.reason = out.solved ? 'solved' : 'not solved';
  return out;
}
