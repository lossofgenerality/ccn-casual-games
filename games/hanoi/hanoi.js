// CCN Casual Games · Tower of Hanoi · the page
// Play happens here, on the device, and works offline. The score that counts is the CCN Cloud's: each finished game is kept
// as a record (seed, parameters, moves) and sent to GamesKernel, which replays it (docs/competitions.md).
// © Computational Classnotes · CC BY-NC-SA 4.0

import * as H from './hanoi-rules.js';
import { RELEASE } from '../../kit/version.js';
import { freshSeed } from '../../kit/rng.js';
import { callKernel } from '../../kit/kernel.js';
import { getPlayer, register } from '../../kit/player.js';
import { enqueue, listRecords, flush, newRecordId } from '../../kit/queue.js';
import { getRounds, getRound, timeLeft } from '../../kit/rounds.js';
import { el, footer, cloudStatus, offlineReady } from '../../kit/ui.js';
import { play, soundSwitch } from '../../kit/sound.js';

const $ = (id) => document.getElementById(id);
const SVGNS = 'http://www.w3.org/2000/svg';
const COLOURS = ['#fa8f2b', '#ffd166', '#7bd389', '#5ec2d6', '#8fa8ff', '#c69cf2', '#f28fb8', '#e8b28a'];
const PEG_X = [100, 300, 500];

const game = { round: null, seed: 0, params: { discs: 4, start: 'classic' }, pos: [], moves: [], lifted: null, cursor: 0, done: false };
let cloudState = 'unknown';

// ---------- the board ----------
function svg(tag, attrs, ...kids) {
  const e = document.createElementNS(SVGNS, tag);
  for (const [k, v] of Object.entries(attrs || {})) e.setAttribute(k, v);
  kids.forEach((k) => e.append(k));
  return e;
}

function draw() {
  const b = $('board');
  b.replaceChildren();
  const n = game.pos.length;
  const h = Math.min(26, Math.floor(190 / n));
  b.append(svg('rect', { class: 'base', x: 20, y: 270, width: 560, height: 12, rx: 6 }));
  PEG_X.forEach((x, peg) => {
    if (peg === game.cursor) b.append(svg('rect', { class: 'cursor', x: x - 95, y: 40, width: 190, height: 242, rx: 14 }));
    if (game.lifted !== null && peg !== game.lifted && H.isLegal(game.pos, game.lifted, peg)) b.append(svg('rect', { class: 'target', x: x - 95, y: 40, width: 190, height: 242, rx: 14 }));
    b.append(svg('rect', { class: 'peg', x: x - 5, y: 60, width: 10, height: 212, rx: 5 }));
    const t = svg('text', { class: 'label', x, y: 300 - 4, 'text-anchor': 'middle' }); t.textContent = peg === H.TARGET ? `${peg + 1} · goal` : String(peg + 1);
    b.append(t);
  });
  PEG_X.forEach((x, peg) => {
    // discs on this peg, largest at the bottom
    const here = [];
    for (let d = n; d >= 1; d--) if (game.pos[d - 1] === peg) here.push(d);
    here.forEach((d, level) => {
      const w = 44 + Math.round((d - 1) * (136 / Math.max(1, n - 1)));
      const y = 270 - (level + 1) * h;
      const g = svg('g', { class: 'disc' + (game.lifted === peg && level === here.length - 1 ? ' lifted' : '') });
      g.append(svg('rect', { x: x - w / 2, y, width: w, height: h - 2, rx: Math.min(10, h / 2), fill: COLOURS[(d - 1) % COLOURS.length] }));
      const t = svg('text', { x, y: y + h / 2 + 3, 'text-anchor': 'middle' }); t.textContent = String(d);
      g.append(t);
      b.append(g);
    });
  });
  PEG_X.forEach((x, peg) => {
    const hit = svg('rect', { class: 'hit', x: x - 100, y: 0, width: 200, height: 300 });
    hit.addEventListener('click', () => choose(peg));
    b.append(hit);
  });
  b.classList.toggle('won', game.done);
  // the next step, in words
  const liftedDisc = game.lifted === null ? 0 : H.topDisc(game.pos, game.lifted);
  $('step').textContent = game.done ? '' : game.lifted === null ? 'Tap a peg to lift its top disc.'
    : `Disc ${liftedDisc} is lifted: tap a lit peg to put it there, or the same peg to put it back.`;
  $('moves').textContent = `Moves: ${game.moves.length}`;
  $('best').textContent = `Fewest possible: ${H.optimalMoves(H.startPosition(game.params.discs, game.params.start, game.seed))}`;
}

