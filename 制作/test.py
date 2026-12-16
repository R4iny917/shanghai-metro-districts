from playwright.sync_api import sync_playwright
from pathlib import Path
import sys, runpy, atexit
dest=runpy.run_path('../手机版/程序/build.py')['build'](desktop=True)
pw=sync_playwright().start()
browser=pw.chromium.launch(channel="msedge",headless=True)
atexit.register(pw.stop)
atexit.register(browser.close)
p=browser.new_page(viewport=dict(width=1440,height=900),reduced_motion='reduce')
errors=[]
p.on('pageerror',lambda e:(print(e,e.stack[:350]),errors.append(e)))
p.goto(dest.as_uri())
def ready():
 p.wait_for_function("picture && !processing && !waiting && !flight && !glideFrame && !hoverFrame && Math.abs(Z-picture.camera[4])<0.001",timeout=6000)
ready()
def snap(n,js=''):
 if js:p.evaluate(js)
 ready();p.wait_for_timeout(150);p.screenshot(path=n+'.png')
if __name__=='__main__':
 snap('main')
 if 'more' in sys.argv:
  snap('center',"home('center')")
  snap('city',"home('city')")
  snap('line',"select('l',2)")
  snap('min',"select('d',7)")
  snap('stop',"select('s',whichStation('人民广场'))")
  p.set_viewport_size(dict(width=390,height=844))
  snap('mobile',"home('center')")
 print(p.evaluate('[W,H,Z,labels.length,markers.length]'))
 browser.close()
