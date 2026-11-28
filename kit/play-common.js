// CCN Casual Games Kit · parts shared by the game pages: the rounds list, registering for rounds, and "My games"
// © Computational Classnotes · CC BY-NC-SA 4.0
import { getPlayer, register } from './player.js';
import { listRecords } from './queue.js';
import { getRounds, getRound, timeLeft } from './rounds.js';
import { el } from './ui.js';

const when = (iso) => new Date(iso).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });

/** Lists this game's open and coming rounds in `box`; `describe(params)` words a round's puzzle; `onPlay(round)` starts one. */
export async function showRounds(game, box, describe, onPlay, gameName) {
  const r = await getRounds();
  const list = r.rounds.filter((x) => x.game === game);
  if (!list.length) { box.replaceChildren(el('p', { class: 'muted' }, r.unreachable ? 'Rounds are listed when the CCN Cloud can be reached.' : `No round of ${gameName} is open or coming just now.`)); return; }
  box.replaceChildren(...list.map((x) => el('div', { class: 'row' },
    el('div', {}, el('strong', {}, x.description || x.id), el('div', { class: 'muted small' },
      `${describe(x.params)} · ${x.state === 'open' ? `closes in ${timeLeft(x.closes)}` : `opens ${when(x.opens)}`}${x.prize ? ' · prize: ' + x.prize : ''}`)),
    el('button', { disabled: x.state !== 'open', onclick: () => playRound(x.id, box, onPlay) }, 'Play'),
    el('a', { class: 'button quiet', href: `../../ranking.html?round=${encodeURIComponent(x.id)}` }, 'Ranking'))));
}

/** Fetches an open round (with its seed and puzzle), registering the player first if need be, then calls onPlay(round). */
export async function playRound(id, box, onPlay) {
  if (!getPlayer().id && !(await askToRegister())) return;
  const round = await getRound(id);
  if (!round || !round.seed) { box.prepend(el('p', { class: 'refused small' }, 'This round could not be fetched; it needs the CCN Cloud once, to begin.')); return; }
  onPlay(round);
}

/** The registering dialog (each page holds the same markup: #register, #register-form, #nick, #adult, #register-error). */
export function askToRegister() {
  const $ = (id) => document.getElementById(id);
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

/** "My games": this game's kept games, with the device's score and the CCN Cloud's. `describe(params)` words a game. */
export async function showMine(game, box, describe) {
  const rows = (await listRecords()).filter((e) => e.record.game === game).slice(0, 12);
  if (!rows.length) { box.replaceChildren(el('p', { class: 'muted small' }, 'No finished game yet.')); return; }
  box.replaceChildren(el('table', {},
    el('tr', {}, el('th', {}, 'Finished'), el('th', {}, 'Game'), el('th', {}, 'This device'), el('th', {}, 'The CCN Cloud')),
    ...rows.map((e) => el('tr', {},
      el('td', {}, new Date(e.record.finishedOnDevice).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' })),
      el('td', {}, `${describe(e.record.params)}${e.record.round ? ' · ' + e.record.round : ''}`),
      el('td', {}, String(e.record.deviceScore)),
      el('td', {}, e.status === 'judged' ? el('span', { class: 'confirmed' }, `${e.result.score}${e.place ? ` · place ${e.place}` : ''}`)
        : e.status === 'refused' ? el('span', { class: 'refused' }, e.error) : el('span', { class: 'muted' }, 'waiting to be sent'))))));
}

