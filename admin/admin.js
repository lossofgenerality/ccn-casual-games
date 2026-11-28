// CCN Casual Games · the organisers' and judges' page
// The key typed here is held only in this page's memory and sent with each organiser call; it is never stored.
// Nothing here deletes anything: a disqualified score stays in the CCN Cloud, marked, with its reason.
// © Computational Classnotes · CC BY-NC-SA 4.0
import { callKernel } from '../kit/kernel.js';
import { el, footer } from '../kit/ui.js';
import * as H from '../games/hanoi/hanoi-rules.js';

const $ = (id) => document.getElementById(id);
let key = ''; let role = null; let current = null;
const say = (node, text, ok) => { node.className = 'small ' + (ok ? 'confirmed' : 'refused'); node.textContent = text; };

$('go').addEventListener('click', async () => {
  key = $('key').value; $('key').value = '';
  const r = await callKernel('whoami', {}, key);
  if (!r.ok) { key = ''; role = null; say($('who'), r.unreachable ? 'The CCN Cloud cannot be reached.' : r.error, false); return; }
  role = r.role;
  say($('who'), role === 'owner' ? 'Signed in as the owner.' : `Signed in as judge: ${r.name}.`, true);
  $('create').hidden = role !== 'owner';
  $('rounds-card').hidden = false;
  listRounds();
});

for (let n = H.MIN_DISCS; n <= H.MAX_DISCS; n++) $('c-discs').append(el('option', { value: n, selected: n === 5 }, String(n)));
$('c-go').addEventListener('click', async () => {
  const o = $('c-opens').value, c = $('c-closes').value;
  if (!o || !c) { say($('c-out'), 'Give the opening and closing times.', false); return; }
  const r = await callKernel('createRound', {
    game: $('c-game').value, params: { discs: Number($('c-discs').value), start: $('c-start').value },
    opens: new Date(o).toISOString(), closes: new Date(c).toISOString(),
    description: $('c-desc').value, prize: $('c-prize').value, finalists: Number($('c-fin').value) }, key);
  say($('c-out'), r.ok ? `Round ${r.round.id} created.` : r.error, r.ok);
  if (r.ok) listRounds();
});

async function listRounds() {
  const r = await callKernel('listRounds', {}, key);
  if (!r.ok) { $('rounds').replaceChildren(el('p', { class: 'refused' }, r.error)); return; }
  if (!r.rounds.length) { $('rounds').replaceChildren(el('p', { class: 'muted' }, 'No round yet.')); return; }
  $('rounds').replaceChildren(el('table', {},
    el('tr', {}, el('th', {}, 'Round'), el('th', {}, 'State'), el('th', {}, 'Opens'), el('th', {}, 'Closes'), el('th', {}, 'Players'), el('th', {}, '')),
    ...r.rounds.map((x) => el('tr', {}, el('td', {}, x.id, el('div', { class: 'muted small' }, x.description)), el('td', {}, x.state),
      el('td', { class: 'small' }, new Date(x.opens).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })), el('td', { class: 'small' }, new Date(x.closes).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })),
      el('td', {}, String(x.players)), el('td', {}, el('button', { class: 'quiet', onclick: () => openRound(x.id) }, 'Finalists'))))));
}

async function openRound(id) {
  const r = await callKernel('finalists', { id }, key);
  if (!r.ok) { $('finalists').replaceChildren(el('p', { class: 'refused' }, r.error)); return; }
  current = r;
  $('round-card').hidden = false;
  $('r-title').textContent = `Finalists · ${r.round.id}`;
  $('r-about').textContent = `${r.round.description || ''} · ${r.round.state} · the best ${r.round.finalists} by the CCN Cloud's scores${r.round.prize ? ' · prize: ' + r.round.prize : ''}`;
  if (!r.finalists.length) { $('finalists').replaceChildren(el('p', { class: 'muted' }, 'No score yet.')); return; }
  $('finalists').replaceChildren(el('table', {},
    el('tr', {}, el('th', {}, 'Place'), el('th', {}, 'Player'), el('th', {}, 'Score'), el('th', {}, 'Received'), el('th', {}, 'Verdict'), el('th', { class: 'noprint' }, '')),
    ...r.finalists.map((f) => {
      const reason = el('input', { placeholder: 'reason, for a disqualification', 'aria-label': 'Reason' });
      const out = el('span', { class: 'small' });
      return el('tr', {}, el('td', {}, String(f.place)), el('td', {}, f.nickname, el('div', { class: 'muted small' }, f.code)),
        el('td', {}, String(f.score)), el('td', { class: 'small' }, new Date(f.received).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })),
        el('td', {}, f.verdict ? el('span', { class: f.verdict === 'confirmed' ? 'confirmed' : 'refused' }, `${f.verdict}${f.verdictBy ? ' by ' + f.verdictBy : ''}`) : el('span', { class: 'muted' }, 'none yet')),
        el('td', { class: 'noprint' }, el('div', { class: 'row' },
          el('button', { class: 'quiet', onclick: () => showReplay(f) }, 'Replay'),
          el('button', { onclick: () => verdict(id, f.player, 'confirmed', '', out) }, 'Confirm'),
          reason, el('button', { class: 'quiet', onclick: () => verdict(id, f.player, 'disqualified', reason.value, out) }, 'Disqualify'), out)));
    })));
}

