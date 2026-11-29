// CCN Casual Games · Tilt Maze · the rules
// A wooden board holds a maze; tilt it to roll a marble from the start (one corner) to the goal (the far corner). Holes stand in
// cells off the way to the goal; a marble that rolls into one goes back to the start. The sooner the goal, the higher the score.
// Everything runs in ticks (30 a second) with whole numbers: a cell is 1000 units; the tilt is two whole numbers, -100 to 100.
// The maze and its holes are drawn from the seed with xorshift32. The kernel's tiltReplay plays the same;
// tests/tiltmaze-records.json holds games whose results must agree in both.
// © Computational Classnotes · CC BY-NC-SA 4.0
import { Rng } from '../../kit/rng.js';

export const GAME = 'tiltmaze';
export const TICKS_PER_SECOND = 30;
export const CELL = 1000;
export const RADIUS = 220;          // the marble
export const HOLE = 300;            // a marble whose centre comes this near a hole's centre falls in
export const GOAL = 350;            // ... or the goal's centre, reaches it
export const ACCEL = 8;             // the speed added each tick at full tilt
export const FRICTION = 94;         // the speed kept each tick, in hundredths
export const BOUNCE = 40;           // the speed kept off a wall, in hundredths
export const MAX_SPEED = 160;
export const MAX_TICKS = 30000;

/** Division that truncates toward zero, written out so that JavaScript and the Wolfram Language agree. */
export const tdiv = (a, b) => (a < 0 ? -Math.floor(-a / b) : Math.floor(a / b));

export function levelOk(p) { return !!p && Number.isInteger(p.level) && p.level >= 1 && p.level <= 20; }
export const sizeOf = (level) => Math.min(15, 6 + Math.ceil(level / 2));      // 7 × 7 at level 1, 15 × 15 from level 17
export const holesOf = (level) => Math.min(24, level + Math.floor(level / 3));

/**
 * The maze from the seed: a depth-first walk from cell (0, 0), the next neighbour drawn from those not yet visited.
 * east[r][c] / south[r][c] are true where a wall stands on that side of cell (r, c). Then the holes: the way from start to goal is
 * found; holes are drawn among the other cells, never next to the start.
 */
export function makeMaze(level, seed) {
  const n = sizeOf(level), rng = new Rng(seed);
  const east = Array.from({ length: n }, () => new Array(n).fill(true)), south = Array.from({ length: n }, () => new Array(n).fill(true));
  const seen = Array.from({ length: n }, () => new Array(n).fill(false)), parent = new Map(), stack = [[0, 0]];
  seen[0][0] = true;
  while (stack.length) {
    const [r, c] = stack[stack.length - 1];
    const next = [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < n && b < n && !seen[a][b]);
    if (!next.length) { stack.pop(); continue; }
    const [a, b] = next[rng.below(next.length)];
    if (a === r) east[r][Math.min(b, c)] = false; else south[Math.min(a, r)][c] = false;
    seen[a][b] = true; parent.set(a * n + b, r * n + c); stack.push([a, b]);
  }
  const path = new Set(); for (let k = (n - 1) * n + (n - 1); k !== undefined; k = parent.get(k)) path.add(k);
  const free = []; for (let k = 0; k < n * n; k++) if (!path.has(k) && k !== 1 && k !== n) free.push(k);
  const holes = [];
  for (let h = 0; h < holesOf(level) && free.length; h++) holes.push(free.splice(rng.below(free.length), 1)[0]);
  holes.sort((x, y) => x - y);
  return { n, east, south, holes, path: [...path].sort((x, y) => x - y) };
}

/** True when a wall stands between cell (r, c) and its neighbour in direction d: 0 up, 1 right, 2 down, 3 left (the outside is walled). */
export function wall(m, r, c, d) {
  const n = m.n;
  if (d === 1) return c === n - 1 || m.east[r][c];
  if (d === 3) return c === 0 || m.east[r][c - 1];
  if (d === 2) return r === n - 1 || m.south[r][c];
  return r === 0 || m.south[r - 1][c];
}

export function start(params, seed) {
  if (!levelOk(params)) throw new Error('level');
  const maze = makeMaze(params.level, seed);
  return { level: params.level, maze, x: CELL / 2, y: CELL / 2, vx: 0, vy: 0, tx: 0, ty: 0, tick: 0, falls: 0, over: false, cleared: false, event: null };
}

export const tiltOk = (t) => Number.isInteger(t) && t >= -100 && t <= 100;

/** A wall on the vertical line x = j·CELL in row r (the outer edges are walls). */
export function vWall(m, r, j) { if (r < 0 || r >= m.n) return false; return j <= 0 || j >= m.n || m.east[r][j - 1]; }
/** A wall on the horizontal line y = i·CELL in column c. */
export function hWall(m, i, c) { if (c < 0 || c >= m.n) return false; return i <= 0 || i >= m.n || m.south[i - 1][c]; }