// ---------- play ----------
function choose(peg) {
  if (game.done) return;
  game.cursor = peg;
  if (game.lifted === null) {
    if (H.topDisc(game.pos, peg) !== 0) { game.lifted = peg; play('tick', 0.6); }
  } else if (game.lifted === peg) {
    game.lifted = null;
  } else if (H.isLegal(game.pos, game.lifted, peg)) {
    game.pos = H.applyMove(game.pos, game.lifted, peg);
    game.moves.push([game.lifted, peg]); play('hit', 0.5);
    game.lifted = null;
    if (H.isSolved(game.pos)) { play('win'); finish(); }
  } else {
    flashRefusal(); play('bounce', 0.2);
    return;
  }
  draw();
}

function flashRefusal() {
  $('hint-text').textContent = 'A disc may not rest on a smaller one.';
  setTimeout(() => { if ($('hint-text').textContent.startsWith('A disc')) $('hint-text').textContent = ''; }, 1800);
}

function newGame({ round = null, seed = null, params = null } = {}) {
  game.round = round;
  game.params = params || { discs: Number($('discs').value), start: $('start').value };
  game.seed = seed || freshSeed();
  game.pos = H.startPosition(game.params.discs, game.params.start, game.seed);
  game.moves = []; game.lifted = null; game.cursor = 0; game.done = false;
  $('play-h').textContent = round ? `Round ${round.id}` : 'Free play';
  $('hint').hidden = !!round;           // no hints in a competition round
  $('hint-text').textContent = ''; $('result').replaceChildren();
  draw();
  $('board').focus({ preventScroll: true });
}

async function finish() {
  game.done = true;
  const res = H.replay({ seed: game.seed, params: game.params, moves: game.moves });
  const p = getPlayer();
  const record = {
    format: 'ccng-record-1', game: H.GAME, rules: RELEASE, round: game.round ? game.round.id : null,
    seed: game.seed, params: game.params, moves: game.moves, player: p.id, nickname: p.nickname,
    recordId: newRecordId(), deviceScore: res.score, finishedOnDevice: new Date().toISOString(),
  };
  await enqueue(record);
  $('result').replaceChildren(el('div', { class: 'card' },
    el('p', {}, `Solved in ${res.moves} moves; the fewest possible is ${res.optimal}.`),
    el('p', {}, 'Score on this device: ', el('span', { class: 'score' }, String(res.score))),
    el('p', { class: 'muted small' }, game.round ? 'Sending to the CCN Cloud, which replays the game and gives the score that counts…' : 'Free play is not ranked; the CCN Cloud still checks the score when it is online.')));
  await sendAndShow();
}

async function sendAndShow() {
  const r = await flush();
  if (r.unreachable && game.round) $('result').append(el('p', { class: 'small' }, `This game is kept on this device and will be sent when the CCN Cloud can be reached. It counts only if it arrives before the round closes (${timeLeft(game.round.closes)} left).`));
  await showMine();
}

// ---------- hints, from the CCN Cloud ----------
async function hint() {
  if (game.done || game.round) return;
  $('hint-text').textContent = 'Asking the CCN Cloud…';
  const r = await callKernel('hanoiSolve', { position: game.pos });
  if (r.ok && r.next) $('hint-text').textContent = `Move the top disc of peg ${r.next[0] + 1} to peg ${r.next[1] + 1}. ${r.optimal} moves remain at best.`;
  else $('hint-text').textContent = r.unreachable ? 'Hints need the CCN Cloud, which cannot be reached just now.' : (r.error || 'No hint.');
}

