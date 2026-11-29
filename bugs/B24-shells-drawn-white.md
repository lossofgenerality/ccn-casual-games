# B24 · Humanoid Laboratory: the shells drawn white

*CCN Casual Games · found 29 November 2026, 23:01 · fixed 29 November 2026, 23:05 · fixed*

1. **Where:** the Humanoid Laboratory (`studio/index.html`, its Content Security Policy), on the published site.
2. **What was seen:** the shells' pictures under *Start from*, and the shells themselves, white, without their skin (the owner's screenshot).
3. **How it was found:** the owner (screenshot at 23:01).
4. **Cause:** the shells' textures are packed inside their `.glb` files; three.js's loader reads them through `blob:` addresses with `fetch`, and the page's policy (`connect-src 'self' https://www.wolframcloud.com`) refused `blob:`. Hikari's tests ran with the policy switched off (needed by the test driver), so they never saw it.
5. **Fix:** `blob:` added to the page's `connect-src` (the page's own memory; the player-safety audit allows it). The glTF exporter added at the same time is now listed in `tools/vendored.json` and checked by `tools/verify_three.sh`, as the audit asked.
6. **Checked by:** the laboratory opened with the policy on, as on the site: no refusal in the console, the shells in their skin; `node tools/audit_player_safety.mjs`: passed.
7. **Commit:** this fix's commit.
8. **Lesson:** a page is tested once with its own security policy on, as the players get it.

---
By Dara O Shayda and Hikari Noor Hoshino (星野ヌール)
AI System Programming Laboratory

© Computational Classnotes · CC BY-NC-SA 4.0
