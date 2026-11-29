// CCN Casual Games · Fluid Maze · the rules
// A box holds a maze, and a pool of water lies in a room in one corner. Tilt the box to pour the water along the corridors into the
// drain in the far corner. Water that runs into a dead end stays there until it is tilted back out. The more water drained, the
// higher the score; nine tenths or more earns a bonus for the time left. Stop when you like, or when all is drained.
// The water is a grid of drops (a cellular liquid): each tick every drop tries to fall one square the way the box is tilted, then
// slantwise, then sideways, so it pours, pools and levels like a liquid. Everything is whole numbers in ticks (30 a second); the maze
// is drawn from the seed with xorshift32. The kernel's fluidReplay plays the same; tests/fluidmaze-records.json holds games whose
// results must agree in both.
// © Computational Classnotes · CC BY-NC-SA 4.0
import { Rng } from '../../kit/rng.js';

export const GAME = 'fluidmaze';
export const TICKS_PER_SECOND = 30;
export const SPAN = 14;               // a maze cell is 14 squares: 13 open, then a wall line
export const DRAIN_AT = 4, DRAIN_SIZE = 7;   // the drain: 7 × 7 squares, from the 4th square of the far cell
export const LIMIT_MAX = 100 * 30;    // the longest game: 98 seconds at level 1, down to 60 at level 20
export const LEAN = 25;               // a tilt of at least 25 (of 100) on an axis makes the water run that way
export const STEEP = 70;              // a tilt of 70 or more makes it run two squares a tick
export const BREAK = 70;              // below this tilt the drops stick together; at it or above, they break off
export const WALL = -1, DRAIN = -2, EMPTY = 0;
export const MAX_TICKS = LIMIT_MAX;

/** The eight directions (x right, y down), each 45° on from the last. */
export const DIRS = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];

export function levelOk(p) { return !!p && Number.isInteger(p.level) && p.level >= 1 && p.level <= 20; }
export const sizeOf = (level) => Math.min(9, 4 + Math.ceil(level / 3));     // 5 × 5 cells at level 1, 9 × 9 from level 13
export const poolOf = (level) => 11 + Math.floor(level / 2);                // the pool's depth in squares: 11 at level 1, 21 at level 20
export const limitOf = (level) => TICKS_PER_SECOND * (100 - 2 * level);     // the time allowed, in ticks

/**
 * The maze from the seed: a depth-first walk from cell (0, 0), the next neighbour drawn from those not yet visited (as Tilt Maze).
 * Then the room: the four cells in the corner (0, 0) to (1, 1) are opened into one, the post at their middle too.
 * The grid has side n·SPAN + 1; WALL on walls and posts, DRAIN on the 7 × 7 squares at the centre of the far cell, EMPTY elsewhere.
 */
export function makeGrid(level, seed) {
  const n = sizeOf(level), rng = new Rng(seed), S = SPAN, G = n * S + 1;
  const east = Array.from({ length: n }, () => new Array(n).fill(true)), south = Array.from({ length: n }, () => new Array(n).fill(true));
  const seen = Array.from({ length: n }, () => new Array(n).fill(false)), stack = [[0, 0]];
  seen[0][0] = true;
  while (stack.length) {
    const [r, c] = stack[stack.length - 1];
    const next = [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < n && b < n && !seen[a][b]);
    if (!next.length) { stack.pop(); continue; }
    const [a, b] = next[rng.below(next.length)];
    if (a === r) east[r][Math.min(b, c)] = false; else south[Math.min(a, r)][c] = false;
    seen[a][b] = true; stack.push([a, b]);
  }
  east[0][0] = false; east[1][0] = false; south[0][0] = false; south[0][1] = false;
  const grid = new Array(G * G).fill(EMPTY);
  for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) {
    const onX = x % S === 0, onY = y % S === 0;
    let w = false;
    if (x === 0 || y === 0 || x === G - 1 || y === G - 1) w = true;
    else if (onX && onY) w = !(x === S && y === S);
    else if (onX) w = east[Math.floor(y / S)][x / S - 1];
    else if (onY) w = south[y / S - 1][Math.floor(x / S)];
    if (w) grid[y * G + x] = WALL;
  }
  const d0 = (n - 1) * S + DRAIN_AT;
  for (let y = d0; y < d0 + DRAIN_SIZE; y++) for (let x = d0; x < d0 + DRAIN_SIZE; x++) grid[y * G + x] = DRAIN;
  return { n, G, grid, east, south };
}

