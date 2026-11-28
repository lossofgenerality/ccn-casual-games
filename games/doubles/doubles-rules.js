// CCN Casual Games · Doubles (CCN's sliding-number game) · the rules
// A 4 × 4 board; each move slides every tile one way, equal tiles meeting merge once; then a new tile (2, or 4 one time in ten)
// appears on an empty square, both drawn from the seed with xorshift32. The kernel's doublesReplay plays the same;
// tests/doubles-records.json holds games whose results must agree in both. Whole numbers only.
// © Computational Classnotes · CC BY-NC-SA 4.0
import { Rng } from '../../kit/rng.js';

export const GAME = 'doubles';
export const N = 4;
export const DIRS = ['up', 'right', 'down', 'left'];   // moves are 0 to 3

/** The lines of the board in the order tiles slide towards their first square, for a direction. */
function lines(dir) {
  const out = [];
  for (let i = 0; i < N; i++) {
    const l = [];
    for (let j = 0; j < N; j++) {
      if (dir === 0) l.push(j * N + i); else if (dir === 2) l.push((N - 1 - j) * N + i);
      else if (dir === 3) l.push(i * N + j); else l.push(i * N + (N - 1 - j));
    }
    out.push(l);
  }
  return out;
}

/** Slides the board one way: {board, gained, moved}; the board given is not changed. */
export function slide(board, dir) {
  const b = board.slice(); let gained = 0, moved = false;
  for (const l of lines(dir)) {
    const vals = l.map((k) => b[k]).filter((v) => v);
    const out = [];
    for (let i = 0; i < vals.length; i++) {
      if (i + 1 < vals.length && vals[i] === vals[i + 1]) { out.push(2 * vals[i]); gained += 2 * vals[i]; i++; } else out.push(vals[i]);
    }
    while (out.length < N) out.push(0);
    l.forEach((k, i) => { if (b[k] !== out[i]) moved = true; b[k] = out[i]; });
  }
  return { board: b, gained, moved };
}

/** A new tile on an empty square: which square and which tile both drawn from rng. */
export function spawn(board, rng) {
  const empty = []; board.forEach((v, k) => { if (!v) empty.push(k); });
  if (!empty.length) return;
  const k = empty[rng.below(empty.length)];
  board[k] = rng.below(10) < 9 ? 2 : 4;
}

/** The starting board and the generator, from the seed. */
export function start(seed) {
  const rng = new Rng(seed), board = new Array(N * N).fill(0);
  spawn(board, rng); spawn(board, rng);
  return { board, rng };
}

/** True when no move changes the board. */
export function isOver(board) { return [0, 1, 2, 3].every((d) => !slide(board, d).moved); }

/**
 * Replays a record, as the CCN Cloud does. Moves are 0 up, 1 right, 2 down, 3 left.
 * @returns {{valid, solved, moves, optimal, score, best, reason}}  solved means no move is left; score is the total of merged tiles
 */
export function replay(record) {
  const out = { valid: false, solved: false, moves: 0, optimal: 0, score: 0, best: 0, reason: '' };
  let g;
  try { g = start(record.seed); } catch { out.reason = 'bad parameters'; return out; }
  if (!Array.isArray(record.moves)) { out.reason = 'no moves'; return out; }
  let score = 0;
  for (let i = 0; i < record.moves.length; i++) {
    const m = record.moves[i];
    if (isOver(g.board)) { out.reason = `move ${i + 1} after the game ended`; return out; }
    if (![0, 1, 2, 3].includes(m)) { out.reason = `illegal move at ${i + 1}`; return out; }
    const r = slide(g.board, m);
    if (!r.moved) { out.reason = `illegal move at ${i + 1}`; return out; }
    g.board = r.board; score += r.gained; spawn(g.board, g.rng);
  }
  out.valid = true; out.moves = record.moves.length; out.solved = isOver(g.board);
  out.score = score; out.best = Math.max(...g.board);
  out.reason = out.solved ? 'no move left' : 'stopped';
  return out;
}
