"""Épingles superposées : pour le Défi du jour, mesure l'écart à l'écran (bord à bord, en px CSS)
entre épingles clients visibles, en vue d'ensemble puis à chaque cran de zoom, et compte les paires
à moins de 8 px. Note aussi le décalage appliqué (propriété CSS `translate`) et le lieu d'origine.

Usage : python3 tools/playtest/epingles.py NOM LARGEUR HAUTEUR MOBILE(0/1) [DOSSIER]
Prérequis : `npm run dev` lancé. Captures JPEG dans DOSSIER (défaut /tmp).
"""
import asyncio, sys
from playwright.async_api import async_playwright

name = sys.argv[1]; W, H = int(sys.argv[2]), int(sys.argv[3]); mob = sys.argv[4] == "1"
OUT = sys.argv[5] if len(sys.argv) > 5 else "/tmp"
S = lambda n: f"{OUT}/e-{name}-{n}.jpg"

PROBE = """() => {
  const pins = [...document.querySelectorAll('#map-pins .map-pin')]
    .filter(e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden');
  const box = e => { const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, d: Math.max(r.width, r.height) }; };
  const b = pins.map(box);
  let min = Infinity, close = 0, pairs = 0;
  for (let i = 0; i < b.length; i++) for (let j = i + 1; j < b.length; j++) {
    pairs++;
    const gap = Math.hypot(b[i].x - b[j].x, b[i].y - b[j].y) - (b[i].d + b[j].d) / 2;
    min = Math.min(min, gap);
    if (gap < 8) close++;
  }
  const shifts = pins.map(e => e.style.translate).filter(t => t && t !== 'none');
  const maxShift = Math.max(0, ...shifts.map(t => Math.hypot(...t.split(' ').map(parseFloat).concat([0]).slice(0, 2))));
  return { visibles: pins.length, paires: pairs, moins8: close, ecartMin: Number.isFinite(min) ? Math.round(min) : null,
           decalees: shifts.length, decalageMax: Math.round(maxShift) };
}"""

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        ctx = await b.new_context(viewport={"width": W, "height": H}, is_mobile=mob, has_touch=mob, locale="fr-FR", timezone_id="Europe/Paris")
        pg = await ctx.new_page(); errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        click = pg.tap if mob else pg.click
        await pg.goto("http://127.0.0.1:4173/"); await pg.wait_for_timeout(5000)
        if await pg.is_visible("#driver-guide-exit"): await click("#driver-guide-exit"); await pg.wait_for_timeout(500)
        await pg.evaluate("document.getElementById('daily-mode')?.click()"); await pg.wait_for_timeout(500)
        await click("#full-action"); await pg.wait_for_timeout(1500)
        if await pg.is_visible("#orders-close"): await click("#orders-close")
        await pg.wait_for_timeout(2500)
        async def probe(title, shot):
            print(title, await pg.evaluate(PROBE))
            await pg.screenshot(path=S(shot), type="jpeg", quality=72)
        async def zooms(prefix):
            while await pg.is_enabled("#map-zoom-out"):
                await click("#map-zoom-out"); await pg.wait_for_timeout(700)
            await pg.wait_for_timeout(1500)
            step = 0
            await probe(f"{prefix} zoom {step}", f"{prefix}-zoom{step}")
            while await pg.is_enabled("#map-zoom-in") and step < 8:
                await click("#map-zoom-in"); await pg.wait_for_timeout(900); step += 1
                await probe(f"{prefix} zoom {step}", f"{prefix}-zoom{step}")
        await click("#map-plan"); await pg.wait_for_timeout(1500)
        await zooms("plan")
        await click("#map-3d"); await pg.wait_for_timeout(3000)
        await zooms("3d")
        print("erreurs:", errs)
        await b.close()

asyncio.run(main())
