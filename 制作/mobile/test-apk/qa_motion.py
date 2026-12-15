from pathlib import Path
import statistics as st
exec(Path('qa_apk.py').read_text().split('for w,h in [')[0])
def start(reduce=False,worker=True):
 p=b.new_page(viewport=dict(width=360,height=728),device_scale_factor=2,is_mobile=True,has_touch=True,locale='zh-CN',reduced_motion='reduce' if reduce else 'no-preference')
 if not worker:p.add_init_script('window.Worker=undefined')
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda m: print(m.type,m.text[:130]) if m.type in ('error','warning') else None)
 p.route('**/*',on_request)
 p.goto('https://appassets.androidplatform.net/assets/index.html')
 ready(p);p.wait_for_timeout(220)
 p.evaluate("""()=>{
 window.byName=n=>{if(typeof n==='number')select('l',n);else if(n.endsWith('区'))select('d',A.findIndex(a=>a.n===n));else if(['center','city'].includes(n))home(n);else select('s',whichStation(n))}
 window.clean=()=>!flight&&!processing&&!document.querySelector('.arrival')&&!document.querySelector('.flying')&&document.querySelectorAll('#raster').length===1&&Math.abs(picture.camera[4]-Z)<.001&&Math.abs(picture.camera[2]-X)<.001&&Math.abs(picture.camera[3]-Y)<.001&&front.style.opacity===''&&overview.style.display===''
 }""")
 return p
p=start()
seq=[1,2,'宝山区','浦东新区','闵行区','人民广场','陆家嘴','花桥','滴水湖','city','center']
for n in seq:
 frames=p.evaluate("""async n=>{
 const frames=[]
 const initial=[X,Y,Z]
 byName(n)
 if(!flight)return []
 const dest=[X,Y,Z]
 let path=flight
 while(flight){
   await new Promise(r=>requestAnimationFrame(r))
   frames.push([performance.now(),path.progress,...path.position,path.next?1:0])
 }
 if(!clean())throw Error('stale layer '+n)
 if(Math.hypot(...dest.map((v,i)=>v-path.position[i]))>.001)throw Error('landing')
 if(Math.hypot(...initial.map((v,i)=>v-frames[0][i+2]))>.001)throw Error('teleport')
 return frames
}""",n)
 assert len(frames)>=4,(n,frames)
 dt=[b[0]-a[0] for a,b in zip(frames,frames[1:])]
 print(n,len(frames),round(sum(dt)),'ms','median',round(st.median(dt),1),'p95',round(sorted(dt)[int(len(dt)*.95)],1),'max',round(max(dt),1),'target drawn',round(next(f[0] for f in frames if f[5])-frames[0][0]),flush=True)
p.evaluate("()=>{byName('宝山区')}")
ready(p)
p.evaluate("()=>{window.realStep=stepMotion;stepMotion=()=>{};byName('浦东新区')}")
p.wait_for_timeout(320)
for name,n in [('bao','浦东新区'),('min','闵行区'),('station','人民广场'),('far','滴水湖')]:
 if name!='bao':
  p.evaluate('n=>{byName(n)}',n)
  p.wait_for_timeout(270)
 for t in (0,.28,.5,.72,1):
  info=p.evaluate('t=>{drawMotion(flight,t);return [front.style.opacity,flight.next.style.opacity,...flight.position]}',t)
  print(name,t,*[round(float(i),2) for i in info])
  p.screenshot(path=name+str(t)+'.png',scale='css')
 p.evaluate('()=>endMotion(true)')
p.evaluate('()=>{stepMotion=realStep}')
p.evaluate("()=>byName('花桥')");p.wait_for_timeout(265)
p.evaluate("()=>{window.pick=flight.position;byName('宝山区');if(Math.hypot(...pick.map((v,i)=>v-flight.position[i]))>.001)throw Error('retarget jump')}")
p.wait_for_timeout(180)
c=p.context.new_cdp_session(p)
c.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':140,'y':230,'id':0}]})
p.wait_for_timeout(50)
assert p.evaluate('!flight&&!autoView')
for i in range(1,7):
 c.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':140+i*12,'y':230,'id':0}]})
 p.wait_for_timeout(20)
c.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
p.wait_for_timeout(150);ready(p)
pos=p.evaluate('[X,Y,Z]');p.wait_for_timeout(720)
assert p.evaluate('[X,Y,Z]')==pos and p.evaluate('clean()')
p.evaluate("()=>{byName(2);byName('city');byName('闵行区');byName('浦东新区');byName(1)}")
ready(p)
assert p.evaluate("clean()&&mode==='l'&&sel===1")
p.evaluate('()=>appBack()');ready(p)
assert p.evaluate("clean()&&mode==='d'&&area(sel)==='浦东新区'")
p.close()
for reduced,worker in [(True,True),(False,False)]:
 p=start(reduced,worker)
 assert p.evaluate("()=>{byName('闵行区');return !!flight}")== (not reduced)
 ready(p);assert p.evaluate('clean()');p.close()
b.close();pw.stop()
assert not errors,errors
print('All passed')
