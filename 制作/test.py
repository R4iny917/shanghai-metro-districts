from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
dest=Path('../上海轨交地图.html').resolve()
dest.write_text(Path('page.html').read_text().replace('__RENDERER__',Path('renderer.js').read_text()).replace('__JS__',Path('app.js').read_text()).replace('__DATA__',Path('atlas.json').read_text()),encoding='utf8')
pw=sync_playwright().start()
browser=pw.chromium.launch(channel="msedge",headless=True)
p=browser.new_page(viewport=dict(width=1440,height=900),reduced_motion='reduce')
errors=[]
p.on('pageerror',lambda e:(print(e,e.stack[:350]),errors.append(e)))
p.goto(dest.as_uri())
def ready():
 p.wait_for_function("picture && !processing && !waiting && !frame && Math.abs(Z-picture.camera[4])<0.001",timeout=6000)
ready()
def snap(n,js=''):
 if js:p.evaluate(js)
 ready();p.wait_for_timeout(150);p.screenshot(path=n+'.png')
if __name__=='__main__':
 snap('main')
 if 'more' in sys.argv:
  snap('center',"go('',-1,'center')")
  snap('city',"go('',-1,'city')")
  snap('line',"go('l',2)")
  snap('min',"go('d',7)")
  snap('stop',"go('s',S.findIndex(s=>s.n==='人民广场'))")
  p.set_viewport_size(dict(width=390,height=844))
  snap('mobile',"go('',-1,'network')")
 print(p.evaluate('[W,H,Z,labels.length,markers.length]'))
 browser.close()
