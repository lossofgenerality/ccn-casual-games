# CCN Casual Games: competitions and rankings

*Design approved by the owner on 28 November 2026, 14:20; the answers of 14:21 added at 14:50; "the CCN Cloud" used throughout from 19:00 (Europe/Dublin). Hikari Noor Hoshino (星野ヌール), AI System Programming Laboratory. For CCNG 1.0a1; built as described in `docs/api.md`.*

> By Dara O Shayda and Hikari Noor Hoshino (星野ヌール)
> AI System Programming Laboratory

## 1. What the owner asked for

1. **Offline play is required** (owner, 28 November 2026, 14:10), though most players are hoped to be online.
2. **Prizes are given,** so players are ranked, and there are tools for organising competitions.
3. **No multiplayer:** each player plays alone; **the highest score wins.**
4. **A tie goes to the earlier submission** (proposed 14:16, accepted 14:14 "All yes").
5. **Finalist judges; players 18 and over only; no limit on attempts** (owner, 14:21).
6. **All internal operations go through the CCN Cloud,** in the public account `ccn`, available from Monday 30 November or Tuesday 1 December 2026.

## 2. The difficulty, and the principle that answers it

1. A game played offline runs wholly on the player's device, and **whatever a device reports can be altered.** A score sent by the page therefore proves nothing.
2. **The principle: the CCN Cloud alone decides a score.** The device sends not a score but the *game itself*, as its seed and the player's moves; the CCN Cloud replays it under the same rules and computes the score.
3. **What this does and does not prevent:**\
   3.1. it prevents invented scores, altered scores and impossible games, for these do not survive the replay;\
   3.2. it does not prevent a person playing with help, or a program playing well on someone's behalf. No system can, for a game played alone on one's own device; the rules of each competition must say so, and the prizes must be modest enough to match.

## 3. Deterministic games

*Every CCN game is written so that a game is completely described by its seed and its moves.*

1. **The seed:** a whole number from 1 to 2³² − 1 (never 0, which xorshift32 would never leave), from which every random choice of the game is drawn.
2. **One random-number generator,** the same in JavaScript and in Wolfram: **xorshift32** (Marsaglia, 2003), on unsigned 32-bit integers, `x ^= x << 13; x ^= x >>> 17; x ^= x << 5`, each step taken modulo 2³². It is chosen because it is a few lines in both languages and gives bit-for-bit the same sequence in each. It is not for cryptography and is never used for keys.
3. **Whole numbers only in the rules.** Positions, speeds and scores are integers (a speed of 1.5 cells is kept as 3 half-cells). Floating-point arithmetic can differ between a phone and the CCN Cloud in the last digit, and one digit is enough to make a replay diverge.
4. **Fixed steps (ticks) for real-time games:** the rules advance 60 times a second whatever the device's speed; drawing is separate and may run slower or faster. An input is recorded as the tick at which it took effect and the action.
5. **Turn-based games** (the Tower of Hanoi, Sudoku, the board games) record each move in order; ticks are not needed.
6. **The rules are written twice,** once in JavaScript for play and once in Wolfram for judging, and **a test suite of recorded games** must give the same final state and score in both, before any game is released.

## 4. The game record

1. **What the device keeps and sends,** as JSON:

```json
{
  "format": "ccng-record-1",
  "game": "hanoi",
  "rules": "CCNG 1.0a1",
  "round": "2026-12-hanoi-01",
  "seed": 2918031277,
  "params": { "discs": 5 },
  "moves": [[0, 2], [0, 1], [2, 1]],
  "player": "p_7f3a…",
  "nickname": "Mochi-fan",
  "deviceScore": 812,
  "finishedOnDevice": "2026-12-02T18:04:11Z"
}
```

2. **Fields:**\
   2.1. `game`, `rules`: which game, under which release's rules; a record is always judged by the rules it was played under.\
   2.2. `round`: the competition, or `null` for free play, which is not ranked.\
   2.3. `seed`, `params`: for a round, these must equal the round's own, or the record is refused.\
   2.4. `moves`: the moves, or for a real-time game the list of `[tick, action]`.\
   2.5. `player`, `nickname`: section 6.\
   2.6. `deviceScore`, `finishedOnDevice`: shown to the player, **and ignored by the CCN Cloud** for ranking; kept only to notice when a device and the CCN Cloud disagree, which points to a fault in one of the two sets of rules.
3. **Size:** a record is refused above 256 KB, which is far beyond any honest game of these kinds.

## 5. Offline and online

1. **Offline:** the game plays fully; each finished game is kept on the device (in IndexedDB), marked *waiting to be sent*.
2. **Online again:** the waiting records are sent in order, each once; the CCN Cloud answers with the score it computed, and the page then shows it beside the device's own.
3. **Rounds need a network twice:** once to fetch the round (its seed and parameters), and once to send the game before the round closes (section 7.4). Between the two, the player may be offline.
4. **Puzzles for offline play:** where the CCN Cloud makes the puzzles (Sudoku, Minesweeper), the page keeps a pack of puzzles already made, so that free play works offline; a round's puzzle is fetched with the round.

## 6. Players

1. **No name, email or account is needed to play.**
2. **The player key:** on first use, the device makes a random key of 32 bytes and keeps it. The CCN Cloud keeps only its salted hash, never the key, as the Terminal does for its keys.
3. **The player identifier** (`player`) is derived from the key's hash and shown in rankings only as a short code, beside the nickname.
4. **The nickname** is chosen by the player, checked by the CCN Cloud for length and against a list of words not allowed, and may be changed.
5. **A recovery code** is shown once, to be written down: a player who loses the device can bring their scores to a new one with it. Without it, a lost device is a lost identity; we cannot verify anyone otherwise, and do not try.
6. **Contact details are asked only of winners,** when they claim a prize, through a separate form; they are never stored with the games or in the rankings (section 10).

