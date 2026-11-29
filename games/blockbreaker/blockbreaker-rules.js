// CCN Casual Games · Block Breaker 3D · the rules
// A wall of bricks above, a paddle below, a ball between. Keep the ball in play with the paddle; every brick it hits loses a
// strength, and breaks at none. Where the ball meets the paddle sets the way it goes back up. Three balls; clear the wall to win.
// Everything runs in ticks (30 a second) with whole numbers: the field is 8000 wide and 10000 high; directions come from a table of
// eight, in thousandths. The wall is drawn from the seed with xorshift32. The kernel's breakReplay plays the same;
// tests/blockbreaker-records.json holds games whose results must agree in both.
// © Computational Classnotes · CC BY-NC-SA 4.0
import { Rng } from '../../kit/rng.js';

export const GAME = 'blockbreaker';
export const TICKS_PER_SECOND = 30;
export const W = 8000, H = 10000;
export const RADIUS = 120;
export const PADDLE_Y = 600;          // the paddle's top
export const PADDLE_SPEED = 160;
export const COLS = 10, BRICK_W = 800, BRICK_H = 360, ROW_STEP = 420, TOP = 9600;
export const SERVE_WAIT = 30;          // ticks the ball rests on the paddle before it is served
export const LIVES = 3;
export const MAX_TICKS = 30000;
/** Eight ways up, from the paddle's left end to its right: 150°, 135°, 120°, 105°, 75°, 60°, 45°, 30°, in thousandths. */
export const DIRS = [[-866, 500], [-707, 707], [-500, 866], [-259, 966], [259, 966], [500, 866], [707, 707], [866, 500]];

export const tdiv = (a, b) => (a < 0 ? -Math.floor(-a / b) : Math.floor(a / b));
export function levelOk(p) { return !!p && Number.isInteger(p.level) && p.level >= 1 && p.level <= 20; }
export const paddleWidth = (level) => 1800 - 40 * level;
export const speedOf = (level) => 110 + 3 * level;
export const rowsOf = (level) => Math.min(10, 6 + Math.floor(level / 4));

/** The wall: rows of ten, drawn from the seed half by half and mirrored, so that it is symmetric. Each brick {x0, x1, y0, y1, hp}. */
export function makeWall(level, seed) {
  const rng = new Rng(seed), bricks = [], rows = rowsOf(level);
  for (let r = 0; r < rows; r++) {
    const half = [];
    for (let c = 0; c < COLS / 2; c++) {
      const present = rng.below(100) < Math.min(100, 78 + level);
      const hp = 1 + (rng.below(100) < 8 * level ? 1 : 0) + (rng.below(100) < 4 * level ? 1 : 0);
      half.push(present ? hp : 0);
    }
    const line = half.concat(half.slice().reverse());
    line.forEach((hp, c) => { if (hp) bricks.push({ x0: c * BRICK_W, x1: (c + 1) * BRICK_W, y0: TOP - r * ROW_STEP - BRICK_H, y1: TOP - r * ROW_STEP, hp, row: r }); });
  }
  return bricks;
}

export function start(params, seed) {
  if (!levelOk(params)) throw new Error('level');
  const L = params.level, bricks = makeWall(L, seed);
  const s = { level: L, bricks, left: bricks.length, px: W / 2, dir: 0, x: W / 2, y: PADDLE_Y + RADIUS, vx: 0, vy: 0, serving: SERVE_WAIT, serves: 0,
    lives: LIVES, tick: 0, points: 0, over: false, cleared: false, event: null };
  return s;
}

export const dirOk = (d) => d === -1 || d === 0 || d === 1;

/** Sends the ball off in direction k of DIRS at the level's speed. */
function launch(s, k) { const v = speedOf(s.level); s.vx = tdiv(DIRS[k][0] * v, 1000); s.vy = tdiv(DIRS[k][1] * v, 1000); }

/** The bricks the ball's square (side 2·RADIUS) overlaps, strictly. */
const overlapping = (s) => s.bricks.filter((b) => b.hp > 0 && s.x + RADIUS > b.x0 && s.x - RADIUS < b.x1 && s.y + RADIUS > b.y0 && s.y - RADIUS < b.y1);

function hit(s, b) {
  b.hp--; s.points += 10; s.event = 'hit';
  if (b.hp === 0) { s.left--; s.points += 40; s.event = 'break'; }
}

