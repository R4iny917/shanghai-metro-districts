import argparse
from pathlib import Path
import sys, zipfile, json
from playwright.sync_api import sync_playwright
src = Path('../../../安卓版/工程').resolve()
sys.path.insert(0,str(src))
from build import offline
version='1.7'
parser=argparse.ArgumentParser()
mode=parser.add_mutually_exclusive_group()
mode.add_argument('--source',action='store_true',help='仅用源码生成的页面测试')
mode.add_argument('--apk',type=Path,help='核对指定安装包的内嵌页面')
mode.add_argument('--web',type=Path,help='用独立网页进行同一套交互检查')
args=parser.parse_args()
data=args.web.read_bytes() if args.web else offline(version)
if not args.web and not args.source:
    apk=args.apk or src.parent/f'上海轨交地图-{version}.apk'
    with zipfile.ZipFile(apk) as archive:
        if archive.read('assets/index.html')!=data:
            raise ValueError(f'APK 中的离线页面与 v{version} 源码不一致')

pw=sync_playwright().start()
b=pw.chromium.launch(channel='msedge',headless=True)
errors=[]
def on_request(route):
 if route.request.url=='https://appassets.androidplatform.net/assets/index.html':
  route.fulfill(body=data,content_type='text/html; charset=utf-8')
 else:
  errors.append(route.request.url)
  route.abort()
def ready(p):
 for _ in range(110):
  if p.evaluate("typeof picture!=='undefined' && !!picture && !processing && !flight && !glideFrame"):return
  p.wait_for_timeout(50)
 raise Exception(errors)

for w,h in [(752,336),(580,296),(640,316),(844,390),(320,568),(360,728),(393,850),(430,918)]:
 p=b.new_page(viewport=dict(width=w,height=h),device_scale_factor=1.5,is_mobile=True,has_touch=True,locale='zh-CN')
 p.on('pageerror',lambda exc:errors.append(exc))
 p.route('**/*',on_request)
 p.goto("https://appassets.androidplatform.net/assets/index.html")
 ready(p)
 p.set_default_timeout(3000)
 def tap(s):
  p.locator(s).first.tap()
  p.wait_for_timeout(250);ready(p)
 def audit():
  return p.evaluate("""()=>[...document.querySelectorAll('button,header,.chips,.row,#body,#results')].filter(b=>b.clientWidth>0&&b.scrollWidth>b.clientWidth+3).map(b=>[b.textContent.slice(0,18),b.clientWidth,b.scrollWidth])""")
 assert p.evaluate('!appBack()')
 assert p.evaluate('A.length===16&&T.length===219&&L.length===21&&S.length===418')
 tap('[data-page=options]'); tap('[data-setting=big]');assert p.evaluate('appBack()&&big'); p.wait_for_timeout(300)
 print(w,h,p.evaluate('[W,H,!!painter,wide(),Z]'),audit(),flush=True)
 p.screenshot(path='qa'+str(w)+'.png')
 tap('#search');p.locator('#q').fill('景洪路');p.keyboard.press('Enter');p.wait_for_timeout(350);ready(p)
 assert p.evaluate("mode==='s'&&body.innerText.includes('徐汇区')&&body.innerText.includes('闵行区')")
 tap('#save');assert p.evaluate('appBack()')
 p.reload();ready(p)
 assert p.evaluate("big&&saved.includes('景洪路')")
 tap('[data-page=lines]');tap('[data-go="l:2"]')
 assert p.evaluate("document.querySelectorAll('.station').length===31")
 if w in (580,752):p.screenshot(path='line'+str(w)+'.png')
 assert p.evaluate('appBack()&&appBack()&&!appBack()')
 if w==360:
  p.wait_for_timeout(350);ready(p)
  tap('#plus');z=p.evaluate('Z')
  def gesture(coords):
   c=p.context.new_cdp_session(p)
   for ix,ps in enumerate(coords+[[]]):
    typ='touchStart' if ix==0 else 'touchEnd' if not ps else 'touchMove'
    c.send('Input.dispatchTouchEvent',{'type':typ,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in enumerate(ps)]})
    p.wait_for_timeout(22)
   c.detach()
   p.wait_for_timeout(310)
  gesture([[(128-k*3,210),(226+k*3,210)]for k in range(12)])
  assert p.evaluate("Z")>z*1.3
  x=p.evaluate('X')
  gesture([[(50+k*10,200)] for k in range(14)])
  assert abs(p.evaluate('X')-x)>.1
  print('pinch and drag ok',flush=True)
  assert p.evaluate("""()=>{for(let [k,arr] of [['l',L],['d',A],['s',S],['t',T]])for(let j in arr){mode=k;sel=+j+(k==='l');let html=k==='l'?lineDetail():k==='s'?stationDetail():districtDetail();if(!html||html.includes('undefined'))throw Error(k+j)}return true}""")
  print('all detail pages ok',flush=True)
 p.close()
b.close();pw.stop()
assert not errors,errors
print('OK')
