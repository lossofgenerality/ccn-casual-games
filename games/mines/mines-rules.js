// CCN Casual Games · Mines · the rules
// A board is drawn from its seed with xorshift32; the game opens with one safe square already uncovered (the square
// with no mine around it nearest the middle). The same rules are in the CCN Cloud's kernel (minesReplay and its helpers),
// which also checks that each board it gives out can be solved without guessing. tests/mines-records.json holds games
// whose results must agree in both. Whole numbers only.
// © Computational Classnotes · CC BY-NC-SA 4.0

import { Rng } from '../../kit/rng.js';

export const GAME = 'mines';
export const LEVELS = {
  easy: { name: 'Easy', rows: 9, cols: 9, mines: 10 },
  medium: { name: 'Medium', rows: 16, cols: 16, mines: 40 },
  hard: { name: 'Hard', rows: 30, cols: 16, mines: 99 },
};

/** True when the parameters make a board: 5 to 30 rows and columns, at least one mine, room for a safe start. */
export function paramsOk(p) {
  return !!p && [p.rows, p.cols, p.mines].every(Number.isInteger) && p.rows >= 5 && p.rows <= 30 && p.cols >= 5 && p.cols <= 30 &&
    p.mines >= 1 && p.mines <= p.rows * p.cols - 9;
}

/**
 * The board from its parameters and seed.
 * @returns {{rows:number, cols:number, mines:number, mine:Uint8Array, count:Uint8Array, start:number}}
 *   cells are numbered r × cols + c; count is the number of mines around each cell; start is −1 when there is no safe start
 */
export function board(params, seed) {
  if (!paramsOk(params)) throw new Error('bad parameters');
  const { rows, cols, mines } = params, n = rows * cols;
  const rng = new Rng(seed);
  const idx = Array.from({ length: n }, (_, i) => i);
  for (let i = 0; i < mines; i++) { const j = i + rng.below(n - i); [idx[i], idx[j]] = [idx[j], idx[i]]; }
  const mine = new Uint8Array(n); for (let i = 0; i < mines; i++) mine[idx[i]] = 1;
  const count = new Uint8Array(n);
  for (let k = 0; k < n; k++) for (const m of neighbours(k, rows, cols)) count[k] += mine[m];
  let start = -1, best = Infinity;
  for (let k = 0; k < n; k++) {
    if (mine[k] || count[k]) continue;
    const r = Math.floor(k / cols), c = k % cols;
    const d = (2 * r - (rows - 1)) ** 2 + (2 * c - (cols - 1)) ** 2;
    if (d < best) { best = d; start = k; }
  }
  return { rows, cols, mines, mine, count, start };
}

/** The neighbours of a cell (up to eight; the board does not wrap). */
export function neighbours(k, rows, cols) {
  const r = Math.floor(k / cols), c = k % cols, out = [];
  for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
    if (!dr && !dc) continue;
    const rr = r + dr, cc = c + dc;
    if (rr >= 0 && rr < rows && cc >= 0 && cc < cols) out.push(rr * cols + cc);
  }
  return out;
}

/** Uncovers a cell into `open` (a Uint8Array), spreading through cells with no mine around them; returns how many were uncovered. */
export function uncover(b, open, k) {
  const stack = [k]; let n = 0;
  while (stack.length) {
    const x = stack.pop();
    if (open[x] || b.mine[x]) continue;
    open[x] = 1; n++;
    if (b.count[x] === 0) for (const m of neighbours(x, b.rows, b.cols)) if (!open[m]) stack.push(m);
  }
  return n;
}

/** The fewest clicks that clear the board (3BV): its open areas, plus the numbered squares touching none. */
export function clicksNeeded(b) {
  const n = b.rows * b.cols, seen = new Uint8Array(n); let clicks = 0;
  for (let k = 0; k < n; k++) if (!b.mine[k] && b.count[k] === 0 && !seen[k]) { clicks++; uncover(b, seen, k); }
  for (let k = 0; k < n; k++) if (!b.mine[k] && !seen[k]) clicks++;
  return clicks;
}

/** The score: floor(1000 × mines × fewest clicks ÷ clicks); 0 when not cleared. The start's own area is not a click. */
export function score(mines, needed, clicks, solved) {
  if (!solved || clicks <= 0) return 0;
  return Math.floor((1000 * mines * needed) / clicks);
}

/**
 * Replays a game record, as the CCN Cloud does. Moves are the squares the player uncovered, as [row, col]; flags are not moves.
 * @returns {{valid:boolean, solved:boolean, moves:number, optimal:number, score:number, reason:string}}
 *   optimal is the fewest clicks after the start
 */
export function replay(record) {
  const out = { valid: false, solved: false, moves: 0, optimal: 0, score: 0, reason: '' };
  let b;
  try { b = board(record.params, record.seed); } catch (e) { out.reason = 'bad parameters'; return out; }
  if (b.start < 0) { out.reason = 'no safe start'; return out; }
  const n = b.rows * b.cols, open = new Uint8Array(n);
  let opened = uncover(b, open, b.start);
  out.optimal = clicksNeeded(b) - 1;
  if (!Array.isArray(record.moves)) { out.reason = 'no moves'; return out; }
  let lost = 0;
  for (let i = 0; i < record.moves.length; i++) {
    const m = record.moves[i];
    if (lost || opened === n - b.mines) { out.reason = `move ${i + 1} after the game ended`; return out; }
    if (!Array.isArray(m) || m.length !== 2 || !Number.isInteger(m[0]) || !Number.isInteger(m[1]) ||
        m[0] < 0 || m[0] >= b.rows || m[1] < 0 || m[1] >= b.cols || open[m[0] * b.cols + m[1]]) {
      out.reason = `illegal move at ${i + 1}`; return out;
    }
    const k = m[0] * b.cols + m[1];
    if (b.mine[k]) lost = i + 1; else opened += uncover(b, open, k);
  }
  out.valid = true;
  out.moves = record.moves.length;
  out.solved = !lost && opened === n - b.mines;
  out.score = score(b.mines, out.optimal, out.moves, out.solved);
  out.reason = lost ? `a mine at move ${lost}` : out.solved ? 'solved' : 'not solved';
  return out;
}
