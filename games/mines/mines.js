// CCN Casual Games · Mines · the page
// Boards come from seeds the CCN Cloud has checked can be solved without guessing, kept in a pack on this device for offline play.
// Each finished game is kept as a record and sent to the CCN Cloud, which replays it (docs/competitions.md).
// © Computational Classnotes · CC BY-NC-SA 4.0
import * as M from './mines-rules.js';
import { RELEASE } from '../../kit/version.js';
import { freshSeed } from '../../kit/rng.js';
import { getPlayer, register } from '../../kit/player.js';
import { enqueue, listRecords, flush, newRecordId } from '../../kit/queue.js';
import { getRounds, getRound, timeLeft } from '../../kit/rounds.js';
import { refill, take, packSize } from '../../kit/puzzles.js';
import { el, footer, cloudStatus, offlineReady } from '../../kit/ui.js';
import { play, soundSwitch } from '../../kit/sound.js';

const $ = (id) => document.getElementById(id);
const g = { round: null, seed: 0, params: null, b: null, open: null, flags: null, moves: [], over: false, checked: false, flagMode: false };
const paramsOf = (level) => { const l = M.LEVELS[level]; return { rows: l.rows, cols: l.cols, mines: l.mines }; };

function newGame({ round = null, seed = null, params = null, checked = false } = {}) {
  g.round = round;
  g.params = params || paramsOf($('level').value);
  if (seed == null) { seed = take('mines', g.params); checked = seed != null; if (seed == null) seed = freshSeed(); }
  g.seed = seed; g.checked = checked || !!round;
  g.b = M.board(g.params, g.seed);
  if (g.b.start < 0) { newGame({ params: g.params }); return; }   // no safe start: an unchecked board; draw another
  g.open = new Uint8Array(g.b.rows * g.b.cols); g.flags = new Uint8Array(g.b.rows * g.b.cols);
  M.uncover(g.b, g.open, g.b.start);
  g.moves = []; g.over = false;
  $('play-h').textContent = round ? `Round ${round.id}` : 'Free play';
  $('checked').className = 'small ' + (g.checked ? 'confirmed' : 'muted');
  $('checked').textContent = g.checked ? 'Checked by the CCN Cloud: this board can be solved without guessing.' : 'Not checked by the CCN Cloud (no checked board was kept on this device): it may need a guess.';
  $('need').textContent = `Fewest clicks: ${M.clicksNeeded(g.b) - 1}`;
  $('result').replaceChildren();
  build(); draw(); showPack();
  if (!round) refill('mines', g.params, 3, g.params.mines > 60 ? 2 : 5).then(showPack);
}

function build() {
  const grid = $('grid'); grid.replaceChildren();
  grid.style.gridTemplateColumns = `repeat(${g.b.cols}, 1fr)`;
  for (let k = 0; k < g.b.rows * g.b.cols; k++) {
    const btn = el('button', { 'data-k': k, 'aria-label': `row ${Math.floor(k / g.b.cols) + 1}, column ${(k % g.b.cols) + 1}` });
    btn.addEventListener('click', () => (g.flagMode ? flag(k) : uncover(k)));
    btn.addEventListener('contextmenu', (e) => { e.preventDefault(); flag(k); });
    let t = null;
    btn.addEventListener('touchstart', () => { t = setTimeout(() => { t = 'held'; flag(k); }, 450); }, { passive: true });
    btn.addEventListener('touchend', (e) => { if (t === 'held') e.preventDefault(); else clearTimeout(t); t = null; });
    grid.append(btn);
  }
}

function draw(boom = -1) {
  const btns = $('grid').children; let flags = 0;
  for (let k = 0; k < btns.length; k++) {
    const b = btns[k], open = g.open[k];
    b.className = ''; b.textContent = '';
    if (open) { b.classList.add('open'); if (g.b.count[k]) { b.textContent = g.b.count[k]; b.classList.add('n' + g.b.count[k]); } }
    else if (g.over && g.b.mine[k]) { b.classList.add(k === boom ? 'boom' : 'mine'); b.textContent = '✹'; }
    else if (g.flags[k]) { b.classList.add('flag'); b.textContent = '⚑'; flags++; }
  }
  $('left').textContent = `Mines: ${g.b.mines - flags}`;
  $('clicks').textContent = `Clicks: ${g.moves.length}`;
}

function flag(k) { if (g.over || g.open[k]) return; g.flags[k] = g.flags[k] ? 0 : 1; draw(); }

function uncover(k) {
  if (g.over || g.open[k] || g.flags[k]) return;
  g.moves.push([Math.floor(k / g.b.cols), k % g.b.cols]);
  if (g.b.mine[k]) { play('crash'); g.over = true; draw(k); finish(); return; }
  M.uncover(g.b, g.open, k); play('tick', 0.6);
  const opened = g.open.reduce((a, x) => a + x, 0);
  if (opened === g.b.rows * g.b.cols - g.b.mines) { g.over = true; play('win'); }
  draw();
  if (g.over) finish();
}

