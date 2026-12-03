# Player-safety audit

Made by `tools/audit_player_safety.mjs` on 2026-12-03; it runs again on every change to the repository (GitHub Action `player-safety`). Anyone can run it: `node tools/audit_player_safety.mjs`.

**Result: passed** · 26 pages and 76 scripts read.


## 1. What the browser is told to allow (every page)

Every page carries a Content Security Policy: the browser runs only the site's own scripts, loads styles, images and sounds only from the site, and lets the page talk to no server but the site and the CCN Cloud (`www.wolframcloud.com`). The browser enforces it, whatever any script tries.

## 2. What no script does

No cookies, no beacons, no other kinds of connection, no eval, no camera, no microphone, no location, no reading of the clipboard, no fingerprinting, no notifications, no access to files or folders, no address of any other server. (One named exception: `kit/session-audit.js`, the player's session report, wraps the camera, microphone and location functions so that any use of them would be shown to the player; it never calls them.)

## 3. The libraries kept in the site

| File | Published as | SHA-256 |
|---|---|---|
| `kit/three/GLTFLoader.min.js` | npm three@0.186.1 examples/jsm/loaders/GLTFLoader.js, bundled with esbuild 0.27.0 (tools/verify_three.sh) | `0af21585dedcac18…` |
| `kit/three/LICENSE` | npm three@0.186.1 LICENSE, unchanged | `8b378ebe60e2fe50…` |
| `kit/three/README.md` | our note on the pinned release | `ecfe398f06460aab…` |
| `kit/three/addons/exporters/GLTFExporter.js` | npm three@0.186.1 examples/jsm/exporters/GLTFExporter.js, unchanged | `d766b04f233fa8bc…` |
| `kit/three/addons/loaders/GLTFLoader.js` | npm three@0.186.1 examples/jsm/loaders/GLTFLoader.js, unchanged | `131c0f78c01d1936…` |
| `kit/three/addons/utils/BufferGeometryUtils.js` | npm three@0.186.1 examples/jsm/utils/BufferGeometryUtils.js, unchanged | `9fb63427ce6641fa…` |
| `kit/three/addons/utils/SkeletonUtils.js` | npm three@0.186.1 examples/jsm/utils/SkeletonUtils.js, unchanged | `b1632a703206c3d8…` |
| `kit/three/three.module.min.js` | npm three@0.186.1 build/three.module.js, bundled with esbuild 0.27.0 (tools/verify_three.sh) | `fba62dfd6f0cdf58…` |
| `kit/three-vrm/LICENSE` | npm @pixiv/three-vrm@3.6.0 LICENSE, unchanged | `279ec82987aec7e7…` |
| `kit/three-vrm/three-vrm.module.min.js` | npm @pixiv/three-vrm@3.6.0 lib/three-vrm.module.min.js, unchanged (MIT, pixiv Inc.) | `fd5c0da166ee409d…` |

## 4. Kept on the device

`ccn-my-character`, `ccng`, `ccng-`, `ccng-characters`, `ccng-crumple-livery-`, `ccng-crumple-mode`, `ccng.player`, `ccng.round.`, `ccng.rounds`, `ccng.session-report`, `ccng.sound`, `ccng.starter`, `records`. Scores, settings (sound), the player key, cached rounds and puzzles, and finished games waiting to be checked. Nothing else; all of it is removed by clearing the site's data in the browser.

## 5. Sent to the CCN Cloud

Calls (modes): `create`, `export`, `finalists`, `hanoi`, `life`, `list`, `ping`, `puzzles`, `ranking`, `register`, `round`, `rounds`, `submit`, `verdict`, `whoami`. A finished game is sent to be checked: the game, its rules' release, its seed and settings, the moves made (which way, when), the score seen on the device, the time it finished, and the player key (64 random characters made on the device; the CCN Cloud keeps only a salted hash of it), with the nickname and player number for a registered player. Registering, with a nickname, is for players of 18 or over. No name, e-mail, address, picture, voice or location is ever asked for or sent.

© Computational Classnotes · CC BY-NC-SA 4.0
