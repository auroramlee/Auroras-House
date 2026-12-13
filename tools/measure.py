"""Measure how wide every picture shows at phone, tablet and desktop widths, for tools/images.py's sizes.
Serve public/ locally first (e.g. python3 -m http.server 8766 -d public), then:
  python3 tools/measure.py [http://localhost:8766] [measurements.json]
Needs Playwright with Chrome."""
import asyncio,glob,os,json,sys
BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8766'
OUT = sys.argv[2] if len(sys.argv) > 2 else 'measurements.json'
from playwright.async_api import async_playwright
pages=[os.path.basename(f)[:-5] for f in sorted(glob.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', '*.html'))) if not f.endswith('404.html')]
JS="""() => [...document.querySelectorAll('img')].map((i,n)=>{const r=i.getBoundingClientRect(),cs=getComputedStyle(i);
let w=r.width; const a=i.naturalWidth/i.naturalHeight; if(cs.objectFit=='cover'&&a&&r.height) w=Math.max(w,r.height*a);
// cards in the carousel are scaled/transformed: use offset sizes too
const ow=i.offsetWidth, oh=i.offsetHeight; let w2=ow; if(cs.objectFit=='cover'&&a&&oh) w2=Math.max(ow,oh*a);
return [n,i.getAttribute('src'),Math.round(Math.max(w,w2)),i.closest('.fc-slide')?1:0]})"""
async def main():
    out={}
    async with async_playwright() as p:
        b=await p.chromium.launch(channel='chrome')
        for vw,vh in ((390,844),(700,1000),(900,1100),(1440,900),(1920,1080)):
            ctx=await b.new_context(viewport={'width':vw,'height':vh})
            pg=await ctx.new_page()
            for name in pages:
                await pg.goto(f'{BASE}/{name}'); await pg.wait_for_timeout(2500)
                h=await pg.evaluate('document.body.scrollHeight')
                for y in range(0,h,900): await pg.evaluate(f'scrollTo(0,{y})'); await pg.wait_for_timeout(60)
                await pg.wait_for_timeout(800)
                out.setdefault(name,{})[vw]=await pg.evaluate(JS)
            await ctx.close()
        await b.close()
    json.dump(out,open(OUT,'w'))
asyncio.run(main())
