// CCN Casual Games Kit · competition rounds
// The list of rounds is kept on this device for offline viewing; a round's seed is fetched only once it is open.
// © Computational Classnotes · CC BY-NC-SA 4.0
import { callKernel } from './kernel.js';

const CACHE = 'ccng.rounds';

/** The open and coming rounds (without seeds), from the CCN Cloud, or from this device when offline. */
export async function getRounds() {
  const r = await callKernel('rounds');
  if (r.ok) { try { localStorage.setItem(CACHE, JSON.stringify({ at: Date.now(), rounds: r.rounds })); } catch {} return { rounds: r.rounds, fromCache: false }; }
  let c = null; try { c = JSON.parse(localStorage.getItem(CACHE) || 'null'); } catch {}
  return { rounds: c ? c.rounds : [], fromCache: true, cachedAt: c ? c.at : null, error: r.error, unreachable: !!r.unreachable };
}

/** One open round, with its seed: needed to play it. Kept on this device so that the game can be played offline. */
export async function getRound(id) {
  const r = await callKernel('round', { id });
  if (r.ok) { try { localStorage.setItem('ccng.round.' + id, JSON.stringify(r.round)); } catch {} return r.round; }
  try { return JSON.parse(localStorage.getItem('ccng.round.' + id) || 'null'); } catch { return null; }
}

/** The ranking of a round: places, nicknames, short codes and scores. */
export async function getRanking(id) {
  return callKernel('ranking', { id });
}

/** Time left until an ISO time, in words. */
export function timeLeft(iso) {
  const ms = Date.parse(iso) - Date.now();
  if (ms <= 0) return 'closed';
  const h = Math.floor(ms / 3600000), d = Math.floor(h / 24);
  return d >= 1 ? `${d} day${d > 1 ? 's' : ''} ${h % 24} h` : `${h} h ${Math.floor(ms / 60000) % 60} min`;
}
