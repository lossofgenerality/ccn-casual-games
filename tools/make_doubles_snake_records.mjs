// Makes tests/doubles-records.json and tests/snake-records.json: games of every kind, with their results by the JavaScript rules.
// The kernel's replays must give the same (tests/GamesKernelTests.nb).
// © Computational Classnotes · CC BY-NC-SA 4.0
import fs from 'node:fs';
import * as D from '../games/doubles/doubles-rules.js';
import * as S from '../games/snake/snake-rules.js';
import { Rng } from '../kit/rng.js';
const pick = new Rng(20261128);
const dbl = [], snk = [];
// ---------- Doubles ----------
const addD = (name, record) => dbl.push({ name, record, expect: D.replay(record) });
for (let t = 0; t < 6; t++) {
  const seed = pick.next(); const g = D.start(seed); const moves = [];
  const prefer = t % 2 ? [2, 3, 1, 0] : null;          // half the games favour down and left, as players do
  while (!D.isOver(g.board) && moves.length < 2000) {
    const legal = [0, 1, 2, 3].filter((d) => D.slide(g.board, d).moved);
    const m = prefer ? prefer.find((d) => legal.includes(d)) : legal[pick.below(legal.length)];
    const r = D.slide(g.board, m); g.board = r.board; D.spawn(g.board, g.rng); moves.push(m);
  }
  const base = { game: 'doubles', rules: 'CCNG 1.0a1', seed, params: {} };
  addD(`game ${t} to the end`, { ...base, moves });
  addD(`game ${t} stopped`, { ...base, moves: moves.slice(0, 40) });
  addD(`game ${t} after the end`, { ...base, moves: moves.concat([0]) });
}
const g0 = D.start(5); const still = [0, 1, 2, 3].find((d) => !D.slide(g0.board, d).moved);
if (still !== undefined) addD('a move that changes nothing', { game: 'doubles', rules: 'CCNG 1.0a1', seed: 5, params: {}, moves: [still] });
addD('not a direction', { game: 'doubles', rules: 'CCNG 1.0a1', seed: 5, params: {}, moves: [4] });
addD('bad seed', { game: 'doubles', rules: 'CCNG 1.0a1', seed: 0, params: {}, moves: [] });
// ---------- Snake: a simple player that heads for the food and avoids walls and itself ----------
const addS = (name, record) => snk.push({ name, record, expect: S.replay(record) });
function play(size, seed, limit, careless) {
  const s = S.start({ size }, seed); const moves = [];
  while (!s.over && s.tick < limit) {
    let turn = null;
    if (!careless || s.tick % 7) {
      const safe = (d) => { const [hr, hc] = s.body[0], h = [hr + S.DELTA[d][0], hc + S.DELTA[d][1]];
        return h[0] >= 0 && h[0] < size && h[1] >= 0 && h[1] < size && !s.body.slice(0, -1).some(([r, c]) => r === h[0] && c === h[1]); };
      const want = [];
      if (s.food) { const [fr, fc] = s.food, [hr, hc] = s.body[0]; if (fr < hr) want.push(0); if (fc > hc) want.push(1); if (fr > hr) want.push(2); if (fc < hc) want.push(3); }
      const order = want.concat([0, 1, 2, 3]).filter((d) => d !== (s.dir + 2) % 4);
      const d = order.find(safe);
      if (d !== undefined && d !== s.dir) turn = d;
    }
    if (turn !== null) moves.push([s.tick + 1, turn]);
    S.step(s, turn);
  }
  return { moves, ticks: s.tick };
}
for (const size of [15, 20]) for (let t = 0; t < 3; t++) {
  const seed = pick.next(); const base = { game: 'snake', rules: 'CCNG 1.0a1', seed, params: { size } };
  const a = play(size, seed, 4000, false); addS(`${size} ${t} long game`, { ...base, ...a });
  const b = play(size, seed, 4000, true); addS(`${size} ${t} careless game`, { ...base, ...b });
  addS(`${size} ${t} stopped early`, { ...base, moves: a.moves.filter((m) => m[0] <= 30), ticks: 30 });
  addS(`${size} ${t} ticks after the end`, { ...base, moves: b.moves, ticks: b.ticks + 1 });
  addS(`${size} ${t} straight into the wall`, { ...base, moves: [], ticks: size - Math.floor(size / 2) });
}
const sb = { game: 'snake', rules: 'CCNG 1.0a1', seed: 9, params: { size: 15 } };
addS('turning back on itself', { ...sb, moves: [[1, 3]], ticks: 3 });
addS('turning the way it goes', { ...sb, moves: [[1, 1]], ticks: 3 });
addS('ticks out of order', { ...sb, moves: [[3, 0], [2, 1]], ticks: 5 });
addS('a turn after the last tick', { ...sb, moves: [[9, 0]], ticks: 5 });
addS('a wrong size', { ...sb, params: { size: 12 }, moves: [], ticks: 1 });
fs.writeFileSync(new URL('../tests/doubles-records.json', import.meta.url), JSON.stringify({ format: 'ccng-tests-1', rules: 'CCNG 1.0a1', records: dbl }) + '\n');
fs.writeFileSync(new URL('../tests/snake-records.json', import.meta.url), JSON.stringify({ format: 'ccng-tests-1', rules: 'CCNG 1.0a1', records: snk }) + '\n');
console.log(dbl.length, 'doubles records;', snk.length, 'snake records');
for (const r of dbl.concat(snk)) if (/to the end|long game|careless|wall|back on/.test(r.name)) console.log(r.name, JSON.stringify(r.expect));
