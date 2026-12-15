from qa import *
def verify(p,exp):
 assert p.evaluate(exp),exp
def pause(p,t=310):p.wait_for_timeout(t)
def tap(p,s):
 p.locator(s).first.tap(timeout=2600)
 p.wait_for_timeout(240)
def search(p,t):
 tap(p,'#search')
 p.locator('#q').fill(t)
 p.keyboard.press('Enter')
 pause(p)
def gesture(p,coords):
 c=p.context.new_cdp_session(p)
 for ix,ps in enumerate(coords+[[]]):
  typ='touchStart' if ix==0 else 'touchEnd' if not ps else 'touchMove'
  c.send('Input.dispatchTouchEvent',{'type':typ,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in enumerate(ps)]})
  p.wait_for_timeout(24)
 c.detach()
 pause(p)
def audit(p):
 return p.evaluate("""()=>[...document.querySelectorAll('button,header,.chips,.row,#body,#results')].filter(b=>b.clientWidth>0&&b.scrollWidth>b.clientWidth+3).map(b=>[b.textContent.slice(0,18),b.clientWidth,b.scrollWidth])""")
for w,h in [(360,740),(320,640),(430,915),(844,390)]:
 p=phone(w,h)
 print('ready',w,h,p.evaluate("[W,H,!!painter,Z]"),audit(p),flush=True)
 if w==360:
  tap(p,'#plus');verify(p,"Z>23")
  z=p.evaluate('Z')
  gesture(p,[[(128-k*3,210),(226+k*3,210)]for k in range(12)])
  assert p.evaluate("Z")>z*1.3
  x=p.evaluate('X')
  gesture(p,[[(50+k*10,200)]for k in range(14)])
  assert abs(p.evaluate('X')-x)>.1
  tap(p,'[data-view=city]');verify(p,"view==='city'")
  tap(p,'[data-page=lines]');tap(p,'[data-go="l:2"]');verify(p,"mode==='l'&&sel===2")
  tap(p,'[data-slice="0"]');verify(p,'slice===0&&Z>30')
  tap(p,'#more');verify(p,"document.querySelectorAll('.station').length===31")
  tap(p,'[data-back]');verify(p,"page==='lines'")
  tap(p,'#head [data-home]');tap(p,'[data-page=districts]');tap(p,'[data-go="d:7"]')
  verify(p,"mode==='d'&&sel===7")
  snap(p,'minhang')
  search(p,'景洪路');verify(p,"mode==='s'&&body.innerText.includes('徐汇区')&&body.innerText.includes('闵行区')")
  tap(p,'#save');p.reload();pause(p,520)
  tap(p,'[data-page=stars]');verify(p,"body.innerText.includes('景洪路')")
  tap(p,'#body .row');verify(p,"mode==='s'")
  tap(p,'#save');verify(p,"saved.length===0")
  tap(p,'[data-view=center]');search(p,'人民广场')
  top=p.evaluate("sheet.getBoundingClientRect().top")
  gesture(p,[[(150,top+12-k*15)]for k in range(15)])
  verify(p,'level===2')
  print('pinch, drag, lines, district, station, back, search, stars, reload, sheet OK',flush=True)
  tap(p,'[data-view=center]') if False else tap(p,'#more')
 tap(p,'[data-page=options]');tap(p,'[data-setting=big]');tap(p,'[data-setting=ring]')
 verify(p,'big&&layers.ring');print('options',audit(p),flush=True)
 tap(p,'#head [data-home]');snap(p,'large'+str(w));print('large',w,audit(p),flush=True)
 search(p,'蟠祥路');snap(p,'long'+str(w))
 print('station',audit(p))
 tap(p,'[data-view=center]');tap(p,'[data-page=lines]');snap(p,'index'+str(w));print('lines',audit(p))
 p.close()
b.close()
