// CCN Casual Games · Tangram · the page
// Silhouettes come from the CCN Cloud (the device receives the outline only); the classic square is always here. Each placement is
// exact (lattice coordinates); each finished game is kept as a record and sent to the CCN Cloud, which checks exactly that the pieces
// fill the silhouette (docs/competitions.md).
// © Computational Classnotes · CC BY-NC-SA 4.0
import * as T from './tangram-rules.js';
import { RELEASE } from '../../kit/version.js';
import { getPlayer } from '../../kit/player.js';
import { enqueue, flush, newRecordId } from '../../kit/queue.js';
import { timeLeft } from '../../kit/rounds.js';
import { refill, take, packSize } from '../../kit/puzzles.js';
import { showRounds, showMine } from '../../kit/play-common.js';
import { el, footer, cloudStatus, offlineReady } from '../../kit/ui.js';
import { play, soundSwitch } from '../../kit/sound.js';

const $ = (id) => document.getElementById(id);
const NS = 'http://www.w3.org/2000/svg';
const COLOURS = ['#fa8f2b', '#5ec2d6', '#7bd389', '#ffd166', '#c69cf2', '#f28fb8', '#8fa8ff'];
const g = { round: null, seed: 1, params: { kind: 'square' }, outline: T.SQUARE_OUTLINE, pieces: [], moves: [], sel: -1, done: false, box: null, trayY: 0 };
const describe = (p) => (p.kind === 'square' ? 'the square' : 'a shape');

function start({ round = null, entry = null, params = null } = {}) {
  g.round = round; g.params = params || { kind: $('kind').value };
  if (!entry) {
    if (g.params.kind === 'square') entry = { seed: 1, outline: T.SQUARE_OUTLINE };
    else entry = take('tangram', g.params);
  }
  if (!entry) { $('result').replaceChildren(el('p', { class: 'refused' }, 'Shapes come from the CCN Cloud, and none is kept on this device yet. Connect once to fetch a few; the square is always here.')); showPack(); return; }
  g.seed = entry.seed; g.outline = entry.outline; g.moves = []; g.sel = -1; g.done = false;
  // the board: the silhouette's box with a margin; the tray below it
  const pts = g.outline.map(T.num), xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys);
  g.box = { x0: Math.min(...xs) - 1.5, x1: Math.max(...xs) + 1.5, y0: Math.min(...ys) - 1.5, y1: Math.max(...ys) + 1.5 };
  const W = Math.max(g.box.x1 - g.box.x0, 15);
  g.box.x0 = (Math.min(...xs) + Math.max(...xs)) / 2 - W / 2; g.box.x1 = g.box.x0 + W;
  g.trayY = g.box.y0;                                     // the tray lies below y0 (y grows upwards)
  const slots = [[0, 0], [4.6, 0], [9.2, 0], [12, 0], [0, -3.4], [3, -3.4], [6, -3.4]];
  g.pieces = T.CANONICAL.map((_, i) => ({ placed: false, move: null, k: 0, flip: 0, tray: [g.box.x0 + 0.6 + slots[i][0] * (W - 1.2) / 15, g.trayY - 2.6 + slots[i][1]] }));
  $('play-h').textContent = round ? `Round ${round.id}` : `Free play · ${describe(g.params)}`;
  $('result').replaceChildren(); draw(); showPack();
  if (!round && g.params.kind === 'shape') refill('tangram', g.params, 3, 5).then(showPack);
}

/** The piece's corners as numbers: placed exactly, or in the tray. */
function corners(i) {
  const pc = g.pieces[i];
  if (pc.placed) return T.place(pc.move).map(T.num);
  const loc = T.CANONICAL[i].map((v) => T.num(T.turn(v, pc.k, pc.flip)));
  const c = loc.reduce((s, p) => [s[0] + p[0] / loc.length, s[1] + p[1] / loc.length], [0, 0]);
  const pts = loc.map((p) => [p[0] - c[0] + pc.tray[0], p[1] - c[1] + pc.tray[1]]);
  return pc.flip ? pts.reverse() : pts;
}

