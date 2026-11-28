// CCN Casual Games · a round's public ranking · © Computational Classnotes · CC BY-NC-SA 4.0
import { getRanking, timeLeft } from './rounds.js';
import { getPlayer } from './player.js';
import { el, footer, cloudStatus, offlineReady } from './ui.js';
const $ = (id) => document.getElementById(id);
const id = new URLSearchParams(location.search).get('round') || '';

async function show() {
  const r = await getRanking(id);
  if (!r.ok) { $('table').replaceChildren(el('p', { class: 'muted' }, r.unreachable ? 'The ranking needs the CCN Cloud, which cannot be reached just now.' : r.error)); return; }
  const me = getPlayer().id;
  $('title').textContent = r.round.description || `Round ${r.round.id}`;
  $('about').textContent = `${r.round.id} · ${r.round.state === 'open' ? `closes in ${timeLeft(r.round.closes)}` : r.round.state}${r.round.prize ? ' · prize: ' + r.round.prize : ''}`;
  if (!r.ranking.length) { $('table').replaceChildren(el('p', { class: 'muted' }, 'No score yet.')); return; }
  $('table').replaceChildren(el('table', {},
    el('tr', {}, el('th', {}, 'Place'), el('th', {}, 'Player'), el('th', {}, 'Score'), el('th', {}, 'Received')),
    ...r.ranking.map((x) => el('tr', {},
      el('td', {}, String(x.place)),
      el('td', {}, `${x.nickname} `, el('span', { class: 'muted small' }, x.code), me && me.endsWith(x.code) ? el('strong', {}, ' (you)') : null),
      el('td', {}, String(x.score)),
      el('td', { class: 'small' }, new Date(x.received).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' }))))));
}
footer(); offlineReady('./'); cloudStatus($('cloud')); show();
