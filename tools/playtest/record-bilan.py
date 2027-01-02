import asyncio,sys
from playwright.async_api import async_playwright
mob=sys.argv[1]=="1"
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--use-gl=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
    vp={"width":390,"height":760} if mob else {"width":1280,"height":800}
    ctx=await b.new_context(viewport=vp,is_mobile=mob,has_touch=mob,locale="fr-FR",timezone_id="Europe/Paris")
    pg=await ctx.new_page(); errs=[]
    pg.on("pageerror",lambda e:errs.append(str(e)))
    c=pg.tap if mob else pg.click
    async def skip():
      # « Continuer » peut disparaître entre la vérification et le clic (course du script, pas du jeu).
      try: await c("#counter-skip", timeout=2000)
      except Exception: pass
    await pg.goto("http://127.0.0.1:4173/"); await pg.wait_for_timeout(5000)
    if await pg.is_visible("#driver-guide-exit"): await c("#driver-guide-exit")
    # Inject a modest local record, then reload
    await pg.evaluate("""()=>{const k='tournee-express-v1';const s=JSON.parse(localStorage.getItem(k)||'{}');s.best={...(s.best||{}),free:200,daily:{}};localStorage.setItem(k,JSON.stringify(s));localStorage.setItem(k+'-backup',JSON.stringify(s));}""")
    await pg.reload(); await pg.wait_for_timeout(5000)
    if await pg.is_visible("#driver-guide-exit"): await c("#driver-guide-exit")
    print("record affiché:",await pg.text_content("#best"))
    await c("#full-action"); await pg.wait_for_timeout(1500)
    shot=0
    for n in range(4):
      if not await pg.is_visible("#orders-drawer .order-row:not([disabled])"):
        if await pg.is_visible("#map-next"): await c("#map-next"); await pg.wait_for_timeout(600)
      if not await pg.is_visible("#orders-drawer .order-row:not([disabled])"): break
      await c("#orders-drawer .order-row:not([disabled])"); await pg.wait_for_timeout(700)
      if await pg.is_visible("#counter-skip"): await skip()
      await c("#map-pickup")
      for _ in range(40):
        await pg.wait_for_timeout(250)
        if await pg.is_visible("#counter-skip"): await skip()
        if await pg.is_visible("#record-banner") and not shot:
          shot=1; await pg.screenshot(path=f"/home/claude/work/cmp/record-{int(mob)}.jpg",type="jpeg",quality=75)
        if await pg.is_visible("#map-next"): break
      print("livraison",n+1,"score:",await pg.text_content("#score"),"bannière:",await pg.is_visible("#record-banner"))
    await pg.wait_for_selector("#result-dialog[open]",timeout=120000)
    await pg.wait_for_timeout(1500)
    print("temps forts:",await pg.evaluate("()=>document.getElementById('result-highlights').hidden?'caché':document.getElementById('result-highlight-list').innerText"))
    await pg.evaluate("document.getElementById('result-highlights').scrollIntoView({block:'center'})"); await pg.wait_for_timeout(500)
    await pg.screenshot(path=f"/home/claude/work/cmp/bilan-{int(mob)}.jpg",type="jpeg",quality=75)
    print("erreurs:",errs)
    await b.close()
asyncio.run(main())
