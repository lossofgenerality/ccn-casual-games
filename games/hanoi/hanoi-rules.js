// CCN Casual Games · Tower of Hanoi · the rules
// The same rules are written in Wolfram in ff_gameskernel.nb (hanoiReplay and its helpers);
// tests/hanoi-records.json holds recorded games whose results must agree in both.
// Whole numbers only: no floating point is used anywhere in these rules.
// © Computational Classnotes · CC BY-NC-SA 4.0

import { Rng } from '../../kit/rng.js';

export const GAME = 'hanoi';
export const MIN_DISCS = 3;
export const MAX_DISCS = 8;
export const TARGET = 2;           // pegs are 0 (left), 1 (middle), 2 (right)

/**
 * The starting position.
 * @param {number} discs  number of discs, 3 to 8
 * @param {'classic'|'scrambled'} start  'classic': all discs on peg 0; 'scrambled': drawn from the seed
 * @param {number} seed  1 to 2^32 - 1 (used only when scrambled)
 * @returns {number[]} pos, where pos[d - 1] is the peg of disc d (disc 1 the smallest)
 */
export function startPosition(discs, start, seed) {
  checkParams(discs, start);
  if (start === 'classic') return new Array(discs).fill(0);
  const rng = new Rng(seed);
  for (;;) {
    const pos = new Array(discs);
    for (let d = discs; d >= 1; d--) pos[d - 1] = rng.next() % 3;
    if (!isSolved(pos)) return pos;   // a position already solved is drawn again
  }
}

/** True when every disc is on the target peg. */
export function isSolved(pos) {
  return pos.every((p) => p === TARGET);
}

/** The smallest disc on a peg, or 0 when the peg is empty. */
export function topDisc(pos, peg) {
  for (let d = 1; d <= pos.length; d++) if (pos[d - 1] === peg) return d;
  return 0;
}

/** True when moving the top disc of peg `from` onto peg `to` is allowed. */
export function isLegal(pos, from, to) {
  if (!isPeg(from) || !isPeg(to) || from === to) return false;
  const a = topDisc(pos, from);
  if (a === 0) return false;
  const b = topDisc(pos, to);
  return b === 0 || a < b;
}

/** The position after a legal move (a new array; `pos` is not changed). */
export function applyMove(pos, from, to) {
  if (!isLegal(pos, from, to)) throw new Error(`illegal move ${from}→${to}`);
  const next = pos.slice();
  next[topDisc(pos, from) - 1] = to;
  return next;
}

/** The fewest moves from `pos` to all discs on peg `target`. */
export function optimalMoves(pos, target = TARGET) {
  let t = target;
  let moves = 0;
  for (let k = pos.length; k >= 1; k--) {
    if (pos[k - 1] === t) continue;
    moves += 2 ** (k - 1);          // move disc k, after clearing the k - 1 smaller discs
    t = 3 - pos[k - 1] - t;         // the smaller discs must first gather on the third peg
  }
  return moves;
}

/** One best next move from `pos`, as [from, to], or null when solved. */
export function nextOptimalMove(pos, target = TARGET) {
  let t = target;
  let k = pos.length;
  // find the largest disc not yet where it must go
  for (; k >= 1; k--) {
    if (pos[k - 1] !== t) break;
  }
  if (k === 0) return null;
  for (;;) {
    // disc k must go to t; the discs smaller than k must gather on the third peg
    const other = 3 - pos[k - 1] - t;
    let j = k - 1;
    for (; j >= 1; j--) if (pos[j - 1] !== other) break;
    if (j === 0) return [pos[k - 1], t];
    t = other;
    k = j;
  }
}

/**
 * The score of a finished game: floor(1000 × discs × optimal ÷ moves); 0 when not solved.
 * The perfect game of 5 discs scores 5000.
 */
export function score(discs, optimal, moves, solved) {
  if (!solved || moves <= 0) return 0;
  return Math.floor((1000 * discs * optimal) / moves);
}

/**
 * Replays a game record, as the CCN Cloud does.
 * @param {{seed:number, params:{discs:number, start:string}, moves:number[][]}} record
 * @returns {{valid:boolean, solved:boolean, moves:number, optimal:number, score:number, reason:string}}
 */
export function replay(record) {
  const out = { valid: false, solved: false, moves: 0, optimal: 0, score: 0, reason: '' };
  let pos;
  try {
    const { discs, start } = record.params;
    pos = startPosition(discs, start, record.seed);
    out.optimal = optimalMoves(pos);
  } catch (e) {
    out.reason = 'bad parameters';
    return out;
  }
  if (!Array.isArray(record.moves)) { out.reason = 'no moves'; return out; }
  for (let i = 0; i < record.moves.length; i++) {
    const m = record.moves[i];
    if (isSolved(pos)) { out.reason = `move ${i + 1} after the puzzle was solved`; return out; }
    if (!Array.isArray(m) || m.length !== 2 || !isLegal(pos, m[0], m[1])) {
      out.reason = `illegal move at ${i + 1}`;
      return out;
    }
    pos = applyMove(pos, m[0], m[1]);
  }
  out.valid = true;
  out.moves = record.moves.length;
  out.solved = isSolved(pos);
  out.score = score(record.params.discs, out.optimal, out.moves, out.solved);
  out.reason = out.solved ? 'solved' : 'not solved';
  return out;
}

function isPeg(p) { return p === 0 || p === 1 || p === 2; }

function checkParams(discs, start) {
  if (!Number.isInteger(discs) || discs < MIN_DISCS || discs > MAX_DISCS) throw new Error('discs');
  if (start !== 'classic' && start !== 'scrambled') throw new Error('start');
}
