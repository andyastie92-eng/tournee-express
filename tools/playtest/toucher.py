"""Zones de toucher des épingles : pour chaque épingle visible, simule des touchers à 12, 20 et 28 px
de son centre et note l'épingle qui serait choisie. Puis touche réellement une épingle client à 18 px
de son centre et vérifie qu'elle est sélectionnée.

Usage : python3 tools/playtest/toucher.py NOM LARGEUR HAUTEUR MOBILE(0/1)
Prérequis : `npm run dev` lancé. Captures dans /home/claude/work/shots.
"""
import asyncio, sys
from playwright.async_api import async_playwright

name = sys.argv[1]; W, H = int(sys.argv[2]), int(sys.argv[3]); mob = sys.argv[4] == "1"
S = lambda n: f"/home/claude/work/shots/t-{name}-{n}.jpg"

PROBE = """(pointerType) => {
  const sel = '.restaurant-pin, .map-pin';
  const usable = e => !e.disabled && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
  const pins = [...document.querySelectorAll(sel)].filter(usable);
  const label = e => e ? (e.classList.contains('map-pin') ? 'client ' + e.dataset.slot : 'resto ' + [...e.parentNode.children].indexOf(e)) : 'rien';
  let picked = null;
  const realClick = HTMLElement.prototype.click;
  HTMLElement.prototype.click = function () { picked = this.closest(sel) ?? this; };
  const stop = event => { if (!picked) picked = event.target.closest(sel); event.stopImmediatePropagation(); event.preventDefault(); };
  const groups = [...document.querySelectorAll('#map-pins, #restaurant-pins')];
  groups.forEach(g => g.addEventListener('click', stop, true));
  const sinkMap = event => { if (!picked) picked = event.target.closest(sel) ?? 'vide'; event.stopImmediatePropagation(); };
  window.addEventListener('click', sinkMap);
  const out = [];
  const tapAt = (x, y) => {
    picked = null;
    const target = document.elementFromPoint(x, y);
    if (!target || !document.querySelector('.map-content').contains(target)) return null;
    target.dispatchEvent(new PointerEvent('click', { bubbles: true, cancelable: true, composed: true, detail: 1, clientX: x, clientY: y, pointerType }));
    return picked === 'vide' || !picked ? 'rien' : label(picked);
  };
  // Lier chaque épingle à sa voisine la plus proche, pour repérer les chevauchements.
  const centre = e => { const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width }; };
  for (const pin of pins.slice(0, 14)) {
    const c = centre(pin);
    const near = pins.filter(o => o !== pin).map(o => Math.hypot(centre(o).x - c.x, centre(o).y - c.y)).sort((a, b) => a - b)[0];
    const row = { pin: label(pin), taille: Math.round(c.w), voisine: near === undefined ? null : Math.round(near), ok: {} };
    for (const d of [12, 20, 28]) {
      let ok = 0, n = 0;
      for (const [dx, dy] of [[d, 0], [-d, 0], [0, d], [0, -d]]) {
        const x = c.x + dx, y = c.y + dy;
        if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) continue;
        n++;
        // Le bon résultat est l'épingle dont le centre est le plus proche du doigt.
        const best = pins.map(o => [o, Math.hypot(centre(o).x - x, centre(o).y - y)]).sort((a, b) => a[1] - b[1])[0][0];
        const got = tapAt(x, y);
        if (got === null) { n--; continue; }
        if (got === label(best)) ok++; else (row.rate ??= []).push(`${dx},${dy}→${got}`);
      }
      row.ok[d + 'px'] = ok + '/' + n;
    }
    out.push(row);
  }
  groups.forEach(g => g.removeEventListener('click', stop, true));
  window.removeEventListener('click', sinkMap);
  HTMLElement.prototype.click = realClick;
  return out;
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
        # Défi du jour : mêmes commandes pour tous ce jour-là, donc scène comparable avant / après.
        await pg.evaluate("document.getElementById('daily-mode')?.click()"); await pg.wait_for_timeout(500)
        await click("#full-action"); await pg.wait_for_timeout(1500)
        if await pg.is_visible("#orders-close"): await click("#orders-close")
        await pg.wait_for_timeout(3000)
        kind = "touch" if mob else "mouse"
        async def probe(title, shot):
            close = await pg.evaluate("document.querySelector('.map-stage').dataset.close")
            print(f"{title} (vue rapprochée={close}) :")
            for row in await pg.evaluate(PROBE, kind): print("  ", row)
            await pg.screenshot(path=S(shot), type="jpeg", quality=72)
        await probe("avant le choix du client", "1-choix")
        # Toucher réel à 6 px hors du bord d'une épingle client visible.
        box = await pg.evaluate("""()=>{const m=document.querySelector('.map-content').getBoundingClientRect();
          const e=[...document.querySelectorAll('#map-pins .map-pin:not(:disabled)')].find(e=>{const r=e.getBoundingClientRect();return getComputedStyle(e).visibility!=='hidden'&&r.x>m.x+40&&r.right<m.right-40&&r.y>m.y+70&&r.bottom<m.bottom-70});
          if(!e)return null;const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,slot:e.dataset.slot,w:r.width}}""")
        if box:
            x, y = box["x"] + box["w"] / 2 + 6, box["y"]
            if mob: await pg.touchscreen.tap(x, y)
            else: await pg.mouse.click(x, y)
            await pg.wait_for_timeout(900)
            sel = await pg.evaluate("s=>document.querySelector(`#map-pins [data-slot=\"${s}\"]`)?.classList.contains('selected')", box["slot"])
            print(f"toucher réel à {round(box['w']/2+6)} px du centre du client {box['slot']} : sélectionné={sel}")
            await pg.screenshot(path=S("2-toucher-reel"), type="jpeg", quality=72)
        else:
            print("aucune épingle client bien visible pour le toucher réel")
        if not await pg.evaluate("!!document.querySelector('#map-pins .map-pin.selected')"):
            if not await pg.is_visible("#orders-drawer .order-row:not([disabled])"): await click("#orders-toggle"); await pg.wait_for_timeout(500)
            await click("#orders-drawer .order-row:not([disabled])")
        await pg.wait_for_timeout(2500)
        await probe("client choisi, restaurant à toucher", "3-retrait")
        while await pg.is_enabled("#map-zoom-in"):
            await click("#map-zoom-in"); await pg.wait_for_timeout(900)
        await pg.wait_for_timeout(1500)
        await probe("zoom maximal", "4-rue")
        print("erreurs:", errs)
        await b.close()

asyncio.run(main())
