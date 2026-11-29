// CCN Casual Games · Kirakira Hop · the rules
// Mochi (or Onigiri), a small bouncy cat of CCN's own (from CCN Voices), hops across the Kirakira Isles, floating islands above the
// clouds, to Hidamari Meadow, the safe land at the end. The creature never stops bouncing: on each landing it bounces again, in place,
// or, while the player holds "hop", forward to the next row of islands; the player steers it sideways in the air. Missing an island
// is a fall; landing where a Yamikaze (a shadow kite sweeping across a row) is, is a catch: each costs a heart, and the creature starts
// again on the main island of the row it left (the first of each row, which always leads on; the others may be dead ends). Behind it the Gloom swallows the rows one by one: caught by the Gloom, the game is over.
// Everything is whole numbers in ticks (30 a second); the isles are drawn from the seed with xorshift32. The kernel's hopReplay is to
// play the same; tests/kirakirahop-records.json holds games whose results must agree.
// © Computational Classnotes · CC BY-NC-SA 4.0
import { Rng } from '../../kit/rng.js';

export const GAME = 'kirakirahop';
export const TICKS_PER_SECOND = 30;
export const BOUNCE = 16;            // ticks of a bounce in place
export const HOP = 24;               // ticks of a hop forward to the next row
export const SIDE = 120;             // sideways speed at a full steer, a tick (2880 over a hop)
export const EDGE = 3200;            // the creature stays within -EDGE to EDGE across
export const KITE_REACH = 700;       // a Yamikaze within this of the creature as it lands catches it
export const KITE_SWEEP = 2800;      // a Yamikaze sweeps from -2800 to 2800 and back
export const DIZZY = 30;             // ticks the creature sits dizzy after a fall or a catch
export const HEARTS = 3;
export const GRACE = 150;            // the Gloom waits 5 seconds, two rows behind the start
export const MAX_TICKS = 30 * 600;
export const tdiv = (a, b) => (a < 0 ? -Math.floor(-a / b) : Math.floor(a / b));

export function levelOk(p) { return !!p && Number.isInteger(p.level) && p.level >= 1 && p.level <= 20; }
export const rowsOf = (level) => 20 + 2 * level;                 // rows of islands before Hidamari Meadow
export const widthOf = (level) => Math.max(700, 1500 - 30 * level);
export const kiteChance = (level) => Math.min(45, 10 + 2 * level); // per cent of rows (from the 3rd) with a Yamikaze
export const gloomPace = (level) => Math.max(26, 50 - level);    // ticks the Gloom takes to swallow a row

/**
 * The isles from the seed. Row 0 is the start island (centre 0, width 2400); rows 1 to n have 1 to 3 islands each: the first within
 * 2200 across of the last row's first (so every row can be reached), the others anywhere; each island has a Shizuku crystal flower
 * three times in ten. From the 3rd row, a row may have a Yamikaze: its sweep takes `period` ticks one way, starting `phase` ticks in.
 * Row n + 1 is Hidamari Meadow, the whole width.
 */
export function makeIsles(level, seed) {
  const rng = new Rng(seed), n = rowsOf(level), rows = [[{ cx: 0, w: 2400, flower: false }]], kites = [null];
  let main = 0;
  for (let k = 1; k <= n; k++) {
    const count = 1 + rng.below(3), row = [];
    main = Math.max(-2600, Math.min(2600, main + rng.below(4401) - 2200));
    for (let i = 0; i < count; i++) {
      const cx = i === 0 ? main : rng.below(5201) - 2600;
      row.push({ cx, w: widthOf(level) + rng.below(401), flower: rng.below(10) < 3 });
    }
    rows.push(row);
    let kite = null;
    if (k >= 3 && rng.below(100) < kiteChance(level)) { const period = 60 + rng.below(61); kite = { period, phase: rng.below(2 * period) }; }
    kites.push(kite);
  }
  rows.push([{ cx: 0, w: 2 * EDGE, flower: false }]); kites.push(null);
  return { n, rows, kites };
}

/** Where row k's Yamikaze is across at tick t (it sweeps there and back), or null if the row has none. */
export function kiteAt(isles, k, t) {
  const kt = isles.kites[k]; if (!kt) return null;
  const P = kt.period, u = (t + kt.phase) % (2 * P), A = KITE_SWEEP;
  return u < P ? -A + Math.floor((2 * A * u) / P) : A - Math.floor((2 * A * (u - P)) / P);
}
/** The highest row the Gloom has swallowed by tick t (-1 or less: none yet). */
export const gloomRow = (level, t) => (t < GRACE ? -2 : -2 + Math.floor((t - GRACE) / gloomPace(level)));

