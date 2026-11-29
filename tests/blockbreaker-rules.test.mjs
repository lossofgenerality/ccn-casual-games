// CCN Casual Games · tests of the Block Breaker 3D rules (node tests/blockbreaker-rules.test.mjs)
// The wall symmetric and within the field; the ball never inside a brick or out of the sides, over many seeds of random play;
// the paddle's eight parts by hand; then the recorded games.
// © Computational Classnotes · CC BY-NC-SA 4.0
import fs from 'node:fs';
import * as B from '../games/blockbreaker/blockbreaker-rules.js';
import { Rng } from '../kit/rng.js';
let failures = 0; const fail = (m) => { failures++; console.error('FAIL', m); };
const rng = new Rng(5);
for (let seed = 1; seed <= 80; seed++) {
  const level = 1 + (seed % 20), s = B.start({ level }, seed);
  const key = (b) => `${b.row}:${b.x0}`, have = new Map(s.bricks.map((b) => [key(b), b.hp]));
  for (const b of s.bricks) if (have.get(`${b.row}:${B.W - b.x1}`) !== b.hp) fail(`seed ${seed}: the wall is not symmetric`);
  for (let t = 0; t < 4000 && !s.over; t++) {
    B.step(s, t % 15 === 0 ? rng.below(3) - 1 : null);
    if (s.x - B.RADIUS < 0 || s.x + B.RADIUS > B.W || s.y + B.RADIUS > B.H) { fail(`seed ${seed} tick ${t}: out of the field`); break; }
    if (s.bricks.some((b) => b.hp > 0 && s.x + B.RADIUS > b.x0 && s.x - B.RADIUS < b.x1 && s.y + B.RADIUS > b.y0 && s.y - B.RADIUS < b.y1)) { fail(`seed ${seed} tick ${t}: inside a brick`); break; }
  }
}
// the paddle's eight parts: a ball falling onto each part goes back up in that part's direction
for (let k = 0; k < 8; k++) {
  const s = B.start({ level: 1 }, 7), pw = B.paddleWidth(1); s.bricks = []; s.left = 1; s.serving = 0;
  s.px = 4000; s.x = 4000 - pw / 2 + Math.floor((k + 0.5) * pw / 8); s.y = B.PADDLE_Y + B.RADIUS + 50; s.vx = 0; s.vy = -100;
  B.step(s, 0);
  if (s.event !== 'paddle' || s.vx !== B.tdiv(B.DIRS[k][0] * B.speedOf(1), 1000) || s.vy !== B.tdiv(B.DIRS[k][1] * B.speedOf(1), 1000)) fail(`paddle part ${k}`);
}
const j = JSON.parse(fs.readFileSync(new URL('./blockbreaker-records.json', import.meta.url)));
for (const t of j.records) { const got = B.replay(t.record); for (const k of Object.keys(t.expect)) if (got[k] !== t.expect[k]) fail(`${t.name}: ${k}`); }
console.log(failures === 0 ? `True (${j.records.length} games; 80 walls played at random)` : `False (${failures})`);
process.exit(failures ? 1 : 0);
