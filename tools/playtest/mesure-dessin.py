# Mesure des appels de dessin WebGL, des triangles et du compteur d’images pendant un trajet.
# Usage : python3 mesure-dessin.py NOM LARGEUR HAUTEUR MOBILE(0/1) "" "?perf=1"
import asyncio,sys,json
from playwright.async_api import async_playwright
tag=sys.argv[1]; W,H=int(sys.argv[2]),int(sys.argv[3]); mob=sys.argv[4]=="1"
INIT="""
(()=>{const P=WebGLRenderingContext.prototype,o=P.drawArrays,v=P.vertexAttribPointer;
window.__gl={calls:0,verts:0,attr:0,frames:[],clears:0,raf:0};const cl=P.clear;P.clear=function(m){__gl.clears++;return cl.call(this,m)};
P.drawArrays=function(m,f,c){__gl.calls++;__gl.verts+=c;return o.call(this,m,f,c)};
P.vertexAttribPointer=function(...a){__gl.attr++;return v.apply(this,a)};
const loop=t=>{__gl.raf++;if(__gl.calls)__gl.frames.push([__gl.calls,__gl.verts,__gl.attr,t]);__gl.calls=__gl.verts=__gl.attr=0;requestAnimationFrame(loop)};requestAnimationFrame(loop);})();
"""
async def sample(pg,label,ms=3000):
  await pg.evaluate("__gl.frames=[];__gl.clears=0;__gl.raf=0"); await pg.wait_for_timeout(ms)
  r=await pg.evaluate("""()=>{const f=__gl.frames;if(!f.length)return null;const avg=i=>Math.round(f.reduce((s,x)=>s+x[i],0)/f.length);
   const iv=f.slice(1).map((x,i)=>x[3]-f[i][3]).sort((a,b)=>a-b);
   return {frames:f.length,draws:avg(0),drawsMax:Math.max(...f.map(x=>x[0])),verts:avg(1),attribs:avg(2),medInterval:Math.round(iv[iv.length>>1]||0),
   zoom:document.getElementById('map-zoom-out').disabled,renderer:document.querySelector('[data-renderer]')?.dataset.renderer,perf:document.getElementById('performance-summary').textContent,
   clears:__gl.clears,raf:__gl.raf,hud:document.getElementById('perf-hud')?.innerText||null}}""")
  print(label,json.dumps(r,ensure_ascii=False))
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--use-gl=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
    ctx=await b.new_context(viewport={"width":W,"height":H},is_mobile=mob,has_touch=mob,locale="fr-FR",timezone_id="Europe/Paris")
    await ctx.add_init_script(INIT+(sys.argv[5] if len(sys.argv)>5 else ""))
    pg=await ctx.new_page(); errs=[]
    pg.on("pageerror",lambda e:errs.append(str(e))); pg.on("console",lambda m: errs.append(m.text) if m.type=="error" else None)
    click=pg.tap if mob else pg.click
    await pg.goto("http://127.0.0.1:4173/"+(sys.argv[6] if len(sys.argv)>6 else "")); await pg.wait_for_timeout(5000)
    if await pg.is_visible("#driver-guide-exit"): await click("#driver-guide-exit"); await pg.wait_for_timeout(500)
    await click("#full-action"); await pg.wait_for_timeout(1500)
    await click("#orders-drawer .order-row:not([disabled])"); await pg.wait_for_timeout(900)
    await click("#map-pickup"); await pg.wait_for_timeout(800)
    await sample(pg,"trajet-zoom-defaut")
    await pg.screenshot(path=f"/tmp/{tag}-rue.jpg",type="jpeg",quality=70)
    for _ in range(4):
      if await pg.is_enabled("#map-zoom-out"): await click("#map-zoom-out"); await pg.wait_for_timeout(250)
    await pg.wait_for_timeout(800)
    await sample(pg,"trajet-vue-large")
    await pg.screenshot(path=f"/tmp/{tag}-large.jpg",type="jpeg",quality=70)
    for _ in range(6):
      if await pg.is_enabled("#map-zoom-in"): await click("#map-zoom-in"); await pg.wait_for_timeout(250)
    await pg.wait_for_timeout(800)
    await sample(pg,"trajet-zoom-max")
    await pg.screenshot(path=f"/tmp/{tag}-proche.jpg",type="jpeg",quality=70)
    print("erreurs:",errs[:5])
    await b.close()
asyncio.run(main())
