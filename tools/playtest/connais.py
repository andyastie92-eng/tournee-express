# Guide raccourci et écran de chargement : « Je connais déjà : jouer » (ordinateur et toucher), puis animation selon la réduction des mouvements.
import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--use-gl=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
    for name,W,H,mob in [("pc",1280,800,False),("tel",390,760,True)]:
      ctx=await b.new_context(viewport={"width":W,"height":H},is_mobile=mob,has_touch=mob,locale="fr-FR",timezone_id="Europe/Paris")
      pg=await ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
      await pg.goto("http://127.0.0.1:4173/"); await pg.wait_for_timeout(4500)
      box=await pg.locator("#driver-guide-known").bounding_box()
      print(name,"bouton",{k:round(v) for k,v in box.items()})
      await (pg.tap if mob else pg.click)("#driver-guide-known"); await pg.wait_for_timeout(2500)
      st=await pg.evaluate("""()=>({dialog:document.getElementById('driver-guide-dialog').open,timer:document.getElementById('timer').textContent,
        save:JSON.parse(localStorage.getItem('tournee-express-v1')||'{}'),drawer:!document.getElementById('orders-drawer').hidden})""")
      sv=st.pop('save'); st['guideDismissed']=sv.get('guideDismissed'); st['driverGuideCompleted']=sv.get('driverGuideCompleted')
      print(name,"après Je connais déjà",st)
      await pg.screenshot(path=f"/home/claude/work/shots/apres-{name}-connais.png")
      await pg.wait_for_timeout(2000); print(name,"chrono +2 s",await pg.text_content("#timer"))
      # Rechargement : le guide ne revient pas tout seul.
      await pg.reload(); await pg.wait_for_timeout(4000)
      print(name,"guide rouvert après rechargement:",await pg.evaluate("document.getElementById('driver-guide-dialog').open"),"erreurs:",errs)
      await ctx.close()
    # Réduction des mouvements : système puis réglage du jeu
    for label,opts,init in [("systeme",{"reduced_motion":"reduce"},None),("reglage",{},"localStorage.setItem('tournee-express-motion','reduced')"),("normal",{},None)]:
      ctx=await b.new_context(viewport={"width":390,"height":760},**opts); pg=await ctx.new_page()
      if init: await ctx.add_init_script(init)
      async def slow(route):
        await asyncio.sleep(3); await route.continue_()
      await pg.route(lambda u:"game.mjs" in u,slow)
      await pg.goto("http://127.0.0.1:4173/",wait_until="commit"); await pg.wait_for_timeout(1000)
      r=await pg.evaluate("""()=>{const c=document.querySelector('.loading-car');return {anim:getComputedStyle(c).animationName,x:Math.round(c.getBoundingClientRect().x),cls:document.body.className,
        anims:document.getAnimations().length}}""")
      print("mouvements",label,r)
      await ctx.close()
    await b.close()
asyncio.run(main())