export function start(params, seed) {
  if (!levelOk(params)) throw new Error('level');
  const isles = makeIsles(params.level, seed);
  return { level: params.level, isles, tick: 0, row: 0, on: 0, x: 0, steer: 0, go: 0, from: 0, to: 0, t0: 0, dur: BOUNCE, dizzy: 0,
    hearts: HEARTS, best: 0, flowers: 0, taken: new Set(), score: 0, safe: false, over: false, event: null, why: '' };
}
export const steerOk = (v) => Number.isInteger(v) && v >= -100 && v <= 100;

function takeoff(s) {
  s.from = s.row; s.t0 = s.tick;
  if (s.go) { s.to = s.row + 1; s.dur = HOP; s.event = s.event || 'hop'; } else { s.to = s.row; s.dur = BOUNCE; }
}
function lose(s, what) {
  s.hearts--; s.event = what;
  const p = s.isles.rows[s.from][0]; s.row = s.from; s.on = 0; s.x = p.cx; s.dizzy = DIZZY;   // back on the row's main island
  if (s.hearts === 0) { s.over = true; s.why = what === 'fall' ? 'fell' : 'caught by a Yamikaze'; }
}

/** One tick: a new input [steer, go] takes effect; the creature moves across while in the air; on landing it bounces again. */
export function step(s, input = null) {
  if (s.over) return;
  s.tick++; s.event = null;
  if (input) { s.steer = input[0]; s.go = input[1]; }
  if (s.dizzy > 0) { s.dizzy--; if (s.dizzy === 0) takeoff(s); }
  else {
    s.x = Math.max(-EDGE, Math.min(EDGE, s.x + tdiv(s.steer * SIDE, 100)));
    if (s.tick - s.t0 === s.dur) {
      const row = s.isles.rows[s.to], i = row.findIndex((p) => 2 * Math.abs(s.x - p.cx) <= p.w), kx = kiteAt(s.isles, s.to, s.tick);
      if (i < 0) lose(s, 'fall');
      else if (kx !== null && Math.abs(s.x - kx) < KITE_REACH) lose(s, 'caught');
      else {
        s.row = s.to; s.on = i; s.event = 'land';
        if (s.row > s.best) { s.best = s.row; if (s.row <= s.isles.n) s.score += 100; }
        const key = s.row * 4 + i;
        if (row[i].flower && !s.taken.has(key)) { s.taken.add(key); s.flowers++; s.score += 50; s.event = 'flower'; }
        if (s.row === s.isles.n + 1) {
          s.safe = true; s.over = true; s.event = 'safe'; s.why = 'safe in Hidamari Meadow';
          s.score += 2000 + 500 * s.hearts + Math.max(0, 2000 - Math.floor(s.tick / 3));
        } else takeoff(s);
      }
    }
  }
  if (!s.over && s.row <= s.isles.n && gloomRow(s.level, s.tick) >= s.row) { s.over = true; s.event = 'gloom'; s.why = 'caught by the Gloom'; }
}

/**
 * Replays a record: moves are [tick, steer, go], ticks strictly rising, steer -100 to 100, go 0 or 1; record.ticks is how many ticks
 * were played (at most MAX_TICKS).
 * @returns {{valid, solved, moves, optimal, score, reason, rows, flowers}}  solved: safe in Hidamari Meadow; optimal: the rows to it
 */
export function replay(record) {
  const out = { valid: false, solved: false, moves: 0, optimal: 0, score: 0, reason: '', rows: 0, flowers: 0 };
  let s;
  try { s = start(record.params, record.seed); } catch { out.reason = 'bad parameters'; return out; }
  out.optimal = s.isles.n + 1;
  const T = record.ticks;
  if (!Array.isArray(record.moves) || !Number.isInteger(T) || T < 0 || T > MAX_TICKS) { out.reason = 'no moves'; return out; }
  let k = 0;
  for (let t = 1; t <= T; t++) {
    if (s.over) { out.reason = `tick ${t} after the game ended`; return out; }
    let input = null;
    if (k < record.moves.length) {
      const m = record.moves[k];
      if (!Array.isArray(m) || m.length !== 3 || !Number.isInteger(m[0]) || m[0] < t || !steerOk(m[1]) || (m[2] !== 0 && m[2] !== 1)) { out.reason = `illegal move at ${k + 1}`; return out; }
      if (m[0] === t) { input = [m[1], m[2]]; k++; }
    }
    step(s, input);
  }
  if (k < record.moves.length) { out.reason = `illegal move at ${k + 1}`; return out; }
  out.valid = true; out.moves = record.moves.length; out.solved = s.safe; out.score = s.score; out.rows = s.best; out.flowers = s.flowers;
  out.reason = s.over ? s.why : 'stopped';
  return out;
}
