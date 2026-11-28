// CCN Casual Games · Snake · the rules
// The game moves in ticks. The snake starts with three squares in the middle, heading right; each tick its head moves one square.
// A turn is recorded as [tick, direction] and takes effect at that tick. Food appears on an empty square drawn from the seed.
// Hitting a wall or the snake's own body ends the game; the square the tail is leaving is free unless the snake is eating.
// The kernel's snakeReplay plays the same; tests/snake-records.json holds games whose results must agree in both.
// © Computational Classnotes · CC BY-NC-SA 4.0
import { Rng } from '../../kit/rng.js';

export const GAME = 'snake';
export const SIZES = { 15: 'Small: 15 × 15', 20: 'Large: 20 × 20' };
export const DELTA = [[-1, 0], [0, 1], [1, 0], [0, -1]];    // 0 up, 1 right, 2 down, 3 left
export const MAX_TICKS = 20000;

/** The starting state from the parameters and seed. */
export function start(params, seed) {
  const n = params && params.size;
  if (n !== 15 && n !== 20) throw new Error('size');
  const m = Math.floor(n / 2);
  const s = { n, body: [[m, m], [m, m - 1], [m, m - 2]], dir: 1, rng: new Rng(seed), food: null, eaten: 0, over: false, tick: 0 };
  placeFood(s);
  return s;
}

/** Places food on an empty square, in reading order, drawn from the generator; none when the board is full. */
export function placeFood(s) {
  const busy = new Set(s.body.map(([r, c]) => r * s.n + c)), empty = [];
  for (let k = 0; k < s.n * s.n; k++) if (!busy.has(k)) empty.push(k);
  if (!empty.length) { s.food = null; return; }
  const k = empty[s.rng.below(empty.length)];
  s.food = [Math.floor(k / s.n), k % s.n];
}

/** True when the direction is a real turn: neither straight on nor straight back. */
export function isTurn(s, dir) { return [0, 1, 2, 3].includes(dir) && dir !== s.dir && (dir + 2) % 4 !== s.dir; }

/** One tick: turns if asked, moves, eats or dies. */
export function step(s, turn = null) {
  if (turn !== null) s.dir = turn;
  s.tick++;
  const [hr, hc] = s.body[0], [dr, dc] = DELTA[s.dir], head = [hr + dr, hc + dc];
  const eats = s.food && head[0] === s.food[0] && head[1] === s.food[1];
  const body = eats ? s.body : s.body.slice(0, -1);
  if (head[0] < 0 || head[0] >= s.n || head[1] < 0 || head[1] >= s.n || body.some(([r, c]) => r === head[0] && c === head[1])) { s.over = true; return; }
  s.body = [head, ...body];
  if (eats) { s.eaten++; placeFood(s); if (!s.food) s.over = true; }
}

/**
 * Replays a record: moves are [tick, direction], ticks rising; record.ticks is how many ticks were played.
 * @returns {{valid, solved, moves, optimal, score, reason}}  solved means the game ended; score is 10 for each food eaten
 */
export function replay(record) {
  const out = { valid: false, solved: false, moves: 0, optimal: 0, score: 0, reason: '' };
  let s;
  try { s = start(record.params, record.seed); } catch { out.reason = 'bad parameters'; return out; }
  const T = record.ticks;
  if (!Array.isArray(record.moves) || !Number.isInteger(T) || T < 0 || T > MAX_TICKS) { out.reason = 'no moves'; return out; }
  let i = 0;
  for (let t = 1; t <= T; t++) {
    if (s.over) { out.reason = `tick ${t} after the game ended`; return out; }
    let turn = null;
    if (i < record.moves.length) {
      const m = record.moves[i];
      if (!Array.isArray(m) || m.length !== 2 || !Number.isInteger(m[0]) || m[0] < t) { out.reason = `illegal move at ${i + 1}`; return out; }
      if (m[0] === t) { if (!isTurn(s, m[1])) { out.reason = `illegal move at ${i + 1}`; return out; } turn = m[1]; i++; }
    }
    step(s, turn);
  }
  if (i < record.moves.length) { out.reason = `illegal move at ${i + 1}`; return out; }
  out.valid = true; out.moves = record.moves.length; out.solved = s.over; out.score = 10 * s.eaten;
  out.reason = s.over ? 'the game ended' : 'stopped';
  return out;
}
