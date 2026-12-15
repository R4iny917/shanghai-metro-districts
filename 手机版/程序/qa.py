from pathlib import Path
from playwright.sync_api import sync_playwright
import sys
root=Path(__file__).resolve().parent
url=(root/'网页'/'index.html').as_uri()
if len(sys.argv)>1:url=sys.argv[1]
pw=sync_playwright().start()
b=pw.chromium.launch(channel='msedge',headless=True)
def phone(w=393,h=852,d=1):
 p=b.new_page(viewport={'width':w,'height':h},device_scale_factor=d,is_mobile=True,has_touch=True,locale='zh-CN')
 p.on('pageerror',lambda exc:print('ERROR',exc,exc.stack[:350]))
 p.on('console',lambda m:print(m.type,m.text[:220]) if m.type in ('error','warning') else None)
 p.goto(url)
 for i in range(100):
  if p.evaluate('typeof picture!=="undefined" && !!picture && !processing'):break
  p.wait_for_timeout(50)
 assert p.evaluate('!!picture')
 return p
def snap(p,n):
 p.wait_for_timeout(420);p.screenshot(path=n+'.png')
if __name__=='__main__':
 p=phone()
 print(p.evaluate('[W,H,Z,!!painter,markers.length,labels.length,homeHeight]'))
 snap(p,'home')
 p.locator('[data-page=lines]').tap();snap(p,'lines')
 p.locator('[data-go="l:2"]').tap();snap(p,'two')
 p.locator('#more').tap();snap(p,'twoMore')
 p.locator('#search').tap();p.locator('#q').fill('人民广场');p.keyboard.press('Enter');snap(p,'people')
 p.locator('#save').tap();snap(p,'star')
 p.locator('[data-view=city]').tap();snap(p,'city')
 b.close()
