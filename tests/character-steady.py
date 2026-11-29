# CCN Casual Games · a browser test of the humanoid builder (kit/character.js): the proportions stay steady in every motion.
# Guards against bug B21 (bugs/B21-humanoid-throbbing-head.md): the three.js mixer writes a bone only when the clip's value has
# changed, so a factor applied on top of it must never be applied again to its own result. 600 frames of each of the seven clips
# and the T-pose, with the head 1.4, the legs 1.3 and the neck 1.5: the head's scale and the leg's length must never change,
# except where the clip itself changes them (the sneak pose moves the knee).
# Run: python3 -m http.server 8765 (in the repository), then python3 tests/character-steady.py [base-url] [path-to-chrome]
# Needs Python's playwright. Prints one line a motion and "all steady" or the failures; exits 1 on a failure.
# © Computational Classnotes · CC BY-NC-SA 4.0
import asyncio, sys
from playwright.async_api import async_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8765/'
CHROME = sys.argv[2] if len(sys.argv) > 2 else None
CLIP_OWN = {'sneak_pose'}   # clips that move the knee themselves: only the head is checked

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        ctx = await b.new_context(viewport={'width': 1200, 'height': 900}, bypass_csp=True)
        pg = await ctx.new_page(); errors = []
        pg.on('pageerror', lambda e: errors.append(str(e)))
        await pg.goto(BASE + 'studio/')
        await pg.wait_for_function('globalThis.__studioReady === true', timeout=120000)
        r = {}
        for base in ['shell-female', 'shell-male', 'xbot']:
            await pg.evaluate("(b) => __studio.change(d => { d.base = b; })", base)
            await pg.wait_for_function("(b) => __studio.ch && __studio.ch.base === b", arg=base, timeout=120000)
            rb = await pg.evaluate("""() => {
          const out = {};
          for (const m of ['idle','walk','run','agree','headShake','sad_pose','sneak_pose','dance','jump','sit','tpose']) {
            if (m !== 'tpose' && !__studio.ch.actions[m]) continue;     // a motion this base has not
            __studio.change(d => { d.body.head = 1.4; d.body.legs = 1.3; d.body.neck = 1.5; d.motion = m; });
            const c = __studio.ch; c.setMotion(m, 0); const hs = [], ll = [];
            for (let i = 0; i < 600; i++) { c.update(1/60); hs.push(c.bones.Head.scale.x); ll.push(c.bones.LeftLeg.position.length()); }
            out[m] = { head: [Math.min(...hs), Math.max(...hs)], leg: [Math.min(...ll), Math.max(...ll)] };
          }
          return out; }""")
            for m, v in rb.items(): r[base + ' ' + m] = v
        bad = list(errors)
        for m, v in r.items():
            head_ok = abs(v['head'][0] - 1.4) < 1e-3 and abs(v['head'][1] - 1.4) < 1e-3
            leg_ok = m.split()[-1] in CLIP_OWN or v['leg'][1] - v['leg'][0] < 1e-3
            print(f"{m:24s} head {v['head'][0]:.4f}..{v['head'][1]:.4f}  leg {v['leg'][0]:.2f}..{v['leg'][1]:.2f}  {'ok' if head_ok and leg_ok else 'FAIL'}")
            if not (head_ok and leg_ok): bad.append(m)
        await b.close()
        print('all steady' if not bad else 'FAILED: ' + ', '.join(bad))
        sys.exit(1 if bad else 0)

asyncio.run(main())
