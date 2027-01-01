# Ouverture de la ville 3D : temps de chaque envoi de texture (texImage2D depuis un canevas 2D),
# durée totale de createLiveCity (via la tâche longue qui la contient) et messages « GPU stall ».
# Usage : python3 ouverture-3d.py NOM LARGEUR HAUTEUR MOBILE(0/1) [ESSAIS] [wrf]   (capture dans /tmp/NOM.jpg)
#   ATTENTE=ms (variable d'environnement, 5000 par défaut) : temps passé à l'accueil avant « Jouer » (0 = tout de suite).
#   La ligne « accueil » liste les tâches longues avant le toucher (préparation de la ville pendant l'accueil).
#   wrf : force { willReadFrequently: true } sur tous les canevas 2D créés (essai A/B sans changer le jeu).
import asyncio, sys, json, statistics, os
from playwright.async_api import async_playwright
tag = sys.argv[1]; W, H = int(sys.argv[2]), int(sys.argv[3]); mob = sys.argv[4] == "1"
runs = int(sys.argv[5]) if len(sys.argv) > 5 else 3
wait = int(os.environ.get('ATTENTE', '5000'))
wrf = len(sys.argv) > 6 and sys.argv[6] == "wrf"
INIT = """
(()=>{window.__tex=[];window.__long=[];
const P=WebGLRenderingContext.prototype,t=P.texImage2D;
P.texImage2D=function(...a){const s=a[a.length-1],c=performance.now();const r=t.apply(this,a);
 if(s&&s.width>1)__tex.push([s.width+'x'+s.height,+(performance.now()-c).toFixed(1)]);return r};
try{new PerformanceObserver(l=>{for(const e of l.getEntries())__long.push([Math.round(e.startTime),Math.round(e.duration)])}).observe({type:'longtask',buffered:true})}catch{}
""" + ("""const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,o){
 if(k==='2d')o=Object.assign({willReadFrequently:true},o||{});return g.call(this,k,o)};""" if wrf else "") + "})();"

async def one(b):
  ctx = await b.new_context(viewport={"width": W, "height": H}, is_mobile=mob, has_touch=mob, locale="fr-FR", timezone_id="Europe/Paris")
  await ctx.add_init_script(INIT)
  pg = await ctx.new_page(); errs = []; stalls = []
  pg.on("pageerror", lambda e: errs.append(str(e)))
  def con(m):
    if "stall" in m.text.lower() or "readpixels" in m.text.lower(): stalls.append(m.text[:90])
    elif m.type == "error" and "fonts.g" not in m.text: errs.append(m.text)
  pg.on("console", con)
  click = pg.tap if mob else pg.click
  await pg.goto("http://127.0.0.1:4173/?perf=1")
  if wait: await pg.wait_for_timeout(wait)
  else: await pg.wait_for_selector("body:not(.is-loading)")
  await pg.evaluate("__guide=performance.now()")
  if await pg.is_visible("#driver-guide-exit"): await click("#driver-guide-exit"); await pg.wait_for_timeout(1500 if wait else 0)
  await pg.evaluate("__mark=performance.now()")
  await click("#full-action"); await pg.wait_for_timeout(4000)
  r = await pg.evaluate("({tex:__tex,long:__long,mark:Math.round(__mark),guide:Math.round(__guide),renderer:document.querySelector('[data-renderer]')?.dataset.renderer})")
  await pg.screenshot(path=f"/tmp/{tag}.jpg", type="jpeg", quality=70)
  await ctx.close()
  return r, stalls, errs

async def main():
  async with async_playwright() as p:
    b = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
    totals, longest, guides = [], [], []
    for i in range(runs):
      r, stalls, errs = await one(b)
      tex = sum(x[1] for x in r["tex"]); totals.append(tex)
      after = [d for s, d in r["long"] if s + d > r["mark"]]; before = [d for s, d in r["long"] if s + d <= r["guide"] and s > 0]
      guide = [d for s, d in r["long"] if r["guide"] < s + d <= r["mark"]]
      lg = max(after, default=0); longest.append(lg); guides.append(max(guide, default=0))
      print(f"  accueil : tâches longues {before} | fermer le guide : {guide}")
      print(f"essai {i+1}: textures {json.dumps(r['tex'])} total {tex:.0f} ms | plus longue tâche après « Jouer » {lg} ms | stalls {len(stalls)} | erreurs {errs[:3]}")
    print(f"{tag} {'willReadFrequently' if wrf else 'normal'} : envois médiane {statistics.median(totals):.0f} ms, plus longue tâche après « Jouer » médiane {statistics.median(longest):.0f} ms, après « Je connais déjà » médiane {statistics.median(guides):.0f} ms")
    await b.close()
asyncio.run(main())
