// CCN Casual Games · Snake · the page. The game runs here in ticks (8 a second); each turn is recorded with its tick, and the finished
// game is kept as a record and sent to the CCN Cloud, which replays it tick by tick (docs/competitions.md).
// © Computational Classnotes · CC BY-NC-SA 4.0
import * as S from './snake-rules.js';
import { RELEASE } from '../../kit/version.js';
import { freshSeed } from '../../kit/rng.js';
import { getPlayer } from '../../kit/player.js';
import { enqueue, flush, newRecordId } from '../../kit/queue.js';
import { timeLeft } from '../../kit/rounds.js';
import { showRounds, showMine } from '../../kit/play-common.js';
import { el, footer, cloudStatus, offlineReady } from '../../kit/ui.js';
import { play, soundSwitch } from '../../kit/sound.js';

const $ = (id) => document.getElementById(id);
const cv = $('board'), ctx = cv.getContext('2d');
const TICK_MS = 125;
const g = { round: null, seed: 0, params: null, s: null, moves: [], queue: [], timer: null, done: false };
const describe = (p) => `${p.size} × ${p.size}`;

function newGame({ round = null, seed = null, params = null } = {}) {
  stop();
  g.round = round; g.params = params || { size: Number($('size').value) }; g.seed = seed || freshSeed();
  g.s = S.start(g.params, g.seed); g.moves = []; g.queue = []; g.done = false;
  $('play-h').textContent = round ? `Round ${round.id}` : 'Free play';
  $('go').textContent = '▶ Start'; $('result').replaceChildren(); draw();
}
function run() { if (g.done) newGame({ params: g.params }); if (g.timer) return; g.timer = setInterval(tick, TICK_MS); $('go').textContent = '⏸ Pause'; cv.focus({ preventScroll: true }); }
function stop() { const was = !!g.timer; clearInterval(g.timer); g.timer = null; if (was) $('go').textContent = '▶ Go on'; }   // paused: Go on, as in every CCN game (P presses it, kit/controls.js)

function tick() {
  let turn = null;
  while (g.queue.length) { const d = g.queue.shift(); if (S.isTurn(g.s, d)) { turn = d; break; } }
  if (turn !== null) g.moves.push([g.s.tick + 1, turn]);
  const ate = g.s.eaten;
  S.step(g.s, turn);
  if (g.s.eaten > ate) play('pop', Math.min(1, 0.3 + g.s.eaten / 30));
  if (g.s.over) play('crash');
  draw();
  if (g.s.over) finish();
}
function steer(d) { if (g.done) return; if (!g.timer) run(); if (g.queue.length < 2) g.queue.push(d); }

function draw() {
  const s = g.s, n = s.n, dpr = Math.min(3, devicePixelRatio || 1), w = Math.round(Math.min(560, cv.clientWidth || 560) * dpr);
  if (cv.width !== w) { cv.width = cv.height = w; }
  const px = cv.width / n;
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.fillStyle = '#faf3ea'; for (let r = 0; r < n; r++) for (let c = (r % 2); c < n; c += 2) ctx.fillRect(c * px, r * px, px, px);
  if (s.food) { ctx.fillStyle = '#e11d48'; ctx.beginPath(); ctx.arc((s.food[1] + 0.5) * px, (s.food[0] + 0.5) * px, px * 0.36, 0, 2 * Math.PI); ctx.fill(); }
  s.body.forEach(([r, c], i) => { ctx.fillStyle = i === 0 ? '#17202b' : i % 2 ? '#fa8f2b' : '#f7a24f'; const m = i === 0 ? 1 : 2; ctx.fillRect(c * px + m, r * px + m, px - 2 * m, px - 2 * m); });
  $('score').textContent = `Score: ${10 * s.eaten}`; $('length').textContent = `Length: ${s.body.length}`;
}

async function finish() {
  stop(); g.done = true; $('go').textContent = '▶ Start';
  const record = { format: 'ccng-record-1', game: S.GAME, rules: RELEASE, round: g.round ? g.round.id : null, seed: g.seed, params: g.params, moves: g.moves, ticks: g.s.tick };
  const res = S.replay(record);
  const p = getPlayer();
  await enqueue({ ...record, player: p.id, nickname: p.nickname, recordId: newRecordId(), deviceScore: res.score, finishedOnDevice: new Date().toISOString() });
  $('result').replaceChildren(el('div', { class: 'card' }, el('p', {}, `The game ended after ${g.s.tick} ticks, at length ${g.s.body.length}.`),
    el('p', {}, 'Score on this device: ', el('span', { class: 'score' }, String(res.score))),
    el('p', { class: 'muted small' }, g.round ? 'Sending to the CCN Cloud, which replays the game and gives the score that counts…' : 'Free play is not ranked; the CCN Cloud still checks the score when it is online.')));
  const r = await flush();
  if (r.unreachable && g.round) $('result').append(el('p', { class: 'small' }, `Kept on this device until the CCN Cloud can be reached. It counts only if it arrives before the round closes (${timeLeft(g.round.closes)} left).`));
  showMine(S.GAME, $('mine'), describe);
}

const KEYS = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3, w: 0, d: 1, s: 2, a: 3 };
addEventListener('keydown', (e) => {
  if (e.target.closest && e.target.closest('input, select, dialog')) return;
  if (e.key in KEYS) { steer(KEYS[e.key]); e.preventDefault(); } else if (e.key === ' ') { g.timer ? stop() : run(); e.preventDefault(); }
});
let t0 = null;
cv.addEventListener('touchstart', (e) => { t0 = [e.touches[0].clientX, e.touches[0].clientY]; e.preventDefault(); }, { passive: false });
cv.addEventListener('touchmove', (e) => {
  if (!t0) return; const dx = e.touches[0].clientX - t0[0], dy = e.touches[0].clientY - t0[1];
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return;
  steer(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0)); t0 = [e.touches[0].clientX, e.touches[0].clientY]; e.preventDefault();
}, { passive: false });
document.querySelectorAll('#pad button').forEach((b) => b.addEventListener('click', () => steer(Number(b.dataset.d))));
for (const [k, l] of Object.entries(S.SIZES)) $('size').append(el('option', { value: k }, l));
$('size').addEventListener('change', () => newGame());
$('go').addEventListener('click', () => (g.timer ? stop() : run()));
addEventListener('resize', () => g.s && draw());
document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
footer(); offlineReady('../../'); soundSwitch();
newGame(); showMine(S.GAME, $('mine'), describe);
cloudStatus($('cloud'), () => { showRounds(S.GAME, $('rounds'), describe, (round) => { newGame({ round, seed: round.seed, params: round.params }); $('play').scrollIntoView({ behavior: 'smooth' }); }, 'Snake'); showMine(S.GAME, $('mine'), describe); });