## 7. Rounds

1. **A round** is one game with one seed and one set of parameters, shared by every player, so that all play the same puzzle or course.
2. **Its particulars:** `id`, `game`, `params`, `opens`, `closes`, a short public description, and the prize, in words.
3. **The seed is secret until the round opens.** It is chosen by the CCN Cloud when the round is created and given out only from `opens`, so that no one can practise the round's puzzle beforehand.
4. **When a game counts:** a game counts for a round if its record **reaches the CCN Cloud between `opens` and `closes`.** The device's own clock cannot be trusted, so the CCN Cloud's time of receipt is what counts. An offline player must therefore come online before the round closes; the page says so plainly, with the time remaining.
5. **Attempts:** no limit (owner, 14:21); each player's **best** score in a round counts.
6. **Ranking:** by score, highest first; **a tie goes to the earlier submission** (the CCN Cloud's time of receipt of the record that set the score).
7. **Results** are fixed when the round closes. **Finalist judges** then review the best players' games (section 8) and confirm each, or disqualify it with a reason; a disqualified player leaves the ranking, and nothing is deleted.

## 8. The organisers' tool

1. **A page, `admin/`,** for the owner and the finalist judges. The owner signs in with the pass key `Games/passkey` (see `common/cloud-keys.md`); each judge with their own key, kept by the owner in `Games/judges` (an association of judge's name → key). The page never stores a key.
2. **It can:**\
   2.1. create a round (game, parameters, times, description, prize, number of finalists), its seed chosen by the CCN Cloud (the owner only);\
   2.2. list rounds, open, closing and closed, with the number of players and records;\
   2.3. show a round's ranking, and each record's replay, move by move;\
   2.4. give a verdict on each finalist: confirmed, or disqualified with a reason (the owner and the judges), each kept with who gave it;\
   2.5. export a closed round's results as CSV and PDF, for the prize-giving.
3. **It cannot delete anything.** Records, rounds and players are never deleted by the kernel or the tool; a disqualified record stays, marked. Under the first regulation of cloud operations, any deletion is the owner's alone.

## 9. The kernel: `ccn/GamesKernel`

1. **Delivered as** `ff_gameskernel.nb` (one Input cell), released by the owner from a fresh notebook; deployed as an `APIFunction` in the account `ccn`.
2. **Its modes**, each documented in full in `docs/api.md` with requests and replies:\
   2.1. `ping`: which release is live, and whether its pass key object is found (true or false only);\
   2.2. `register`: takes a player key's hash and a nickname; returns the player identifier;\
   2.3. `rounds`: the open and coming rounds, without seeds;\
   2.4. `round`: one open round's seed and parameters;\
   2.5. `submit`: takes a record; replays it; returns the CCN Cloud's score and, for a round, the place in the ranking;\
   2.6. `ranking`: a round's ranking, nicknames and short codes only;\
   2.7. `puzzles`: a pack of puzzles for offline free play (Sudoku, Minesweeper, Nonograms), from the release that brings those games;\
   2.8. the game modes the games need, for example `hanoiSolve` (the shortest solution, for the hint);\
   2.9. the organisers' modes (`whoami`, `createRound`, `listRounds`, `finalists`, `verdict`, `export`), refused without the owner's or a judge's key; `createRound` is the owner's alone.
3. **Limits on every call:** time (`TimeConstrained`), memory, size of the request, and calls per player per hour, so that no one caller can make the kernel slow or costly for others.
4. **No AI-model** in the kernel, and therefore no AI key.
5. **The store, in `ccn`, private:** `Games/rounds/<id>`, `Games/records/<round>/<n>`, `Games/players/<identifier>`, `Games/log/<date>`. Records are appended, never overwritten.

## 10. For the solicitor, before the first prize

*Not legal advice; to be checked, and added to Rules and laws.*

1. **Prize competitions in Ireland:** a competition of skill, free to enter, is generally outside the law on gambling and lotteries; this is to be confirmed under the Gambling Regulation Act 2024 and the Gambling Regulatory Authority of Ireland's rules, and for every country where players may live.
2. **Terms and conditions** for each round: who may enter, how scores are decided (section 7), how ties are broken, the prize, how winners are told and must claim, and that play assisted by other people or programs is not allowed.
3. **Personal data:** nicknames and player identifiers are pseudonymous personal data under the GDPR; winners' contact details are personal data; a privacy notice, a lawful basis, how long each is kept, and who sees it.
4. **Adults only, at this time** (owner, 14:21): players confirm they are 18 or over when they register, and the kernel refuses a registration without it. Whether a confirmation is enough, or an age check is needed, is for the solicitor; the young-people section of `common/rules-and-laws.md` still applies to free play, which needs no registration.
5. **The CCN Cloud as processor** of these records: where it is hosted, and on what terms.

## 11. The order of work

1. This design, for approval.
2. The kit (`kit/`): the shell, the record, the waiting queue, xorshift32 in JavaScript, the client for GamesKernel.
3. The Tower of Hanoi: the game, its rules in Wolfram, the shared test suite of recorded games.
4. `ff_gameskernel.nb`, with `ping`, `register`, `rounds`, `round`, `submit`, `ranking`, `hanoiSolve` and the admin modes.
5. The admin page.
6. Documentation, user guides and screenshots; then the release `CCNG 1.0a1`.

## 12. The owner's answers (28 November 2026, 14:21)

1. **Attempts:** no limit; the best score counts.
2. **Children:** no children may play in rounds at this time; players must be 18 or over.
3. **Who reviews:** finalist judges, as well as the owner.

---
© Computational Classnotes · CC BY-NC-SA 4.0