/**
 * Moves the marble along one axis, stopping and bouncing at the first wall it would reach. The marble's footprint is the square of
 * side 2·RADIUS around its centre, which never overlaps a wall. Moving along x it is stopped by a wall on a vertical line it would cross,
 * in a row its footprint spans, or by the end of a wall on a horizontal line inside its span (the post at a corner); along y the same,
 * with the axes swapped. A tick's move (at most MAX_SPEED) is shorter than RADIUS, so no wall can be jumped.
 */
function moveAxis(s, ax) {
  const m = s.maze, C = CELL, R = RADIUS, horiz = ax === 'x';
  const v = horiz ? s.vx : s.vy;
  if (v === 0) return;
  const p0 = horiz ? s.x : s.y, q = horiz ? s.y : s.x, p1 = p0 + v;
  const a0 = Math.floor((q - R) / C), a1 = Math.ceil((q + R) / C) - 1;        // the rows (or columns) the footprint spans
  const l0 = Math.floor((q - R) / C) + 1, l1 = Math.ceil((q + R) / C) - 1;    // the lines across strictly inside the span
  const line = (k, a) => (horiz ? vWall(m, a, k) : hWall(m, k, a));          // a wall on the line k ahead, in row/column a
  const post = (i, seg) => (horiz ? hWall(m, i, seg) : vWall(m, seg, i));     // a wall along the line i across, in cell seg
  const blocked = (k, seg) => { for (let a = a0; a <= a1; a++) if (line(k, a)) return true; for (let i = l0; i <= l1; i++) if (post(i, seg)) return true; return false; };
  let hit = null;
  if (v > 0) { for (let k = Math.ceil((p0 + R) / C); k * C < p1 + R; k++) if (blocked(k, k)) { hit = k; break; } }
  else { for (let k = Math.floor((p0 - R) / C); k * C > p1 - R; k--) if (blocked(k, k - 1)) { hit = k; break; } }
  const np = hit === null ? p1 : v > 0 ? hit * C - R : hit * C + R;
  if (horiz) { s.x = np; if (hit !== null) s.vx = -tdiv(s.vx * BOUNCE, 100); } else { s.y = np; if (hit !== null) s.vy = -tdiv(s.vy * BOUNCE, 100); }
}

const near = (x, y, k, n, d) => { const cx = (k % n) * CELL + CELL / 2, cy = Math.floor(k / n) * CELL + CELL / 2; return (x - cx) ** 2 + (y - cy) ** 2 < d * d; };

/** One tick: a new tilt takes effect; the marble speeds up with the tilt, slows by friction, rolls (x, then y), and may fall or arrive. */
export function step(s, tilt = null) {
  if (s.over) return;
  s.tick++; s.event = null;
  if (tilt) { s.tx = tilt[0]; s.ty = tilt[1]; }
  const clamp = (v) => Math.max(-MAX_SPEED, Math.min(MAX_SPEED, v));
  s.vx = clamp(tdiv((s.vx + tdiv(s.tx * ACCEL, 100)) * FRICTION, 100));
  s.vy = clamp(tdiv((s.vy + tdiv(s.ty * ACCEL, 100)) * FRICTION, 100));
  moveAxis(s, 'x'); moveAxis(s, 'y');
  const m = s.maze, n = m.n;
  if (near(s.x, s.y, n * n - 1, n, GOAL)) { s.over = true; s.cleared = true; s.event = 'goal'; return; }
  for (const k of m.holes) if (near(s.x, s.y, k, n, HOLE)) { s.falls++; s.x = CELL / 2; s.y = CELL / 2; s.vx = 0; s.vy = 0; s.event = 'fall'; return; }
}

/** The score: for reaching the goal, 1000, and up to 3000 more, less a point for every 3 ticks and 200 for every fall. */
export const score = (s) => (s.cleared ? 1000 + Math.max(0, 3000 - Math.floor(s.tick / 3) - 200 * s.falls) : 0);

/**
 * Replays a record: moves are [tick, tx, ty], ticks strictly rising, each tilt -100 to 100; record.ticks is how many ticks were played.
 * @returns {{valid, solved, moves, optimal, score, reason, falls}}  optimal: the cells on the way from start to goal
 */
export function replay(record) {
  const out = { valid: false, solved: false, moves: 0, optimal: 0, score: 0, reason: '', falls: 0 };
  let s;
  try { s = start(record.params, record.seed); } catch { out.reason = 'bad parameters'; return out; }
  out.optimal = s.maze.path.length;
  const T = record.ticks;
  if (!Array.isArray(record.moves) || !Number.isInteger(T) || T < 0 || T > MAX_TICKS) { out.reason = 'no moves'; return out; }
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
  out.valid = true; out.moves = record.moves.length; out.solved = s.cleared; out.score = score(s); out.falls = s.falls;
  out.reason = s.cleared ? 'reached the goal' : 'stopped';
  return out;
}
