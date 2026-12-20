import asyncio,sys,json
from playwright.async_api import async_playwright
views=json.loads(sys.argv[1]); tag=sys.argv[2]
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--use-gl=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
    for v in ['old','new']:
      pg=await (await b.new_context(viewport={"width":1280,"height":720})).new_page(); errs=[]
      pg.on("pageerror",lambda e:errs.append(str(e))); pg.on("console",lambda m: errs.append(m.text) if m.type=="error" else None)
      await pg.goto(f"http://127.0.0.1:4180/v.html?v={v}"); await pg.wait_for_function("window.ready",timeout=60000)
      for i,vw in enumerate(views):
        await pg.evaluate(f"shot({','.join(map(str,vw))})"); await pg.wait_for_timeout(300)
        await pg.screenshot(path=f"/home/claude/work/cmp/{tag}-{v}-{i}.jpg",type="jpeg",quality=80)
      if errs: print(v,errs[:3])
      await pg.close()
    await b.close()
asyncio.run(main())
