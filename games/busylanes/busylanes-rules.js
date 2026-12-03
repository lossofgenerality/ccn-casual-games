// CCN Casual Games · Busy Lanes · the rules
// The CCN tile, come alive, hops forward across rows of grass (trees stand in the way), roads (cars and lorries) and rivers (logs to
// ride). The rows are drawn from the seed, in order, as far as needed. Everything is in whole numbers: places in thousandths of a
// cell, time in ticks (30 a second). A car's or a log's place at tick t is worked out directly from t (no stepping), so the rows are
// the same at any tick on any device. Moves are [tick, d], d: 1 forward, 2 right, 3 back, 4 left, at most one a tick.
// The kernel's busyReplay (kernel/busylanes.wl) plays the same; tests/busylanes-records.json holds games whose results must agree.
// © Computational Classnotes · CC BY-NC-SA 4.0
import { Rng } from '../../kit/rng.js';

export const GAME = 'busylanes';
export const TICKS_PER_SECOND = 30;
export const W = 4;                  // the columns are -W … W
export const CELL = 1000;            // a cell, in thousandths
export const WRAP = 18000;           // each lane's pattern repeats every 18 cells
export const HALF = 300;             // half the hopper's width, for being hit
export const EDGE = W * CELL + 500;  // carried past this on a log: lost
export const SLOW = 300;             // 10 s without going further: too slow
export const BACK = 3;               // at most 3 rows behind the furthest reached
export const AHEAD = 20;             // rows made ready ahead of the hopper
export const MAX_TICKS = 18000;      // 10 minutes
export const MOVES = { 1: [0, 1], 2: [1, 0], 3: [0, -1], 4: [-1, 0] };

export function paramsOk(p) { return !!p && typeof p === 'object' && !Array.isArray(p) && Object.keys(p).length === 0; }

/** The place, at tick t, of a thing on a lane: off + dir·speed·t, brought into -WRAP/2 … WRAP/2 (whole numbers only). */
export function placeAt(lane, off, t) { const a = off + lane.dir * lane.speed * t + WRAP / 2; return (((a % WRAP) + WRAP) % WRAP) - WRAP / 2; }

/** The nearest cell's centre to a place (half-way goes up, as Floor[(x + 500)/1000]·1000 does in the kernel). */
export const snap = (x) => Math.floor((x + CELL / 2) / CELL) * CELL;

/** Row r, drawn from the generator in order. Rows 0 and 1 are bare grass and draw nothing. */
function makeRow(rng, r) {
  if (r < 2) return { kind: 'grass', trees: [] };
  const d = Math.min(10, Math.floor(r / 15));   // harder every 15 rows, to 10
  const k = rng.below(100);
  if (k < 45) {                                  // a road: 2 or 3 cars (one more from difficulty 6), each 1 cell, or 2 (a lorry)
    const lane = { kind: 'road', dir: rng.below(2) ? 1 : -1, speed: 35 + 6 * d + rng.below(20), things: [] };
    const n = 2 + rng.below(2) + (d >= 6 ? 1 : 0), gap = Math.floor(WRAP / n);
    for (let i = 0; i < n; i++) { const len = CELL * (1 + rng.below(2)); lane.things.push({ off: i * gap + rng.below(gap - len - 1500), len }); }
    return lane;
  }
  if (k < 70) {                                  // a river: 3 logs of 2 to 3.5 cells (2 logs from difficulty 7)
    const lane = { kind: 'river', dir: rng.below(2) ? 1 : -1, speed: 25 + 4 * d + rng.below(15), things: [] };
    const n = d >= 7 ? 2 : 3, gap = Math.floor(WRAP / n);
    for (let i = 0; i < n; i++) { const len = 2000 + 500 * rng.below(4); lane.things.push({ off: i * gap + rng.below(gap - len), len }); }
    return lane;
  }
  const trees = [];                              // grass: at most 3 trees, so two rows of grass always share a way through
  for (let x = -W; x <= W; x++) if (trees.length < 3 && rng.below(100) < 16) trees.push(x);
  return { kind: 'grass', trees };
}

function ready(s, upTo) { while (s.rows.length <= upTo) s.rows.push(makeRow(s.rng, s.rows.length)); }

