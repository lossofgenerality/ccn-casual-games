# CCNG 1.0a1

*The first alpha of CCN Casual Games. Internal: the commits behind this version. Updated 28 November 2026, 15:00 (Europe/Dublin).*

## 1. What it holds

1. **The kit** (`kit/`): the generator, the player, the queue of games kept offline, the client of GamesKernel, the shared look, the service worker and the app manifest.
2. **The Tower of Hanoi** (`games/hanoi/`): free play, rounds, hints from the Cloud.
3. **The ranking page** and **the organisers' and judges' page** (`ranking.html`, `admin/`).
4. **The kernel** `kernel/ff_gameskernel.nb` (cell `2d4649c9-5dce-4111-986a-f96fd288a5b1`), and its tests.

## 2. State

1. **Built and tested** on 28 November 2026; **not yet released** in the Cloud: the account `ccn` is to be ready on 30 November or 1 December 2026.
2. **Not yet in this release:** calls per player per hour (the design's section 9.3 names them; each call is already limited in size, time and memory); puzzle packs for offline free play (no game of 1.0a1 needs them).

## 3. Commits

| Commit | What |
|---|---|
| `9d5e3c5` | the competition design, for approval |
| (this commit) | the kit, the Tower of Hanoi, the kernel and its tests, the organisers' page, documentation and screenshots |

---
© Computational Classnotes · CC BY-NC-SA 4.0
