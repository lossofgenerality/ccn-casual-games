// CCN Casual Games · Tangram · the rules on the device
// Units: the small triangle's legs are √2. Every coordinate is c + d·√2/2 with whole numbers c and d, kept as the pair [c, d];
// a point is [[c, d], [c, d]]. A move places one piece: [piece, turn (eighths), flip (the parallelogram only), c1, d1, c2, d2],
// the translation of its canonical corners. The CCN Cloud keeps the solution and checks exactly (tangramReplay, in the Wolfram
// Language) that the seven pieces fill the silhouette; the device knows only the outline, and checks approximately, to notice the end.
// © Computational Classnotes · CC BY-NC-SA 4.0

export const GAME = 'tangram';
export const R = Math.SQRT2 / 2;
export const NAMES = ['large triangle', 'large triangle', 'middle triangle', 'square', 'small triangle', 'small triangle', 'parallelogram'];
export const CANONICAL = [[[0, 0], [4, 0], [2, 2]], [[0, 0], [4, 0], [2, 2]], [[0, 0], [2, 0], [0, 2]], [[1, 0], [2, 1], [1, 2], [0, 1]],
  [[0, 0], [2, 0], [1, 1]], [[0, 0], [2, 0], [1, 1]], [[0, 0], [2, 0], [3, 1], [1, 1]]];
export const AREA = [4, 4, 2, 2, 1, 1, 2];
/** The classic square: its outline (the device may know it; it is the same for everyone). */
export const SQUARE_OUTLINE = [[[0, 0], [0, 0]], [[4, 0], [0, 0]], [[4, 0], [4, 0]], [[0, 0], [4, 0]]];

/** A canonical corner turned by k eighths, flipped first if asked: a lattice point. */
export function turn([x, y], k, flip) {
  let p = flip ? [-x, y] : [x, y];
  for (let i = 0; i < Math.floor(k / 2); i++) p = [-p[1], p[0]];
  return k % 2 ? [[0, p[0] - p[1]], [0, p[0] + p[1]]] : [[p[0], 0], [p[1], 0]];
}

/** The corners of a placed piece, counter-clockwise, as lattice points. */
export function place([piece, k, flip, c1, d1, c2, d2]) {
  const pts = CANONICAL[piece].map((v) => { const t = turn(v, k, flip); return [[t[0][0] + c1, t[0][1] + d1], [t[1][0] + c2, t[1][1] + d2]]; });
  return flip ? pts.reverse() : pts;
}

/** The number c + d·√2/2, and a point's coordinates as numbers. */
export const val = ([c, d]) => c + d * R;
export const num = (p) => [val(p[0]), val(p[1])];
export const add = (a, b) => [[a[0][0] + b[0][0], a[0][1] + b[0][1]], [a[1][0] + b[1][0], a[1][1] + b[1][1]]];
export const sub = (a, b) => [[a[0][0] - b[0][0], a[0][1] - b[0][1]], [a[1][0] - b[1][0], a[1][1] - b[1][1]]];

/** True when the move is well formed. */
export function moveOk(m) {
  return Array.isArray(m) && m.length === 7 && m.every(Number.isInteger) && m[0] >= 0 && m[0] <= 6 && m[1] >= 0 && m[1] <= 7 &&
    (m[2] === 0 || m[2] === 1) && (m[2] === 0 || m[0] === 6) && m.slice(3).every((x) => Math.abs(x) <= 200);
}

/** Lattice points to snap to: the corners of the given polygons, and the lattice points along their edges. */
export function snapPoints(polys) {
  const out = [], seen = new Set(), push = (p) => { const k = JSON.stringify(p); if (!seen.has(k)) { seen.add(k); out.push(p); } };
  const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
  for (const poly of polys) for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], v = sub(b, a);
    push(a);
    const comps = [v[0][0], v[0][1], v[1][0], v[1][1]].filter((x) => x !== 0);
    const g = comps.reduce((x, y) => gcd(x, y), 0);
    for (let j = 1; j < g; j++) push([[a[0][0] + (v[0][0] / g) * j, a[0][1] + (v[0][1] / g) * j], [a[1][0] + (v[1][0] / g) * j, a[1][1] + (v[1][1] / g) * j]]);
  }
  return out;
}