async function finish() {
  const res = M.replay({ seed: g.seed, params: g.params, moves: g.moves });
  const p = getPlayer();
  const record = { format: 'ccng-record-1', game: M.GAME, rules: RELEASE, round: g.round ? g.round.id : null, seed: g.seed, params: g.params,
    moves: g.moves, player: p.id, nickname: p.nickname, recordId: newRecordId(), deviceScore: res.score, finishedOnDevice: new Date().toISOString() };
  await enqueue(record);
  $('result').replaceChildren(el('div', { class: 'card' },
    el('p', {}, res.solved ? `Cleared in ${res.moves} clicks; the fewest possible was ${res.optimal}.` : `A mine, at click ${res.moves}.`),
    el('p', {}, 'Score on this device: ', el('span', { class: 'score' }, String(res.score))),
    el('p', { class: 'muted small' }, g.round ? 'Sending to the CCN Cloud, which replays the game and gives the score that counts…' : 'Free play is not ranked; the CCN Cloud still checks the score when it is online.')));
  const r = await flush();
  if (r.unreachable && g.round) $('result').append(el('p', { class: 'small' }, `Kept on this device until the CCN Cloud can be reached. It counts only if it arrives before the round closes (${timeLeft(g.round.closes)} left).`));
  showMine();
}

function showPack() {
  const n = packSize('mines', paramsOf($('level').value));
  $('pack').textContent = n ? `${n} checked board${n > 1 ? 's' : ''} kept on this device for offline play` : 'No checked board kept on this device yet';
}

async function showRounds() {
  const r = await getRounds();
  const list = r.rounds.filter((x) => x.game === M.GAME);
  if (!list.length) { $('rounds').replaceChildren(el('p', { class: 'muted' }, r.unreachable ? 'Rounds are listed when the CCN Cloud can be reached.' : 'No round of Mines is open or coming just now.')); return; }
  $('rounds').replaceChildren(...list.map((x) => el('div', { class: 'row' },
    el('div', {}, el('strong', {}, x.description || x.id), el('div', { class: 'muted small' },
      `${x.params.rows} × ${x.params.cols}, ${x.params.mines} mines · ${x.state === 'open' ? `closes in ${timeLeft(x.closes)}` : `opens ${new Date(x.opens).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}`}${x.prize ? ' · prize: ' + x.prize : ''}`)),
    el('button', { disabled: x.state !== 'open', onclick: () => playRound(x.id) }, 'Play'),
    el('a', { class: 'button quiet', href: `../../ranking.html?round=${encodeURIComponent(x.id)}` }, 'Ranking'))));
}

async function playRound(id) {
  if (!getPlayer().id && !(await askToRegister())) return;
  const round = await getRound(id);
  if (!round || !round.seed) { $('rounds').prepend(el('p', { class: 'refused small' }, 'This round could not be fetched; it needs the CCN Cloud once, to begin.')); return; }
  newGame({ round, seed: round.seed, params: round.params, checked: true });
  $('play').scrollIntoView({ behavior: 'smooth' });
}

function askToRegister() {
  return new Promise((resolve) => {
    const d = $('register'); $('register-error').textContent = ''; d.showModal();
    $('register-form').onsubmit = async (e) => {
      if (e.submitter && e.submitter.value === 'cancel') { resolve(false); return; }
      e.preventDefault();
      if (!$('adult').checked) { $('register-error').textContent = 'Rounds are for players of 18 and over.'; return; }
      const r = await register($('nick').value.trim(), true);
      if (r.ok) { d.close(); resolve(true); } else $('register-error').textContent = r.error || 'The CCN Cloud could not be reached.';
    };
  });
}

async function showMine() {
  const rows = (await listRecords()).filter((e) => e.record.game === M.GAME).slice(0, 12);
  if (!rows.length) { $('mine').replaceChildren(el('p', { class: 'muted small' }, 'No finished game yet.')); return; }
  $('mine').replaceChildren(el('table', {},
    el('tr', {}, el('th', {}, 'Finished'), el('th', {}, 'Board'), el('th', {}, 'This device'), el('th', {}, 'The CCN Cloud')),
    ...rows.map((e) => el('tr', {},
      el('td', {}, new Date(e.record.finishedOnDevice).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' })),
      el('td', {}, `${e.record.params.rows} × ${e.record.params.cols}, ${e.record.params.mines} mines${e.record.round ? ' · ' + e.record.round : ''}`),
      el('td', {}, String(e.record.deviceScore)),
      el('td', {}, e.status === 'judged' ? el('span', { class: 'confirmed' }, `${e.result.score}${e.place ? ` · place ${e.place}` : ''}`)
        : e.status === 'refused' ? el('span', { class: 'refused' }, e.error) : el('span', { class: 'muted' }, 'waiting to be sent'))))));
}

for (const [k, l] of Object.entries(M.LEVELS)) $('level').append(el('option', { value: k }, `${l.name}: ${l.rows} × ${l.cols}, ${l.mines} mines`));
$('level').addEventListener('change', showPack);
$('new-game').addEventListener('click', () => newGame());
$('restart').addEventListener('click', () => newGame({ round: g.round, seed: g.seed, params: g.params, checked: g.checked }));
$('flag').addEventListener('click', () => { g.flagMode = !g.flagMode; $('flag').setAttribute('aria-pressed', String(g.flagMode)); });
footer(); offlineReady('../../'); soundSwitch();
newGame(); showMine();
cloudStatus($('cloud'), async (s) => {
  if (s === 'connected') for (const lv of Object.keys(M.LEVELS)) await refill('mines', paramsOf(lv), 3, lv === 'hard' ? 2 : 5);
  showPack(); showRounds(); showMine();
});
const wanted = new URLSearchParams(location.search).get('round');
if (wanted) playRound(wanted);
