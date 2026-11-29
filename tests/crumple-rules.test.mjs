// CCN Casual Games · tests of the Crumple Crossing rules (node tests/crumple-rules.test.mjs)
// A car left standing stays whole; the engine and tyres reach the speeds they should; the metal never takes more energy than the
// car brought; a harder crash does more damage; a gentle knock takes nothing off and a hard one does; the moves as played replay
// exactly; then the recorded runs (tools/make_crumple_records.mjs).
// © Computational Classnotes · CC BY-NC-SA 4.0
import fs from 'node:fs';
import * as R from '../games/crumple/crumple-rules.js';
let failures = 0; const fail = (m) => { failures++; console.error('FAIL', m); };
const ke = (s, c) => { const W = s.W; let e = 0; for (let i = c.base; i < c.end; i++) if (W.w[i] > 0) e += (0.5 / W.w[i]) * (W.vx[i] ** 2 + W.vy[i] ** 2 + W.vz[i] ** 2); return e; };

// 1. standing still for three seconds: no damage, nothing off, the wheels on the road
for (const car of R.CAR_KEYS) {
  const s = R.start({ scene: 2, car }, 11);
  for (let t = 0; t < 90; t++) R.step(s, 0, 0);
  const d = R.damage(s), c = s.cars[0];
  if (d.kJ > 0 || d.parts || d.wheels) fail(`${car}: damaged standing still (${JSON.stringify(d)})`);
  if (c.hubs.some((h) => Math.abs(s.W.y[h.node] - c.spec.R) > 0.03)) fail(`${car}: a wheel is not on the road`);
}
// 2. the engine: from rest, over 100 km/h within 6.5 seconds (a truck or a bus, half its top speed), and never past the car's top speed
for (const car of R.CAR_KEYS) {
  const s = R.start({ scene: 2, car }, 12); R.step(s, 1, 0); let v = 0;
  while (s.tick < 195) { R.step(s); v = Math.max(v, R.carFrame(s, s.cars[0]).speed); }   // 6.5 s: before the wall
  const want = Math.min(100, 0.5 * R.CARS[car].vmax * 3.6);
  if (v * 3.6 < want) fail(`${car}: only ${(v * 3.6).toFixed(0)} km/h after 6.5 s (wanted ${want.toFixed(0)})`);
  if (v > R.CARS[car].vmax + 0.5) fail(`${car}: faster than its top speed`);
}
// 3. into the wall: the energy the metal takes is no more than the car brought (with all four of its parts' worth); the faster crash
//    does more damage; a knock at about 30 km/h takes nothing off, one at full speed does
for (const car of R.CAR_KEYS) {
  const crash = (throttleTicks) => {
    const s = R.start({ scene: 2, car }, 13); R.step(s, 1, 0); let before = 0;
    while (s.tick < R.MAX_TICKS && !s.over) {
      if (s.tick === throttleTicks) R.step(s, 0, 0); else R.step(s);
      const f = R.carFrame(s, s.cars[0]); if (f.cz < -(R.CARS[car].front + 2)) before = Math.max(before, ke(s, s.cars[0]));
      if (s.impactSpeed && s.tick > 60 && f.cz > -20 && Math.abs(f.speed) < 0.5) break;
    }
    return { s, before, d: R.damage(s) };
  };
  const hard = crash(10000), soft = crash(40);
  if (hard.d.kJ * 1000 > hard.before * 1.02) fail(`${car}: the metal took ${hard.d.kJ} kJ of ${(hard.before / 1000).toFixed(0)} kJ brought`);
  if (!(hard.d.kJ > 4 * soft.d.kJ)) fail(`${car}: the hard crash (${hard.d.kJ} kJ) is not far worse than the soft (${soft.d.kJ} kJ)`);
  if (soft.d.parts + soft.d.wheels > 0) fail(`${car}: a knock at ${soft.s.impactSpeed} km/h took ${soft.d.parts} parts off`);
  if (hard.d.parts + hard.d.wheels === 0) fail(`${car}: nothing came off at ${hard.s.impactSpeed} km/h`);
  if (!(soft.s.impactSpeed < 50 && hard.s.impactSpeed > 75)) fail(`${car}: impact speeds ${soft.s.impactSpeed}, ${hard.s.impactSpeed}`);
}
// 4. as played equals as replayed: a weaving run into the train
{
  const s = R.start({ scene: 1, car: 'sports' }, 99), moves = [];
  const plan = [[1, 1, 0], [60, 1, 1], [75, 1, 0], [100, 1, -1], [118, 1, 0], [300, -1, 0], [330, 0, 0]];
  while (s.tick < 400) { const m = plan.find((p) => p[0] === s.tick + 1); if (m) { moves.push(m); R.step(s, m[1], m[2]); } else R.step(s); }
  const r = R.replay({ game: R.GAME, seed: 99, params: { scene: 1, car: 'sports' }, moves, ticks: 400 });
  if (r.score !== R.score(s) || r.kJ !== R.damage(s).kJ) fail(`replay ${r.score} differs from play ${R.score(s)}`);
}
// 5. the races: the tracks never come within 40 metres of themselves; the grid starts on the road, every car's wheels on it; a rival
//    drives a lap alone; a monster truck flies a ramp and lands whole; a race played and replayed gives the same score and place
for (const mode of ['race', 'monster']) {
  const T = R.track(mode);
  let md = 1e9; for (let i = 0; i < T.n; i += 3) for (let j = 0; j < T.n; j += 3) { let d = Math.abs(T.s[i] - T.s[j]); d = Math.min(d, T.len - d); if (d > 60) md = Math.min(md, Math.hypot(T.x[i] - T.x[j], T.z[i] - T.z[j])); }
  if (md < 40) fail(`${mode}: the track comes within ${md.toFixed(0)} m of itself`);
  const s = R.start({ mode, car: R.TRACKS[mode].car }, 21);
  for (let t = 0; t < 45; t++) R.step(s, 0, 0);
  for (const c of s.cars) if (!c.ctrl.parked) for (const h of c.hubs) { const o = R.onTrack(T, s.W.x[h.node], s.W.z[h.node], s.W.seg[h.node]); if (Math.abs(s.W.y[h.node] - c.spec.R - o.h) > 0.06 || Math.abs(o.lat) > T.halfW) fail(`${mode}: car ${c.ci} starts off the road`); }
  if (s.cars.filter((c) => c.ctrl.ai).length !== R.TRACKS[mode].ai) fail(`${mode}: not ${R.TRACKS[mode].ai} rivals`);
}
{
  const s = R.start({ mode: 'race', car: 'sports' }, 5);
  const me = s.cars[0]; me.ctrl = { ai: true }; me.lane = 0; me.skill = 0.9; me.mean = 0;     // an autopilot in the player's seat
  for (const c of s.cars.slice(1)) { c.dead = true; c.asleep = true; for (let i = c.base; i < c.end; i++) s.W.x[i] += 5000; }   // the rivals taken off the road
  while (s.tick < 120 * 30 && me.lap < 2 && !me.dead) R.step(s);
  if (me.lap < 2) fail(`race: the autopilot did not finish a lap alone in two minutes (lap ${me.lap}, wrecked ${me.dead})`);
  else console.log(`  a lap of the Sunset Circuit alone: ${(s.tick / 30).toFixed(1)} s, ${(R.track('race').len / (s.tick / 30) * 3.6).toFixed(0)} km/h on average`);
}
{
  const s = R.start({ mode: 'monster', car: 'monster' }, 6);
  const me = s.cars[0]; me.ctrl = { ai: true }; me.lane = 0.5; me.skill = 0.9; me.mean = 0;
  for (const c of s.cars.slice(1)) { if (c.ctrl.ai) { c.dead = true; c.asleep = true; for (let i = c.base; i < c.end; i++) s.W.x[i] += 5000; } }
  let air = 0, top = 0;
  while (s.tick < 300) { R.step(s); const y = Math.min(...me.hubs.map((h) => s.W.y[h.node])), o = R.onTrack(s.track, R.carFrame(s, me).cx, R.carFrame(s, me).cz, s.W.seg[me.node(3, 0, 1)]); if (y - o.h > 1.2) air++; top = Math.max(top, y); }
  if (air < 5) fail('monster: the truck never left the ground over the first ramp');
  if (me.dead || me.wheelsOff) fail(`monster: the first jump wrecked the truck (wheels off ${me.wheelsOff})`);
  else console.log(`  the first ramp: ${(air / 30).toFixed(2)} s in the air, wheels up to ${top.toFixed(1)} m`);
}
for (const mode of ['race', 'monster']) {
  const s = R.start({ mode, car: R.TRACKS[mode].car }, 77), moves = [], plan = [[1, 1, 0], [40, 1, 1], [52, 1, 0], [90, 1, -1], [100, 1, 0], [200, -1, 0], [230, 1, 0]];
  while (s.tick < 300) { const m = plan.find((p) => p[0] === s.tick + 1); if (m) { moves.push(m); R.step(s, m[1], m[2]); } else R.step(s); }
  const r = R.replay({ game: R.GAME, seed: 77, params: { mode, car: R.TRACKS[mode].car }, moves, ticks: 300 });
  if (r.score !== R.score(s)) fail(`${mode}: replay ${r.score} differs from play ${R.score(s)}`);
}
// 6. the recorded runs
const j = JSON.parse(fs.readFileSync(new URL('./crumple-records.json', import.meta.url)));
for (const t of j.records) { const got = R.replay(t.record); for (const k of Object.keys(t.expect)) if (got[k] !== t.expect[k]) fail(`${t.name}: ${k} ${got[k]} ≠ ${t.expect[k]}`); }
console.log(failures === 0 ? `True (${j.records.length} runs; 5 vehicles standing, driving and crashing; both races)` : `False (${failures})`);
process.exit(failures ? 1 : 0);