// ---------- rounds ----------
async function showRounds() {
  const box = $('rounds');
  const r = await getRounds();
  const list = r.rounds.filter((x) => x.game === H.GAME);
  if (!list.length) {
    box.replaceChildren(el('p', { class: 'muted' }, r.unreachable
      ? 'Rounds are listed when the CCN Cloud can be reached.' : 'No round of the Tower of Hanoi is open or coming just now.'));
    return;
  }
  box.replaceChildren(...list.map((x) => el('div', { class: 'row' },
    el('div', {}, el('strong', {}, x.description || x.id), el('div', { class: 'muted small' },
      `${x.params.discs} discs, ${x.params.start} · ${x.state === 'open' ? `closes in ${timeLeft(x.closes)}` : `opens ${new Date(x.opens).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}`}${x.prize ? ' · prize: ' + x.prize : ''}`)),
    el('button', { disabled: x.state !== 'open', onclick: () => playRound(x.id) }, 'Play'),
    el('a', { class: 'button quiet', href: `../../ranking.html?round=${encodeURIComponent(x.id)}` }, 'Ranking'))));
}

async function playRound(id) {
  const p = getPlayer();
  if (!p.id) { if (!(await askToRegister())) return; }
  const round = await getRound(id);
  if (!round || !round.seed) { $('rounds').prepend(el('p', { class: 'refused small' }, 'This round could not be fetched; it needs the CCN Cloud once, to begin.')); return; }
  newGame({ round, seed: round.seed, params: round.params });
  $('play').scrollIntoView({ behavior: 'smooth' });
}

function askToRegister() {
  return new Promise((resolve) => {
    const d = $('register');
    $('register-error').textContent = '';
    d.showModal();
    $('register-form').onsubmit = async (e) => {
      if (e.submitter && e.submitter.value === 'cancel') { resolve(false); return; }
      e.preventDefault();
      if (!$('adult').checked) { $('register-error').textContent = 'Rounds are for players of 18 and over.'; return; }
      const r = await register($('nick').value.trim(), true);
      if (r.ok) { d.close(); resolve(true); } else $('register-error').textContent = r.error || 'The CCN Cloud could not be reached.';
    };
  });
}

// ---------- my games ----------
async function showMine() {
  const rows = (await listRecords()).filter((e) => e.record.game === H.GAME).slice(0, 12);
  if (!rows.length) { $('mine').replaceChildren(el('p', { class: 'muted small' }, 'No finished game yet.')); return; }
  $('mine').replaceChildren(el('table', {},
    el('tr', {}, el('th', {}, 'Finished'), el('th', {}, 'Game'), el('th', {}, 'This device'), el('th', {}, 'The CCN Cloud')),
    ...rows.map((e) => el('tr', {},
      el('td', {}, new Date(e.record.finishedOnDevice).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' })),
      el('td', {}, `${e.record.params.discs} discs, ${e.record.params.start}${e.record.round ? ' · ' + e.record.round : ''}`),
      el('td', {}, String(e.record.deviceScore)),
      el('td', {}, e.status === 'judged' ? el('span', { class: 'confirmed' }, `${e.result.score}${e.place ? ` · place ${e.place}` : ''}`)
        : e.status === 'refused' ? el('span', { class: 'refused' }, e.error) : el('span', { class: 'muted' }, 'waiting to be sent'))))));
}

// ---------- keys ----------
$('board').addEventListener('keydown', (e) => {
  if (['1', '2', '3'].includes(e.key)) { choose(Number(e.key) - 1); e.preventDefault(); }
  else if (e.key === 'ArrowLeft') { game.cursor = (game.cursor + 2) % 3; draw(); e.preventDefault(); }
  else if (e.key === 'ArrowRight') { game.cursor = (game.cursor + 1) % 3; draw(); e.preventDefault(); }
  else if (e.key === ' ' || e.key === 'Enter') { choose(game.cursor); e.preventDefault(); }
  else if (e.key === 'Escape') { game.lifted = null; draw(); }
});

// ---------- start ----------
for (let n = H.MIN_DISCS; n <= H.MAX_DISCS; n++) $('discs').append(el('option', { value: n, selected: n === 4 }, String(n)));
$('new-game').addEventListener('click', () => newGame());
$('restart').addEventListener('click', () => newGame({ round: game.round, seed: game.seed, params: game.params }));
$('hint').addEventListener('click', hint);
footer();
offlineReady('../../'); soundSwitch();
newGame();
showMine();
cloudStatus($('cloud'), (s) => { cloudState = s; showRounds(); showMine(); });
const wanted = new URLSearchParams(location.search).get('round');
if (wanted) playRound(wanted);
