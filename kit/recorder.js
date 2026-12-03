// CCN Casual Games Kit · the CCN Three Recorder on every game drawn on a canvas (the owner, 3 December 2026, 01:41: "now we like
// to add this Three Recorder to CCN games"). Called by the footer of every page (kit/ui.js); on a page with no game canvas it does
// nothing. The recorder records the game as it is played, with the game's own sound (kit/sound.js), never the microphone, and saves
// the file on the device (listed in the 🛡 Report); nothing is sent anywhere, and nothing it does reaches the rules, the score or the CCN Cloud.
//   The canvas: the first of canvas#scene (the 3D games), canvas#board (Life, Snake) and canvas#torus3d (Learn: the torus).
//   The panel starts folded, a small ● and + floating over the top-right corner of the game's picture (the owner, 02:33: "either
//   making it floating or put it next to the graphics scene"): it follows the canvas as the page scrolls, resizes or goes full
//   screen, sits below anything a game lays along the picture's top edge (Crumple Crossing's note), and stays at the edge of the
//   screen when the picture is scrolled away, so a recording can always be stopped. + opens the panel below it (on a phone, a sheet
//   along the bottom). The key R starts and stops a recording.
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
  const recorder = attachThreeRecorder({
    canvas, name: `ccng-${gameName()}`, audio: soundStream, parent: document.body,
    style: false, films: false, folded: true,
    // the key R, unless the page uses it (Twist Cube turns its right face with R): <body data-recorder-key="none">
    key: document.body.dataset.recorderKey === 'none' ? null : 'r',
    onFile: ({ file, bytes }) => noteSaved(file, bytes),   // the 🛡 Report lists every recording saved (kit/session-audit.js)
  });
  recorder.panel.classList.add('ccng-recorder', 'on-scene');
  followCanvas(recorder.panel, canvas);
  window.ccngRecorder = recorder;
  return recorder;
}

const INSET = 8;
/** Keeps the panel over the canvas's top-right corner (position: fixed, set here), inside the screen, below any element of the
 *  game laid over the picture's top edge. Moved on scrolling (any scrolling box), resizing, and full-screen play coming or going. */
function followCanvas(panel, canvas) {
  let queued = false;
  const place = () => {
    queued = false;
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) { panel.style.visibility = 'hidden'; return; }
    panel.style.visibility = '';
    // a game's own element across the top edge of the picture (not the canvas, not ours): sit below it
    let top = r.top + INSET;
    for (const e of canvas.parentElement ? canvas.parentElement.children : []) {
      if (e === canvas || e === panel || e.tagName === 'CANVAS' && e.hidden) continue;
      const q = e.getBoundingClientRect();
      if (q.width && q.height && q.top <= r.top + 4 && q.bottom > r.top && q.right > r.right - 120 && q.left < r.right) top = Math.max(top, q.bottom + INSET);
    }
    const w = panel.offsetWidth, h = panel.offsetHeight;
    const left = Math.min(Math.max(INSET, r.right - w - INSET), innerWidth - w - INSET);
    panel.style.left = `${Math.round(left)}px`;
    panel.style.top = `${Math.round(Math.min(Math.max(INSET, top), innerHeight - h - INSET))}px`;
  };
  const later = () => { if (!queued) { queued = true; requestAnimationFrame(place); } };
  addEventListener('scroll', later, { capture: true, passive: true });
  addEventListener('resize', later);
  if (typeof ResizeObserver === 'function') { const ro = new ResizeObserver(later); ro.observe(canvas); ro.observe(panel); }
  new MutationObserver(later).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });   // full-screen play
  setInterval(later, 1000);   // anything else that moves the picture (a card opening above it)
  place();
}