/** The game at its start. */
export function start(params, seed) {
  if (!paramsOk(params)) throw new Error('params');
  const s = { rng: new Rng(seed), rows: [], tick: 0, x: 0, y: 0, best: 0, lastProgress: 0, hops: 0, over: false, cause: '' };
  ready(s, AHEAD);
  return s;
}

/** Whether the hopper, at place x on lane row at tick t, is on a log (river) or under a car (road). */
export function onLog(row, x, t) { return row.things.some((o) => Math.abs(x - placeAt(row, o.off, t)) * 2 <= o.len); }
export function hit(row, x, t) { return row.things.some((o) => Math.abs(x - placeAt(row, o.off, t)) * 2 < o.len + 2 * HALF); }

/** One tick, with a move d (1 to 4) or none. */
export function step(s, d = 0) {
  if (s.over) return s;
  s.tick += 1;
  if (d) {
    const [dx, dy] = MOVES[d], here = s.rows[s.y];
    let nx = s.x, ny = s.y + dy, ok = true;
    if (dx) { nx = (here.kind === 'river' ? s.x : snap(s.x)) + dx * CELL; if (Math.abs(nx) > W * CELL) ok = false; }
    else {
      if (ny < 0 || ny < s.best - BACK) ok = false;
      else { ready(s, ny + AHEAD); nx = s.rows[ny].kind === 'river' ? s.x : snap(s.x); if (Math.abs(nx) > W * CELL) ok = false; }
    }
    if (ok) {
      const there = s.rows[ny];
      if (there.kind === 'grass' && there.trees.includes(nx / CELL)) ok = false;   // nx is a cell's centre on grass
    }
    if (ok) {
      s.x = nx; s.y = ny; s.hops += 1;
      if (s.y > s.best) { s.best = s.y; s.lastProgress = s.tick; }
    }
  }
  ready(s, s.y + AHEAD);
  const row = s.rows[s.y];
  if (row.kind === 'river') {
    if (!onLog(row, s.x, s.tick)) { s.over = true; s.cause = 'river'; }
    else { s.x += row.dir * row.speed; if (Math.abs(s.x) > EDGE) { s.over = true; s.cause = 'carried'; } }
  } else if (row.kind === 'road' && hit(row, s.x, s.tick)) { s.over = true; s.cause = 'car'; }
  if (!s.over && s.tick - s.lastProgress > SLOW) { s.over = true; s.cause = 'slow'; }
  if (!s.over && s.tick >= MAX_TICKS) { s.over = true; s.cause = 'time'; }
  return s;
}

/** The score: 10 for each row reached. */
export const score = (s) => 10 * s.best;

const REASON = { river: 'fell in the river', carried: 'carried away', car: 'hit by a car', slow: 'too slow', time: 'the time is up' };

/** Replays a record: ticks (1 to MAX_TICKS) and moves [tick, d], ticks increasing, each 1 to 4; none after the game ended.
 *  @returns {{valid, solved, moves, optimal, score, reason, best, hops}} */
export function replay(record) {
  const out = { valid: false, solved: false, moves: 0, optimal: 0, score: 0, reason: '', best: 0, hops: 0 };
  let s;
  try { s = start(record.params, record.seed); } catch { out.reason = 'bad parameters'; return out; }
  const T = record.ticks, moves = record.moves;
  if (!Array.isArray(moves) || !Number.isInteger(T) || T < 0 || T > MAX_TICKS) { out.reason = 'no moves'; return out; }
  let k = 0;
  for (let t = 1; t <= T; t++) {
    if (s.over) { out.reason = `tick ${t} after the game ended`; return out; }
    let d = 0;
    if (k < moves.length) {
      const m = moves[k];
      if (!Array.isArray(m) || m.length !== 2 || !Number.isInteger(m[0]) || m[0] < t || !Number.isInteger(m[1]) || m[1] < 1 || m[1] > 4) { out.reason = `illegal move at ${k + 1}`; return out; }
      if (m[0] === t) { d = m[1]; k++; }
    }
    step(s, d);
  }
  if (k < moves.length) { out.reason = `illegal move at ${k + 1}`; return out; }
  out.valid = true; out.moves = moves.length; out.score = score(s); out.best = s.best; out.hops = s.hops;
  out.reason = s.over ? REASON[s.cause] : 'stopped';
  return out;
}
