# Captures : écran de chargement (game.mjs retardé) et première étape du guide (premier lancement).
import asyncio,sys
from playwright.async_api import async_playwright
tag=sys.argv[1]
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--use-gl=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
    for name,W,H,mob in [("pc",1280,800,False),("tel",390,760,True)]:
      ctx=await b.new_context(viewport={"width":W,"height":H},is_mobile=mob,has_touch=mob,locale="fr-FR",timezone_id="Europe/Paris")
      pg=await ctx.new_page(); errs=[]
      pg.on("pageerror",lambda e:errs.append(str(e)))
      async def slow(route):
        await asyncio.sleep(4); await route.continue_()
      await pg.route("**/game.mjs*",slow)
      await pg.goto("http://127.0.0.1:4173/",wait_until="commit")
      await pg.wait_for_timeout(1200)
      await pg.screenshot(path=f"/home/claude/work/shots/{tag}-{name}-chargement-a.png")
      await pg.wait_for_timeout(600)
      await pg.screenshot(path=f"/home/claude/work/shots/{tag}-{name}-chargement-b.png")
      await pg.wait_for_timeout(5000)
      print(name,"guide ouvert:",await pg.is_visible("#driver-guide-dialog"))
      await pg.screenshot(path=f"/home/claude/work/shots/{tag}-{name}-guide.png")
      print(name,"erreurs:",errs)
      await ctx.close()
    await b.close()
asyncio.run(main())
