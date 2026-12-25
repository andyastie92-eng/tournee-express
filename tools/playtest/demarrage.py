# Mesure du premier lancement : temps jusqu'à la fin du chargement des modules et jusqu'au jeu prêt
# (classe is-loading retirée), avec une latence réseau simulée (Chrome DevTools Protocol).
# Usage : python3 tools/playtest/demarrage.py LATENCE_MS [ESSAIS] [MOBILE(0/1)] [URL]
# Prérequis : npm run dev. Le serveur d'aperçu parle HTTP/1.1 (6 connexions) : en production
# (HTTP/2) le gain du préchargement est en général plus grand. Valeurs indicatives.
import asyncio,sys,statistics
from playwright.async_api import async_playwright
LAT=float(sys.argv[1]) if len(sys.argv)>1 else 150
N=int(sys.argv[2]) if len(sys.argv)>2 else 5
MOB=len(sys.argv)>3 and sys.argv[3]=="1"
URL=sys.argv[4] if len(sys.argv)>4 else "http://127.0.0.1:4173/"
INIT="""(()=>{const o=new MutationObserver(()=>{const b=document.body;if(b&&!b.classList.contains('is-loading')&&!window.__pret){window.__pret=performance.now();o.disconnect();}});
o.observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['class']});})();"""
async def essai(b):
  ctx=await b.new_context(viewport={"width":390,"height":760} if MOB else {"width":1280,"height":800},is_mobile=MOB,has_touch=MOB,locale="fr-FR",timezone_id="Europe/Paris")
  pg=await ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
  cdp=await ctx.new_cdp_session(pg)
  await cdp.send("Network.enable")
  await cdp.send("Network.emulateNetworkConditions",{"offline":False,"latency":LAT,"downloadThroughput":9_000_000/8,"uploadThroughput":1_500_000/8})
  await pg.add_init_script(INIT)
  # Polices Google : hors d'atteinte depuis l'environnement de test, coupées pour des mesures stables.
  await pg.route("**/fonts.g*/**",lambda r:r.abort())
  await pg.goto(URL); await pg.wait_for_function("window.__pret",timeout=60000)
  r=await pg.evaluate("""()=>{const m=performance.getEntriesByType('resource').filter(e=>/\\.mjs/.test(e.name));
   const n=performance.getEntriesByType('navigation')[0];
   return {html:n.responseEnd,modules:Math.max(...m.map(e=>e.responseEnd)),nb:m.length,pret:window.__pret,
   precharges:document.querySelectorAll('link[rel=modulepreload]').length}}""")
  r["erreurs"]=errs; await ctx.close(); return r
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--ignore-certificate-errors","--use-gl=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
    res=[await essai(b) for _ in range(N)]
    await b.close()
  for r in res: print({k:(round(v) if isinstance(v,float) else v) for k,v in r.items()})
  med=lambda k:round(statistics.median(r[k] for r in res))
  print(f"latence {LAT:.0f} ms · médianes : modules chargés {med('modules')} ms, jeu prêt {med('pret')} ms, {res[0]['nb']} modules, {res[0]['precharges']} préchargements")
asyncio.run(main())
