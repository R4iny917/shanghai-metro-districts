from test import *
from collections import Counter
import json
d=json.load(open('atlas.json'));print('counts',len(d['areas']),len(d['towns']),len(d['stations']),len(d['lines']))
official=json.load(open('official'));names=[(int(s['key'][:2]),s['value'].strip())for s in official if '圈'not in s['value']]
pairs=[({19:41,21:51}.get(j,j),d['stations'][i]['n'].split('(')[0])for j,l in enumerate(d['lines'],1) if j!=20 for i in l['ids']]
print('station crosscheck',len(pairs),Counter(pairs)-Counter(names),Counter(names)-Counter(pairs))
assert Counter(pairs)==Counter(names)
click=lambda s:p.locator(s).first.click(timeout=3500)
def find(s):
 p.locator('#q').fill(s);p.keyboard.press('Enter')
def check(js):
 ready()
 assert p.evaluate(js),js
click('[data-tab="l"]');click('#list [data-go="l:2"]')
check('mode==="l"&&sel===2')
check('document.querySelectorAll(".stop").length===31')
click('[data-segment="0"]');snap('segment')
click('.group .stop');check('mode==="s"');click('#back');check('mode==="l"&&sel===2')
find('景洪路');snap('border');check('list.innerText.includes("闵行区")&&list.innerText.includes("徐汇区")')
find('人民广场');check('list.innerText.includes("南京东路街道")')
find('花木街道');check('mode==="t"&&list.innerText.includes("浦东新区")')
click('#home');click('[data-view="city"]');check('view==="city"')
click('[data-view="center"]');click('#layerBtn');click('[data-key="ring"]');click('#layerBtn');snap('ring')
click('#layerBtn');click('[data-key="rail"]');click('#layerBtn');check('markers.length===0');snap('boundary')
click('#layerBtn');click('[data-key="rail"]');click('[data-key="district"]');click('#layerBtn');check('!layers.district&&layers.rail')
click('#home');find('2号线');check('layers.rail&&layers.district&&sel===2')
p.mouse.move(880,475);p.mouse.wheel(0,-300);p.wait_for_timeout(300);check('Z>22')
p.mouse.down();p.mouse.move(950,480,steps=4);p.mouse.up();check('mode==="l"')
p.mouse.move(0,0)
p.evaluate("go('',-1,'center')")
p.wait_for_timeout(100)
def canvasclick(js):
 ready()
 x,y=p.evaluate(js);b=p.locator('#c').bounding_box();p.mouse.click(b['x']+x,b['y']+y)
canvasclick("screen(S.find(v=>v.n==='人民广场').p)")
ready();print('map click',p.evaluate('[mode,sel,list.innerText.slice(0,40)]'))
check("mode==='s'&&S[sel].n==='人民广场'")
click('#home')
canvasclick("screen(A[12].center)");check("mode==='d'&&sel===12")
click('#home')
canvasclick("screen(L[15].geom[0][Math.floor(L[15].geom[0].length*.63)])")
ready();print('click line',p.evaluate('[mode,sel]'))
p.evaluate("go('',-1,'center')")
ready()
x,y=p.evaluate("screen(S.find(v=>v.n==='人民广场').p)")
box=p.locator('#c').bounding_box()
p.mouse.move(850,440);p.mouse.down();p.mouse.move(1120,260,steps=32);p.mouse.up()
p.mouse.click(box['x']+x+270,box['y']+y-180)
check("mode==='s'&&S[sel].n==='人民广场'")
print("click after drag OK")
for w,h in [(1366,768),(1920,1080),(360,740)]:
 p.set_viewport_size(dict(width=w,height=h));snap('test'+str(w),"layers.ring=false;go('',-1,'network')")
 find('2号线');check("mode==='l'&&sel===2")
 if w==360:click('#expand');snap('mobile2')
p.set_viewport_size(dict(width=1440,height=900))
p.wait_for_timeout(200)
print('all',p.evaluate("""() => {
const issues=[]
for(let [k,c]of [['l',21],['d',16],['s',418],['t',219]]){
 for(let j=0;j<c;j++){
  mode=k;sel=k==='l'?j+1:j;view='';panel()
  if(!list.firstElementChild||list.innerText.includes('undefined')||list.scrollWidth>list.clientWidth+1)issues.push([k,sel])
  if(k==='l'){
   let pills=unique([...list.querySelectorAll('.stop')].map(b=>+b.dataset.go.split(':')[1]))
   if(pills.length!==L[j].ids.length)issues.push([k,sel,'missing'])
  }
  if(k==='l'||k==='d'){let b=target();if(!b.every(Number.isFinite))issues.push([k,sel,'bounds'])}
 }
}
return issues
}"""))
assert not errors,errors
print('OK')
browser.close()
