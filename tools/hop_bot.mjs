// A test player for Kirakira Hop: aims at the reachable island of the next row nearest across, waits a bounce when a Yamikaze would
// be there as it lands, and steers to the island's middle. Skill (0 to 1) sets how often it judges well.
// © Computational Classnotes · CC BY-NC-SA 4.0
import * as K from '../games/kirakirahop/kirakirahop-rules.js';
export function bot(s, rng, skill = 1) {
  const sloppy = () => rng && rng.below(1000) >= skill * 1000;
  const aim = (cx) => Math.max(-100, Math.min(100, Math.round(((cx - s.x) * 100) / (K.SIDE * 3)) * 10 / 10));
  const airLeft = s.dur - (s.tick - s.t0);
  // in the air: steer to the target island's middle
  const target = (row) => { let best = null; for (const p of s.isles.rows[row]) if (!best || Math.abs(p.cx - s.x) < Math.abs(best.cx - s.x)) best = p; return best; };
  if (s.dizzy > 0) return [0, 0];
  const goal = target(s.to);
  let steer = goal ? Math.max(-100, Math.min(100, Math.round((goal.cx - s.x) / Math.max(1, airLeft) * 100 / K.SIDE / 10) * 10)) : 0;
  // the decision for the next takeoff (it happens at the landing tick): hop if the next row's island is reachable and no kite waits
  let go = 1;
  const nxt = s.row + 1 <= s.isles.n + 1 ? target(s.row + 1) : null;
  if (nxt) {
    const land = s.tick + airLeft + K.HOP, kx = K.kiteAt(s.isles, s.to + 1, land);
    if (kx !== null && Math.abs(nxt.cx - kx) < K.KITE_REACH + 400) go = 0;
    if (Math.abs(nxt.cx - (goal ? goal.cx : s.x)) > K.SIDE * K.HOP - 300) go = go;   // reachable by design
  }
  if (sloppy()) { steer = Math.round((rng.below(21) - 10)) * 10; go = rng.below(2); }
  return [steer, go];
}
