// CCN Casual Games Kit · finished games kept on this device until the CCN Cloud has them
// Each finished game is a record (docs/competitions.md, section 4), kept in IndexedDB with a status:
// 'waiting' (not yet sent), 'judged' (the CCN Cloud gave its result), or 'refused' (the CCN Cloud would not take it, with the reason).
// © Computational Classnotes · CC BY-NC-SA 4.0
import { callKernel } from './kernel.js';
import { getPlayer } from './player.js';
import { noteKept } from './session-audit.js';

const DB = 'ccng'; const STORE = 'records';

function open() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') { reject(new Error('no IndexedDB')); return; }
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'recordId' });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
// Where the browser gives no IndexedDB (a sandboxed frame, some private modes), games are kept in memory for this visit.
const memory = new Map();
function inMemory(fn) {
  const s = { put: (e) => { memory.set(e.recordId, e); return {}; }, getAll: () => ({ result: [...memory.values()] }) };
  const out = fn(s); return out && 'result' in out ? out.result : undefined;
}
async function tx(mode, fn) {
  let db;
  try { db = await open(); } catch { return inMemory(fn); }
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode); const s = t.objectStore(STORE);
    const out = fn(s);
    t.oncomplete = () => resolve(out && 'result' in out ? out.result : undefined);
    t.onerror = () => reject(t.error);
  });
}

/** A new record identifier: 32 hexadecimal characters. */
export function newRecordId() {
  const b = new Uint8Array(16); crypto.getRandomValues(b);
  return Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
}

/** Keeps a finished game; it is sent at the next flush. */
export async function enqueue(record) {
  const entry = { recordId: record.recordId, record, status: 'waiting', result: null, error: null, keptAt: new Date().toISOString() };
  await tx('readwrite', (s) => s.put(entry));
  noteKept(`a finished game of ${record.game || 'a game'}, waiting to be checked`, JSON.stringify(record).length);
  return entry;
}

/** Every kept game, newest first. */
export async function listRecords() {
  const all = await tx('readonly', (s) => s.getAll());
  return (all || []).sort((a, b) => (a.keptAt < b.keptAt ? 1 : -1));
}

/**
 * Sends every waiting game to the CCN Cloud, oldest first, each once.
 * @returns {Promise<{sent:number, waiting:number, unreachable:boolean}>}
 */
export async function flush() {
  globalThis.__ccngSending = (globalThis.__ccngSending || 0) + 1;   // work in progress, for the Update button (kit/update.js)
  try { return await flushNow(); } finally { globalThis.__ccngSending -= 1; }
}
async function flushNow() {
  const p = getPlayer();
  const waiting = (await listRecords()).filter((e) => e.status === 'waiting').reverse();
  let sent = 0;
  for (const e of waiting) {
    const r = await callKernel('submit', { record: e.record, key: p.key });
    if (r.unreachable) return { sent, waiting: waiting.length - sent, unreachable: true };
    if (r.ok) { e.status = 'judged'; e.result = r.result; e.place = r.place ?? null; }
    else { e.status = 'refused'; e.error = r.error; }
    await tx('readwrite', (s) => s.put(e));
    sent++;
  }
  return { sent, waiting: 0, unreachable: false };
}