export function start(params, seed) {
  if (!levelOk(params)) throw new Error('level');
  const m = makeGrid(params.level, seed), G = m.G, grid = m.grid;
  let id = 0;
  for (let y = 1; y <= poolOf(params.level); y++) for (let x = 1; x < 2 * SPAN; x++) if (grid[y * G + x] === EMPTY) grid[y * G + x] = ++id;
  return { level: params.level, limit: limitOf(params.level), n: m.n, G, grid, water: id, left: id, drained: 0, tick: 0, tx: 0, ty: 0, moved: 0, over: false, event: null };
}

export const tiltOk = (t) => Number.isInteger(t) && t >= -100 && t <= 100;
/** The way the water runs for a tilt: each axis -1, 0 or 1. */
export const pull = (t) => (t >= LEAN ? 1 : t <= -LEAN ? -1 : 0);

/**
 * One pass of the water: the drops are taken furthest-first along the pull (ties by their square's number), and each moves at most
 * one square: straight on if it can, else slantwise (the side tried first alternates with the tick and the square), else sideways.
 * A slantwise move needs neither of the two squares beside it to be a wall (water cannot squeeze through a corner). A drop that
 * moves onto the drain is drained. A sideways move is made only onto a square the drop can fall on from (the next square along the
 * pull is empty or the drain): so a level pool lies still, and a drop on a heap tumbles down over the others to the side.
 * A drop on the surface also slides sideways toward a lower place along the surface within REACH (see lower): so the surface levels
 * out instead of standing as a heap.
 * The drops stick together while the tilt is below BREAK: one with another beside it does not step aside (slantwise or sideways)
 * onto a square with none beside it. Straight along the pull, and onto the drain, it always may; at BREAK or steeper, drops break off.
 */
function pass(s, gx, gy, sticky) {
  const G = s.G, grid = s.grid, i = DIRS.findIndex(([a, b]) => a === gx && b === gy);
  const drops = [];
  for (let p = 0; p < G * G; p++) if (grid[p] > 0) drops.push(p);
  const key = (p) => (p % G) * gx + Math.floor(p / G) * gy;
  drops.sort((a, b) => key(b) - key(a) || a - b);
  for (const p of drops) {
    const x = p % G, y = Math.floor(p / G), alt = (s.tick + x + y) % 2;
    const order = alt ? [0, 1, -1, 2, -2] : [0, -1, 1, -2, 2];
    for (const o of order) {
      const [dx, dy] = DIRS[(i + o + 8) % 8], q = p + dy * G + dx, v = grid[q];
      if (v === WALL || v > 0) continue;
      if (dx !== 0 && dy !== 0 && (grid[p + dx] === WALL || grid[p + dy * G] === WALL)) continue;
      if ((o === 2 || o === -2) && v === EMPTY) {
        const u = grid[q + gy * G + gx], g1 = gy * G + gx;
        const falls = u === EMPTY || u === DRAIN;
        const levels = !(grid[p - g1] > 0) && lower(grid, q, dy * G + dx, g1);
        if (!falls && !levels) continue;
      }
      if (sticky && o !== 0 && v === EMPTY && lonely(grid, G, p, q)) continue;
      if (v === DRAIN) { grid[p] = EMPTY; s.drained++; s.left--; } else { grid[q] = grid[p]; grid[p] = EMPTY; }
      s.moved++;
      break;
    }
  }
}

export const REACH = 12;              // how far a drop on the surface looks along it for a lower place
/**
 * Levelling: from square a, walking sideways (step side) along the water's surface, over empty squares each with a drop under it
 * (the next square along the pull, g1), is there, within REACH squares, a place with nothing under it (empty, or the drain), where
 * a drop would sink lower? Then the drop beside a slides that way. On a level surface there is none, and the water lies still.
 */
function lower(grid, a, side, g1) {
  for (let k = 0; k < REACH; k++) {
    const w = a + k * side, v = grid[w];
    if (v === DRAIN) return true;
    if (v !== EMPTY) return false;
    const u = grid[w + g1];
    if (u === EMPTY || u === DRAIN) return true;
    if (!(u > 0)) return false;
  }
  return false;
}

/**
 * Spreading, on a level box, every other tick: the drops, in the order of their squares, each step at most one square (right,
 * down, left, up, starting from a turn set by the tick and the square) onto an empty square or the drain, where at least 2 other
 * drops are round it (it stays stuck to the water) but fewer than are round it now (a drop with fewer than 3 round it stays): so a
 * heap slumps, holes working into it, and widens into a looser puddle. Every move lowers the count of touching pairs, so it comes to
 * rest.
 */
