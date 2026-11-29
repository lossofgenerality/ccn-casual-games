// CCN Casual Games · tests of the Clown Run rules (node tests/clownrun-rules.test.mjs)
// 200 games run at random, with every sprinkle on the glaze, never more than the cap, and every one waking away from the clown;
// a crash, a sticking, its explosion and the dizzy spell, a hopper's leap, the jump and its wait, and the round's end, by hand;
// then the recorded games.
// © Computational Classnotes · CC BY-NC-SA 4.0
import fs from 'node:fs';
import * as F from '../games/clownrun/clownrun-rules.js';
import { Rng } from '../kit/rng.js';
let failures = 0; const fail = (m) => { failures++; console.error('FAIL', m); };
const dist2 = (a, b) => F.wrapD(b.x - a.x) ** 2 + (b.y - a.y) ** 2;

// the whole-number square root and the short way round
for (const n of [0, 1, 2, 3, 4, 15, 16, 17, 99999999, 100000000, 4294967295, 32400000000]) { const r = F.isqrt(n); if (r * r > n || (r + 1) * (r + 1) <= n) fail(`isqrt ${n}`); }
if (F.wrapD(F.W - 10) !== -10 || F.wrapD(10 - F.W) !== 10 || F.wrapD(F.W / 2) !== F.W / 2 || F.wrapD(-F.W / 2) !== F.W / 2) fail('wrapD');

// at random: the sprinkles stay on the glaze, under the cap, and wake away from the clown
const pick = new Rng(424242);
for (let seed = 1; seed <= 200; seed++) {
  const level = 1 + (seed % 20), s = F.start({ level }, seed);
  while (!s.over) {
    F.step(s, pick.below(20) === 0 ? pick.below(9) : null);
    if (s.x < 0 || s.x >= F.W || Math.abs(s.y) > F.Y) fail(`seed ${seed} tick ${s.tick}: the clown off the glaze`);
    if (s.sprinkles.length > F.capOf(level, s.tick)) fail(`seed ${seed} tick ${s.tick}: over the cap`);
    for (const p of s.sprinkles) if (p.x < 0 || p.x >= F.W || Math.abs(p.y) > F.Y) fail(`seed ${seed} tick ${s.tick}: a sprinkle off the glaze`);
    for (const e of s.events) if (e.type === 'wake') { const p = s.sprinkles.find((q) => q.id === e.id); if (p && dist2(p, s) < F.SAFE * F.SAFE) fail(`seed ${seed} tick ${s.tick}: woke too near`); }
    if (s.lives < 0) fail(`seed ${seed}: lives below 0`);
  }
}

// by hand: a fresh state with no waking, and sprinkles set down where wanted
const bare = (sprinkles) => { const s = F.start({ level: 1 }, 1); s.nextSpawn = 1e9; s.sprinkles = sprinkles.map((p, i) => ({ id: i + 1, kind: 'crawl', state: 'crawl', t: 0, tx: 0, ty: 0, fuse: 0, ...p })); return s; };
// a crash: two crawlers either side of the clown, far off, run into each other before reaching him? Set them face to face instead.
let s = bare([{ x: 50000, y: 5000 }, { x: 50000, y: -5000 }]); s.x = 50000; s.y = 0;   // both come at the clown from either side
s.dizzy = 1000; for (let i = 0; i < 80 && s.crashes === 0; i++) F.step(s, null);
if (s.crashes !== 1 || s.sprinkles.length !== 0) fail('a crash');
// a sticking, then the explosion FUSE ticks on, a life lost, the dizzy spell, and a neighbour popped by the blast
s = bare([{ x: 1400, y: 0 }, { x: 4000, y: 3000, state: 'wake', t: 1000 }]);
F.step(s, null);
if (!s.sprinkles.some((p) => p.state === 'stuck')) fail('sticking');
for (let i = 1; i < F.FUSE; i++) F.step(s, null);
if (s.lives !== F.LIVES - 1 || s.blasted !== 1 || s.sprinkles.length !== 0 || s.dizzy !== F.DIZZY - 1) fail('the explosion');
// dizzy: a crawler on the clown does not stick
s = bare([{ x: 0, y: 0 }]); s.dizzy = 10; F.step(s, null);
if (s.sprinkles[0].state === 'stuck') fail('stuck while dizzy');
// the round's end: survival points and the bonus
s = bare([]); while (!s.over) F.step(s, null);
if (!s.solved || s.tick !== F.ROUND || s.points !== F.ROUND / 3 + 500 + 250 * F.LIVES) fail('the round');
// a hopper rests, then leaps at where the clown was
s = bare([{ x: 20000, y: 0, kind: 'hop', state: 'rest', t: 1 }]); s.dizzy = 1000; F.step(s, null);
if (s.sprinkles[0].state !== 'leap' || s.sprinkles[0].tx !== s.x) fail('a leap');

// the jump: in the air JUMP_TICKS, nothing sticks meanwhile; then a wait of JUMP_WAIT ticks, during which a jump does nothing
s = bare([{ x: 0, y: 0 }]); F.step(s, F.JUMP);
if (s.air !== F.JUMP_TICKS - 1 || s.jumps !== 1 || s.sprinkles[0].state === 'stuck') fail('a jump begins, nothing sticks');
for (let i = 1; i < F.JUMP_TICKS - 1; i++) F.step(s, null);
if (s.sprinkles[0].state === 'stuck' || s.air !== 1) fail('in the air throughout');
F.step(s, null);
if (s.air !== 0 || s.jumpWait !== F.JUMP_WAIT || !s.events.some((e) => e.type === 'land')) fail('the landing and the wait');
s = bare([]); F.step(s, F.JUMP); for (let i = 1; i < F.JUMP_TICKS; i++) F.step(s, null);
F.step(s, F.JUMP); if (s.jumps !== 1 || s.air !== 0) fail('a jump during the wait does nothing');
for (let i = 1; i < F.JUMP_WAIT; i++) F.step(s, null);
F.step(s, F.JUMP); if (s.jumps !== 2 || s.air !== F.JUMP_TICKS - 1) fail('a jump once the wait is over');
s = bare([]); F.step(s, 3); F.step(s, F.JUMP); if (s.dir !== 3) fail('a jump keeps the way');

const j = JSON.parse(fs.readFileSync(new URL('./clownrun-records.json', import.meta.url)));
for (const t of j.records) { const got = F.replay(t.record); for (const k of Object.keys(t.expect)) if (got[k] !== t.expect[k]) fail(`${t.name}: ${k}`); }
console.log(failures === 0 ? `True (${j.records.length} games; 200 at random)` : `False (${failures})`);
process.exit(failures ? 1 : 0);
