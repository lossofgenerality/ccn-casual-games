// CCN Casual Games · Doubles · the page. Plays on the device; each finished or handed-in game is kept as a record and sent to the
// CCN Cloud, which replays it (docs/competitions.md).
// © Computational Classnotes · CC BY-NC-SA 4.0
import * as D from './doubles-rules.js';
import { RELEASE } from '../../kit/version.js';
import { freshSeed } from '../../kit/rng.js';
import { getPlayer } from '../../kit/player.js';
import { enqueue, flush, newRecordId } from '../../kit/queue.js';
import { timeLeft } from '../../kit/rounds.js';
import { showRounds, showMine } from '../../kit/play-common.js';
import { el, footer, cloudStatus, offlineReady } from '../../kit/ui.js';
import { play, soundSwitch } from '../../kit/sound.js';

const $ = (id) => document.getElementById(id);
const g = { round: null, seed: 0, board: null, rng: null, moves: [], score: 0, done: false, fresh: -1 };
const describe = () => '4 × 4';

function start({ round = null, seed = null } = {}) {
  g.round = round; g.seed = seed || freshSeed();
  const s = D.start(g.seed); g.board = s.board; g.rng = s.rng; g.moves = []; g.score = 0; g.done = false; g.fresh = -1;
  $('play-h').textContent = round ? `Round ${round.id}` : 'Free play';
  $('result').replaceChildren(); draw();
  $('board').focus({ preventScroll: true });
}

function draw() {
  const b = $('board'); if (b.children.length !== 16) { b.replaceChildren(); for (let i = 0; i < 16; i++) b.append(el('div')); }
  [...b.children].forEach((d, k) => { const v = g.board[k]; d.textContent = v || ''; d.className = (v ? (v > 2048 ? 'big' : 't' + v) : '') + (k === g.fresh ? ' new' : ''); });
  $('score').textContent = `Score: ${g.score}`; $('best').textContent = `Best tile: ${Math.max(...g.board)}`; $('moves').textContent = `Moves: ${g.moves.length}`;
}

function move(dir) {
  if (g.done) return;
  const r = D.slide(g.board, dir);
  if (!r.moved) return;
  const before = r.board.slice();
  if (r.gained) play('pop', Math.min(1, Math.log2(r.gained) / 11)); else play('tick', 0.4);
  g.board = r.board; g.score += r.gained; D.spawn(g.board, g.rng); g.moves.push(dir);
  g.fresh = g.board.findIndex((v, k) => v && !before[k]);
  draw();
  if (D.isOver(g.board)) { play('lose'); finish(); }
}

async function finish() {
  if (g.done || !g.moves.length) return;
  g.done = true;
  const res = D.replay({ seed: g.seed, moves: g.moves });
  const p = getPlayer();
  await enqueue({ format: 'ccng-record-1', game: D.GAME, rules: RELEASE, round: g.round ? g.round.id : null, seed: g.seed, params: {}, moves: g.moves,
    player: p.id, nickname: p.nickname, recordId: newRecordId(), deviceScore: res.score, finishedOnDevice: new Date().toISOString() });
  $('result').replaceChildren(el('div', { class: 'card' }, el('p', {}, `${res.solved ? 'No move left' : 'Handed in'} after ${res.moves} moves; best tile ${res.best}.`),
    el('p', {}, 'Score on this device: ', el('span', { class: 'score' }, String(res.score))),
    el('p', { class: 'muted small' }, g.round ? 'Sending to the CCN Cloud, which replays the game and gives the score that counts…' : 'Free play is not ranked; the CCN Cloud still checks the score when it is online.')));
  const r = await flush();
  if (r.unreachable && g.round) $('result').append(el('p', { class: 'small' }, `Kept on this device until the CCN Cloud can be reached. It counts only if it arrives before the round closes (${timeLeft(g.round.closes)} left).`));
  showMine(D.GAME, $('mine'), describe);
}

const KEYS = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3, w: 0, d: 1, s: 2, a: 3 };
addEventListener('keydown', (e) => { if (e.key in KEYS && !e.target.closest('input, select, dialog')) { move(KEYS[e.key]); e.preventDefault(); } });
// Dragging, with a finger or the mouse (pointer events cover both); a drag shorter than 24 pixels is ignored.
let t0 = null;
$('board').addEventListener('pointerdown', (e) => { t0 = [e.clientX, e.clientY]; try { $('board').setPointerCapture(e.pointerId); } catch {} $('board').focus({ preventScroll: true }); });
$('board').addEventListener('pointerup', (e) => {
  if (!t0) return; const dx = e.clientX - t0[0], dy = e.clientY - t0[1]; t0 = null;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
  move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0));
});
$('board').addEventListener('pointercancel', () => { t0 = null; });
document.querySelectorAll('#pad button').forEach((b) => b.addEventListener('click', () => move(Number(b.dataset.d))));
$('new-game').addEventListener('click', () => start());
$('hand-in').addEventListener('click', finish);
footer(); offlineReady('../../'); soundSwitch();
start(); showMine(D.GAME, $('mine'), describe);
cloudStatus($('cloud'), () => { showRounds(D.GAME, $('rounds'), describe, (round) => { start({ round, seed: round.seed }); $('play').scrollIntoView({ behavior: 'smooth' }); }, 'Doubles'); showMine(D.GAME, $('mine'), describe); });
