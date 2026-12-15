from pathlib import Path
exec(Path('qa_motion.py').read_text().split('p=start()')[0])
p=start()
c=p.context.new_cdp_session(p)
def finger(kind,*pts):
 c.send('Input.dispatchTouchEvent',{'type':'touch'+kind,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in enumerate(pts)]})
def hold(x,y):
 finger('Start',(x,y));p.wait_for_timeout(595);finger('End');p.wait_for_timeout(100)
 assert p.evaluate('!probe.hidden&&!pin.hidden&&!flight&&!glideFrame')
def check():
 return p.evaluate("""()=>[probe.innerText,probe.clientHeight>=probe.scrollHeight-1,probe.clientWidth>=probe.scrollWidth-1]""")
for w,h in [(360,728),(320,575),(752,336),(393,850)]:
 p.set_viewport_size(dict(width=w,height=h))
 p.evaluate("()=>{big=innerWidth!==360;home('center')}")
 p.wait_for_timeout(260);ready(p)
 x,y=p.evaluate("""()=>{let b=C.getBoundingClientRect(),pt=screen(S[whichStation('人民广场')].pos[0].p);return [pt[0]+b.left,pt[1]+b.top]}""")
 hold(x,y);info=check();print(w,info,flush=True)
 assert '黄浦区' in info[0] and '南京东路街道' in info[0] and '人民广场' in info[0] and all(info[1:])
 p.screenshot(path='probe'+str(w)+'.png',scale='css')
 if w==360:
  p.locator('.nearby').tap();ready(p)
  assert p.evaluate("mode==='s'&&S[sel].n==='人民广场'&&probe.hidden&&pin.hidden")
  hold(165,190)
  assert p.evaluate("appBack()&&probe.hidden&&page==='detail'")
  p.evaluate('appBack()');ready(p)
 else:
  p.locator('#closeProbe').tap()
  assert p.evaluate("probe.hidden&&page==='home'")
hold(194,285)
p.touchscreen.tap(160,200);p.wait_for_timeout(360)
assert p.evaluate('probe.hidden&&pin.hidden&&page==="home"')
finger('Start',(170,230));finger('Move',(220,280));p.wait_for_timeout(610);finger('End')
assert p.evaluate('probe.hidden&&!glideFrame')
finger('Start',(90,215),(260,220));p.wait_for_timeout(600);finger('End')
assert p.evaluate('probe.hidden')
print(p.evaluate("""()=>{let outside=pointInfo(80,80),correct=0,total=0;for(let s of S)for(let p of s.pos){if(p.d===16)continue;total++;if(pointInfo(...p.p).district===p.d)correct++}return [outside.district,correct,total]}"""))
print(p.evaluate("""()=>['景洪路','虹桥火车站','花桥'].map(n=>S[whichStation(n)].pos.map(p=>{const a=pointInfo(...p.p);return [a.district,a.town&&a.town.n,S[a.station].n,a.distance]}))"""))
assert not errors,errors
b.close();pw.stop()
print('OK')