function spread(s) {
  const G = s.G, grid = s.grid, ways = [1, G, -1, -G];
  const drops = [];
  for (let p = 0; p < G * G; p++) if (grid[p] > 0) drops.push(p);   // listed first: each drop moves at most once a tick
  for (const p of drops) {
    const id = grid[p], here = around(grid, G, p, -1);
    if (here < 3) continue;
    const t = ((s.tick >> 1) + (p % G) + Math.floor(p / G)) % 4;
    for (let k = 0; k < 4; k++) {
      const q = p + ways[(t + k) % 4], v = grid[q];
      if (v !== EMPTY && v !== DRAIN) continue;
      const there = around(grid, G, q, p);
      if (there < 2 || there >= here) continue;
      grid[p] = EMPTY; if (v === DRAIN) { s.drained++; s.left--; } else grid[q] = id;
      s.moved++;
      break;
    }
  }
}
/** The drops round square a (its eight neighbours), not counting square skip. */
function around(grid, G, a, skip) { let c = 0; for (const d of AROUND(G)) if (a + d !== skip && grid[a + d] > 0) c++; return c; }

const AROUND = (G) => [1, -1, G, -G, G + 1, G - 1, -G + 1, -G - 1];
/** Sticking: a drop with another beside it does not step aside (slantwise or sideways) to a square where none would be beside it. */
function lonely(grid, G, p, q) {
  let now = 0, then = 0;
  for (const d of AROUND(G)) { if (grid[p + d] > 0) now++; if (q + d !== p && grid[q + d] > 0) then++; }
  return now > 0 && then === 0;
}

/** One tick: a new tilt takes effect; the water runs one pass for a tilt of LEAN or more, two for STEEP or more. */
export function step(s, tilt = null) {
  if (s.over) return;
  s.tick++; s.event = null; s.moved = 0;
  if (tilt) { s.tx = tilt[0]; s.ty = tilt[1]; }
  const m = Math.max(Math.abs(s.tx), Math.abs(s.ty)), gx = pull(s.tx), gy = pull(s.ty), passes = m >= STEEP ? 2 : 1, sticky = m < BREAK;
  const before = s.drained;
  if (gx !== 0 || gy !== 0) for (let k = 0; k < passes; k++) pass(s, gx, gy, sticky);
  else if (s.tick % 2 === 0) spread(s);
  if (s.drained > before) s.event = 'drain';
  if (s.left === 0) { s.over = true; s.event = 'empty'; }
  else if (s.tick >= s.limit) s.over = true;
}

/** Nine tenths or more of the water drained. */
export const enough = (s) => 10 * s.drained >= 9 * s.water;
/** The score: 10 for each drop drained, and when nine tenths or more is drained, a point for every 3 ticks of the time left. */
export const score = (s) => 10 * s.drained + (enough(s) ? Math.floor((s.limit - s.tick) / 3) : 0);

/**
 * Replays a record: moves are [tick, tx, ty], ticks strictly rising, each tilt -100 to 100; record.ticks is how many ticks were
 * played (the player may stop at any time, by hand or when all the water is drained).
 * @returns {{valid, solved, moves, optimal, score, reason, drained}}  solved: nine tenths or more drained; optimal: the drops of water
 */
export function replay(record) {
  const out = { valid: false, solved: false, moves: 0, optimal: 0, score: 0, reason: '', drained: 0 };
  let s;
  try { s = start(record.params, record.seed); } catch { out.reason = 'bad parameters'; return out; }
  out.optimal = s.water;
  const T = record.ticks;
  if (!Array.isArray(record.moves) || !Number.isInteger(T) || T < 0 || T > s.limit) { out.reason = 'no moves'; return out; }
  let k = 0;
  for (let t = 1; t <= T; t++) {
    if (s.over) { out.reason = `tick ${t} after the game ended`; return out; }
    let tilt = null;
    if (k < record.moves.length) {
      const m = record.moves[k];
      if (!Array.isArray(m) || m.length !== 3 || !Number.isInteger(m[0]) || m[0] < t || !tiltOk(m[1]) || !tiltOk(m[2])) { out.reason = `illegal move at ${k + 1}`; return out; }
      if (m[0] === t) { tilt = [m[1], m[2]]; k++; }
    }
    step(s, tilt);
  }
  if (k < record.moves.length) { out.reason = `illegal move at ${k + 1}`; return out; }
  out.valid = true; out.moves = record.moves.length; out.solved = enough(s); out.score = score(s); out.drained = s.drained;
  out.reason = s.left === 0 ? 'all drained' : enough(s) ? 'nine tenths drained' : 'stopped';
  return out;
}
