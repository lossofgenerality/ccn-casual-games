// CCN Casual Games · Clown Run · the rules
// A clown runs on the glazed top of a great donut. Some of the sprinkles on the glaze are alive: they wake, crawl or hop after him,
// and one that touches him sticks and, when its fuse burns down, explodes. Two live sprinkles that run into each other pop.
// Survive the round (3 minutes) with as many of his 3 lives as possible. He can jump (since 29 November 2026, 17:20): for JUMP_TICKS
// he is in the air and nothing can stick to him; after landing he must wait JUMP_WAIT ticks before jumping again.
// Everything runs in ticks (30 a second) with whole numbers, on the glaze laid out flat: x around the ring (0 to W, wrapping round),
// y across the glaze (-Y on the inner side to Y on the outer side). The drawing bends it onto the donut; nothing drawn decides.
// The sprinkles are drawn from the seed with xorshift32. The kernel's clownReplay plays the same, statement for statement;
// tests/clownrun-records.json holds games whose results must agree in both.
// © Computational Classnotes · CC BY-NC-SA 4.0
import { Rng } from '../../kit/rng.js';

export const GAME = 'clownrun';
export const TICKS_PER_SECOND = 30;
export const ROUND = 5400;            // ticks in a round: 3 minutes
export const MAX_TICKS = ROUND;
export const W = 180000;              // round the ring
export const Y = 16000;               // the glaze's half-width
export const CLOWN = 900, SPRINKLE = 600;
export const RUN = 240, RUN_DIAG = 170; // the clown's speed a tick, straight and diagonally
export const LIVES = 3;
export const WAKE = 36;               // ticks a sprinkle wriggles, harmless, before it moves
export const FUSE = 40;               // ticks from sticking to exploding
export const BLAST = 5000;            // what an explosion pops round it
export const DIZZY = 75;              // ticks after an explosion when nothing sticks to the clown
export const SAFE = 12000, NEAR = 45000; // a sprinkle wakes between SAFE and NEAR round the ring from the clown, ahead or behind
export const LEAP = 520, LEAP_TICKS = 14;
export const JUMP_TICKS = 16, JUMP_WAIT = 45;  // in the air 16 ticks (0.53 s); then 45 ticks (1.5 s) before the next jump
export const JUMP = 9;                          // the move that jumps; the way he runs is kept
/** The eight ways and standing: [dx, dy] of each, 0 standing, then 1 (x falling, "ahead") turning to the right. */
export const DIRS = [[0, 0], [-1, 0], [-1, 1], [0, 1], [1, 1], [1, 0], [1, -1], [0, -1], [-1, -1]];

export const tdiv = (a, b) => (a < 0 ? -Math.floor(-a / b) : Math.floor(a / b));
/** The whole-number square root, exact (⌊√n⌋) for every n the game meets. */
export function isqrt(n) { let r = Math.floor(Math.sqrt(n)); while (r * r > n) r--; while ((r + 1) * (r + 1) <= n) r++; return r; }
/** x2 - x1 the short way round the ring: -W/2 < d <= W/2. */
export function wrapD(d) { d = ((d % W) + W) % W; return d > W / 2 ? d - W : d; }
export function levelOk(p) { return !!p && Number.isInteger(p.level) && p.level >= 1 && p.level <= 20; }

export const crawlSpeed = (level, tick) => Math.min(200, 80 + 4 * level + 4 * Math.floor(tick / 450));
export const restOf = (level) => 50 - level;                      // a hopper's rest between leaps
export const hopperPercent = (level) => Math.min(45, 3 + 2 * level);
export const capOf = (level, tick) => Math.min(20, 4 + Math.floor(level / 2) + Math.floor(tick / 900));
export const intervalOf = (level, tick) => Math.max(25, 160 - 5 * level - 8 * Math.floor(tick / 600));

/** The state at tick 0: the clown at x = 0 on the glaze's middle line, standing, nothing awake; the first sprinkle wakes at tick 30. */
export function start(params, seed) {
  if (!levelOk(params)) throw new Error('level');
  return { level: params.level, rng: new Rng(seed), x: 0, y: 0, dir: 0, tick: 0, lives: LIVES, dizzy: 0, air: 0, jumpWait: 0, jumps: 0, nextSpawn: 30, nextId: 1,
    sprinkles: [], points: 0, crashes: 0, blasted: 0, over: false, solved: false, events: [] };
}

export const dirOk = (d) => Number.isInteger(d) && d >= 0 && d <= JUMP;   // 0 to 8 a way, 9 a jump
const clampY = (y) => Math.max(-Y, Math.min(Y, y));
const d2 = (ax, ay, bx, by) => { const dx = wrapD(bx - ax), dy = by - ay; return dx * dx + dy * dy; };

/** Moves (x, y) toward (tx, ty) by at most sp; returns [x, y]. */
function toward(x, y, tx, ty, sp) {
  const dx = wrapD(tx - x), dy = ty - y, d = isqrt(dx * dx + dy * dy);
  if (d <= sp) return [((tx % W) + W) % W, ty];
  return [(((x + tdiv(dx * sp, d)) % W) + W) % W, clampY(y + tdiv(dy * sp, d))];
}

/** One tick: a new way takes effect, or a jump begins (when he is on the glaze and his wait is over; otherwise it does nothing); the
 *  clown runs; a sprinkle may wake; the sprinkles move; crashes, sticking (never while he is in the air), fuses, the round's end. */
