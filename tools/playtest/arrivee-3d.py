# Arrivée directe en 3D (refonte immersive, 02/01/2027).
# 1er lancement : le guide s'ouvre et la carte reste en plan derrière lui ; « Faire le guide plus tard » → 3D.
# Rechargement (joueur connu) : l'accueil passe seul en 3D dès que la ville est prête ; temps mesuré.
# « Plan » touché avant la fin de la préparation : le jeu ne force pas la 3D.
# Bouton de vrai plein écran : visible, entre et sort du plein écran.
# Usage : python3 arrivee-3d.py NOM LARGEUR HAUTEUR MOBILE(0/1) [DOSSIER]
import asyncio, sys
from playwright.async_api import async_playwright
tag = sys.argv[1]; W, H = int(sys.argv[2]), int(sys.argv[3]); mob = sys.argv[4] == "1"
out = sys.argv[5] if len(sys.argv) > 5 else "/tmp"
VIEW = "document.getElementById('map-stage').dataset.view"
async def main():
  async with async_playwright() as p:
    b = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
    ctx = await b.new_context(viewport={"width": W, "height": H}, is_mobile=mob, has_touch=mob, locale="fr-FR", timezone_id="Europe/Paris")
    pg = await ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.on("console", lambda m: errs.append(m.text) if m.type == "error" and "fonts.g" not in m.text and "ERR_TUNNEL" not in m.text else None)
    click = pg.tap if mob else pg.click
    await pg.goto("http://127.0.0.1:4173/"); await pg.wait_for_timeout(6000)
    guide = await pg.is_visible("#driver-guide-exit")
    print("1er lancement : guide ouvert", guide, "| vue derrière le guide", await pg.evaluate(VIEW))
    if guide: await click("#driver-guide-exit"); await pg.wait_for_timeout(2500)
    print("guide fermé : vue", await pg.evaluate(VIEW))
    await pg.reload(); t0 = await pg.evaluate("performance.now()")
    await pg.wait_for_function(f"{VIEW}==='3d'", timeout=20000)
    ready = await pg.evaluate("performance.now()")
    print(f"rechargement : 3D affichée {ready/1000:.2f} s après le début du chargement | guide ouvert {await pg.is_visible('#driver-guide-exit')}")
    await pg.wait_for_timeout(1500); await pg.screenshot(path=f"{out}/{tag}-arrivee.png")
    fs = await pg.is_visible("#screen-fullscreen"); print("bouton plein écran visible", fs)
    if fs:
      await click("#screen-fullscreen"); await pg.wait_for_timeout(800)
      on = await pg.evaluate("Boolean(document.fullscreenElement)"); pressed = await pg.get_attribute("#screen-fullscreen", "aria-pressed")
      await click("#screen-fullscreen"); await pg.wait_for_timeout(800)
      off = await pg.evaluate("Boolean(document.fullscreenElement)")
      print("plein écran : entrée", on, "aria-pressed", pressed, "| sortie", not off)
    await pg.reload(); await pg.wait_for_selector("body:not(.is-loading)")
    await click("#map-plan"); await pg.wait_for_timeout(9000)
    print("« Plan » choisi avant la 3D : vue", await pg.evaluate(VIEW))
    await click("#full-action"); await pg.wait_for_timeout(3000)
    print("« Jouer » : vue", await pg.evaluate(VIEW), "| tournée", await pg.is_visible("#map-next") or await pg.is_visible("#orders-drawer"))
    print("erreurs:", errs)
    await b.close()
asyncio.run(main())
