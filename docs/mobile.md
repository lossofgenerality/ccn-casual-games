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

---
© Computational Classnotes · CC BY-NC-SA 4.0
