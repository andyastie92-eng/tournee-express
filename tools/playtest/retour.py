# Visite suivante : premier lancement à cache vide, puis réouverture de la page dans le même navigateur.
# Mesure les octets reçus, le nombre de réponses 304 et le temps jusqu'au jeu prêt (classe is-loading retirée),
# avec une latence réseau simulée (Chrome DevTools Protocol).
# Usage : python3 tools/playtest/retour.py LATENCE_MS [ESSAIS] [MOBILE(0/1)] [URL]
# Prérequis : npm run dev. Valeurs indicatives (serveur d'aperçu HTTP/1.1, polices Google coupées).
# Les polices sont coupées par le résolveur de noms et non par page.route : intercepter les requêtes
# désactive le cache HTTP de Playwright, ce qui fausserait la mesure.
import asyncio,sys,statistics
from playwright.async_api import async_playwright
LAT=float(sys.argv[1]) if len(sys.argv)>1 else 150
N=int(sys.argv[2]) if len(sys.argv)>2 else 5
MOB=len(sys.argv)>3 and sys.argv[3]=="1"
URL=sys.argv[4] if len(sys.argv)>4 else "http://127.0.0.1:4173/"
INIT="""(()=>{const o=new MutationObserver(()=>{const b=document.body;if(b&&!b.classList.contains('is-loading')&&!window.__pret){window.__pret=performance.now();o.disconnect();}});
o.observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['class']});})();"""
async def visite(pg,cdp,stats):
  stats.update(octets=0,r304=0,r200=0,rerr=0)
  await pg.goto(URL); await pg.wait_for_function("window.__pret",timeout=60000)
  await pg.wait_for_timeout(800)
  return {"pret":await pg.evaluate("window.__pret"),**stats}
async def essai(b):
  ctx=await b.new_context(viewport={"width":390,"height":760} if MOB else {"width":1280,"height":800},is_mobile=MOB,has_touch=MOB,locale="fr-FR",timezone_id="Europe/Paris")
  pg=await ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
  cdp=await ctx.new_cdp_session(pg); stats={}
  def recu(e): stats["octets"]+=e.get("encodedDataLength",0)
  def rep(e):
    s=e["response"]["status"]; k="r304" if s==304 else "r200" if s==200 else "rerr"; stats[k]+=1
  cdp.on("Network.loadingFinished",recu); cdp.on("Network.responseReceived",rep)
  await cdp.send("Network.enable")
  await cdp.send("Network.emulateNetworkConditions",{"offline":False,"latency":LAT,"downloadThroughput":9_000_000/8,"uploadThroughput":1_500_000/8})
  await pg.add_init_script(INIT)
  premiere=await visite(pg,cdp,stats)
  suivante=await visite(pg,cdp,stats)
  await ctx.close(); return premiere,suivante,errs
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--host-resolver-rules=MAP fonts.googleapis.com ~NOTFOUND, MAP fonts.gstatic.com ~NOTFOUND","--use-gl=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
    res=[await essai(b) for _ in range(N)]
    await b.close()
  for a,s,e in res: print("1re",{k:round(v) for k,v in a.items()},"· suivante",{k:round(v) for k,v in s.items()},"erreurs",len(e))
  med=lambda i,k:round(statistics.median(r[i][k] for r in res))
  print(f"latence {LAT:.0f} ms · 1re visite : {med(0,'octets')//1024} Ko, prêt {med(0,'pret')} ms · visite suivante : {med(1,'octets')//1024} Ko, {med(1,'r304')} réponses 304, prêt {med(1,'pret')} ms")
asyncio.run(main())
