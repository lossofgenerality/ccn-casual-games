// CCN Casual Games Kit · the player on this device
// The player key: 32 random bytes made on this device, kept only here (localStorage) and sent to the kernel,
// which keeps a salted hash of it. The key is also the recovery code. No name or email is ever asked.
// © Computational Classnotes · CC BY-NC-SA 4.0
import { callKernel } from './kernel.js';

const STORE = 'ccng.player';

/** The player's record on this device: {key, id, nickname, adult}, made on first use. */
export function getPlayer() {
  let p = null;
  try { p = JSON.parse(localStorage.getItem(STORE) || 'null'); } catch { p = null; }
  if (!p || !/^[0-9a-f]{64}$/.test(p.key)) {
    p = { key: newKey(), id: null, nickname: '', adult: false };
    savePlayer(p);
  }
  return p;
}

/** Saves the player's record on this device. */
export function savePlayer(p) {
  try { localStorage.setItem(STORE, JSON.stringify(p)); } catch { /* private browsing: kept for this visit only */ }
}

/** A new player key: 64 hexadecimal characters from the device's secure random source. */
export function newKey() {
  const b = new Uint8Array(32);
  crypto.getRandomValues(b);
  return Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
}

/** The recovery code: the key in eight groups of eight, for writing down. */
export function recoveryCode(key) {
  return key.match(/.{8}/g).join(' ');
}

/** Brings a player to this device from a recovery code; returns the player, or null if the code is not valid. */
export function restoreFromCode(code) {
  const key = String(code).toLowerCase().replace(/[^0-9a-f]/g, '');
  if (key.length !== 64) return null;
  const p = { key, id: null, nickname: '', adult: false };
  savePlayer(p);
  return p;
}

/**
 * Registers the player with the kernel (or changes the nickname).
 * @param {string} nickname  2 to 20 letters, digits, spaces, dots, dashes or underscores
 * @param {boolean} adult  the player confirms being 18 or over (required)
 * @returns {Promise<object>} the kernel's reply; on success the player's id is kept on this device
 */
export async function register(nickname, adult) {
  const p = getPlayer();
  const r = await callKernel('register', { key: p.key, nickname, adult: adult === true });
  if (r.ok) { p.id = r.player; p.nickname = r.nickname; p.adult = true; savePlayer(p); }
  return r;
}
