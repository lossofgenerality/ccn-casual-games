// CCN Casual Games · Sky Flyer · the rules
// A paper plane flies on by itself; steer it up, down, left and right through 30 rings floating over the sea. Each ring flown
// through scores, more for a run of rings without a miss, and more again through the middle. The flight ends after the last ring.
// Everything runs in ticks (30 a second) with whole numbers: x across, y up (the sea at 0), z along the course; rings 6000 apart.
// The rings are drawn from the seed with xorshift32, each within reach of the last. The kernel's skyflyReplay plays the same;
// tests/skyflyer-records.json holds games whose results must agree in both.
// © Computational Classnotes · CC BY-NC-SA 4.0
import { Rng } from '../../kit/rng.js';

export const GAME = 'skyflyer';
export const TICKS_PER_SECOND = 30;
export const RINGS = 30;
export const GAP = 6000;            // between rings, along the course
export const MAX_SIDE = 60;         // the plane's fastest sideways or upward speed, a tick
export const PLANE = 100;           // the plane's size, for passing through a ring
export const X_MAX = 3000, Y_MIN = 300, Y_MAX = 3000;
export const MAX_TICKS = 30000;

export const tdiv = (a, b) => (a < 0 ? -Math.floor(-a / b) : Math.floor(a / b));
export function levelOk(p) { return !!p && Number.isInteger(p.level) && p.level >= 1 && p.level <= 20; }
export const speedOf = (level) => 180 + 8 * level;          // along the course, a tick
export const ringRadius = (level) => 520 - 10 * level;       // 510 at level 1, 320 at level 20
export const driftOf = (level) => 400 + 15 * level;          // the most a ring moves from the last, on each axis

/** The state at tick 0: the rings, drawn from the seed in order; the plane at the course's start, level, in the middle. */
export function start(params, seed) {
  if (!levelOk(params)) throw new Error('level');
  const L = params.level, rng = new Rng(seed), d = driftOf(L), rings = [];
  let x = 0, y = 1500;
  for (let i = 0; i < RINGS; i++) {
    x = Math.max(-X_MAX + 600, Math.min(X_MAX - 600, x + rng.below(2 * d + 1) - d));
    y = Math.max(Y_MIN + 400, Math.min(Y_MAX - 400, y + rng.below(2 * d + 1) - d));
    rings.push({ x, y, z: (i + 1) * GAP });
  }
  return { level: L, rings, x: 0, y: 1500, z: 0, vx: 0, vy: 0, sx: 0, sy: 0, tick: 0, next: 0, passed: 0, centres: 0, streak: 0, best: 0, points: 0, over: false, event: null };
}

export const steerOk = (v) => Number.isInteger(v) && v >= -100 && v <= 100;

/** One tick: a new steer takes effect; the plane eases toward the steered speed, moves, and is judged at a ring it reaches. */
export function step(s, steer = null) {
  if (s.over) return;
  s.tick++; s.event = null;
  if (steer) { s.sx = steer[0]; s.sy = steer[1]; }
  s.vx += tdiv(tdiv(s.sx * MAX_SIDE, 100) - s.vx, 4);
  s.vy += tdiv(tdiv(s.sy * MAX_SIDE, 100) - s.vy, 4);
  s.x = Math.max(-X_MAX, Math.min(X_MAX, s.x + s.vx));
  s.y = Math.max(Y_MIN, Math.min(Y_MAX, s.y + s.vy));
  s.z += speedOf(s.level);
  const r = s.rings[s.next];
  if (r && s.z >= r.z) {
    const R = ringRadius(s.level) - PLANE, d2 = (s.x - r.x) ** 2 + (s.y - r.y) ** 2;
    if (d2 <= R * R) {
      s.passed++; s.streak++; s.best = Math.max(s.best, s.streak);
      const centre = d2 * 9 <= R * R;                       // within a third of the way to the edge
      if (centre) s.centres++;
      s.points += 100 + 20 * (s.streak - 1) + (centre ? 50 : 0); s.event = centre ? 'centre' : 'through';
    } else { s.streak = 0; s.event = 'miss'; }
    s.next++;
    if (s.next >= RINGS) s.over = true;
  }
}

export const score = (s) => s.points;

/**
 * Replays a record: moves are [tick, sx, sy], ticks strictly rising, each steer -100 to 100; record.ticks is how many ticks were played.
 * @returns {{valid, solved, moves, optimal, score, reason, passed}}  solved: every ring flown through; optimal: the number of rings
 */
export function replay(record) {
  const out = { valid: false, solved: false, moves: 0, optimal: RINGS, score: 0, reason: '', passed: 0 };
  let s;
  try { s = start(record.params, record.seed); } catch { out.reason = 'bad parameters'; out.optimal = 0; return out; }
  const T = record.ticks;
  if (!Array.isArray(record.moves) || !Number.isInteger(T) || T < 0 || T > MAX_TICKS) { out.reason = 'no moves'; return out; }
  let k = 0;
  for (let t = 1; t <= T; t++) {
    if (s.over) { out.reason = `tick ${t} after the game ended`; return out; }
    let steer = null;
    if (k < record.moves.length) {
      const m = record.moves[k];
      if (!Array.isArray(m) || m.length !== 3 || !Number.isInteger(m[0]) || m[0] < t || !steerOk(m[1]) || !steerOk(m[2])) { out.reason = `illegal move at ${k + 1}`; return out; }
      if (m[0] === t) { steer = [m[1], m[2]]; k++; }
    }
    step(s, steer);
  }
  if (k < record.moves.length) { out.reason = `illegal move at ${k + 1}`; return out; }
  out.valid = true; out.moves = record.moves.length; out.score = score(s); out.passed = s.passed; out.solved = s.over && s.passed === RINGS;
  out.reason = s.over ? `${s.passed} of ${RINGS} rings` : 'stopped';
  return out;
}
