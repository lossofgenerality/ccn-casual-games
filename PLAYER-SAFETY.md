# Player safety: what CCN Casual Games does and does not do, and how anyone can check

*CCN Casual Games · first written 29 November 2026, at the owner's request: "third parties can assure the players, specially children, that nothing from the CCN site or the games themselves install spyware, malware or other data snooping". This is a start, not a certificate; what it cannot promise is said plainly in section 5.*

## 1. For children (and anyone)

1. **The games are just pages.** Nothing is installed but the pages themselves (an "app" put on a phone's home screen is the same pages, kept for playing offline).
2. **We never ask who you are.** No name, e-mail, address, school, picture, voice or place. No camera, no microphone, no location.
3. **No adverts, no trackers, no cookies.** No company watches what you do here.
4. **What leaves your device:** when a game ends, its moves go to the CCN Cloud, which replays them to check the score. They carry a long random number made on your device, so that your scores stay together; it is not your name.
5. **You can wipe it all:** clear this site's data in your browser and everything we kept on your device is gone.

## 2. What the site does, exactly

1. **Pages and scripts:** only the site's own files, from `https://lossofgenerality.github.io/ccn-casual-games/` (GitHub Pages). Every page tells the browser, in its Content Security Policy, to run nothing else and to talk to no server but the site and the CCN Cloud (`www.wolframcloud.com`); the browser enforces that, whatever any script tries.
2. **Kept on the device** (browser storage): scores and finished games waiting to be checked, the sound setting, the player key (64 random characters), cached rounds and puzzles. The full list is in [`docs/player-safety-audit.md`](docs/player-safety-audit.md).
3. **Sent to the CCN Cloud:** for a finished game, the game, its seed and settings, the moves made, the score seen on the device, the time it ended, and the player key (the CCN Cloud keeps only a salted hash of the key). A registered player also sends a nickname; registering is only for players of 18 or over. The kinds of call are listed in the audit.
4. **Device sensors:** only the tilt of a phone, for steering in Tilt Maze, read on the device and never sent.
4a. **Recording a game** (3 December 2026): the ● button over the corner of the game's picture (or the key R) records the game's picture and the game's own sound, made in the page, into a video file **saved in the player's own downloads**, only when the player presses it, and only until the player stops it. It **never uses the microphone or the camera**, sends nothing anywhere, and changes nothing in the game, its score or what the CCN Cloud receives. Every recording saved is listed in the player's 🛡 Report. The recorder is CCN's own (CCN Three Recorder, `kit/three-recorder/`), read by the audit like every other script.
5. **Libraries:** one, three.js r186 (MIT), kept in the site and checked byte for byte against the published release (section 3).

## 3. How anyone can check, without trusting us

1. **The code audit** (`tools/audit_player_safety.mjs`): reads every page and script and fails on any cookie, beacon, other connection, eval, camera, microphone, location, clipboard reading, fingerprinting, notification, address of another server, page without a strict Content Security Policy, or anything loaded from elsewhere. It runs on every change, in public, as the GitHub Action `player-safety`; anyone can run it: `node tools/audit_player_safety.mjs`.
2. **The live check** (`tools/live_network_check.mjs`): opens every page of the published site in a real browser, starts every game, and writes down every server reached and every cookie set. It runs every week and on every release, also in public; the latest result is in [`docs/live-network-check.md`](docs/live-network-check.md). The same run writes two fuller reports:
   2.1. **Network I/O** ([`docs/network-io-audit.md`](docs/network-io-audit.md)): every request of every page, in and out: the server, the method, what it was for (for the CCN Cloud, which call), the bytes sent and the bytes received. Only two servers appear: the site (read from) and the CCN Cloud (sent to and read from).\
   2.2. **Disk I/O** ([`docs/disk-io-audit.md`](docs/disk-io-audit.md)): the browser runs with a new, empty profile, and every file in it is listed before and after each page is played: the folders written (the site's local storage, its IndexedDB, its offline copy, and the browser's own caches and housekeeping), and what each page kept, by the browser's own count. A web page cannot open the device's folders; the code audit also fails on the browser's file-access functions.
3. **The library rebuild** (`tools/verify_three.sh`): downloads three.js 0.186.1 from npm, rebuilds our two bundles with esbuild 0.27.0, and compares all six files byte for byte. The last run: all six the same.
4. **The release manifest** (`tools/release_manifest.mjs`, `releases/manifests/`): the SHA-256 of every file served, for each build, and one Merkle root over them. The root is to be written on a ledger (the CCN blockchain, and possibly others) at each release, so that anyone can show that the files their browser received are the files released, unchanged since. `node tools/release_manifest.mjs --check <manifest>` compares.
5. **By hand, in any browser:** open the developer tools, the Network tab, and play: every request goes to `lossofgenerality.github.io` or `www.wolframcloud.com`. The Application tab shows what is kept, and no cookies.
6. **Blacklight**, The Markup's free, independent privacy inspector (themarkup.org/blacklight): enter the site's address; it visits the site in its own browser and reports ad trackers, third-party cookies, key logging, session recording and fingerprinting.

## 3a. Each player's own report: 🛡 Report

Every page has a **🛡 Report** button in its header (the owner, 29 November 2026, 22:47; for players with an account, and for now for everyone). It opens this visit's report, made on the device and never sent: (1) the network: every server reached, what for, the bytes sent and received, and each call to the CCN Cloud with what it carried; (2) the device: every write to the browser's storage (the keys, the finished games kept in IndexedDB) and all the site keeps, by the browser's own count; (3) permissions: any asking for the camera, microphone, location or notifications (none); (4) **the release check**: the files the page received, fingerprinted on the device (SHA-256) and compared with the release manifest, whose Merkle root is the one for the ledger. The report can be kept as a file (JSON) or cleared. (`kit/session-audit.js`; the code audit names it as the one file that may name the camera and location functions, because it wraps them to show any use.)

## 4. Third parties who could assure it

1. **Anyone, now:** the checks in section 3 are public and need no permission; a teacher, a parent, a school's IT staff, a journalist.
2. **Independent scanners:** Blacklight (The Markup), as above.
3. **Certification for children's services:** the kidSAFE Seal Program (an FTC-approved COPPA Safe Harbor since 2014) and ESRB Privacy Certified (its Kids Seal; a COPPA Safe Harbor since 2001) review and certify children's sites and games, for a membership fee; their seals link back to a confirmation page on their own sites.
4. **For schools:** Common Sense Privacy evaluations of educational technology.
5. **The regulators' standards we measure ourselves against, in public:** Ireland's Data Protection Commission, *Children Front and Centre: Fundamentals for a Child-Oriented Approach to Data Processing* (14 principles), and the UK ICO's *Age appropriate design code* (the Children's code, 15 standards). A self-assessment against each is the next step (section 6).
6. **The repository's own security:** the OpenSSF Scorecard (an automatic check of a repository's security practices), to be switched on from GitHub's own settings.
7. **Ledgers:** the release roots on the CCN blockchain (and possibly others): a record no one, including us, can quietly change afterwards.

## 5. What this cannot promise

1. **Every web server sees the address of the device that asks it,** as with any website: GitHub (which serves the pages) and Wolfram (which runs the CCN Cloud). We do not ask either for those records.
2. **Checks show what the code does,** not what a device, a browser extension or a network in between might do.
3. **Our own checks are not a certificate.** Certification by an independent body (section 4.3) is a decision and a cost for the owner.

## 6. Next steps (the owner's decisions)

1. **High privacy by default:** keep free play on the device only, and send games (with the player key) only for rounds a player chooses to enter.
2. **A written self-assessment** against the DPC's 14 Fundamentals and the ICO's 15 standards, published here.
3. **The ledger:** writing each release's root on the CCN blockchain from tomorrow's server, and on another public ledger.
4. **The OpenSSF Scorecard** switched on; an application to an independent certifier if the owner wishes.
5. **Reports for each player** (the owner, 21:52: "these will be provided exclusively for the players with accounts"): the network and disk I/O of a player's own sessions, recorded on the device and given to players with accounts; the site-wide audits above stay public. (Registering is for players of 18 or over: for children, the account would be a parent's.)

---
© Computational Classnotes · CC BY-NC-SA 4.0