export function step(s, dir = null) {
  if (s.over) return;
  s.tick++; s.events = [];
  if (dir === JUMP) { if (s.air === 0 && s.jumpWait === 0) { s.air = JUMP_TICKS; s.jumps++; s.events.push({ type: 'jump' }); } }
  else if (dir !== null) s.dir = dir;
  const [ux, uy] = DIRS[s.dir], v = ux !== 0 && uy !== 0 ? RUN_DIAG : RUN;
  s.x = (((s.x + ux * v) % W) + W) % W; s.y = clampY(s.y + uy * v);

  // a sprinkle wakes, ahead of the clown or behind him, when there is room
  if (s.tick >= s.nextSpawn) {
    s.nextSpawn = s.tick + intervalOf(s.level, s.tick);
    if (s.sprinkles.length < capOf(s.level, s.tick)) {
      const ahead = s.rng.below(2) === 0 ? -1 : 1, x = (((s.x + ahead * (SAFE + s.rng.below(NEAR - SAFE + 1))) % W) + W) % W;
      const y = s.rng.below(2 * (Y - 1000) + 1) - (Y - 1000), hopper = s.rng.below(100) < hopperPercent(s.level);
      const sp = { id: s.nextId++, kind: hopper ? 'hop' : 'crawl', state: 'wake', x, y, t: WAKE, tx: 0, ty: 0, fuse: 0 };
      s.sprinkles.push(sp); s.events.push({ type: 'wake', id: sp.id });
    }
  }

  // the sprinkles move, in order
  const cs = crawlSpeed(s.level, s.tick);
  for (const p of s.sprinkles) {
    if (p.state === 'wake') { if (--p.t <= 0) { p.state = p.kind === 'hop' ? 'rest' : 'crawl'; p.t = restOf(s.level); } }
    else if (p.state === 'crawl') [p.x, p.y] = toward(p.x, p.y, s.x, s.y, cs);
    else if (p.state === 'rest') { if (--p.t <= 0) { p.state = 'leap'; p.t = LEAP_TICKS; p.tx = s.x; p.ty = s.y; s.events.push({ type: 'leap', id: p.id }); } }
    else if (p.state === 'leap') {
      [p.x, p.y] = toward(p.x, p.y, p.tx, p.ty, LEAP);
      if (--p.t <= 0 || (p.x === ((p.tx % W) + W) % W && p.y === p.ty)) { p.state = 'rest'; p.t = restOf(s.level); }
    } else if (p.state === 'stuck') { p.x = s.x; p.y = s.y; }
  }

  // two moving sprinkles that meet both pop
  const moving = (p) => p.state === 'crawl' || p.state === 'rest' || p.state === 'leap';
  const R2 = (2 * SPRINKLE) ** 2;
  for (let i = 0; i < s.sprinkles.length; i++) {
    const a = s.sprinkles[i]; if (!moving(a)) continue;
    for (let j = i + 1; j < s.sprinkles.length; j++) {
      const b = s.sprinkles[j]; if (!moving(b)) continue;
      if (d2(a.x, a.y, b.x, b.y) <= R2) {
        a.state = 'popped'; b.state = 'popped'; s.crashes++; s.points += 100;
        s.events.push({ type: 'crash', a: a.id, b: b.id, x: a.x, y: a.y }); break;
      }
    }
  }

  // a moving sprinkle that touches the clown sticks, unless he is dizzy or in the air
  const C2 = (CLOWN + SPRINKLE) ** 2;
  if (s.dizzy === 0 && s.air === 0) for (const p of s.sprinkles) {
    if (moving(p) && d2(p.x, p.y, s.x, s.y) <= C2) { p.state = 'stuck'; p.fuse = FUSE; p.x = s.x; p.y = s.y; s.events.push({ type: 'stick', id: p.id }); }
  }

  // fuses burn; an explosion costs a life and pops every sprinkle round it
  for (const p of s.sprinkles) {
    if (p.state !== 'stuck' || --p.fuse > 0) continue;
    p.state = 'popped'; s.lives--; s.dizzy = DIZZY;
    let n = 0;
    for (const q of s.sprinkles) {
      if (q.state === 'popped' || d2(q.x, q.y, s.x, s.y) > BLAST * BLAST) continue;
      if (q.state !== 'stuck') { n++; s.points += 25; }
      q.state = 'popped';
    }
    s.blasted += n; s.events.push({ type: 'blast', id: p.id, x: s.x, y: s.y, n });
    if (s.lives <= 0) break;
  }
  s.sprinkles = s.sprinkles.filter((p) => p.state !== 'popped');
  if (s.dizzy > 0) s.dizzy--;
  if (s.air > 0) { if (--s.air === 0) { s.jumpWait = JUMP_WAIT; s.events.push({ type: 'land' }); } }
  else if (s.jumpWait > 0) s.jumpWait--;

  if (s.lives <= 0) { s.over = true; return; }
  if (s.tick % 3 === 0) s.points++;
  if (s.tick >= ROUND) { s.over = true; s.solved = true; s.points += 500 + 250 * s.lives; }
}

export const score = (s) => s.points;

/**
 * Replays a record: moves are [tick, dir], ticks strictly rising, each dir 0 to 8 (a way) or 9 (a jump); record.ticks is how many ticks were played.
 * @returns {{valid, solved, moves, optimal, score, reason, lives, popped}}  solved: the round survived; optimal: the round's ticks
 */
export function replay(record) {
  const out = { valid: false, solved: false, moves: 0, optimal: ROUND, score: 0, reason: '', lives: 0, popped: 0 };
  let s;
  try { s = start(record.params, record.seed); } catch { out.reason = 'bad parameters'; out.optimal = 0; return out; }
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
  out.valid = true; out.moves = record.moves.length; out.score = score(s); out.solved = s.solved;
  out.lives = s.lives; out.popped = 2 * s.crashes + s.blasted;
  out.reason = s.solved ? 'survived' : s.over ? 'caught' : 'stopped';
  return out;
}
