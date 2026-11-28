// CCN Casual Games · Ring Tower · the rules
// A tall tower of rings; a cannon fires at it; each shot that reaches the tower takes one hit off the top ring. A guard of one to four
// arcs turns round the tower's top; a shot that arrives while the guard covers the cannon's line ends the game.
// Everything runs in ticks (30 a second) with whole numbers: angles in hundredths of a degree. The tower, the guard and its reversals
// are drawn from the seed with xorshift32. The kernel's ringReplay plays the same; tests/ringtower-records.json holds games whose
// results must agree in both.
// © Computational Classnotes · CC BY-NC-SA 4.0
import { Rng } from '../../kit/rng.js';

export const GAME = 'ringtower';
export const TICKS_PER_SECOND = 30;
export const FLIGHT = 6;          // ticks from firing to arrival
export const COOLDOWN = 4;        // ticks between shots, at least
export const FULL = 36000;        // a full turn, in hundredths of a degree
export const MAX_TICKS = 30000;

export function levelOk(p) { return !!p && Number.isInteger(p.level) && p.level >= 1 && p.level <= 20; }

/** The game's state at tick 0, from the level and the seed. */
export function start(params, seed) {
  if (!levelOk(params)) throw new Error('level');
  const L = params.level, rng = new Rng(seed);
  const n = 20 + 5 * L, rings = [];
  for (let i = 0; i < n; i++) {
    const hp = rng.below(100) < Math.min(40, 5 * (L - 1)) ? 2 : 1;
    rings.push({ hp, colour: rng.below(6) });
  }
  const arcs = [], count = 1 + Math.min(3, Math.floor((L - 1) / 6));
  for (let i = 0; i < count; i++) arcs.push({ offset: Math.floor((FULL * i) / count) + rng.below(2000), width: 3000 + rng.below(2000) });
  const speed = 120 + 12 * L + rng.below(60);
  const s = { level: L, rng, rings, top: n - 1, arcs, speed, dir: 1, angle: rng.below(FULL), tick: 0, nextReverse: L >= 3 ? 60 + rng.below(121) : 0,
    flying: [], lastShot: -COOLDOWN, removed: 0, over: false, cleared: false, hitGuard: false };
  return s;
}

/** True when an arc of the guard covers the cannon's line (angle 0). */
export function guardCovers(s) {
  return s.arcs.some((a) => ((((0 - (s.angle + a.offset)) % FULL) + FULL) % FULL) < a.width);
}

/** True when a shot may be fired at the next tick. */
export function canFire(s) { return !s.over && s.tick + 1 - s.lastShot >= COOLDOWN; }

/** One tick: the guard turns (and may reverse); shots arriving now take effect; a shot is fired if asked. */
export function step(s, fire = false) {
  s.tick++;
  s.angle = (((s.angle + s.dir * s.speed) % FULL) + FULL) % FULL;
  if (s.nextReverse && s.tick === s.nextReverse) { s.dir = -s.dir; s.nextReverse = s.tick + 60 + s.rng.below(121); }
  const arriving = s.flying.filter((t) => t === s.tick);
  s.flying = s.flying.filter((t) => t !== s.tick);
  for (let i = 0; i < arriving.length && !s.over; i++) {
    if (guardCovers(s)) { s.over = true; s.hitGuard = true; break; }
    const r = s.rings[s.top]; r.hp--;
    if (r.hp === 0) { s.top--; s.removed++; if (s.top < 0) { s.over = true; s.cleared = true; } }
  }
  if (fire && !s.over) { s.flying.push(s.tick + FLIGHT); s.lastShot = s.tick; }
}

/** The score: 10 for each ring removed; clearing the tower adds 1000, and up to 1000 more the sooner it falls. */
export function score(s) {
  return 10 * s.removed + (s.cleared ? 1000 + Math.max(0, 1000 - Math.floor(s.tick / 3)) : 0);
}

/**
 * Replays a record: moves are the ticks at which shots were fired, rising, at least COOLDOWN apart; record.ticks is how many ticks
 * were played. @returns {{valid, solved, moves, optimal, score, reason}}  solved means the tower was cleared
 */
export function replay(record) {
  const out = { valid: false, solved: false, moves: 0, optimal: 0, score: 0, reason: '' };
  let s;
  try { s = start(record.params, record.seed); } catch { out.reason = 'bad parameters'; return out; }
  const T = record.ticks;
  if (!Array.isArray(record.moves) || !Number.isInteger(T) || T < 0 || T > MAX_TICKS) { out.reason = 'no moves'; return out; }
  out.optimal = s.rings.reduce((a, r) => a + r.hp, 0);
  let i = 0;
  for (let t = 1; t <= T; t++) {
    if (s.over) { out.reason = `tick ${t} after the game ended`; return out; }
    let fire = false;
    if (i < record.moves.length) {
      const m = record.moves[i];
      if (!Number.isInteger(m) || m < t) { out.reason = `illegal move at ${i + 1}`; return out; }
      if (m === t) { if (t - s.lastShot < COOLDOWN) { out.reason = `illegal move at ${i + 1}`; return out; } fire = true; i++; }
    }
    step(s, fire);
  }
  if (i < record.moves.length) { out.reason = `illegal move at ${i + 1}`; return out; }
  out.valid = true; out.moves = record.moves.length; out.solved = s.cleared; out.score = score(s);
  out.reason = s.cleared ? 'cleared' : s.hitGuard ? 'hit the guard' : 'stopped';
  return out;
}
