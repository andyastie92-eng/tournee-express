# Économie de batterie : images WebGL réellement dessinées à l'arrêt (vue rue, entre deux trajets)
# et pendant un trajet, taille du canevas 3D, pour chaque réglage graphique.
# Usage : python3 batterie.py NOM LARGEUR HAUTEUR MOBILE(0/1) [réglages séparés par des virgules]
import asyncio,sys,json
from playwright.async_api import async_playwright
tag=sys.argv[1]; W,H=int(sys.argv[2]),int(sys.argv[3]); mob=sys.argv[4]=="1"
QUALITIES=(sys.argv[5] if len(sys.argv)>5 else "auto,fluid,battery").split(",")
INIT="""
(()=>{const P=WebGLRenderingContext.prototype,o=P.drawArrays;window.__gl={frames:0,calls:0,t:[]};
P.drawArrays=function(...a){__gl.calls++;return o.apply(this,a)};
const loop=t=>{if(__gl.calls){__gl.frames++;__gl.t.push(t)}__gl.calls=0;requestAnimationFrame(loop)};requestAnimationFrame(loop);})();
"""
async def sample(pg,ms=4000):
  await pg.evaluate("__gl.frames=0;__gl.t=[]"); await pg.wait_for_timeout(ms)
  return await pg.evaluate("""ms=>{const c=[...document.querySelectorAll('canvas')].find(c=>{try{return c.getContext('webgl')||c.getContext('experimental-webgl')}catch{return false}});
   return {imgParS:+(__gl.frames*1000/ms).toFixed(1),canevas:c?c.width+'×'+c.height:null,pixels:c?c.width*c.height:0}}""",ms)
async def run(b,q):
  ctx=await b.new_context(viewport={"width":W,"height":H},is_mobile=mob,has_touch=mob,locale="fr-FR",timezone_id="Europe/Paris")
  await ctx.add_init_script(INIT+f"try{{localStorage.setItem('tournee-express-quality','{q}')}}catch{{}}")
  pg=await ctx.new_page(); errs=[]
  pg.on("pageerror",lambda e:errs.append(str(e))); pg.on("console",lambda m: errs.append(m.text) if m.type=="error" and "fonts.googleapis" not in m.text else None)
  click=pg.tap if mob else pg.click
  await pg.goto("http://127.0.0.1:4173/"); await pg.wait_for_timeout(5000)
  if await pg.is_visible("#driver-guide-exit"): await click("#driver-guide-exit"); await pg.wait_for_timeout(500)
  r={"reglage":q,"choix":await pg.evaluate("document.getElementById('graphics-quality').value")}
  r["accueil"]=await sample(pg)
  await click("#full-action"); await pg.wait_for_timeout(1500)
  await click("#orders-drawer .order-row:not([disabled])"); await pg.wait_for_timeout(900)
  await click("#map-pickup"); await pg.wait_for_timeout(800)
  r["trajet"]=await sample(pg)
  await pg.screenshot(path=f"{OUT}/{tag}-{q}-trajet.jpg",type="jpeg",quality=70)
  r["erreurs"]=errs
  await ctx.close(); return r
OUT=sys.argv[6] if len(sys.argv)>6 else "/tmp"
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--use-gl=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
    for q in QUALITIES: print(tag,json.dumps(await run(b,q),ensure_ascii=False))
    await b.close()
asyncio.run(main())
