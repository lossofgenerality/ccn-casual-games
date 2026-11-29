// CCN Casual Games Kit · full-screen play (the owner, 29 November 2026, 16:58: "on the mobile when I play I want the game to be full
// screen"). On every game page (the card that holds the game: section#play, or the card round its #stage-wrap or #board; marked .ccng-play-card):
//   1. a "⛶ Full screen" button in the play card; it hides the header, the descriptions, the other cards and the footer, and the play
//      card fills the screen: the score at the top, the game as large as the screen allows, the game's own buttons at the bottom;
//      it also asks the browser for its true full screen where the device allows it (Android; on an iPhone the page itself fills
//      the screen, and wholly so when the app is installed on the home screen);
//   2. on a touch device it comes by itself when a game starts: a 3D game's clock says so (kit/k3d.js); for a 2D game, the first
//      Start or touch of the board, once the game has taken it;
//   3. "↩ Page" in the corner (owner, 17:00: "a UI mechanism to go back to the page-view to read instructions"), the Escape key, or
//      leaving the browser's full screen, brings the whole page back, scrolled to the game; a moving game is paused first (its own
//      Pause button). Going on with the game, or a new game, brings full screen back (the owner, 21:21: "still the game plays on a
//      little scene": once back at the page, it used to stay there until "⛶ Full screen" was pressed).
//   A phone is a touch screen as the browser reports it, any touch pointer, or a narrow screen (a phone in "desktop site" mode).
// © Computational Classnotes · CC BY-NC-SA 4.0
const root = typeof document !== 'undefined' ? document.documentElement : null;
let card = null, exitBtn = null, enterBtn = null;
const touch = () => typeof matchMedia === 'function' && matchMedia('(pointer: coarse), (any-pointer: coarse), (max-width: 640px)').matches;
export const inPlayMode = () => !!root && root.classList.contains('ccng-play');
const nudge = () => { dispatchEvent(new Event('resize')); requestAnimationFrame(() => dispatchEvent(new Event('resize'))); };

/** Full screen on. */
export function enterPlayMode() {
  if (!card || inPlayMode()) return;
  root.classList.add('ccng-play'); scrollTo(0, 0);
  try { const r = root.requestFullscreen?.({ navigationUI: 'hide' }); r?.catch?.(() => {}); } catch { /* not here */ }
  nudge();
}
/** Full screen off (the page as it was). */
export function exitPlayMode(byHand = true) {
  if (!inPlayMode()) return;
  const pause = [...card.querySelectorAll('button')].find((b) => /^\W*pause\b/i.test(b.textContent.trim()));   // a moving game is paused first
  if (pause && !pause.disabled) pause.click();
  root.classList.remove('ccng-play');
  try { if (document.fullscreenElement) document.exitFullscreen?.().catch?.(() => {}); } catch { /* none */ }
  nudge(); card.scrollIntoView({ block: 'start' });
}

/** Puts the button in the play card and listens for a game starting. Called once by the page's footer (kit/ui.js). */
export function installPlayMode() {
  if (!root || card) return;
  card = document.querySelector('section#play, div#play.card') || document.querySelector('#stage-wrap, #board, canvas#scene')?.closest('section.card, .card');
  if (!card) return; card.classList.add('ccng-play-card');
  enterBtn = document.createElement('button');
  enterBtn.type = 'button'; enterBtn.className = 'quiet ccng-play-enter'; enterBtn.textContent = '⛶ Full screen';
  enterBtn.title = 'Play with the game filling the screen'; enterBtn.addEventListener('click', () => enterPlayMode());
  const hud = card.querySelector('.hud') || card.querySelector('.row');
  if (hud) hud.append(enterBtn); else card.prepend(enterBtn);
  exitBtn = document.createElement('button');
  exitBtn.type = 'button'; exitBtn.className = 'ccng-play-exit'; exitBtn.innerHTML = '<span class="ccng-arrow" aria-hidden="true">↩</span> Page';   // a large arrow (owner, 21:23: the arrow was too small) exitBtn.title = 'Back to the page: instructions, levels, rounds, your games';
  exitBtn.addEventListener('click', () => exitPlayMode(true)); card.append(exitBtn);
  addEventListener('ccng-run', () => { if (touch()) enterPlayMode(); });
  // a 2D game: after its own handler has taken the click (so a tap is never moved by the change of layout)
  const wants = (e) => touch() && !inPlayMode() && !e.target.closest('.ccng-play-enter, .ccng-play-exit, select, label')
    && e.target.closest('#go, #start, #board, #grid, #stage-wrap, canvas, svg, .board, [role="grid"], [role="application"]');
  card.addEventListener('click', (e) => { if (wants(e)) setTimeout(enterPlayMode, 0); });
  // a board that takes its touches itself (no click follows): once the touch is over and the game has answered it
  card.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse' && wants(e)) setTimeout(enterPlayMode, 350); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && inPlayMode()) exitPlayMode(true); });
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && inPlayMode() && touch()) exitPlayMode(true); });
}
