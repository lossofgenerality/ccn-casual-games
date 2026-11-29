// Makes tests/crumple-records.json: runs of every kind, with their results by the JavaScript rules (the CCN Cloud's replay must
// agree). © Computational Classnotes · CC BY-NC-SA 4.0
import fs from 'node:fs';
import * as R from '../games/crumple/crumple-rules.js';
import { Rng } from '../kit/rng.js';
const pick = new Rng(20261129), records = [];
const add = (name, record) => records.push({ name, record, expect: R.replay(record) });
// flat out: full throttle all the way; weaving: steering left and right as it goes; cautious: a short burst, then braking
const styles = {
  'flat out': () => [[1, 1, 0]],
  weaving: () => { const m = [[1, 1, 0]]; let t = 1; for (let k = 0; k < 8; k++) { t += 20 + pick.below(25); m.push([t, 1, k % 2 ? -1 : 1]); t += 6 + pick.below(8); m.push([t, 1, 0]); } return m; },
  cautious: () => [[1, 1, 0], [50, 0, 0], [120, -1, 0], [200, 0, 0]],
};
for (let scene = 1; scene <= R.SCENES.length; scene++) for (const car of ['sports', 'suv', 'firetruck', 'monster']) {
  const seed = pick.next(), base = { game: R.GAME, rules: 'CCNG 1.0a1', seed, params: { scene, car } };
  for (const [name, make] of Object.entries(styles)) add(`${R.SCENES[scene - 1].name}, ${R.CARS[car].name}, ${name}`, { ...base, moves: make(), ticks: name === 'cautious' ? 240 : 420 });
}
for (const mode of ['race', 'monster']) for (const [name, make] of Object.entries(styles)) {
  const seed = pick.next(); add(`${R.TRACKS[mode].name}, ${name}`, { game: R.GAME, rules: 'CCNG 1.0a1', seed, params: { mode, car: R.TRACKS[mode].car }, moves: make(), ticks: 360 });
}
add('a race with the wrong car', { game: R.GAME, rules: 'CCNG 1.0a1', seed: 9, params: { mode: 'race', car: 'bus' }, moves: [], ticks: 10 });
add('an unknown mode', { game: R.GAME, rules: 'CCNG 1.0a1', seed: 9, params: { mode: 'rally', car: 'sports' }, moves: [], ticks: 10 });
add('a race too long', { game: R.GAME, rules: 'CCNG 1.0a1', seed: 9, params: { mode: 'monster', car: 'monster' }, moves: [], ticks: R.RACE_TICKS + 1 });
const b = { game: R.GAME, rules: 'CCNG 1.0a1', seed: 7, params: { scene: 2, car: 'bus' } };
add('the bus, stopped early', { ...b, moves: [[1, 1, 0]], ticks: 30 });
add('a throttle of 2', { ...b, moves: [[1, 2, 0]], ticks: 5 });
add('moves out of order', { ...b, moves: [[5, 1, 0], [3, 0, 0]], ticks: 10 });
add('a move after the end', { ...b, moves: [[1, 1, 0], [20, 0, 0]], ticks: 10 });
add('too long', { ...b, moves: [], ticks: R.MAX_TICKS + 1 });
add('an unknown car', { ...b, params: { scene: 2, car: 'tank' }, moves: [], ticks: 10 });
add('an unknown scene', { ...b, params: { scene: 9, car: 'sports' }, moves: [], ticks: 10 });
fs.writeFileSync(new URL('../tests/crumple-records.json', import.meta.url), JSON.stringify({ format: 'ccng-tests-1', rules: 'CCNG 1.0a1', records }));
console.log(records.length, 'runs;', records.filter((r) => r.expect.valid).map((r) => `${r.name}: ${r.expect.score}`).join('; '));
