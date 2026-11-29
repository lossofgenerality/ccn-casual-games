// CCN Casual Games · Neon Slope · the rules
// A ball races down an endless track; rows of blocks stand across it, each leaving at least one way through. Steer left and right;
// touching a block ends the run. The ball goes faster as it goes. The score is how far it got.
// Everything runs in ticks (30 a second) with whole numbers: the track is 2000 units wide (-1000 to 1000), rows stand 4000 units
// apart. The rows are drawn from the seed with xorshift32, one by one as the ball nears them. The track's twists are drawing only.
// The kernel's neonReplay plays the same; tests/neonslope-records.json holds games whose results must agree in both.
// © Computational Classnotes · CC BY-NC-SA 4.0
import { Rng } from '../../kit/rng.js';

export const GAME = 'neonslope';
export const TICKS_PER_SECOND = 30;
export const HALF = 1000;          // the track runs from -HALF to HALF across
export const RADIUS = 120;         // the ball's radius
export const ROW = 4000;           // the distance between rows
export const FREE_ROWS = 4;        // the first rows are empty
export const MAX_TICKS = 30000;

export function paramsOk(p) { return !!p && typeof p === 'object' && !Array.isArray(p) && Object.keys(p).length === 0; }

/** The speed forward at a tick: 200 units, 2 more every second, at most 600. */
export const speedAt = (tick) => Math.min(600, 200 + 2 * Math.floor(tick / TICKS_PER_SECOND));

/**
 * Row i: a list of blocks [from, to] across the track. Every row keeps a safe window free, centred at c, at least 520 units wide;
 * c moves at most 500 units from one row to the next, which the ball can always steer, even at its fastest. Drawn from the seed:
 * the window's move, its width, the kind of row (one block, two blocks, a wall with only the window open, or a rest), and its blocks.
 */
function makeRow(s, i) {
  if (i < FREE_ROWS) return [];
  const level = Math.min(10, Math.floor(i / 8)), half = Math.max(260, 460 - 20 * level);
  s.centre = Math.max(-HALF + half, Math.min(HALF - half, s.centre + s.rng.below(1001) - 500));
  const lo = s.centre - half, hi = s.centre + half, kind = s.rng.below(10);
  if (kind === 0) return [];                                            // a rest
  if (kind >= 7 - Math.floor(level / 3)) {                             // a wall: only the window is open
    const out = []; if (lo > -HALF) out.push([-HALF, lo]); if (hi < HALF) out.push([hi, HALF]); return out;
  }
  const out = [], both = kind >= 4;                                     // one block, or one on each side
  const side = s.rng.below(2);
  const put = (left) => {
    const from = left ? -HALF : hi, to = left ? lo : HALF;
    if (to - from < 200) return;
    const w = Math.min(to - from, 200 + s.rng.below(300 + 40 * level)), a = from + s.rng.below(to - from - w + 1);
    out.push([a, a + w]);
  };
  if (both) { put(true); put(false); } else put(side === 0);
  return out;
}

/** The sideways speed while steering: 15 % of the forward speed (30 to 90 units a tick). */
export const sideAt = (v) => Math.floor((15 * v) / 100);

/** The state at tick 0. */
export function start(params, seed) {
  if (!paramsOk(params)) throw new Error('params');
  const s = { rng: new Rng(seed), centre: 0, x: 0, z: 0, steer: 0, tick: 0, rows: [], centres: [], over: false, hitRow: -1 };
  return s;
}

/** Row i, drawn when first needed (rows are always drawn in order, so the seed gives the same rows to everyone). */
export function row(s, i) { while (s.rows.length <= i) { s.rows.push(makeRow(s, s.rows.length)); s.centres.push(s.centre); } return s.rows[i]; }

/** A steer: -1 left, 0 straight, 1 right. */
export const steerOk = (d) => d === -1 || d === 0 || d === 1;

/** One tick: the steer (if it changes) takes effect; the ball moves sideways then forward; a row crossed is checked. */
export function step(s, steer = null) {
  if (s.over) return;
  s.tick++;
  if (steer !== null) s.steer = steer;
  const v = speedAt(s.tick);
  s.x = Math.max(-HALF + RADIUS, Math.min(HALF - RADIUS, s.x + s.steer * sideAt(v)));
  const z0 = s.z; s.z += v;
  const i = Math.floor(s.z / ROW);
  if (i > Math.floor(z0 / ROW) && i >= 1) {                          // crossed the row at z = i · ROW
    for (const [a, b] of row(s, i)) if (s.x + RADIUS > a && s.x - RADIUS < b) { s.over = true; s.hitRow = i; break; }
  }
}

/** The score: the distance in hundreds of units (one point for every 100). */
export const score = (s) => Math.floor(s.z / 100);

/**
 * Replays a record: moves are [tick, steer], ticks strictly rising, each steer -1, 0 or 1; record.ticks is how many ticks were played.
 * @returns {{valid, solved, moves, optimal, score, reason, rows}}  solved is never true: the track has no end
 */
export function replay(record) {
  const out = { valid: false, solved: false, moves: 0, optimal: 0, score: 0, reason: '', rows: 0 };
  let s;
  try { s = start(record.params, record.seed); } catch { out.reason = 'bad parameters'; return out; }
  const T = record.ticks;
  if (!Array.isArray(record.moves) || !Number.isInteger(T) || T < 0 || T > MAX_TICKS) { out.reason = 'no moves'; return out; }
  let k = 0;
  for (let t = 1; t <= T; t++) {
    if (s.over) { out.reason = `tick ${t} after the game ended`; return out; }
    let steer = null;
    if (k < record.moves.length) {
      const m = record.moves[k];
      if (!Array.isArray(m) || m.length !== 2 || !Number.isInteger(m[0]) || m[0] < t || !steerOk(m[1])) { out.reason = `illegal move at ${k + 1}`; return out; }
      if (m[0] === t) { steer = m[1]; k++; }
    }
    step(s, steer);
  }
  if (k < record.moves.length) { out.reason = `illegal move at ${k + 1}`; return out; }
  out.valid = true; out.moves = record.moves.length; out.score = score(s); out.rows = Math.floor(s.z / ROW);
  out.reason = s.over ? 'hit a block' : 'stopped';
  return out;
}
