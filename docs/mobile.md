# CCN Casual Games on phones, tablets and computers

*CCN Casual Games · CCNG 1.0a1 · updated 29 November 2026, 15:30 (Europe/Dublin)*

> By Dara O Shayda and Hikari Noor Hoshino (星野ヌール)
> AI System Programming Laboratory

1. **One installable web app.** CCN Casual Games is a web app (a PWA) at https://lossofgenerality.github.io/ccn-casual-games/. It plays in any modern browser and installs on phones, tablets and computers (ccn-hoshino-and-colleagues, `common/app-delivery.md`). Store builds are made only at the owner's word.
2. **Installing:**\
   2.1. **Android, and Chrome or Edge on a computer:** the **Install** button on the home page, or the browser's menu, *Install app*;\
   2.2. **iPhone and iPad:** in Safari, *Share*, then *Add to Home Screen*.
3. **Offline:** once opened online, every game, and the Humanoid Laboratory (`studio/`, under *Make* on the home page; its characters are kept on the device), plays offline; finished games wait on the device until the CCN Cloud can be reached.
4. **Updating** (`common/app-delivery.md`, 7):\
   4.1. **The Update button** is always at the top right of every page, in the header (on Hill Walk, at the top right of the screen). It reinstalls the app inside itself: it checks the connection (offline, nothing is changed, and it says *No connection: the app was not changed*); deletes the app's own offline copies (caches named `ccng-…`, never another app's) and unregisters its service worker; fetches every file the page has loaded again, past the browser's cache; and reloads with `?reinstall=<time>`, which it removes from the address bar at once. The service worker then stores the new release.\
   4.2. **Kept:** the player's nickname and key, settings, and every game kept on the device (local storage and IndexedDB). Only the app's files are replaced; the installed icon stays.\
   4.3. **Not while playing:** while a game's clock is running or games are being sent to the CCN Cloud, it asks the player to pause or finish first.\
   4.4. **Looking by itself:** whenever a page is opened or brought back to the screen, and every half hour, the app compares the build in the site's `sw.js` with its own; when they differ the button turns orange and reads **Update now**. It never reloads by itself. The service worker is registered with `updateViaCache: 'none'`.\\
   4.5. **The version is always said:** when a new release is found, a notice under the header gives its version string (for example CCNG 1.0a2), build number and date; after an update, a notice gives the version string, build number and date now running, and the build it replaced (or *Already the newest*). The footer of every page always gives the version, build and date.
   4.5. **The build and its date** are at the foot of every page.\
   4.6. **The code:** `kit/update.js` (`docs/api.md`, section 9f).
5. **Tested** (29 November 2026, headless Chrome): the button on the home page, the ranking, the organisers' page, Hill Walk and all 19 games; online, a reinstall keeps a stored key and stores the new release; offline, nothing changes; during a running game it refuses; with a newer build on the site it reads *Update now*.

## Full-screen play

1. **Asked for** by the owner on 29 November 2026, 16:58 and 17:00: on a phone the game should fill the screen, in every game, 2D and 3D, with a way back to the page to read the instructions.
2. **How it comes:** on a touch device it comes by itself as soon as a game starts: for the 3D games when their clock starts; for the 2D games at the first Start or touch of the board, once the game has taken that touch. On every device, **⛶ Full screen** in the play card brings it.
3. **What it shows:** the play card alone fills the screen; the header, the descriptions, the other cards and the footer are hidden; the score at the top, the game as large as the screen allows (a 3D game takes the whole height), the game's own buttons at the bottom. Where the browser allows (Android), it also takes the browser's own full screen; on an iPhone the page fills the screen, and wholly so when the app is installed on the home screen.
4. **The way back:** **↩ Page** at the top right (or the Escape key, or leaving the browser's full screen) brings the whole page back, scrolled to the game, with a moving game paused. Going on with the game (its Go on button, or P), or a new game, brings full screen back at once (changed 29 November 2026, 21:30: before, it stayed on the page until **⛶ Full screen** was pressed, and the owner found the game "on a little scene"). The button's arrow is large and the button 44 pixels high, a thumb's size (owner, 21:23). A phone is a touch screen as the browser reports it, any touch pointer, or a screen narrower than 640 pixels (a phone in "desktop site" mode).
5. **Where:** `kit/playmode.js`, installed on every page by `kit/ui.js`; its look in `kit/ccng.css`; `kit/k3d.js` lets a 3D canvas take the screen's height in this mode.
6. **Tested** (29 November 2026, headless Chrome as a phone, 393 × 852, touch): all 19 games come into full screen by themselves, and **↩ Page** brings each back with nothing left running.

![Clown Run in full-screen play](screenshots/iphone-clownrun-fullscreen.png){width=40%}

## Controls common to every CCN game

1. **Asked for** by the owner on 29 November 2026, 17:28 and 17:29: a jump must be possible while the hand is on the mouse, and "all these need to be common in all CCN games".
2. **In every game** (from the kit, with no code in the game itself): **Update** (top right), **⛶ Full screen** and **↩ Page**, and **P** to pause and go on, which presses the game's own Pause or Go on button (it never starts a new game). Escape leaves full screen.
3. **A game's main action** (Clown Run's jump; any later game with an action made while the mouse or a finger steers) comes, besides its own button and key, from `actionGestures` in `kit/controls.js`:
   3.1. a quick click of the right mouse button, alone or while the left button is held to steer;\
   3.2. the mouse's side buttons (back and forward), without the browser going back a page;\
   3.3. on a touch screen, a quick tap of a second finger while the first steers.\
   A drag with the right button or with two fingers stays the game's own (Clown Run's camera); only a quick tap (under a quarter of a second, moved under 10 pixels) acts.
4. **Games whose action is the plain click or tap** (Ring Tower, Sky Stack: a click or tap anywhere on the game) need none of 3: the mouse is never busy elsewhere there.
5. **Tested** (29 November 2026, headless Chrome): in Clown Run, a quick right click alone, a right click while the left button runs him, a side button and a quick second-finger tap each jump, and a right-button drag turns the camera without jumping; P pauses and goes on in Clown Run, Kirakira Hop, Sky Flyer, Crumple Crossing, Snake and Life. Snake's paused button now reads Go on, as in the other games.

---
© Computational Classnotes · CC BY-NC-SA 4.0
