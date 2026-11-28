// CCN Casual Games · Spiral Drop · the rules
// A ball bounces on a tower of round platforms, one under another. Turn the tower so that the ball falls through each platform's
// gap; landing on a red part ends the game, landing on the rest makes it bounce. Falling through three platforms in a row without a
// bounce makes the ball smash the next platform, red parts and all. Reach the base to clear the level.
// Everything runs in ticks (30 a second) with whole numbers: angles in hundredths of a degree (36 000 to a turn), heights in units,
// 1000 between platforms. The platforms are drawn from the seed with xorshift32. The kernel's spiralReplay plays the same;
// tests/spiraldrop-records.json holds games whose results must agree in both.
// © Computational Classnotes · CC BY-NC-SA 4.0
import { Rng } from '../../kit/rng.js';

export const GAME = 'spiraldrop';
export const TICKS_PER_SECOND = 30;
export const FULL = 36000;          // a full turn
export const SECTORS = 24;          // each platform is 24 parts of 15 degrees
export const SECTOR = FULL / SECTORS;
export const GAP = 1000;            // height between platforms
export const GRAVITY = 6;           // added to the falling speed each tick
export const MAX_FALL = 120;        // the fastest fall, a tick
export const BOUNCE = 100;          // the speed upward after a bounce
export const MAX_TURN = 1800;       // the most the tower may turn in one tick
export const SMASH = 3;             // platforms fallen through in a row before the ball smashes the next
export const MAX_TICKS = 30000;

export function levelOk(p) { return !!p && Number.isInteger(p.level) && p.level >= 1 && p.level <= 20; }

/** The state at tick 0. A platform: offset (where its part 0 begins) and parts, 0 solid, 1 gap, 2 red. */
export function start(params, seed) {
  if (!levelOk(params)) throw new Error('level');
  const L = params.level, rng = new Rng(seed), n = 8 + L, gap = 4 - Math.min(2, Math.floor((L - 1) / 7));
  const platforms = [];
  for (let i = 0; i < n; i++) {
    const parts = new Array(SECTORS).fill(0);
    for (let k = 0; k < gap; k++) parts[k] = 1;
    const offset = rng.below(FULL);
    const reds = i === 0 ? 0 : Math.min(8, Math.floor(L / 2) + rng.below(2));
    for (let k = 0; k < reds; k++) parts[gap + rng.below(SECTORS - gap)] = 2;
    platforms.push({ offset, parts });
  }
  return { level: L, platforms, turn: 0, y: 0, vy: 0, tick: 0, passed: 0, streak: 0, smashed: 0, points: 0,
    over: false, cleared: false, hitRed: false, event: null };
}

/** The part of platform i under the ball (which stays at angle 0, facing the player). */
export function partUnder(s, i) {
  const p = s.platforms[i], local = ((((0 - s.turn - p.offset) % FULL) + FULL) % FULL);
  return p.parts[Math.floor(local / SECTOR)];
}

/** True if a turn is allowed: a whole number, not 0, at most MAX_TURN either way. */
export function turnOk(d) { return Number.isInteger(d) && d !== 0 && Math.abs(d) <= MAX_TURN; }

/** One tick: the tower turns by `turn`; the ball falls; crossing the next platform it falls through, bounces, smashes it, or is lost. */
export function step(s, turn = 0) {
  s.tick++; s.event = null;
  if (turn) s.turn = (((s.turn + turn) % FULL) + FULL) % FULL;
  s.vy = Math.min(MAX_FALL, s.vy + GRAVITY);
  const y = s.y + s.vy, n = s.platforms.length;
  const level = (s.passed + 1) * GAP;                         // the next platform's height (or the base's, after the last)
  if (s.vy > 0 && s.y < level && y >= level) {
    if (s.passed === n) { s.y = level; s.over = true; s.cleared = true; s.points += 500; s.event = 'cleared'; return; }
    const part = partUnder(s, s.passed);
    if (part === 1) { s.passed++; s.streak++; s.points += 10 * s.streak; s.y = y; s.event = 'through'; return; }
    if (s.streak >= SMASH) { s.passed++; s.smashed++; s.points += 50; s.streak = 0; s.y = level; s.vy = -BOUNCE; s.event = 'smash'; return; }
    if (part === 2) { s.y = level; s.over = true; s.hitRed = true; s.event = 'red'; return; }
    s.y = level; s.vy = -BOUNCE; s.streak = 0; s.event = 'bounce'; return;
  }
  s.y = y;
}

/** The score: the points gathered, and, for clearing the level, up to 500 more the sooner it was done. */
export function score(s) { return s.points + (s.cleared ? Math.max(0, 500 - Math.floor(s.tick / 6)) : 0); }

/**
 * Replays a record: moves are [tick, turn], ticks strictly rising, each turn allowed (turnOk); record.ticks is how many ticks were
 * played. @returns {{valid, solved, moves, optimal, score, reason}}  solved: the level cleared; optimal: the number of platforms
 */
export function replay(record) {
  const out = { valid: false, solved: false, moves: 0, optimal: 0, score: 0, reason: '' };
  let s;
  try { s = start(record.params, record.seed); } catch { out.reason = 'bad parameters'; return out; }
  const T = record.ticks;
  if (!Array.isArray(record.moves) || !Number.isInteger(T) || T < 0 || T > MAX_TICKS) { out.reason = 'no moves'; return out; }
  out.optimal = s.platforms.length;
  let i = 0;
  for (let t = 1; t <= T; t++) {
    if (s.over) { out.reason = `tick ${t} after the game ended`; return out; }
    let turn = 0;
    if (i < record.moves.length) {
      const m = record.moves[i];
      if (!Array.isArray(m) || m.length !== 2 || !Number.isInteger(m[0]) || m[0] < t || !turnOk(m[1])) { out.reason = `illegal move at ${i + 1}`; return out; }
      if (m[0] === t) { turn = m[1]; i++; }
    }
    step(s, turn);
  }
  if (i < record.moves.length) { out.reason = `illegal move at ${i + 1}`; return out; }
  out.valid = true; out.moves = record.moves.length; out.solved = s.cleared; out.score = score(s);
  out.reason = s.cleared ? 'cleared' : s.hitRed ? 'landed on red' : 'stopped';
  return out;
}
