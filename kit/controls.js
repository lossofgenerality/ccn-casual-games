// CCN Casual Games Kit · controls common to every CCN game (the owner, 29 November 2026, 17:28 and 17:29: "how can I jump when my
// hand is engaged with the mouse?" · "all these need to be common in all CCN games").
//   1. P pauses and goes on, in every game (installCommonKeys, called by the page's footer, kit/ui.js): the game's own Pause button
//      is pressed for it; P never starts a new game.
//   2. A game's main action (a jump, a hop, a shot), for a game whose mouse or finger is busy steering (actionGestures):
//        a quick click of the right mouse button, alone or while the left button is held;
//        the mouse's side buttons (back and forward), without the browser going back a page;
//        on a touch screen, a quick tap of a second finger while the first steers.
//      A drag with the right button or with two fingers stays the game's own (a camera, for example): only a quick tap acts
//      (under QUICK ms, moved under SLOP pixels).
//   3. Kept by the kit too, for every game: the Update button (kit/update.js) and full-screen play with "↩ Page" (kit/playmode.js).
// © Computational Classnotes · CC BY-NC-SA 4.0
export const QUICK = 260, SLOP = 10;

/** P: presses the play card's Pause button, or its Go on / Resume / Run button when paused. Runs before the game's own keys. */
export function installCommonKeys() {
  if (typeof document === 'undefined' || installCommonKeys.done) return; installCommonKeys.done = true;
  addEventListener('keydown', (e) => {
    if (e.key !== 'p' && e.key !== 'P') return;
    if (e.ctrlKey || e.metaKey || e.altKey || (e.target.closest && e.target.closest('input, select, textarea, dialog, [contenteditable]'))) return;
    const card = document.querySelector('.ccng-play-card') || document.getElementById('play'); if (!card) return;
    const buttons = [...(card.matches?.('button') ? [card] : card.querySelectorAll('button'))].filter((b) => !b.disabled && b.offsetParent !== null);
    const named = (re) => buttons.find((b) => re.test(b.textContent.trim()));
    const b = named(/^\W*pause\b/i) || named(/^\W*(go on|resume|continue)\b/i) || named(/^\W*run$/i);
    if (b) { b.click(); e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);
}

/**
 * Wires the gestures of 2 above on an element (the game's canvas) to onAction(). Returns a function that says whether a pointer is
 * one of these gestures' (so the game can leave it alone): isActionPointer(pointerId).
 */
export function actionGestures(el, onAction) {
  const downs = new Map();   // pointerId -> { t0, x0, y0, act }: a pointer that may become a quick tap
  let chord = null;          // the right button pressed while the left is held (the same mouse pointer)
  const quick = (q, e) => performance.now() - q.t0 < QUICK && Math.hypot(e.clientX - q.x0, e.clientY - q.y0) < SLOP;
  el.addEventListener('pointerdown', (e) => {
    if (e.button === 3 || e.button === 4) { e.preventDefault(); e.stopImmediatePropagation(); onAction(); return; }   // side buttons
    const another = [...downs.keys()].some((id) => id !== e.pointerId);
    downs.set(e.pointerId, { t0: performance.now(), x0: e.clientX, y0: e.clientY, act: e.button === 2 || (e.pointerType !== 'mouse' && another) });
  }, true);
  el.addEventListener('pointermove', (e) => {
    // a button pressed or let go while another is held comes as a move with `button` set
    if (e.pointerType === 'mouse' && e.button === 2) {
      if (e.buttons & 2) chord = { t0: performance.now(), x0: e.clientX, y0: e.clientY };
      else if (chord) { if (quick(chord, e)) onAction(); chord = null; }
    }
    if (e.pointerType === 'mouse' && (e.button === 3 || e.button === 4) && (e.buttons & (e.button === 3 ? 8 : 16))) { e.preventDefault(); onAction(); }
  }, true);
  const up = (e) => { const q = downs.get(e.pointerId); downs.delete(e.pointerId); if (q && q.act && e.type === 'pointerup' && quick(q, e)) onAction(); };
  el.addEventListener('pointerup', up, true); el.addEventListener('pointercancel', up, true);
  for (const t of ['mouseup', 'auxclick']) el.addEventListener(t, (e) => { if (e.button === 3 || e.button === 4) e.preventDefault(); });
  return (id) => !!downs.get(id)?.act;
}