function draw(drag = null) {
  const b = $('board'), vb = [g.box.x0, -(g.box.y1), g.box.x1 - g.box.x0, (g.box.y1 - g.box.y0) + 7.2];
  b.setAttribute('viewBox', vb.join(' '));
  b.replaceChildren();
  const poly = (pts, cls, fill) => { const p = document.createElementNS(NS, 'polygon'); p.setAttribute('points', pts.map((q) => `${q[0]},${-q[1]}`).join(' ')); p.setAttribute('class', cls); if (fill) p.setAttribute('fill', fill); return p; };
  b.append(poly([[g.box.x0, g.trayY], [g.box.x1, g.trayY], [g.box.x1, g.trayY - 7.2], [g.box.x0, g.trayY - 7.2]], 'tray'));
  b.append(poly(g.outline.map(T.num), 'silhouette'));
  const layer = document.createElementNS(NS, 'g'); if (g.done) layer.setAttribute('class', 'won'); b.append(layer);
  const order = [...g.pieces.keys()].sort((a, c) => (a === g.sel) - (c === g.sel));
  for (const i of order) {
    let pts = corners(i);
    if (drag && drag.i === i) pts = pts.map((p) => [p[0] + drag.dx, p[1] + drag.dy]);
    const p = poly(pts, 'piece' + (i === g.sel ? ' sel' : ''), COLOURS[i]);
    p.dataset.i = i; layer.append(p);
  }
  $('placed').textContent = `Placements: ${g.moves.length}`;
  $('sel').textContent = g.sel >= 0 ? `Chosen: ${T.NAMES[g.sel]}` : '';
  $('flip').disabled = g.sel !== 6;
}

/** Puts piece i down near the given offset: snaps a corner to the nearest lattice point on the silhouette or another piece. */
function putDown(i, dx, dy) {
  const pc = g.pieces[i];
  const pts = corners(i).map((p) => [p[0] + dx, p[1] + dy]);
  const cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  if (cy < g.trayY) { pc.placed = false; pc.move = null; pc.tray = [pc.tray[0] + dx, pc.tray[1] + dy]; draw(); return; }   // back to the tray
  const targets = T.snapPoints([g.outline, ...g.pieces.filter((q, j) => j !== i && q.placed).map((q) => T.place(q.move))]);
  const local = T.CANONICAL[i].map((v) => T.turn(v, pc.k, pc.flip));
  let best = null;
  for (const v of local) {
    for (const t of targets) {
      // where corner v would sit now: its numeric position in pts (same order as local, before the flip reversal)
      const idx = local.indexOf(v), here = (pc.flip ? pts.slice().reverse() : pts)[idx];
      const tn = T.num(t), d = Math.hypot(tn[0] - here[0], tn[1] - here[1]);
      if (!best || d < best.d) best = { d, tr: T.sub(t, v) };
    }
  }
  let tr;
  if (best && best.d < 0.75) tr = best.tr;
  else { const v0 = T.num(local[0]), here = (pc.flip ? pts.slice().reverse() : pts)[0]; tr = [[Math.round(here[0] - v0[0]), 0], [Math.round(here[1] - v0[1]), 0]]; }
  pc.move = [i, pc.k, pc.flip, tr[0][0], tr[0][1], tr[1][0], tr[1][1]]; pc.placed = true;
  g.moves.push(pc.move.slice()); play('hit', 0.4);
  draw(); check();
}

function check() {
  const placed = g.pieces.filter((p) => p.placed).map((p) => p.move);
  if (placed.length === 7 && T.fills(placed, g.outline)) { play('win'); finish(); }
}

function turnSel(step, flip = false) {
  if (g.done || g.sel < 0) return;
  const pc = g.pieces[g.sel];
  const before = corners(g.sel), c0 = before.reduce((s, p) => [s[0] + p[0] / before.length, s[1] + p[1] / before.length], [0, 0]);
  if (flip) { if (g.sel !== 6) return; pc.flip = 1 - pc.flip; } else pc.k = (pc.k + step + 8) % 8;
  if (!pc.placed) { draw(); return; }
  // keep the centre where it was, then put it down again (a placement)
  pc.move = [g.sel, pc.k, pc.flip, pc.move[3], pc.move[4], pc.move[5], pc.move[6]];
  const after = corners(g.sel), c1 = after.reduce((s, p) => [s[0] + p[0] / after.length, s[1] + p[1] / after.length], [0, 0]);
  putDown(g.sel, c0[0] - c1[0], c0[1] - c1[1]);
}