async function verdict(round, player, v, reason, out) {
  const r = await callKernel('verdict', { round, player, verdict: v, reason }, key);
  say(out, r.ok ? 'Recorded.' : r.error, r.ok);
  if (r.ok) openRound(round);
}

$('export').addEventListener('click', async () => {
  if (!current) return;
  const r = await callKernel('export', { id: current.round.id }, key);
  if (!r.ok) return;
  const a = el('a', { href: URL.createObjectURL(new Blob([r.csv], { type: 'text/csv' })), download: `ranking-${current.round.id}.csv` });
  document.body.append(a); a.click(); a.remove();
});
$('print').addEventListener('click', () => print());

// ---------- the replay of a finalist's game, move by move, with the same rules as the game ----------
let rp = { states: [], i: 0, f: null };
function showReplay(f) {
  const rec = f.record;
  const states = [H.startPosition(rec.params.discs, rec.params.start, rec.seed)];
  for (const m of rec.moves) { const s = states[states.length - 1]; if (!H.isLegal(s, m[0], m[1])) break; states.push(H.applyMove(s, m[0], m[1])); }
  rp = { states, i: 0, f };
  $('replay-card').hidden = false;
  $('p-title').textContent = `Replay · ${f.nickname} (${f.code})`;
  const res = H.replay(rec);
  $('p-result').textContent = `${res.moves} moves; fewest possible ${res.optimal}; ${res.reason}; score ${res.score} (the CCN Cloud gave ${f.score}).`;
  drawReplay();
  $('replay-card').scrollIntoView({ behavior: 'smooth' });
}
function drawReplay() {
  const b = $('p-board'); const pos = rp.states[rp.i]; const n = pos.length; const h = Math.min(26, Math.floor(190 / n));
  const ns = 'http://www.w3.org/2000/svg'; const mk = (t, a) => { const e = document.createElementNS(ns, t); for (const k in a) e.setAttribute(k, a[k]); return e; };
  b.replaceChildren(mk('rect', { class: 'base', x: 20, y: 270, width: 560, height: 12, rx: 6 }));
  [100, 300, 500].forEach((x, peg) => {
    b.append(mk('rect', { class: 'peg', x: x - 5, y: 60, width: 10, height: 212, rx: 5 }));
    const here = []; for (let d = n; d >= 1; d--) if (pos[d - 1] === peg) here.push(d);
    here.forEach((d, lv) => { const w = 44 + Math.round((d - 1) * (136 / Math.max(1, n - 1))); const g = mk('g', { class: 'disc' });
      g.append(mk('rect', { x: x - w / 2, y: 270 - (lv + 1) * h, width: w, height: h - 2, rx: Math.min(10, h / 2), fill: ['#fa8f2b', '#ffd166', '#7bd389', '#5ec2d6', '#8fa8ff', '#c69cf2', '#f28fb8', '#e8b28a'][(d - 1) % 8] }));
      b.append(g); });
  });
  $('p-step').textContent = `${rp.i} / ${rp.states.length - 1}`;
}
$('p-first').onclick = () => { rp.i = 0; drawReplay(); };
$('p-back').onclick = () => { rp.i = Math.max(0, rp.i - 1); drawReplay(); };
$('p-next').onclick = () => { rp.i = Math.min(rp.states.length - 1, rp.i + 1); drawReplay(); };
$('p-last').onclick = () => { rp.i = rp.states.length - 1; drawReplay(); };
footer();
