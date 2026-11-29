// CCN Casual Games · Sudoku · the page
// Puzzles come only from the CCN Cloud, in packs kept on this device; the device never holds a solution.
// Each finished game is kept as a record and sent to the CCN Cloud, which replays it (docs/competitions.md).
// © Computational Classnotes · CC BY-NC-SA 4.0
import * as S from './sudoku-rules.js';
import { RELEASE } from '../../kit/version.js';
import { getPlayer } from '../../kit/player.js';
import { enqueue, flush, newRecordId } from '../../kit/queue.js';
import { timeLeft } from '../../kit/rounds.js';
import { refill, take, packSize } from '../../kit/puzzles.js';
import { showRounds, showMine } from '../../kit/play-common.js';
import { el, footer, cloudStatus, offlineReady } from '../../kit/ui.js';
import { play, soundSwitch } from '../../kit/sound.js';

const $ = (id) => document.getElementById(id);
const g = { round: null, seed: 0, params: null, givensString: '', givens: null, grid: null, notes: null, moves: [], sel: 0, notesMode: false, done: false };
const describe = (p) => `${S.LEVELS[p.level] ? S.LEVELS[p.level].name : p.level}`;

function start({ round = null, entry = null, params = null } = {}) {
  g.round = round; g.params = params || { level: $('level').value };
  if (!entry) entry = take('sudoku', g.params);
  if (!entry) { $('result').replaceChildren(el('p', { class: 'refused' }, 'Puzzles come from the CCN Cloud, and none is kept on this device yet. Connect once to fetch a few; then they play offline.')); showPack(); return; }
  g.seed = entry.seed; g.givensString = entry.givens; g.givens = S.parseGivens(entry.givens);
  g.grid = g.givens.map((r) => r.slice()); g.notes = Array.from({ length: 81 }, () => new Set());
  g.moves = []; g.done = false; g.sel = g.grid.flat().findIndex((d) => d === 0);
  $('play-h').textContent = round ? `Round ${round.id}` : `Free play · ${describe(g.params)}`;
  $('blanks').textContent = `Blanks: ${g.givens.flat().filter((d) => !d).length}`;
  $('result').replaceChildren();
  draw(); showPack();
  if (!round) refill('sudoku', g.params, 3, 5).then(showPack);
}

function build() {
  for (let k = 0; k < 81; k++) {
    const r = Math.floor(k / 9), c = k % 9;
    const b = el('button', { 'data-k': k, class: (c === 2 || c === 5 ? 'box-r ' : '') + (r === 2 || r === 5 ? 'box-b' : ''), 'aria-label': `row ${r + 1}, column ${c + 1}` });
    b.dataset.base = b.className;
    b.addEventListener('click', () => { g.sel = k; draw(); });
    $('grid').append(b);
  }
  for (let d = 1; d <= 9; d++) $('pad').append(el('button', { class: 'quiet', onclick: () => put(d) }, String(d)));
  $('pad').append(el('button', { class: 'quiet', onclick: () => put(0), 'aria-label': 'Erase' }, '⌫'));
  $('pad').append(el('button', { class: 'quiet', id: 'notes', 'aria-pressed': 'false', onclick: () => { g.notesMode = !g.notesMode; $('notes').setAttribute('aria-pressed', String(g.notesMode)); } }, '✎'));
}

function draw() {
  if (!g.grid) return;
  const clash = S.clashes(g.grid), sr = Math.floor(g.sel / 9), sc = g.sel % 9, sd = g.grid[sr][sc];
  [...$('grid').children].forEach((b, k) => {
    const r = Math.floor(k / 9), c = k % 9, d = g.grid[r][c];
    const peer = r === sr || c === sc || (Math.floor(r / 3) === Math.floor(sr / 3) && Math.floor(c / 3) === Math.floor(sc / 3));
    b.className = b.dataset.base + (g.givens[r][c] ? ' given' : '') + (k === g.sel ? ' sel' : sd && d === sd ? ' same' : peer ? ' peer' : '') + (clash.has(k) ? ' clash' : '');
    b.replaceChildren();
    if (d) b.textContent = d;
    else if (g.notes[k].size) b.append(el('span', { class: 'notes' }, ...Array.from({ length: 9 }, (_, i) => el('span', {}, g.notes[k].has(i + 1) ? String(i + 1) : ''))));
  });
  $('placed').textContent = `Moves: ${g.moves.length}`;
}