async function finish() {
  g.done = true; draw();
  const record = { format: 'ccng-record-1', game: T.GAME, rules: RELEASE, round: g.round ? g.round.id : null, seed: g.seed, params: g.params, moves: g.moves };
  const res = T.replay(record, g.outline);
  const p = getPlayer();
  await enqueue({ ...record, player: p.id, nickname: p.nickname, recordId: newRecordId(), deviceScore: res.score, finishedOnDevice: new Date().toISOString() });
  $('result').replaceChildren(el('div', { class: 'card' }, el('p', {}, `The silhouette is filled, in ${res.moves} placements.`),
    el('p', {}, 'Score on this device: ', el('span', { class: 'score' }, String(res.score))),
    el('p', { class: 'muted small' }, g.round ? 'Sending to the CCN Cloud, which checks the picture exactly and gives the score that counts…' : 'Free play is not ranked; the CCN Cloud still checks the picture when it is online.')));
  const r = await flush();
  if (r.unreachable && g.round) $('result').append(el('p', { class: 'small' }, `Kept on this device until the CCN Cloud can be reached. It counts only if it arrives before the round closes (${timeLeft(g.round.closes)} left).`));
  showMine(T.GAME, $('mine'), describe);
}

function showPack() {
  const n = packSize('tangram', { kind: 'shape' });
  $('pack').textContent = n ? `${n} shape${n > 1 ? 's' : ''} kept on this device for offline play` : 'No shape kept on this device yet; the square is always here';
}

// ---------- dragging ----------
const board = $('board');
function world(e) { const pt = board.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; const q = pt.matrixTransform(board.getScreenCTM().inverse()); return [q.x, -q.y]; }
let drag = null;
board.addEventListener('pointerdown', (e) => {
  const t = e.target.closest && e.target.closest('.piece'); if (!t || g.done) return;
  const i = Number(t.dataset.i); g.sel = i; drag = { i, from: world(e), dx: 0, dy: 0 };
  board.setPointerCapture(e.pointerId); draw(drag); e.preventDefault();
});
board.addEventListener('pointermove', (e) => { if (!drag) return; const w = world(e); drag.dx = w[0] - drag.from[0]; drag.dy = w[1] - drag.from[1]; draw(drag); });
board.addEventListener('pointerup', () => {
  if (!drag) return; const d = drag; drag = null;
  if (Math.hypot(d.dx, d.dy) < 0.15) { draw(); return; }   // a tap only chooses
  putDown(d.i, d.dx, d.dy);
});
addEventListener('keydown', (e) => {
  if (e.target.closest && e.target.closest('input, select, dialog')) return;
  if (e.key === 'r') turnSel(1); else if (e.key === 'R') turnSel(-1); else if (e.key === 'f' || e.key === 'F') turnSel(0, true);
});
$('cw').addEventListener('click', () => turnSel(-1));
$('ccw').addEventListener('click', () => turnSel(1));
$('flip').addEventListener('click', () => turnSel(0, true));
$('new-game').addEventListener('click', () => start());
$('kind').addEventListener('change', () => start());
footer(); offlineReady('../../'); soundSwitch();
start({ params: { kind: 'square' } }); $('kind').value = 'square';
showMine(T.GAME, $('mine'), describe);
const playIt = (round) => { start({ round, entry: { seed: round.seed, outline: round.puzzle.outline }, params: round.params }); $('play').scrollIntoView({ behavior: 'smooth' }); };
cloudStatus($('cloud'), async (s) => {
  if (s === 'connected') await refill('tangram', { kind: 'shape' }, 3, 5);
  showPack(); showRounds(T.GAME, $('rounds'), describe, playIt, 'Tangram'); showMine(T.GAME, $('mine'), describe);
});
