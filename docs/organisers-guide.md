# Organisers and judges: guide

*CCN Casual Games · CCNG 1.0a1 · updated 28 November 2026, 19:13 (Europe/Dublin)*

> By Dara O Shayda and Hikari Noor Hoshino (星野ヌール)
> AI System Programming Laboratory

## 1. Before the first round (the owner, once)

1. **Release the kernel** in the account `ccn` (`kernel/README.md`).
2. **The pass key:** in a new notebook, signed in to `ccn`, closed without saving:
   `CloudPut["<your own pass key, at least 20 characters>", "Games/passkey", Permissions -> "Private"]`
3. **The judges:** in the same way, an association of each judge's name to that judge's own key (at least 20 characters each):
   `CloudPut[<|"Judge A" -> "<key A>", "Judge B" -> "<key B>"|>, "Games/judges", Permissions -> "Private"]`
   Give each judge their own key privately. To add or remove a judge, put the association again; nothing needs redeploying.
4. **Check:** `curl -s -X POST https://www.wolframcloud.com/obj/ccn/GamesKernel -d mode=ping` answers `passKeyFound: true` and `judgesFound: true`.

## 2. The page

1. **Address:** the site's `admin/` page. It is not linked from the games.
2. **Sign in** with your key. The page keeps it only while it is open and never stores it.

![The organisers' page on a computer](screenshots/desktop-organisers.png){width=90%}

## 3. Creating a round (the owner)

1. **Game, discs, start, finalists** (how many top players the judges review; 10 unless changed).
2. **Opens and closes,** in your local time; they are sent to the CCN Cloud in UTC.
3. **Description and prize,** in words, as players will see them.
4. **Create the round.** The CCN Cloud chooses the puzzle's seed and keeps it secret until the round opens. The round's name is its month and game, for example `2026-12-hanoi-01`.

## 4. Reviewing the finalists (the owner and the judges)

1. **Rounds → Finalists:** the best players by the CCN Cloud's scores, the time each score arrived, and any verdict so far.
2. **Replay:** steps through the finalist's game move by move, with the same rules, and states the result beside the CCN Cloud's.
3. **Confirm**, or **Disqualify** with a reason. Each verdict is kept with who gave it and when; the latest one stands. A disqualified player leaves the public ranking, but nothing is deleted.
4. **Export CSV** for the prize-giving; **Print, or save as PDF** for the record.

![The finalists on a Pixel](screenshots/pixel-organisers.png){width=32%}

## 5. What the organisers cannot do

1. **Delete** anything: no round, record, player or verdict. Under CCN's first regulation of cloud operations, the owner alone deletes, with `DeleteFile[ ]`.
2. **See players' keys,** which the CCN Cloud never holds, only their salted hashes.
3. **Change a score:** scores are the CCN Cloud's replays; the only remedy is a verdict.

## 6. Before the first prize

The matters in section 10 of `docs/competitions.md` (prize law, terms and conditions, personal data, the adults-only rule) are for the solicitor first.

---
© Computational Classnotes · CC BY-NC-SA 4.0
