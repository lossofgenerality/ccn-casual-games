// CCN Casual Games Kit · the client of GamesKernel (ccn/GamesKernel in the CCN Cloud)
// Every call is a POST of three form fields, mode, data (JSON text) and key, so that no preflight is needed.
// Every mode is documented in docs/api.md.
// © Computational Classnotes · CC BY-NC-SA 4.0
import { KERNEL_URL, KERNEL_TIMEOUT_MS } from './config.js';
import { noteCloud } from './session-audit.js';   // this session's report: every call, with its bytes (kit/session-audit.js)

/**
 * Calls one mode of GamesKernel.
 * @param {string} mode  e.g. 'ping', 'rounds', 'submit'
 * @param {object} [data]  the mode's request, sent as JSON
 * @param {string} [key]  the organiser's or judge's key (organisers' modes only); never stored
 * @returns {Promise<object>}  the kernel's reply, always with `ok`; when the CCN Cloud cannot be reached,
 *   `{ok:false, unreachable:true, error}`
 */
export async function callKernel(mode, data = {}, key = '') {
  const body = new URLSearchParams({ mode, data: JSON.stringify(data), key });
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), KERNEL_TIMEOUT_MS);
  try {
    const sent = body.toString().length;
    const res = await fetch(KERNEL_URL, { method: 'POST', body, signal: ctl.signal });
    const text = await res.text();
    noteCloud(mode, sent, text.length, res.ok ? 'answered' : `refused (${res.status})`);
    if (!res.ok) return { ok: false, unreachable: true, error: `the CCN Cloud answered ${res.status}` };
    const reply = JSON.parse(text);
    return typeof reply === 'object' && reply !== null && 'ok' in reply ? reply : { ok: false, error: 'an unexpected reply' };
  } catch (e) {
    noteCloud(mode, body.toString().length, 0, navigator.onLine ? 'not reached' : 'offline');
    return { ok: false, unreachable: true, error: navigator.onLine ? 'the CCN Cloud could not be reached' : 'offline' };
  } finally {
    clearTimeout(timer);
  }
}

/** True when GamesKernel answers `ping`. */
export async function cloudConnected() {
  const r = await callKernel('ping');
  return r.ok === true;
}
