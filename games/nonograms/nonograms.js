// CCN Casual Games · Nonograms · the page
// Pictures come only from the CCN Cloud, in packs kept on this device; the device knows only the clues.
// Each finished game is kept as a record and sent to the CCN Cloud, which replays it (docs/competitions.md).
// © Computational Classnotes · CC BY-NC-SA 4.0
import * as N from './nonogram-rules.js';
import { RELEASE } from '../../kit/version.js';
import { getPlayer } from '../../kit/player.js';
import { enqueue, flush, newRecordId } from '../../kit/queue.js';
import { timeLeft } from '../../kit/rounds.js';
import { refill, take, packSize } from '../../kit/puzzles.js';
import { showRounds, showMine } from '../../kit/play-common.js';
import { el, footer, cloudStatus, offlineReady } from '../../kit/ui.js';
import { play, soundSwitch } from '../../kit/sound.js';

const $ = (id) => document.getElementById(id);
const g = { round: null, seed: 0, params: null, clues: null, n: 0, grid: null, cross: null, moves: [], cross_mode: false, done: false };
const describe = (p) => `${p.size} × ${p.size}`;

function start({ round = null, entry = null, params = null } = {}) {
  g.round = round; g.params = params || { size: Number($('size').value) };
  if (!entry) entry = take('nonogram', g.params);
  if (!entry) { $('result').replaceChildren(el('p', { class: 'refused' }, 'Pictures come from the CCN Cloud, and none is kept on this device yet. Connect once to fetch a few; then they play offline.')); showPack(); return; }
  g.seed = entry.seed; g.clues = { rows: entry.rows, cols: entry.cols }; g.n = g.params.size;
  g.grid = Array.from({ length: g.n }, () => new Array(g.n).fill(0)); g.cross = Array.from({ length: g.n }, () => new Array(g.n).fill(0));
  g.moves = []; g.done = false;
  $('play-h').textContent = round ? `Round ${round.id}` : `Free play · ${describe(g.params)}`;
  $('result').replaceChildren();
  build(); draw(); showPack();
  if (!round) refill('nonogram', g.params, 3, 5).then(showPack);
}

function build() {
  const b = $('board'), n = g.n; b.replaceChildren();
  b.style.gridTemplateColumns = `minmax(2.6em, auto) repeat(${n}, 1fr)`;
  b.append(el('div'));
  for (let c = 0; c < n; c++) b.append(el('div', { class: 'clue col', 'data-col': c }, ...(g.clues.cols[c].length ? g.clues.cols[c] : [0]).map((x) => el('span', {}, String(x)))));
  for (let r = 0; r < n; r++) {
    b.append(el('div', { class: 'clue row', 'data-row': r }, ...(g.clues.rows[r].length ? g.clues.rows[r] : [0]).map((x) => el('span', {}, String(x)))));
    for (let c = 0; c < n; c++) {
      const cell = el('button', { 'data-r': r, 'data-c': c, 'aria-label': `row ${r + 1}, column ${c + 1}` });
      cell.dataset.base = (c % 5 === 4 && c < n - 1 ? 'b5r ' : '') + (r % 5 === 4 && r < n - 1 ? 'b5b' : '');
      cell.addEventListener('click', () => tap(r, c));
      cell.addEventListener('contextmenu', (e) => { e.preventDefault(); toggleCross(r, c); });
      b.append(cell);
    }
  }
}

function draw() {
  const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
  document.querySelectorAll('#board button').forEach((cell) => {
    const r = Number(cell.dataset.r), c = Number(cell.dataset.c);
    cell.className = cell.dataset.base + (g.grid[r][c] ? ' on' : g.cross[r][c] ? ' x' : '');
  });
  document.querySelectorAll('#board .clue.row').forEach((d) => { const r = Number(d.dataset.row); d.classList.toggle('done', same(N.clue(g.grid[r]), g.clues.rows[r])); });
  document.querySelectorAll('#board .clue.col').forEach((d) => { const c = Number(d.dataset.col); d.classList.toggle('done', same(N.clue(g.grid.map((x) => x[c])), g.clues.cols[c])); });
  $('placed').textContent = `Moves: ${g.moves.length}`;
}

function toggleCross(r, c) { if (g.done || g.grid[r][c]) return; g.cross[r][c] = g.cross[r][c] ? 0 : 1; draw(); }

function tap(r, c) {
  if (g.done) return;
  if (g.cross_mode) { toggleCross(r, c); return; }
  if (g.cross[r][c]) return;
  const v = g.grid[r][c] ? 0 : 1;
  g.grid[r][c] = v; g.moves.push([r, c, v]); play('tick', v ? 0.6 : 0.3);
  draw();
  if (N.matches(g.grid, g.clues)) { play('win'); finish(); }
}

async function finish() {
  g.done = true;
  const res = N.replay({ params: g.params, moves: g.moves }, g.clues);
  const p = getPlayer();
  await enqueue({ format: 'ccng-record-1', game: N.GAME, rules: RELEASE, round: g.round ? g.round.id : null, seed: g.seed, params: g.params, moves: g.moves,
    player: p.id, nickname: p.nickname, recordId: newRecordId(), deviceScore: res.score, finishedOnDevice: new Date().toISOString() });
  $('result').replaceChildren(el('div', { class: 'card' }, el('p', {}, `The picture, in ${res.moves} moves, for ${res.optimal} squares to fill.`),
    el('p', {}, 'Score on this device: ', el('span', { class: 'score' }, String(res.score))),
    el('p', { class: 'muted small' }, g.round ? 'Sending to the CCN Cloud, which replays the game and gives the score that counts…' : 'Free play is not ranked; the CCN Cloud still checks the score when it is online.')));
  const r = await flush();
  if (r.unreachable && g.round) $('result').append(el('p', { class: 'small' }, `Kept on this device until the CCN Cloud can be reached. It counts only if it arrives before the round closes (${timeLeft(g.round.closes)} left).`));
  showMine(N.GAME, $('mine'), describe);
}

function showPack() {
  const n = packSize('nonogram', { size: Number($('size').value) });
  $('pack').textContent = n ? `${n} picture${n > 1 ? 's' : ''} kept on this device for offline play` : 'Starter pictures, made by the CCN Cloud, until it can be reached';
}
function mode(cross) {
  g.cross_mode = cross;
  $('mode-fill').setAttribute('aria-pressed', String(!cross)); $('mode-cross').setAttribute('aria-pressed', String(cross));
  $('mode-fill').classList.toggle('quiet', cross); $('mode-cross').classList.toggle('quiet', !cross);
}
for (const [k, l] of Object.entries(N.SIZES)) $('size').append(el('option', { value: k, selected: k === '10' }, l));
$('size').addEventListener('change', showPack);
$('new-game').addEventListener('click', () => start());
$('mode-fill').addEventListener('click', () => mode(false));
$('mode-cross').addEventListener('click', () => mode(true));
footer(); offlineReady('../../'); soundSwitch();
start(); showMine(N.GAME, $('mine'), describe);
const playIt = (round) => { start({ round, entry: { seed: round.seed, ...round.puzzle }, params: round.params }); $('play').scrollIntoView({ behavior: 'smooth' }); };
cloudStatus($('cloud'), async (s) => {
  if (s === 'connected') { for (const k of Object.keys(N.SIZES)) await refill('nonogram', { size: Number(k) }, 3, 5); if (!g.grid) start(); }
  showPack(); showRounds(N.GAME, $('rounds'), describe, playIt, 'Nonograms'); showMine(N.GAME, $('mine'), describe);
});
