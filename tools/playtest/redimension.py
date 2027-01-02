# Redimensionnement des canevas : chaque écriture de width/height sur un canevas de la page
# (canevas, contexte, ancienne et nouvelle valeur, durée de l'écriture), pendant la fermeture du guide
# puis « Jouer », et plus longues tâches de ces deux moments.
# Usage : python3 redimension.py NOM LARGEUR HAUTEUR MOBILE(0/1) [ESSAIS]
#   Seules les écritures sur des canevas présents dans la page (id connu) sont listées.
import asyncio, sys, json, statistics
from playwright.async_api import async_playwright
tag = sys.argv[1]; W, H = int(sys.argv[2]), int(sys.argv[3]); mob = sys.argv[4] == "1"
runs = int(sys.argv[5]) if len(sys.argv) > 5 else 3
INIT = """
(()=>{window.__sets=[];window.__long=[];
const P=HTMLCanvasElement.prototype;
for(const k of ['width','height']){const d=Object.getOwnPropertyDescriptor(P,k);
 Object.defineProperty(P,k,{configurable:true,get:d.get,set(v){const old=d.get.call(this),t=performance.now();d.set.call(this,v);
  const dt=performance.now()-t;if(this.id)__sets.push([Math.round(t),this.id,k,old,Math.round(v),+dt.toFixed(1)]);}});}
try{new PerformanceObserver(l=>{for(const e of l.getEntries())__long.push([Math.round(e.startTime),Math.round(e.duration)])}).observe({type:'longtask',buffered:true})}catch{}
})();"""

async def one(b, i):
  ctx = await b.new_context(viewport={"width": W, "height": H}, is_mobile=mob, has_touch=mob, locale="fr-FR", timezone_id="Europe/Paris")
  await ctx.add_init_script(INIT)
  pg = await ctx.new_page(); errs = []
  pg.on("pageerror", lambda e: errs.append(str(e)))
  pg.on("console", lambda m: errs.append(m.text) if m.type == "error" and "fonts.g" not in m.text else None)
  click = pg.tap if mob else pg.click
  await pg.goto("http://127.0.0.1:4173/?perf=1")
  await pg.wait_for_timeout(5000)
  g = await pg.evaluate("__sets.length=0,Math.round(performance.now())")
  if await pg.is_visible("#driver-guide-exit"): await click("#driver-guide-exit")
  await pg.wait_for_timeout(2500)
  m = await pg.evaluate("Math.round(performance.now())")
  await click("#full-action"); await pg.wait_for_timeout(4000)
  r = await pg.evaluate("({sets:__sets,long:__long})")
  await pg.screenshot(path=f"/tmp/{tag}-{i}.jpg", type="jpeg", quality=70)
  await ctx.close()
  guide = [d for s, d in r["long"] if g < s + d <= m]; play = [d for s, d in r["long"] if s + d > m]
  return r["sets"], guide, play, errs, g, m

async def main():
  async with async_playwright() as p:
    b = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
    G, J, S = [], [], []
    for i in range(runs):
      sets, guide, play, errs, g, m = await one(b, i)
      same = [s for s in sets if s[3] == s[4]]
      cost = sum(s[5] for s in sets)
      print(f"essai {i+1}: {len(sets)} écritures (dont {len(same)} sans changement), {cost:.0f} ms en tout ; tâches longues guide {guide} | « Jouer » {play} | erreurs {errs[:3]}")
      for s in sets: print("   ", "guide" if s[0] < m else "jouer", s[1:])
      G.append(max(guide, default=0)); J.append(max(play, default=0)); S.append(cost)
    print(f"{tag} : écritures médiane {statistics.median(S):.0f} ms, plus longue tâche guide médiane {statistics.median(G):.0f} ms, « Jouer » médiane {statistics.median(J):.0f} ms")
    await b.close()
asyncio.run(main())