/** One tick: the paddle moves; a resting ball rides it until served; a moving ball moves along x, then y, off walls, bricks and paddle. */
export function step(s, dir = null) {
  if (s.over) return;
  s.tick++; s.event = null;
  if (dir !== null) s.dir = dir;
  const pw = paddleWidth(s.level);
  s.px = Math.max(pw / 2, Math.min(W - pw / 2, s.px + s.dir * PADDLE_SPEED));
  if (s.serving > 0) {
    s.x = s.px; s.y = PADDLE_Y + RADIUS; s.serving--;
    if (s.serving === 0) { launch(s, s.serves % 2 === 0 ? 4 : 3); s.serves++; s.event = 'serve'; }
    return;
  }
  // along x: the side walls, then the bricks
  s.x += s.vx;
  if (s.x - RADIUS < 0) { s.x = RADIUS; s.vx = -s.vx; } else if (s.x + RADIUS > W) { s.x = W - RADIUS; s.vx = -s.vx; }
  let over = overlapping(s);
  if (over.length) {
    const b = s.vx > 0 ? over.reduce((a, c) => (c.x0 < a.x0 ? c : a)) : over.reduce((a, c) => (c.x1 > a.x1 ? c : a));
    s.x = s.vx > 0 ? b.x0 - RADIUS : b.x1 + RADIUS; s.vx = -s.vx; hit(s, b);
  }
  // along y: the ceiling, the bricks, the paddle, the floor
  const y0 = s.y; s.y += s.vy;
  if (s.y + RADIUS > H) { s.y = H - RADIUS; s.vy = -s.vy; }
  over = overlapping(s);
  if (over.length) {
    const b = s.vy > 0 ? over.reduce((a, c) => (c.y0 < a.y0 ? c : a)) : over.reduce((a, c) => (c.y1 > a.y1 ? c : a));
    s.y = s.vy > 0 ? b.y0 - RADIUS : b.y1 + RADIUS; s.vy = -s.vy; hit(s, b);
  }
  if (s.vy < 0 && y0 - RADIUS >= PADDLE_Y && s.y - RADIUS < PADDLE_Y && s.x + RADIUS > s.px - pw / 2 && s.x - RADIUS < s.px + pw / 2) {
    const k = Math.max(0, Math.min(7, Math.floor(((s.x - (s.px - pw / 2)) * 8) / pw)));
    s.y = PADDLE_Y + RADIUS; launch(s, k); s.event = s.event || 'paddle';
  }
  if (s.left === 0) { s.over = true; s.cleared = true; s.event = 'cleared'; return; }
  if (s.y + RADIUS < 0) {
    s.lives--; s.event = 'lost';
    if (s.lives === 0) { s.over = true; return; }
    s.serving = SERVE_WAIT; s.vx = 0; s.vy = 0; s.x = s.px; s.y = PADDLE_Y + RADIUS;
  }
}

/** The score: 10 for each hit and 40 more for each brick broken; clearing the wall adds 1000, 500 for each ball left, and up to 2000 for speed. */
export const score = (s) => s.points + (s.cleared ? 1000 + 500 * s.lives + Math.max(0, 2000 - Math.floor(s.tick / 6)) : 0);

/**
 * Replays a record: moves are [tick, dir], ticks strictly rising, dir -1, 0 or 1 (the paddle's way); record.ticks is how many were played.
 * @returns {{valid, solved, moves, optimal, score, reason, broken}}  solved: the wall cleared; optimal: the number of bricks
 */
export function replay(record) {
  const out = { valid: false, solved: false, moves: 0, optimal: 0, score: 0, reason: '', broken: 0 };
  let s;
  try { s = start(record.params, record.seed); } catch { out.reason = 'bad parameters'; return out; }
  out.optimal = s.bricks.length;
  const T = record.ticks;
  if (!Array.isArray(record.moves) || !Number.isInteger(T) || T < 0 || T > MAX_TICKS) { out.reason = 'no moves'; return out; }
  let k = 0;
  for (let t = 1; t <= T; t++) {
    if (s.over) { out.reason = `tick ${t} after the game ended`; return out; }
    let dir = null;
    if (k < record.moves.length) {
      const m = record.moves[k];
      if (!Array.isArray(m) || m.length !== 2 || !Number.isInteger(m[0]) || m[0] < t || !dirOk(m[1])) { out.reason = `illegal move at ${k + 1}`; return out; }
      if (m[0] === t) { dir = m[1]; k++; }
    }
    step(s, dir);
  }
  if (k < record.moves.length) { out.reason = `illegal move at ${k + 1}`; return out; }
  out.valid = true; out.moves = record.moves.length; out.solved = s.cleared; out.score = score(s); out.broken = s.bricks.length - s.left;
  out.reason = s.cleared ? 'cleared' : s.over ? 'no balls left' : 'stopped';
  return out;
}
