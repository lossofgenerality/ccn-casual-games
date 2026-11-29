# Disk I/O audit

What was written to the device while every page of http://ccng.localhost/ was played, on 2026-11-29 (`tools/live_network_check.mjs`, headless Chromium with a new, empty profile).

1. **A web page cannot open the device's folders.** It can only ask the browser to keep things, and the browser keeps them in its own profile folder. Nothing here can read or write a player's documents, pictures or anything else; the code audit (`tools/audit_player_safety.mjs`) also fails on the browser's file-access functions. The only files that leave the browser's folder are those a player saves by pressing a button (Humanoid Laboratory, "File"), into the Downloads folder, and those a player picks to open.
2. **The folders of the browser's profile written while playing, by kind:**

   - **the browser's own caches (downloaded files, compiled code, graphics):** `Default/Code Cache`, `Default/GPUCache`
   - **the browser's own housekeeping (settings, history of the visit, network state):** `(the profile's top level)`, `Default/AutofillAiModelCache`, `Default/AutofillStrikeDatabase`, `Default/BookmarkMergedSurfaceOrdering`, `Default/BudgetDatabase`, `Default/DIPS`, `Default/Favicons`, `Default/GCM Store`, `Default/History`, `Default/Network Action Predictor`, `Default/Network Persistent State`, `Default/Preferences`, `Default/PreferredApps`, `Default/Secure Preferences`, `Default/Sessions`, `Default/Shortcuts`, `Default/Top Sites`, `Default/Web Data`, `Default/WebStorage`, `Default/heavy_ad_intervention_opt_out.db`, `Default/shared_proto_db`
   - **service worker: the offline copy of the site's own pages:** `Default/Service Worker`
   - **IndexedDB: finished games waiting to be checked:** `Default/IndexedDB`
   - **local storage: the page's settings, scores and player key:** `Default/Local Storage`

3. **What each page kept** (the browser's own count):

| Page | Local storage (key, size) | IndexedDB | Offline copies (Cache Storage) | All kept by the site (bytes) |
|---|---|---|---|---|
| `/` | ccng.player (112 characters) | - | ccng-2026.11.29-2135 | 8225779 |
| `games/blockbreaker/` | ccng.player (112 characters) | ccng | ccng-2026.11.29-2135 | 8233922 |
| `games/clownrun/` | ccng.player (112 characters) | ccng | ccng-2026.11.29-2135 | 8237422 |
| `games/crumple/` | ccng.player (112 characters) | ccng | ccng-2026.11.29-2135 | 8240517 |
| `games/doubles/` | ccng.player (112 characters) | ccng | ccng-2026.11.29-2135 | 8241541 |
| `games/fluidmaze/` | ccng.player (112 characters) | ccng | ccng-2026.11.29-2135 | 8243765 |
| `games/hanoi/` | ccng.player (112 characters) | ccng | ccng-2026.11.29-2135 | 8245045 |
| `games/kirakirahop/` | ccng.player (112 characters) | ccng | ccng-2026.11.29-2135 | 8247527 |
| `games/life/` | ccng.player (112 characters) | ccng | ccng-2026.11.29-2135 | 8248551 |
| `games/mines/` | ccng.player (112 characters); ccng.pack.mines.{"rows":9,"cols":9,"mines":10} (2 characters) | ccng | ccng-2026.11.29-2135 | 8250343 |
| `games/neonslope/` | ccng.player (112 characters); ccng.pack.mines.{"rows":9,"cols":9,"mines":10} (2 characters) | ccng | ccng-2026.11.29-2135 | 8252559 |
| `games/nonograms/` | ccng.pack.nonogram.{"size":10} (2 characters); ccng.starter (1 characters); ccng.player (112 characters); ccng.pack.mines.{"rows":9,"cols":9,"mines":10} (2 characters) | ccng | ccng-2026.11.29-2135 | 8253839 |
| `games/ringtower/` | ccng.pack.nonogram.{"size":10} (2 characters); ccng.starter (1 characters); ccng.player (112 characters); ccng.pack.mines.{"rows":9,"cols":9,"mines":10} (2 characters) | ccng | ccng-2026.11.29-2135 | 8256060 |
| `games/skyflyer/` | ccng.pack.nonogram.{"size":10} (2 characters); ccng.starter (1 characters); ccng.player (112 characters); ccng.pack.mines.{"rows":9,"cols":9,"mines":10} (2 characters) | ccng | ccng-2026.11.29-2135 | 8258028 |
| `games/skystack/` | ccng.pack.nonogram.{"size":10} (2 characters); ccng.starter (1 characters); ccng.player (112 characters); ccng.pack.mines.{"rows":9,"cols":9,"mines":10} (2 characters) | ccng | ccng-2026.11.29-2135 | 8259986 |
| `games/snake/` | ccng.pack.nonogram.{"size":10} (2 characters); ccng.starter (1 characters); ccng.player (112 characters); ccng.pack.mines.{"rows":9,"cols":9,"mines":10} (2 characters) | ccng | ccng-2026.11.29-2135 | 8262716 |
| `games/spiraldrop/` | ccng.pack.nonogram.{"size":10} (2 characters); ccng.starter (1 characters); ccng.player (112 characters); ccng.pack.mines.{"rows":9,"cols":9,"mines":10} (2 characters) | ccng | ccng-2026.11.29-2135 | 8264685 |
| `games/sudoku/` | ccng.pack.nonogram.{"size":10} (2 characters); ccng.starter (1 characters); ccng.player (112 characters); ccng.pack.sudoku.{"level":"easy"} (2 characters); ccng.pack.mines.{"rows":9,"cols":9,"mines":10} (2 characters) | ccng | ccng-2026.11.29-2135 | 8265965 |
| `games/tangram/` | ccng.pack.nonogram.{"size":10} (2 characters); ccng.starter (1 characters); ccng.pack.sudoku.{"level":"easy"} (2 characters); ccng.player (112 characters); ccng.pack.mines.{"rows":9,"cols":9,"mines":10} (2 characters) | ccng | ccng-2026.11.29-2135 | 8267245 |
| `games/tiltmaze/` | ccng.pack.nonogram.{"size":10} (2 characters); ccng.starter (1 characters); ccng.pack.sudoku.{"level":"easy"} (2 characters); ccng.player (112 characters); ccng.pack.mines.{"rows":9,"cols":9,"mines":10} (2 characters) | ccng | ccng-2026.11.29-2135 | 8269468 |
| `studio/` | ccng.pack.nonogram.{"size":10} (2 characters); ccng.starter (1 characters); ccng.pack.sudoku.{"level":"easy"} (2 characters); ccng.player (112 characters); ccng.pack.mines.{"rows":9,"cols":9,"mines":10} (2 characters); ccng-character-draft (845 characters) | ccng | ccng-2026.11.29-2135 | 8271319 |
| `labs/hillwalk/` | ccng.pack.nonogram.{"size":10} (2 characters); ccng.starter (1 characters); ccng.pack.sudoku.{"level":"easy"} (2 characters); ccng.player (112 characters); ccng.pack.mines.{"rows":9,"cols":9,"mines":10} (2 characters); ccng-character-draft (845 characters) | ccng | ccng-2026.11.29-2135 | 8766186 |
| `ranking.html` | ccng.pack.nonogram.{"size":10} (2 characters); ccng.starter (1 characters); ccng.pack.sudoku.{"level":"easy"} (2 characters); ccng.player (112 characters); ccng.pack.mines.{"rows":9,"cols":9,"mines":10} (2 characters); ccng-character-draft (845 characters) | ccng | ccng-2026.11.29-2135 | 8767229 |

All of it is removed by clearing the site's data in the browser (Settings, Privacy, Site data).

© Computational Classnotes · CC BY-NC-SA 4.0
