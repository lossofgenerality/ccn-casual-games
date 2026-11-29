// Makes tests/clownrun-records.json: games of every kind, with their results by the JavaScript rules. The kernel's clownReplay must agree.
// The test players: careful (looks a few ticks ahead, keeps away from every live sprinkle and leads them into one another, and
// jumps when one comes within reach), hasty (the same, deciding only every 12 ticks and sometimes wrongly), careless (runs at random), still (never moves).
// node tools/make_clownrun_records.mjs [probe]   ·   © Computational Classnotes · CC BY-NC-SA 4.0
import fs from 'node:fs';
import * as F from '../games/clownrun/clownrun-rules.js';
import { Rng } from '../kit/rng.js';
const pick = new Rng(20261129);

/** The careful choice: for each way, the clown's place a few ticks on, scored by its distance from every live sprinkle. */
function choose(s, look) {
  let best = 0, bestV = -Infinity;
  for (let d = 0; d <= 8; d++) {
    const [ux, uy] = F.DIRS[d], v = ux && uy ? F.RUN_DIAG : F.RUN;
    const x = s.x + ux * v * look, y = Math.max(-F.Y, Math.min(F.Y, s.y + uy * v * look));
    let val = 0;
    for (const p of s.sprinkles) {
      if (p.state === 'stuck') continue;
      const tx = p.state === 'leap' ? p.tx : p.x, ty = p.state === 'leap' ? p.ty : p.y;
      const dx = F.wrapD(tx - x), dy = ty - y, dist = Math.sqrt(dx * dx + dy * dy);
      val -= p.state === 'wake' ? 2e7 / (dist + 500) : 6e7 / (dist + 300);
    }
    val -= 4000 * (y / F.Y) ** 4;                  // the middle of the glaze leaves room both ways
    if (d === s.dir) val += 1;
    if (val > bestV) { bestV = val; best = d; }
  }
  return best;
}

function play(params, seed, style, limit) {
  const s = F.start(params, seed), moves = []; let cur = 0;
  while (!s.over && s.tick < limit) {
    let want = cur;
    // the careful and the hasty jump when a moving sprinkle is within reach and the jump is ready
    if ((style === 'careful' || style === 'hasty') && s.air === 0 && s.jumpWait === 0 && s.sprinkles.some((p) => p.state !== 'wake' && p.state !== 'stuck' && (F.wrapD(p.x - s.x) ** 2 + (p.y - s.y) ** 2) < (style === 'careful' ? 2300 : 1900) ** 2)) {
      moves.push([s.tick + 1, F.JUMP]); F.step(s, F.JUMP); continue;
    }
    if (style === 'careless') { if (pick.below(15) === 0) want = pick.below(9); }
    else if (style === 'careful') want = choose(s, 15);
    else if (style === 'hasty') { if (s.tick % 12 === 0) want = pick.below(6) === 0 ? pick.below(9) : choose(s, 8); }
    if (want !== cur) { moves.push([s.tick + 1, want]); cur = want; F.step(s, want); } else F.step(s, null);
  }
  return { moves, ticks: s.tick };
}

const records = [];
const add = (name, record) => records.push({ name, record, expect: F.replay(record) });
for (const level of [1, 3, 6, 10, 14, 20]) {
  const seed = pick.next(), base = { game: 'clownrun', rules: 'CCNG 1.0a1', seed, params: { level } };
  for (const style of ['careful', 'hasty', 'careless', 'still']) add(`level ${level} ${style}`, { ...base, ...play({ level }, seed, style, F.ROUND) });
  add(`level ${level} stopped`, { ...base, ...play({ level }, seed, 'careful', 600) });
  const c = play({ level }, seed, 'careless', F.ROUND);
  if (c.ticks < F.ROUND) add(`level ${level} a tick after the end`, { ...base, moves: c.moves, ticks: c.ticks + 1 });
}
const b = { game: 'clownrun', rules: 'CCNG 1.0a1', seed: 7, params: { level: 1 } };
add('a way of 10', { ...b, moves: [[1, 10]], ticks: 5 });
add('a jump at once', { ...b, moves: [[1, 9]], ticks: 20 });
add('jumps too soon (ignored)', { ...b, moves: [[1, 9], [5, 9], [20, 9], [70, 9]], ticks: 120 });
add('two ways at one tick', { ...b, moves: [[2, 1], [2, 3]], ticks: 5 });
add('a way after the last tick', { ...b, moves: [[9, 1]], ticks: 5 });
add('ticks past the round', { ...b, moves: [], ticks: F.ROUND + 1 });
add('level 21', { ...b, params: { level: 21 }, moves: [], ticks: 1 });
if (process.argv[2] !== 'probe') fs.writeFileSync(new URL('../tests/clownrun-records.json', import.meta.url), JSON.stringify({ format: 'ccng-tests-1', rules: 'CCNG 1.0a1', records }) + '\n');
console.log(records.length, 'records');
for (const r of records) if (/careful|hasty|careless|still/.test(r.name)) console.log(r.name.padEnd(22), String(r.record.moves.length).padStart(4), String(r.record.ticks).padStart(5), JSON.stringify(r.expect));
