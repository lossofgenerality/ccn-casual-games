// CCN Casual Games · Twist Cube · the rules
// A cube of 2 × 2 × 2 or 3 × 3 × 3 small cubes; each face can be turned. Scrambled from the seed; solved when every face shows one
// colour. Every sticker has a whole-number place and facing: small cubes' centres at -(n-1), …, n-1 in steps of 2 on each axis, and a
// sticker one further out along its facing. A turn moves the stickers of one outer layer a quarter turn about that face.
// Turn-based: no ticks. The kernel's twistReplay plays the same; tests/twistcube-records.json holds games whose results must agree.
// © Computational Classnotes · CC BY-NC-SA 4.0
import { Rng } from '../../kit/rng.js';

export const GAME = 'twistcube';
export const SIZES = { 2: '2 × 2 × 2', 3: '3 × 3 × 3' };
export const FACES = ['U', 'D', 'R', 'L', 'F', 'B'];
export const AXIS = { U: [0, 1, 0], D: [0, -1, 0], R: [1, 0, 0], L: [-1, 0, 0], F: [0, 0, 1], B: [0, 0, -1] };
export const SCRAMBLE = { 2: 11, 3: 20 };
export const MAX_MOVES = 2000;

export function sizeOk(p) { return !!p && (p.size === 2 || p.size === 3); }

/** A move: a face letter, then nothing (a quarter turn clockwise, seen from outside), ' (anticlockwise) or 2 (a half turn). */
export function parse(m) {
  if (typeof m !== 'string' || m.length < 1 || m.length > 2 || !FACES.includes(m[0])) return null;
  const q = m.length === 1 ? 1 : m[1] === "'" ? 3 : m[1] === '2' ? 2 : 0;
  return q ? { face: m[0], quarters: q } : null;
}
export const inverse = (m) => (m.length === 1 ? m + "'" : m[1] === "'" ? m[0] : m);

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** A quarter turn clockwise about the outward axis u (seen from outside): v -> u(u·v) - u×v. */
function quarter(v, u) { const c = cross(u, v), d = dot(u, v); return [u[0] * d - c[0], u[1] * d - c[1], u[2] * d - c[2]]; }

/** The solved cube: each sticker {pos, normal, colour}; colour is the index of its face in FACES. */
export function solved(n) {
  const stickers = [];
  FACES.forEach((f, colour) => {
    const u = AXIS[f], axis = u.findIndex((x) => x !== 0);
    for (let a = -(n - 1); a <= n - 1; a += 2) for (let b = -(n - 1); b <= n - 1; b += 2) {
      const pos = [0, 0, 0], others = [0, 1, 2].filter((k) => k !== axis);
      pos[axis] = u[axis] * n; pos[others[0]] = a; pos[others[1]] = b;
      stickers.push({ pos, normal: u.slice(), colour });
    }
  });
  return { n, stickers };
}

/** Applies one move (already checked) to the cube, in place. */
export function turn(cube, m) {
  const { face, quarters } = parse(m), u = AXIS[face], n = cube.n;
  for (const s of cube.stickers) {
    if (dot(s.pos, u) < n - 1) continue;              // not in the outer layer of that face
    for (let q = 0; q < quarters; q++) { s.pos = quarter(s.pos, u); s.normal = quarter(s.normal, u); }
  }
}

/** True when every face shows one colour. */
export function isSolved(cube) {
  const seen = new Map();
  for (const s of cube.stickers) { const k = s.normal.join(','); if (!seen.has(k)) seen.set(k, s.colour); else if (seen.get(k) !== s.colour) return false; }
  return true;
}

/** The scramble drawn from the seed: SCRAMBLE[n] moves, never the same face twice running; and, if those leave the cube solved,
 *  more drawn the same way until it is not. */
export function scramble(n, seed) {
  const rng = new Rng(seed), out = [], cube = solved(n); let last = -1;
  while (out.length < SCRAMBLE[n] || isSolved(cube)) {
    let f; do { f = rng.below(6); } while (f === last);
    last = f; const m = FACES[f] + ['', "'", '2'][rng.below(3)];
    out.push(m); turn(cube, m);
  }
  return out;
}

/** The game at its start: the cube, scrambled. */
export function start(params, seed) {
  if (!sizeOk(params)) throw new Error('size');
  const cube = solved(params.size);
  for (const m of scramble(params.size, seed)) turn(cube, m);
  return cube;
}

/** The score: 1000 for solving, and 1000 more less 5 for each move (never below 0). */
export function score(moves, isDone) { return isDone ? 1000 + Math.max(0, 1000 - 5 * moves) : 0; }

/** Replays a record: moves are move strings, at most MAX_MOVES; no move after the cube is solved.
 *  @returns {{valid, solved, moves, optimal, score, reason}}  optimal: the scramble's length, an upper bound on the fewest moves */
export function replay(record) {
  const out = { valid: false, solved: false, moves: 0, optimal: 0, score: 0, reason: '' };
  let cube;
  try { cube = start(record.params, record.seed); } catch { out.reason = 'bad parameters'; return out; }
  out.optimal = scramble(record.params.size, record.seed).length;   // the scramble's length: the cube can always be solved in as many
  if (!Array.isArray(record.moves) || record.moves.length > MAX_MOVES) { out.reason = 'no moves'; return out; }
  for (let i = 0; i < record.moves.length; i++) {
    if (isSolved(cube)) { out.reason = `move ${i + 1} after the cube was solved`; return out; }
    if (!parse(record.moves[i])) { out.reason = `illegal move at ${i + 1}`; return out; }
    turn(cube, record.moves[i]);
  }
  out.valid = true; out.moves = record.moves.length; out.solved = isSolved(cube); out.score = score(out.moves, out.solved);
  out.reason = out.solved ? 'solved' : 'not solved';
  return out;
}
