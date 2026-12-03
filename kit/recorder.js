// CCN Casual Games Kit · the CCN Three Recorder on every game drawn on a canvas (the owner, 3 December 2026, 01:41: "now we like
// to add this Three Recorder to CCN games"). Called by the footer of every page (kit/ui.js); on a page with no game canvas it does
// nothing. The recorder records the game as it is played, with the game's own sound (kit/sound.js), never the microphone, and saves
// the file on the device (listed in the 🛡 Report); nothing is sent anywhere, and nothing it does reaches the rules, the score or the CCN Cloud.
//   The canvas: the first of canvas#scene (the 3D games), canvas#board (Life, Snake) and canvas#torus3d (Learn: the torus).
//   The panel starts folded, a small ● and + in the game's row of small controls (.hud, beside "♪ Sound"), or at the bottom right
//   of the screen on a page without one; + opens it as a panel below. The key R starts and stops a recording.
//   Live recording only: a game is played, not drawn from time alone, so the recorder's exact films do not apply here.
// The recorder itself: kit/three-recorder/ (from GitHub ccn-scene-recorder; see its README). © Computational Classnotes · CC BY-NC-SA 4.0
import { soundStream } from './sound.js';
import { noteSaved } from './session-audit.js';

const CANVASES = 'canvas#scene, canvas#board, canvas#torus3d';

/** The game's name for the files: the page's folder (games/clownrun/ gives clownrun), else "ccng". */
function gameName() {
  const parts = location.pathname.split('/').filter((p) => p && !p.endsWith('.html'));
  return parts.length ? parts[parts.length - 1].replace(/[^a-z0-9-]/gi, '') || 'ccng' : 'ccng';
}

/** Attaches the recorder to the page's game canvas, once; returns its controls, or null where there is no canvas to record. */
export async function installRecorder() {
  if (typeof document === 'undefined' || installRecorder.done) return null; installRecorder.done = true;
  const canvas = document.querySelector(CANVASES);
  if (!canvas || typeof canvas.captureStream !== 'function') return null;   // no game canvas, or a browser that cannot record one
  const base = new URL('./three-recorder/', import.meta.url);
  if (!document.querySelector('link[data-ccnsr]')) {
    const link = document.createElement('link'); link.rel = 'stylesheet'; link.href = new URL('ccn-three-recorder.css', base).href; link.dataset.ccnsr = '';
    document.head.append(link);
  }
  const { attachThreeRecorder } = await import('./three-recorder/ccn-three-recorder.js');
  const hud = document.querySelector('.hud');
  const recorder = attachThreeRecorder({
    canvas, name: `ccng-${gameName()}`, audio: soundStream, parent: hud || document.body,
    style: false, films: false, folded: true, key: 'r',
    onFile: ({ file, bytes }) => noteSaved(file, bytes),   // the 🛡 Report lists every recording saved (kit/session-audit.js)
  });
  recorder.panel.classList.add('ccng-recorder'); if (hud) recorder.panel.classList.add('in-hud');
  window.ccngRecorder = recorder;
  return recorder;
}
