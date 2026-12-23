# Mesure du chargement des polices au premier lancement (cache vide, latence simulée).
# Usage : node tools/playtest/faux-polices.mjs 150 POLICE.woff2 &   puis
#         python3 tools/playtest/polices.py LATENCE_MS [ESSAIS] [MOBILE(0/1)] [URL]
# Les requêtes vers fonts.googleapis.com et fonts.gstatic.com sont envoyées au faux serveur local
# (ouverture de connexion = 2 × latence, chaque requête = 1 × latence). Prérequis : npm run dev.
# Mesures : premier affichage (FCP), feuille des polices reçue, polices prêtes (dernier « loadingdone »,
# Chrome ne liste pas dans Resource Timing les polices appelées par une feuille d'une autre origine), jeu prêt.
import asyncio,sys,statistics
from playwright.async_api import async_playwright
LAT=float(sys.argv[1]) if len(sys.argv)>1 else 150
N=int(sys.argv[2]) if len(sys.argv)>2 else 5
MOB=len(sys.argv)>3 and sys.argv[3]=="1"
URL=sys.argv[4] if len(sys.argv)>4 else "http://127.0.0.1:4173/"
INIT="""(()=>{performance.setResourceTimingBufferSize(2000);const o=new MutationObserver(()=>{const b=document.body;if(b&&!b.classList.contains('is-loading')&&!window.__pret){window.__pret=performance.now();o.disconnect();}});
o.observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['class']});
document.fonts.addEventListener('loadingdone',()=>{window.__polices=performance.now();});})();"""
async def essai(b):
  ctx=await b.new_context(viewport={"width":390,"height":760} if MOB else {"width":1280,"height":800},is_mobile=MOB,has_touch=MOB,locale="fr-FR",timezone_id="Europe/Paris")
  pg=await ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
  cdp=await ctx.new_cdp_session(pg)
  await cdp.send("Network.enable")
  await cdp.send("Network.emulateNetworkConditions",{"offline":False,"latency":LAT,"downloadThroughput":9_000_000/8,"uploadThroughput":1_500_000/8})
  await pg.add_init_script(INIT)
  await pg.goto(URL); await pg.wait_for_function("window.__pret",timeout=60000)
  await pg.wait_for_timeout(2500)
  r=await pg.evaluate("""()=>{const res=performance.getEntriesByType('resource');
   const fin=re=>Math.max(0,...res.filter(e=>re.test(e.name)).map(e=>e.responseEnd));
   const fcp=performance.getEntriesByName('first-contentful-paint')[0];
   return {fcp:fcp?fcp.startTime:0,feuille:fin(/fonts\\.googleapis/),polices:window.__polices||0,pret:window.__pret,
   chargees:[...document.fonts].filter(f=>f.status==='loaded').length}}""")
  r["erreurs"]=errs; await ctx.close(); return r
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--ignore-certificate-errors","--no-proxy-server",
      "--host-resolver-rules=MAP fonts.googleapis.com:443 127.0.0.1:8443, MAP fonts.gstatic.com:443 127.0.0.1:8443",
      "--use-gl=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
    res=[await essai(b) for _ in range(N)]
    await b.close()
  for r in res: print({k:(round(v) if isinstance(v,float) else v) for k,v in r.items()})
  med=lambda k:round(statistics.median(r[k] for r in res))
  print(f"latence {LAT:.0f} ms · médianes : premier affichage {med('fcp')} ms, feuille des polices {med('feuille')} ms, polices prêtes {med('polices')} ms, jeu prêt {med('pret')} ms")
asyncio.run(main())
