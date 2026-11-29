// CCN Casual Games Kit · packs of puzzles made or checked in advance by the CCN Cloud, kept on this device for offline play
// An entry is a seed (Mines) or an object holding the seed and what the device needs to play (Sudoku: givens; Nonograms: clues).
// © Computational Classnotes · CC BY-NC-SA 4.0
import { callKernel } from './kernel.js';
import { STARTER } from './starter.js';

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
  const got = r.ok ? (r.seeds || r.puzzles) : null;
  if (Array.isArray(got)) {
    const seen = new Set(have.map((e) => (typeof e === 'object' ? e.seed : e)));
    const all = have.concat(got.filter((e) => !seen.has(typeof e === 'object' ? e.seed : e)));
    write(game, params, all); return all.length;
  }
  return have.length;
}

/** Takes one puzzle from the pack (a seed, or an object with its seed), or null when the pack is empty. */
export function take(game, params) {
  const have = read(game, params);
  const s = have.shift();
  write(game, params, have);
  return s ?? starter(game, params);
}

/** When the pack is empty: the next puzzle of the starter pack (kit/starter.js), in turn, or null if there is none. */
let turn = 0;
function starter(game, params) {
  const list = (STARTER[game] || {})[JSON.stringify(params)] || [];
  if (!list.length) return null;
  let i = turn; try { i = Number(localStorage.getItem('ccng.starter') || 0); localStorage.setItem('ccng.starter', String(i + 1)); } catch { turn++; }
  return list[i % list.length];
}
