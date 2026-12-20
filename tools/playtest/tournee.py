import asyncio,sys
from playwright.async_api import async_playwright
name=sys.argv[1]; W,H=int(sys.argv[2]),int(sys.argv[3]); mob=sys.argv[4]=="1"
S=lambda n:f"/home/claude/work/shots/v-{name}-{n}.jpg"
async def state(pg): return await pg.evaluate("""()=>({liv:document.getElementById('delivered').textContent.trim(),t:document.getElementById('timer').textContent.trim(),
 next:!document.getElementById('map-next').hidden&&document.getElementById('map-next').textContent,trunk:!document.getElementById('map-trunk').hidden,
 pickup:!document.getElementById('map-pickup').hidden,drawer:!document.getElementById('orders-drawer').hidden,
 pulse:document.getElementById('orders-toggle').classList.contains('has-new'),
 dl:document.getElementById('client-deadline').hidden?null:document.getElementById('client-deadline').innerText,
 foot:Math.round(document.querySelector('.board-footer').getBoundingClientRect().height)})""")
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--use-gl=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
    ctx=await b.new_context(viewport={"width":W,"height":H},is_mobile=mob,has_touch=mob,locale="fr-FR",timezone_id="Europe/Paris")
    pg=await ctx.new_page(); errs=[]
    pg.on("pageerror",lambda e:errs.append(str(e)))
    click=pg.tap if mob else pg.click
    await pg.goto("http://127.0.0.1:4173/"); await pg.wait_for_timeout(5000)
    if await pg.is_visible("#driver-guide-exit"): await click("#driver-guide-exit"); await pg.wait_for_timeout(500)
    print("avant jeu",await state(pg))
    await click("#full-action"); await pg.wait_for_timeout(1500)
    print("début",await state(pg))
    for n in range(2):
      if not await pg.is_visible("#orders-drawer .order-row:not([disabled])"):
        await click("#map-next"); await pg.wait_for_timeout(600); print(" -> bouton Client suivant touché")
      await click("#orders-drawer .order-row:not([disabled])"); await pg.wait_for_timeout(900)
      st=await state(pg); print(f"client {n+1} choisi",st)
      if n==0: await pg.screenshot(path=S("1-retrait"),type="jpeg",quality=70)
      await click("#map-pickup")
      for _ in range(30):
        await pg.wait_for_timeout(500)
        st=await state(pg)
        if st['next'] or st['liv']!=str(n): break
      await pg.wait_for_timeout(1500)
      st=await state(pg); print(f"après livraison {n+1}",st)
      await pg.screenshot(path=S(f"2-apres-{n+1}"),type="jpeg",quality=70)
    # hit areas
    hits=await pg.evaluate("""()=>[...document.querySelectorAll('.restaurant-pin,.map-pin')].filter(e=>e.offsetParent).slice(0,6).map(e=>{const r=e.getBoundingClientRect();const cx=r.x+r.width/2,cy=r.y+r.height/2;
      const ok=[[0,-20],[0,20],[-20,0],[20,0]].filter(([dx,dy])=>{const t=document.elementFromPoint(cx+dx,cy+dy);return t&&(t===e||e.contains(t))}).length;return [e.className.split(' ')[0],Math.round(r.width),ok+'/4']})""")
    print("cibles (points à 20 px du centre qui touchent l'icône):",hits)
    print("erreurs:",errs)
    await b.close()
asyncio.run(main())
