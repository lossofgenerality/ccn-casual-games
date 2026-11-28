// CCN Casual Games · Sky Stack · the rules
// Slabs slide in over the top of a stack, by turns along one way and the other; tap to drop. The part that overhangs is cut off and
// falls; the rest stays, and the next slab is that size. Dropped close enough to exactly on top (a perfect drop), nothing is cut.
// A slab dropped wholly beside the stack ends the game.
// Everything runs in ticks (30 a second) with whole numbers: the first slab is 1000 by 1000 units. The side each slab comes from and
// a little of its speed are drawn from the seed with xorshift32. The kernel's skyReplay plays the same; tests/skystack-records.json
// holds games whose results must agree in both.
// © Computational Classnotes · CC BY-NC-SA 4.0
import { Rng } from '../../kit/rng.js';

export const GAME = 'skystack';
export const TICKS_PER_SECOND = 30;
export const BASE = 1000;          // the first slab's side, in units
export const REACH = 1500;         // a sliding slab goes this far either side of the stack's centre line, then turns back
export const PERFECT = 15;         // a drop this close to exact counts as exact
export const MAX_TICKS = 30000;

/** Sky Stack has no choices: params is {}. */
export function paramsOk(p) { return !!p && typeof p === 'object' && !Array.isArray(p) && Object.keys(p).length === 0; }

/** The next slab: it slides along the other way from the last, from a side drawn from the seed, a little faster as the stack grows. */
function nextSlab(s) {
  s.axis = 1 - s.axis;
  const side = s.rng.below(2) === 0 ? -1 : 1;
  s.pos = side * REACH; s.dir = -side;
  s.speed = 40 + Math.min(40, 2 * Math.floor(s.height / 4)) + s.rng.below(10);
}

/** The state at tick 0. top is the top slab: [x0, x1, z0, z1] in units; axis 0 slides along x, 1 along z; pos is the sliding slab's
 *  offset from the top slab along its axis. */
export function start(params, seed) {
  if (!paramsOk(params)) throw new Error('params');
  const rng = new Rng(seed);
  const s = { rng, colour: rng.below(6), top: [0, BASE, 0, BASE], height: 0, axis: 1, pos: 0, dir: 1, speed: 0,
    tick: 0, perfects: 0, streak: 0, over: false, cut: null };
  nextSlab(s);
  return s;
}

/** One tick: the slab slides (turning back at the ends); then, if dropped, it lands: cut, kept, or lost. */
export function step(s, drop = false) {
  s.tick++; s.cut = null;
  s.pos += s.dir * s.speed;
  if (s.pos > REACH) { s.pos = 2 * REACH - s.pos; s.dir = -1; }
  if (s.pos < -REACH) { s.pos = -2 * REACH - s.pos; s.dir = 1; }
  if (!drop || s.over) return;
  const a = s.axis * 2, size = s.top[a + 1] - s.top[a];
  let d = s.pos;
  if (Math.abs(d) <= PERFECT) { d = 0; s.perfects++; s.streak++; } else s.streak = 0;
  const keep = size - Math.abs(d);
  if (keep <= 0) { s.over = true; s.cut = { lost: true }; return; }
  const lo = s.top[a] + d, hi = s.top[a + 1] + d;             // where the dropped slab lies along its axis
  const top = s.top.slice(); top[a] = Math.max(lo, s.top[a]); top[a + 1] = Math.min(hi, s.top[a + 1]);
  s.cut = d === 0 ? { perfect: true } : { from: d > 0 ? top[a + 1] : lo, to: d > 0 ? hi : top[a] };
  s.top = top; s.height++;
  nextSlab(s);
}

/** The score: 10 for each slab kept, and 5 more for each perfect drop. */
export function score(s) { return 10 * s.height + 5 * s.perfects; }

/**
 * Replays a record: moves are the ticks at which slabs were dropped, strictly rising; record.ticks is how many ticks were played.
 * @returns {{valid, solved, moves, optimal, score, reason, height, perfects}}  solved is never true: the stack has no end
 */
export function replay(record) {
  const out = { valid: false, solved: false, moves: 0, optimal: 0, score: 0, reason: '', height: 0, perfects: 0 };
  let s;
  try { s = start(record.params, record.seed); } catch { out.reason = 'bad parameters'; return out; }
  const T = record.ticks;
  if (!Array.isArray(record.moves) || !Number.isInteger(T) || T < 0 || T > MAX_TICKS) { out.reason = 'no moves'; return out; }
  let i = 0;
  for (let t = 1; t <= T; t++) {
    if (s.over) { out.reason = `tick ${t} after the game ended`; return out; }
    let drop = false;
    if (i < record.moves.length) {
      const m = record.moves[i];
      if (!Number.isInteger(m) || m < t) { out.reason = `illegal move at ${i + 1}`; return out; }
      if (m === t) { drop = true; i++; }
    }
    step(s, drop);
  }
  if (i < record.moves.length) { out.reason = `illegal move at ${i + 1}`; return out; }
  out.valid = true; out.moves = record.moves.length; out.score = score(s); out.height = s.height; out.perfects = s.perfects;
  out.reason = s.over ? 'missed' : 'stopped';
  return out;
}
