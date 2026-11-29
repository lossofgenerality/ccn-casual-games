# Network I/O audit

Every request made by every page of http://ccng.localhost/, in headless Chromium on 2026-11-29: each page opened, each game started, played a few seconds and ended (`tools/live_network_check.mjs`). **Sent** is what the page sent (bytes of the request's body); **received** is what came back (bytes of the answer). A server not in this table was neither sent nor asked anything.

**Servers the pages sent data to:** www.wolframcloud.com (what: the CCN Cloud calls below). **Servers the pages read from:** ccng.localhost, www.wolframcloud.com. **No other server** was sent or asked anything.

| Page | Server | Method | For | Requests | Sent (bytes) | Received (bytes) |
|---|---|---|---|---|---|---|
| `/` | ccng.localhost | GET | app manifest | 1 | 0 | 607 |
| `/` | ccng.localhost | GET | page | 1 | 0 | 29070 |
| `/` | ccng.localhost | GET | picture | 3 | 0 | 66123 |
| `/` | ccng.localhost | GET | script | 11 | 0 | 31035 |
| `/` | ccng.localhost | GET | style | 1 | 0 | 7865 |
| `/` | www.wolframcloud.com | POST | CCN Cloud: ping | 1 | 26 | 0 (1 not answered) |
| `games/blockbreaker/` | ccng.localhost | GET | app manifest | 1 | 0 | 607 |
| `games/blockbreaker/` | ccng.localhost | GET | page | 1 | 0 | 3485 |
| `games/blockbreaker/` | ccng.localhost | GET | picture | 2 | 0 | 23754 |
| `games/blockbreaker/` | ccng.localhost | GET | script | 18 | 0 | 812142 |
| `games/blockbreaker/` | ccng.localhost | GET | style | 2 | 0 | 8823 |
| `games/blockbreaker/` | www.wolframcloud.com | POST | CCN Cloud: ping | 1 | 26 | 0 (1 not answered) |
| `games/blockbreaker/` | www.wolframcloud.com | POST | CCN Cloud: rounds | 1 | 28 | 0 (1 not answered) |
| `games/blockbreaker/` | www.wolframcloud.com | POST | CCN Cloud: submit | 1 | 557 | 0 (1 not answered) |
| `games/clownrun/` | ccng.localhost | GET | 3D model | 1 | 0 | 2930032 |
| `games/clownrun/` | ccng.localhost | GET | app manifest | 1 | 0 | 607 |
| `games/clownrun/` | ccng.localhost | GET | page | 1 | 0 | 4635 |
| `games/clownrun/` | ccng.localhost | GET | picture | 2 | 0 | 23754 |
| `games/clownrun/` | ccng.localhost | GET | script | 22 | 0 | 1028638 |
| `games/clownrun/` | ccng.localhost | GET | style | 2 | 0 | 9734 |
| `games/clownrun/` | www.wolframcloud.com | POST | CCN Cloud: ping | 1 | 26 | 0 (1 not answered) |
| `games/clownrun/` | www.wolframcloud.com | POST | CCN Cloud: rounds | 1 | 28 | 0 (1 not answered) |
| `games/clownrun/` | www.wolframcloud.com | POST | CCN Cloud: submit | 1 | 557 | 0 (1 not answered) |
| `games/crumple/` | ccng.localhost | GET | 3D model | 1 | 0 | 2183060 |
| `games/crumple/` | ccng.localhost | GET | app manifest | 1 | 0 | 607 |
| `games/crumple/` | ccng.localhost | GET | page | 1 | 0 | 4453 |
| `games/crumple/` | ccng.localhost | GET | picture | 2 | 0 | 23754 |
| `games/crumple/` | ccng.localhost | GET | script | 19 | 0 | 917051 |
| `games/crumple/` | ccng.localhost | GET | style | 2 | 0 | 9298 |
| `games/crumple/` | www.wolframcloud.com | POST | CCN Cloud: ping | 1 | 26 | 0 (1 not answered) |
| `games/crumple/` | www.wolframcloud.com | POST | CCN Cloud: rounds | 1 | 28 | 0 (1 not answered) |
| `games/crumple/` | www.wolframcloud.com | POST | CCN Cloud: submit | 1 | 557 | 0 (1 not answered) |
| `games/doubles/` | ccng.localhost | GET | app manifest | 1 | 0 | 607 |
| `games/doubles/` | ccng.localhost | GET | page | 1 | 0 | 3225 |
| `games/doubles/` | ccng.localhost | GET | picture | 1 | 0 | 11877 |
| `games/doubles/` | ccng.localhost | GET | script | 16 | 0 | 52644 |
| `games/doubles/` | ccng.localhost | GET | style | 2 | 0 | 9449 |
| `games/doubles/` | www.wolframcloud.com | POST | CCN Cloud: ping | 1 | 26 | 0 (1 not answered) |
| `games/doubles/` | www.wolframcloud.com | POST | CCN Cloud: rounds | 1 | 28 | 0 (1 not answered) |
| `games/fluidmaze/` | ccng.localhost | GET | app manifest | 1 | 0 | 607 |
| `games/fluidmaze/` | ccng.localhost | GET | page | 1 | 0 | 3401 |
| `games/fluidmaze/` | ccng.localhost | GET | picture | 1 | 0 | 11877 |
| `games/fluidmaze/` | ccng.localhost | GET | script | 17 | 0 | 813866 |
| `games/fluidmaze/` | ccng.localhost | GET | style | 2 | 0 | 8814 |
| `games/fluidmaze/` | www.wolframcloud.com | POST | CCN Cloud: ping | 1 | 26 | 0 (1 not answered) |
| `games/fluidmaze/` | www.wolframcloud.com | POST | CCN Cloud: rounds | 1 | 28 | 0 (1 not answered) |
| `games/fluidmaze/` | www.wolframcloud.com | POST | CCN Cloud: submit | 1 | 557 | 0 (1 not answered) |
| `games/hanoi/` | ccng.localhost | GET | app manifest | 1 | 0 | 607 |
| `games/hanoi/` | ccng.localhost | GET | page | 1 | 0 | 3645 |
| `games/hanoi/` | ccng.localhost | GET | picture | 1 | 0 | 11877 |
| `games/hanoi/` | ccng.localhost | GET | script | 15 | 0 | 56793 |
| `games/hanoi/` | ccng.localhost | GET | style | 2 | 0 | 8930 |
| `games/hanoi/` | www.wolframcloud.com | POST | CCN Cloud: ping | 1 | 26 | 0 (1 not answered) |
| `games/hanoi/` | www.wolframcloud.com | POST | CCN Cloud: rounds | 1 | 28 | 0 (1 not answered) |
| `games/kirakirahop/` | ccng.localhost | GET | app manifest | 1 | 0 | 607 |
| `games/kirakirahop/` | ccng.localhost | GET | page | 1 | 0 | 3524 |
| `games/kirakirahop/` | ccng.localhost | GET | picture | 1 | 0 | 11877 |
| `games/kirakirahop/` | ccng.localhost | GET | script | 19 | 0 | 831572 |
| `games/kirakirahop/` | ccng.localhost | GET | style | 2 | 0 | 9342 |
| `games/kirakirahop/` | www.wolframcloud.com | POST | CCN Cloud: ping | 1 | 26 | 0 (1 not answered) |
| `games/kirakirahop/` | www.wolframcloud.com | POST | CCN Cloud: rounds | 1 | 28 | 0 (1 not answered) |
| `games/kirakirahop/` | www.wolframcloud.com | POST | CCN Cloud: submit | 1 | 557 | 0 (1 not answered) |
| `games/life/` | ccng.localhost | GET | app manifest | 1 | 0 | 607 |
| `games/life/` | ccng.localhost | GET | page | 1 | 0 | 2938 |
| `games/life/` | ccng.localhost | GET | picture | 1 | 0 | 11877 |
| `games/life/` | ccng.localhost | GET | script | 13 | 0 | 38205 |
| `games/life/` | ccng.localhost | GET | style | 2 | 0 | 8288 |
| `games/life/` | www.wolframcloud.com | POST | CCN Cloud: ping | 1 | 26 | 0 (1 not answered) |
| `games/mines/` | ccng.localhost | GET | app manifest | 1 | 0 | 607 |
| `games/mines/` | ccng.localhost | GET | page | 1 | 0 | 3298 |
| `games/mines/` | ccng.localhost | GET | picture | 1 | 0 | 11877 |
| `games/mines/` | ccng.localhost | GET | script | 17 | 0 | 60265 |
| `games/mines/` | ccng.localhost | GET | style | 2 | 0 | 8983 |
| `games/mines/` | www.wolframcloud.com | POST | CCN Cloud: ping | 1 | 26 | 0 (1 not answered) |
| `games/mines/` | www.wolframcloud.com | POST | CCN Cloud: puzzles | 1 | 145 | 0 (1 not answered) |
| `games/mines/` | www.wolframcloud.com | POST | CCN Cloud: rounds | 1 | 28 | 0 (1 not answered) |
| `games/neonslope/` | ccng.localhost | GET | app manifest | 1 | 0 | 607 |
| `games/neonslope/` | ccng.localhost | GET | page | 1 | 0 | 3291 |
| `games/neonslope/` | ccng.localhost | GET | picture | 2 | 0 | 23754 |
| `games/neonslope/` | ccng.localhost | GET | script | 18 | 0 | 811317 |
| `games/neonslope/` | ccng.localhost | GET | style | 2 | 0 | 8817 |
| `games/neonslope/` | www.wolframcloud.com | POST | CCN Cloud: ping | 1 | 26 | 0 (1 not answered) |
| `games/neonslope/` | www.wolframcloud.com | POST | CCN Cloud: rounds | 1 | 28 | 0 (1 not answered) |
| `games/neonslope/` | www.wolframcloud.com | POST | CCN Cloud: submit | 1 | 557 | 0 (1 not answered) |
| `games/nonograms/` | ccng.localhost | GET | app manifest | 1 | 0 | 607 |
| `games/nonograms/` | ccng.localhost | GET | page | 1 | 0 | 3164 |
| `games/nonograms/` | ccng.localhost | GET | picture | 1 | 0 | 11877 |
| `games/nonograms/` | ccng.localhost | GET | script | 17 | 0 | 57396 |
| `games/nonograms/` | ccng.localhost | GET | style | 2 | 0 | 9121 |
| `games/nonograms/` | www.wolframcloud.com | POST | CCN Cloud: ping | 1 | 26 | 0 (1 not answered) |
| `games/nonograms/` | www.wolframcloud.com | POST | CCN Cloud: puzzles | 1 | 113 | 0 (1 not answered) |
| `games/nonograms/` | www.wolframcloud.com | POST | CCN Cloud: rounds | 1 | 28 | 0 (1 not answered) |
| `games/ringtower/` | ccng.localhost | GET | app manifest | 1 | 0 | 607 |
| `games/ringtower/` | ccng.localhost | GET | page | 1 | 0 | 3226 |
| `games/ringtower/` | ccng.localhost | GET | picture | 1 | 0 | 11877 |
| `games/ringtower/` | ccng.localhost | GET | script | 18 | 0 | 808899 |
| `games/ringtower/` | ccng.localhost | GET | style | 2 | 0 | 8521 |
| `games/ringtower/` | www.wolframcloud.com | POST | CCN Cloud: ping | 1 | 26 | 0 (1 not answered) |
| `games/ringtower/` | www.wolframcloud.com | POST | CCN Cloud: rounds | 1 | 28 | 0 (1 not answered) |
| `games/ringtower/` | www.wolframcloud.com | POST | CCN Cloud: submit | 1 | 557 | 0 (1 not answered) |
| `games/skyflyer/` | ccng.localhost | GET | app manifest | 1 | 0 | 607 |
| `games/skyflyer/` | ccng.localhost | GET | page | 1 | 0 | 3263 |
| `games/skyflyer/` | ccng.localhost | GET | picture | 2 | 0 | 23754 |
| `games/skyflyer/` | ccng.localhost | GET | script | 18 | 0 | 811342 |
| `games/skyflyer/` | ccng.localhost | GET | style | 2 | 0 | 8825 |
| `games/skyflyer/` | www.wolframcloud.com | POST | CCN Cloud: ping | 1 | 26 | 0 (1 not answered) |
| `games/skyflyer/` | www.wolframcloud.com | POST | CCN Cloud: rounds | 1 | 28 | 0 (1 not answered) |
| `games/skyflyer/` | www.wolframcloud.com | POST | CCN Cloud: submit | 1 | 557 | 0 (1 not answered) |
| `games/skystack/` | ccng.localhost | GET | app manifest | 1 | 0 | 607 |
| `games/skystack/` | ccng.localhost | GET | page | 1 | 0 | 3191 |
| `games/skystack/` | ccng.localhost | GET | picture | 1 | 0 | 11877 |
| `games/skystack/` | ccng.localhost | GET | script | 18 | 0 | 807369 |
| `games/skystack/` | ccng.localhost | GET | style | 2 | 0 | 8765 |
| `games/skystack/` | www.wolframcloud.com | POST | CCN Cloud: ping | 1 | 26 | 0 (1 not answered) |
| `games/skystack/` | www.wolframcloud.com | POST | CCN Cloud: rounds | 1 | 28 | 0 (1 not answered) |
| `games/skystack/` | www.wolframcloud.com | POST | CCN Cloud: submit | 1 | 557 | 0 (1 not answered) |
| `games/snake/` | ccng.localhost | GET | app manifest | 1 | 0 | 607 |
| `games/snake/` | ccng.localhost | GET | page | 1 | 0 | 3128 |
| `games/snake/` | ccng.localhost | GET | picture | 2 | 0 | 23754 |
| `games/snake/` | ccng.localhost | GET | script | 16 | 0 | 54190 |
| `games/snake/` | ccng.localhost | GET | style | 2 | 0 | 8442 |
| `games/snake/` | www.wolframcloud.com | POST | CCN Cloud: ping | 1 | 26 | 0 (1 not answered) |
| `games/snake/` | www.wolframcloud.com | POST | CCN Cloud: rounds | 1 | 28 | 0 (1 not answered) |
| `games/snake/` | www.wolframcloud.com | POST | CCN Cloud: submit | 1 | 557 | 0 (1 not answered) |
| `games/spiraldrop/` | ccng.localhost | GET | app manifest | 1 | 0 | 607 |
| `games/spiraldrop/` | ccng.localhost | GET | page | 1 | 0 | 3433 |
| `games/spiraldrop/` | ccng.localhost | GET | picture | 2 | 0 | 23754 |
| `games/spiraldrop/` | ccng.localhost | GET | script | 18 | 0 | 810300 |
| `games/spiraldrop/` | ccng.localhost | GET | style | 2 | 0 | 8766 |
| `games/spiraldrop/` | www.wolframcloud.com | POST | CCN Cloud: ping | 1 | 26 | 0 (1 not answered) |
| `games/spiraldrop/` | www.wolframcloud.com | POST | CCN Cloud: rounds | 1 | 28 | 0 (1 not answered) |
| `games/spiraldrop/` | www.wolframcloud.com | POST | CCN Cloud: submit | 1 | 557 | 0 (1 not answered) |
| `games/sudoku/` | ccng.localhost | GET | app manifest | 1 | 0 | 607 |
| `games/sudoku/` | ccng.localhost | GET | page | 1 | 0 | 3037 |
| `games/sudoku/` | ccng.localhost | GET | picture | 1 | 0 | 11877 |
| `games/sudoku/` | ccng.localhost | GET | script | 17 | 0 | 58160 |
| `games/sudoku/` | ccng.localhost | GET | style | 2 | 0 | 9318 |
| `games/sudoku/` | www.wolframcloud.com | POST | CCN Cloud: ping | 1 | 26 | 0 (1 not answered) |
| `games/sudoku/` | www.wolframcloud.com | POST | CCN Cloud: puzzles | 1 | 120 | 0 (1 not answered) |
| `games/sudoku/` | www.wolframcloud.com | POST | CCN Cloud: rounds | 1 | 28 | 0 (1 not answered) |
| `games/tangram/` | ccng.localhost | GET | app manifest | 1 | 0 | 607 |
| `games/tangram/` | ccng.localhost | GET | page | 1 | 0 | 3403 |
| `games/tangram/` | ccng.localhost | GET | picture | 1 | 0 | 11877 |
| `games/tangram/` | ccng.localhost | GET | script | 17 | 0 | 65362 |
| `games/tangram/` | ccng.localhost | GET | style | 2 | 0 | 8527 |
| `games/tangram/` | www.wolframcloud.com | POST | CCN Cloud: ping | 1 | 26 | 0 (1 not answered) |
| `games/tangram/` | www.wolframcloud.com | POST | CCN Cloud: rounds | 1 | 28 | 0 (1 not answered) |
| `games/tiltmaze/` | ccng.localhost | GET | app manifest | 1 | 0 | 607 |
| `games/tiltmaze/` | ccng.localhost | GET | page | 1 | 0 | 3156 |
| `games/tiltmaze/` | ccng.localhost | GET | picture | 1 | 0 | 11877 |
| `games/tiltmaze/` | ccng.localhost | GET | script | 18 | 0 | 814430 |
| `games/tiltmaze/` | ccng.localhost | GET | style | 2 | 0 | 8764 |
| `games/tiltmaze/` | www.wolframcloud.com | POST | CCN Cloud: ping | 1 | 26 | 0 (1 not answered) |
| `games/tiltmaze/` | www.wolframcloud.com | POST | CCN Cloud: rounds | 1 | 28 | 0 (1 not answered) |
| `games/tiltmaze/` | www.wolframcloud.com | POST | CCN Cloud: submit | 1 | 557 | 0 (1 not answered) |
| `studio/` | ccng.localhost | GET | 3D model | 1 | 0 | 2930032 |
| `studio/` | ccng.localhost | GET | app manifest | 1 | 0 | 607 |
| `studio/` | ccng.localhost | GET | page | 1 | 0 | 6880 |
| `studio/` | ccng.localhost | GET | picture | 1 | 0 | 11877 |
| `studio/` | ccng.localhost | GET | script | 18 | 0 | 1008772 |
| `studio/` | ccng.localhost | GET | style | 2 | 0 | 11376 |
| `labs/hillwalk/` | ccng.localhost | GET | 3D model | 1 | 0 | 463988 |
| `labs/hillwalk/` | ccng.localhost | GET | page | 1 | 0 | 28929 |
| `labs/hillwalk/` | ccng.localhost | GET | script | 7 | 0 | 917983 |
| `ranking.html` | ccng.localhost | GET | app manifest | 1 | 0 | 607 |
| `ranking.html` | ccng.localhost | GET | page | 1 | 0 | 1344 |
| `ranking.html` | ccng.localhost | GET | picture | 1 | 0 | 11877 |
| `ranking.html` | ccng.localhost | GET | script | 12 | 0 | 32910 |
| `ranking.html` | ccng.localhost | GET | style | 1 | 0 | 7865 |
| `ranking.html` | www.wolframcloud.com | POST | CCN Cloud: ping | 1 | 26 | 0 (1 not answered) |
| `ranking.html` | www.wolframcloud.com | POST | CCN Cloud: ranking | 1 | 46 | 0 (1 not answered) |

© Computational Classnotes · CC BY-NC-SA 4.0
