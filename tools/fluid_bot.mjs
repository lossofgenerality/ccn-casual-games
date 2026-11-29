// A test player for Fluid Maze: tilts the way most of the water should go, by the distance to the drain along the open squares.
// © Computational Classnotes · CC BY-NC-SA 4.0
import * as P from '../games/fluidmaze/fluidmaze-rules.js';
export function distances(s) {
  const G = s.G, d = new Array(G * G).fill(-1), q = [];
  for (let p = 0; p < G * G; p++) if (s.grid[p] === P.DRAIN) { d[p] = 0; q.push(p); }
  for (let h = 0; h < q.length; h++) { const p = q[h]; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const r = p + dy * G + dx; if (d[r] < 0 && s.grid[r] !== P.WALL) { d[r] = d[p] + 1; q.push(r); } } }
  return d;
}
export function bot(s, dist, opts = {}) {
  const G = s.G, votes = new Map();
  for (let p = 0; p < G * G; p++) if (s.grid[p] > 0) {
    let best = null, bd = dist[p];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const r = p + dy * G + dx; if (dist[r] >= 0 && dist[r] < bd) { bd = dist[r]; best = dx + ',' + dy; } }
    if (best) votes.set(best, (votes.get(best) || 0) + 1);
  }
  let top = null, n = -1; for (const [k, v] of votes) if (v > n) { n = v; top = k; }
  if (!top) return [0, 0];
  const [dx, dy] = top.split(',').map(Number); const a = opts.amp || 100;
  return [dx * a, dy * a];
}
const copy = (s) => ({ ...s, grid: s.grid.slice() });
const total = (s, dist) => { let t = 0; for (let p = 0; p < s.grid.length; p++) if (s.grid[p] > 0) t += dist[p]; return t; };
/** A test player that looks ahead: tries each of the eight full tilts (and level) for `ahead` ticks, and takes the one that leaves the water nearest the drain. */
export function planner(s, dist, ahead = 15) {
  let best = [0, 0], bv = Infinity;
  for (const t of [[100, 0], [100, 100], [0, 100], [-100, 100], [-100, 0], [-100, -100], [0, -100], [100, -100], [50, 0], [50, 50], [0, 50], [-50, 50], [-50, 0], [-50, -50], [0, -50], [50, -50]]) {
    const c = copy(s); P.step(c, t); for (let k = 1; k < ahead && !c.over; k++) P.step(c, null);
    const v = total(c, dist) - 1000 * c.drained;
    if (v < bv) { bv = v; best = t; }
  }
  return best;
}
