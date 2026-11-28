// CCN Casual Games Kit · packs of puzzles checked in advance by the CCN Cloud, kept on this device for offline play
// © Computational Classnotes · CC BY-NC-SA 4.0
import { callKernel } from './kernel.js';

const key = (game, params) => `ccng.pack.${game}.${JSON.stringify(params)}`;
function read(game, params) { try { return JSON.parse(localStorage.getItem(key(game, params)) || '[]'); } catch { return []; } }
function write(game, params, seeds) { try { localStorage.setItem(key(game, params), JSON.stringify(seeds)); } catch {} }

/** How many checked puzzles are kept on this device for these parameters. */
export function packSize(game, params) { return read(game, params).length; }

/**
 * Tops the pack up from the CCN Cloud, when it can be reached, to at least `want` puzzles.
 * @returns {Promise<number>} how many are kept now
 */
export async function refill(game, params, want = 5, ask = 5) {
  const have = read(game, params);
  if (have.length >= want) return have.length;
  const r = await callKernel('puzzles', { game, params, count: ask });
  if (r.ok && Array.isArray(r.seeds)) { const all = [...new Set(have.concat(r.seeds))]; write(game, params, all); return all.length; }
  return have.length;
}

/** Takes one checked puzzle's seed from the pack, or null when the pack is empty. */
export function take(game, params) {
  const have = read(game, params);
  const s = have.shift();
  write(game, params, have);
  return s ?? null;
}
