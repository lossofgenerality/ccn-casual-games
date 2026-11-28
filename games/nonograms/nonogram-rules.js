// CCN Casual Games · Nonograms · the rules on the device
// Pictures are made only by the CCN Cloud (nonoGrid, kept only when nonoSolve can solve them line by line, so each has one
// solution). The device knows only the clues: a grid whose rows and columns all match them is the solution.
// The CCN Cloud's replay (nonoReplay) decides the score; tests/nonogram-records.json holds games whose results must agree in both.
// © Computational Classnotes · CC BY-NC-SA 4.0

export const GAME = 'nonogram';
export const SIZES = { 5: 'Small: 5 × 5', 10: 'Medium: 10 × 10', 15: 'Large: 15 × 15' };

/** The clue of a line: the lengths of its runs of filled squares, e.g. [1, 1, 0, 1, 1, 1] → [2, 3]. */
export function clue(line) {
  const out = []; let run = 0;
  for (const v of line) { if (v === 1) run++; else if (run) { out.push(run); run = 0; } }
  if (run) out.push(run);
  return out;
}

/** True when every row and column of the grid matches the clues. */
export function matches(g, clues) {
  const n = g.length, same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
  for (let i = 0; i < n; i++) {
    if (!same(clue(g[i]), clues.rows[i])) return false;
    if (!same(clue(g.map((row) => row[i])), clues.cols[i])) return false;
  }
  return true;
}

/** The squares filled in the solution: the sum of the row clues. */
export function filledCount(clues) { return clues.rows.flat().reduce((a, b) => a + b, 0); }

/** The score: floor(100 × squares × filled ÷ moves) when solved; a perfect game scores 100 × squares. */
export function score(n, filled, moves, solved) {
  return solved && moves > 0 ? Math.floor((100 * n * n * filled) / moves) : 0;
}

/** Replays a record against the clues (as the device knows them). Moves are [row, col, 1 to fill or 0 to clear]; crosses are not moves. */
export function replay(record, clues) {
  const out = { valid: false, solved: false, moves: 0, optimal: 0, score: 0, reason: '' };
  const n = record.params && record.params.size;
  if (![5, 10, 15].includes(n) || !clues || clues.rows.length !== n) { out.reason = 'bad parameters'; return out; }
  const g = Array.from({ length: n }, () => new Array(n).fill(0));
  const filled = filledCount(clues); out.optimal = filled;
  if (!Array.isArray(record.moves)) { out.reason = 'no moves'; return out; }
  for (let i = 0; i < record.moves.length; i++) {
    const m = record.moves[i];
    if (matches(g, clues)) { out.reason = `move ${i + 1} after the puzzle was solved`; return out; }
    if (!Array.isArray(m) || m.length !== 3 || !m.every(Number.isInteger) || m[0] < 0 || m[0] >= n || m[1] < 0 || m[1] >= n ||
        (m[2] !== 0 && m[2] !== 1) || g[m[0]][m[1]] === m[2]) { out.reason = `illegal move at ${i + 1}`; return out; }
    g[m[0]][m[1]] = m[2];
  }
  out.valid = true; out.moves = record.moves.length; out.solved = matches(g, clues);
  out.score = score(n, filled, out.moves, out.solved);
  out.reason = out.solved ? 'solved' : 'not solved';
  return out;
}