// ---------- approximate geometry, to notice when the picture is complete ----------
const EPS = 1e-6;
function overlap(a, b) {      // convex polygons overlap with positive area (separating axes)
  const axes = [];
  for (const P of [a, b]) for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; axes.push([p[1] - q[1], q[0] - p[0]]); }
  return axes.every((ax) => {
    const pa = a.map((p) => p[0] * ax[0] + p[1] * ax[1]), pb = b.map((p) => p[0] * ax[0] + p[1] * ax[1]);
    return Math.min(Math.max(...pa), Math.max(...pb)) - Math.max(Math.min(...pa), Math.min(...pb)) > 1e-7 * Math.hypot(...ax);
  });
}
function onSegment(x, a, b) {
  const cr = (b[0] - a[0]) * (x[1] - a[1]) - (b[1] - a[1]) * (x[0] - a[0]);
  const dot = (x[0] - a[0]) * (b[0] - a[0]) + (x[1] - a[1]) * (b[1] - a[1]), len = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2;
  return Math.abs(cr) < EPS && dot > -EPS && dot < len + EPS;
}
/** Inside or on the outline (a simple polygon). */
export function inside(x, poly) {
  let ins = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    if (onSegment(x, poly[j], poly[i])) return true;
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > x[1]) !== (yj > x[1]) && x[0] < ((xj - xi) * (x[1] - yi)) / (yj - yi) + xi) ins = !ins;
  }
  return ins;
}
function strictlyInside(x, convex) {
  for (let i = 0; i < convex.length; i++) { const a = convex[i], b = convex[(i + 1) % convex.length]; if ((b[0] - a[0]) * (x[1] - a[1]) - (b[1] - a[1]) * (x[0] - a[0]) < 1e-7) return false; }
  return true;
}
/** Approximately: the placed pieces do not overlap and each lies in the outline (all seven needed). */
export function fills(placements, outline) {
  if (placements.length !== 7 || new Set(placements.map((m) => m[0])).size !== 7) return false;
  const P = placements.map((m) => place(m).map(num)), T = outline.map(num);
  for (let i = 0; i < 7; i++) for (let j = i + 1; j < 7; j++) if (overlap(P[i], P[j])) return false;
  for (const poly of P) {
    const c = poly.reduce((s, p) => [s[0] + p[0] / poly.length, s[1] + p[1] / poly.length], [0, 0]);
    const samples = [c, ...poly, ...poly.map((p, i) => { const q = poly[(i + 1) % poly.length]; return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; }),
      ...poly.map((p) => [p[0] + (c[0] - p[0]) * 0.05, p[1] + (c[1] - p[1]) * 0.05])];
    if (!samples.every((x) => inside(x, T))) return false;
    if (T.some((v) => strictlyInside(v, poly))) return false;
  }
  return true;
}

/** The score: floor(7000 ÷ placements) when the picture is filled; a perfect game (seven placements) scores 1000. */
export function score(moves, solved) { return solved && moves > 0 ? Math.floor(7000 / moves) : 0; }

/** Replays a record against the outline (as the device knows it): the last placement of each piece counts. */
export function replay(record, outline) {
  const out = { valid: false, solved: false, moves: 0, optimal: 7, score: 0, reason: '' };
  const kind = record.params && record.params.kind;
  if ((kind !== 'square' && kind !== 'shape') || !Number.isInteger(record.seed) || record.seed < 1 || record.seed > 0xffffffff || !Array.isArray(outline)) { out.reason = 'bad parameters'; return out; }
  if (!Array.isArray(record.moves)) { out.reason = 'no moves'; return out; }
  const last = new Map();
  for (let i = 0; i < record.moves.length; i++) { const m = record.moves[i]; if (!moveOk(m)) { out.reason = `illegal move at ${i + 1}`; return out; } last.set(m[0], m); }
  out.valid = true; out.moves = record.moves.length;
  out.solved = last.size === 7 && fills([...last.values()], outline);
  out.score = score(out.moves, out.solved);
  out.reason = out.solved ? 'solved' : 'not solved';
  return out;
}