function put(d) {
  if (g.done || !g.grid) return;
  const r = Math.floor(g.sel / 9), c = g.sel % 9;
  if (g.givens[r][c]) return;
  if (g.notesMode && d) { const n = g.notes[g.sel]; n.has(d) ? n.delete(d) : n.add(d); draw(); return; }
  if (g.grid[r][c] === d) return;
  g.grid[r][c] = d; g.moves.push([r, c, d]); play('tick', d ? 0.6 : 0.3);
  if (d) g.notes[g.sel].clear();
  draw();
  if (S.isSolved(g.grid)) { play('win'); finish(); }
}

async function finish() {
  g.done = true;
  const res = S.replay({ params: g.params, moves: g.moves }, g.givensString);
  const p = getPlayer();
  await enqueue({ format: 'ccng-record-1', game: S.GAME, rules: RELEASE, round: g.round ? g.round.id : null, seed: g.seed, params: g.params, moves: g.moves,
    player: p.id, nickname: p.nickname, recordId: newRecordId(), deviceScore: res.score, finishedOnDevice: new Date().toISOString() });
  $('result').replaceChildren(el('div', { class: 'card' }, el('p', {}, `Solved in ${res.moves} moves, for ${res.optimal} blanks.`),
    el('p', {}, 'Score on this device: ', el('span', { class: 'score' }, String(res.score))),
    el('p', { class: 'muted small' }, g.round ? 'Sending to the CCN Cloud, which replays the game and gives the score that counts…' : 'Free play is not ranked; the CCN Cloud still checks the score when it is online.')));
  const r = await flush();
  if (r.unreachable && g.round) $('result').append(el('p', { class: 'small' }, `Kept on this device until the CCN Cloud can be reached. It counts only if it arrives before the round closes (${timeLeft(g.round.closes)} left).`));
  showMine(S.GAME, $('mine'), describe);
}

function showPack() {
  const n = packSize('sudoku', { level: $('level').value });
  $('pack').textContent = n ? `${n} puzzle${n > 1 ? 's' : ''} kept on this device for offline play` : 'Starter puzzles, made by the CCN Cloud, until it can be reached';
}

$('grid').addEventListener('keydown', (e) => {
  const r = Math.floor(g.sel / 9), c = g.sel % 9; let used = true;
  if (e.key >= '1' && e.key <= '9') put(Number(e.key));
  else if (e.key === '0' || e.key === 'Backspace' || e.key === 'Delete') put(0);
  else if (e.key === 'ArrowUp') g.sel = ((r + 8) % 9) * 9 + c; else if (e.key === 'ArrowDown') g.sel = ((r + 1) % 9) * 9 + c;
  else if (e.key === 'ArrowLeft') g.sel = r * 9 + ((c + 8) % 9); else if (e.key === 'ArrowRight') g.sel = r * 9 + ((c + 1) % 9);
  else if (e.key === 'n' || e.key === 'N') $('notes').click();
  else used = false;
  if (used) { e.preventDefault(); draw(); }
});
for (const [k, l] of Object.entries(S.LEVELS)) $('level').append(el('option', { value: k }, `${l.name}: ${l.givens} given`));
$('level').addEventListener('change', showPack);
$('new-game').addEventListener('click', () => start());
build(); footer(); offlineReady('../../'); soundSwitch();
start(); showMine(S.GAME, $('mine'), describe);
const playIt = (round) => { start({ round, entry: { seed: round.seed, givens: round.puzzle.givens }, params: round.params }); $('play').scrollIntoView({ behavior: 'smooth' }); };
cloudStatus($('cloud'), async (s) => {
  if (s === 'connected') { for (const lv of Object.keys(S.LEVELS)) await refill('sudoku', { level: lv }, 3, 5); if (!g.grid) start(); }
  showPack(); showRounds(S.GAME, $('rounds'), describe, playIt, 'Sudoku'); showMine(S.GAME, $('mine'), describe);
});
