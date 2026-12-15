from pathlib import Path
exec(Path('qa_motion.py').read_text().split('p=start()')[0])
p=start(True)
p.set_default_timeout(5000)
def tap(css):
 p.locator(css).first.tap()
 p.wait_for_timeout(95)
 ready(p)
def query(text):
 tap('#search')
 p.locator('#q').fill(text)
 p.keyboard.press('Enter')
 p.wait_for_timeout(120)
 ready(p)
def snap(n):
 p.screenshot(path=n+version.replace('.','')+'.png',scale='css')
def check_top(d):
 delta=p.evaluate("""d=>{
  const h=Array.from(body.querySelectorAll('.run-head'))
  if(!h.length||slice!==d||mode!=='l')return 9999
  return Math.min(...h.map(a=>Math.abs(a.getBoundingClientRect().top-body.getBoundingClientRect().top)))
 }""",d)
 assert delta<2,(d,delta)
print('search + station coverage',p.evaluate("""()=>{
 const result=t=>{q.value=t;searchList();return results.querySelector('button')}
 const check=(t,k)=>{const b=result(t);if(!b||b.dataset.go!==k)throw Error(t+' '+(b&&b.dataset.go))}
 S.forEach((s,i)=>check(s.n,'s:'+i))
 for(const [i,l]of L.entries())check(l.n,'l:'+(i+1))
 const chinese='一 二 三 四 五 六 七 八 九 十 十一 十二 十三 十四 十五 十六 十七 十八'.split(' ')
 chinese.forEach((v,i)=>check('地铁'+v+'号线','l:'+(i+1)))
 for(const [key,name] of [['人广','人民广场'],['上海地铁静安寺站','静安寺'],['徐泾东','国家会展中心(2号线)'],['东昌路','浦东南路(2号线)'],['十四号线浦东南路','浦东南路(14号线)']])check(key,'s:'+whichStation(name))
 for(const word of ['三号线虹口','上海地铁３号线 虹口区','虹口区三号线','虹口3线']){
  if(result(word).dataset.section!=='5')throw Error(word)
 }
 for(const [t,n]of [['上海站','上海火车站'],['虹桥高铁站','虹桥火车站'],['虹桥 T１','虹桥1号航站楼'],['虹桥ｔ２','虹桥2号航站楼'],['浦东机场站','浦东1号2号航站楼'],['人广站','人民广场'],['东昌路站','浦东南路(2号线)'],['徐泾东站','国家会展中心(2号线)']])check(t,'s:'+whichStation(n))
 for(const t of ['虹桥机场','浦东南路站','国家会展中心']){
  result(t)
  if(!results.querySelector('.choose-result')||results.querySelectorAll('.row').length!==2)throw Error(t)
 }
 let count=0,pass=0
 L.forEach((l,i)=>{
  for(const d of l.ds){
   const t=l.n+area(d),a=result(t)
   if(!a||a.dataset.go!=='l:'+(i+1)||+a.dataset.section!==d)throw Error(t)
   count++
  }
  for(const {d}of l.passby){
   const a=result(l.n+area(d))
   if(!a||a.dataset.section||!a.textContent.includes('未设站'))throw Error(l.n+area(d))
   pass++
  }
 })
 if(count!==89||pass!==5)throw Error('section count')
 return [S.length,L.length,chinese.length,count,pass]
}"""),flush=True)
print('adjacent stops',p.evaluate("""()=>{
 const root=document.createElement('div')
 let cross=0,total=0
 S.forEach((s,j)=>{
  sel=j
  root.innerHTML=stationDetail()
  root.querySelectorAll('.neighbors').forEach((el,k)=>{
   const current=s.pos[k],line=L[current.l-1],expected=new Set()
   for(const r of line.routes)for(let i=1;i<=r.length;i++){
    const a=r[i-1],b=i===r.length?(current.l===4?r[0]:null):r[i]
    if(a===j&&b!=null)expected.add(b)
    if(b===j)expected.add(a)
   }
   for(const button of el.querySelectorAll('button')){
    const id=+button.dataset.go.slice(2)
    if(!expected.delete(id))throw Error('unexpected neighbor '+s.n)
    const d=pos(id,current.l).d,tag=button.querySelector('.across')
    if((d!==current.d)!==!!tag||tag&&tag.textContent!=='进入'+area(d))throw Error(s.n+' / '+area(d))
    if(tag)cross++
    total++
   }
   if(expected.size)throw Error('missing neighbor '+s.n)
  })
  if(root.querySelectorAll('.neighbors').length!==s.pos.length)throw Error(s.n)
 })
 sel=-1
 if(total!==1024||cross!==146)throw Error('neighbors')
 return [total,cross]
}"""),flush=True)
print('district links',p.evaluate("""()=>{
 let count=0,pass=0
 for(const [d,a]of A.entries()){
  select('d',d)
  for(const i of a.ls){
   const button=body.querySelector('[data-go="l:'+i+'"]')
   if(!button||+button.dataset.section!==d)throw Error(area(d)+' '+i)
   button.click()
   if(sel!==i||mode!=='l'||slice!==d||activeRun||!body.querySelector('.run-head'))throw Error('section')
   const [x0,y0,x1,y1]=target()
   for(const j of L[i-1].ids){
    const p=pos(j,i)
    if(p.d===d&&!hitbox(...p.p,[x0,y0,x1,y1]))throw Error(S[j].n)
   }
   appBack()
   if(mode!=='d'||sel!==d||slice!==-1)throw Error('return')
   count++
  }
  L.forEach((l,j)=>{
   if(!l.passby.some(p=>p.d===d))return
   if(body.querySelector('[data-go="l:'+(j+1)+'"]').hasAttribute('data-section'))throw Error('pass')
   pass++
  })
  home()
 }
 if(count!==88||pass!==5)throw Error('district totals '+count+' '+pass)
 return [count,pass]
}"""),flush=True)
ready(p)
print('duplicate names',p.evaluate("""()=>{
 const pairs=S.filter(s=>s.n.includes('(')).map(s=>s.n)
 const check=(root)=>{
  const labels=[...root.querySelectorAll('.named-line')]
  if(labels.length!==4)throw Error(root.id)
  labels.forEach(tag=>{
   const id=Number(tag.closest('button').dataset.go.split(':')[1])
   const line=L[S[id].pos[0].l-1]
   if(tag.textContent!==line.n||!tag.style.background)throw Error(S[id].n)
  })
 }
 saved=pairs.slice();find();check(results);appBack()
 panel('stars');check(body);appBack()
 recent=saved;saved=[];panel('stars');check(body);appBack()
 recent=[]
 return pairs.length
}"""),flush=True)
ready(p)
query('浦东南路')
assert p.evaluate("searching&&results.querySelectorAll('.row').length===2")
snap('samenames')
tap('#results [data-go="s:336"]')
assert p.evaluate("mode==='s'&&sel===336")
p.evaluate("()=>home()");ready(p)
tap('[data-page=lines]');tap('[data-go="l:3"]')
tap('#more')
tap('[data-slice="5"]')
check_top(5)
snap('segment')
tap('#more');check_top(5)
assert p.evaluate("body.querySelector('.run-head').nextElementSibling.innerText.includes('东宝兴路')")
snap('expanded')
tap('[data-go="s:'+str(p.evaluate("whichStation('江湾镇')"))+'"]')
assert p.evaluate("body.querySelector('.line-hint').innerText.includes('殷高西路 在宝山区')")
snap('cross')
tap('#more')
assert p.evaluate("body.innerText.includes('进入宝山区')")
snap('adjacent')
p.evaluate('appBack()');ready(p);check_top(5)
tap('.run-head .whole');assert p.evaluate("slice===-1&&body.scrollTop===0")
p.evaluate("()=>home()");ready(p)
query('三号线虹口');check_top(5)
p.evaluate('appBack()');ready(p)
assert p.evaluate("page==='home'&&!searching")
query('十一号线昆山');check_top(16)
p.evaluate("()=>home()");ready(p)
for w,h in [(320,568),(752,336),(393,850)]:
 p.set_viewport_size(dict(width=w,height=h))
 p.evaluate("()=>{big=true;home('center')}")
 p.wait_for_timeout(200);ready(p)
 print(w,p.evaluate("""()=>{
  page='detail';mode='l';level=1;heightSet(heightAt(1))
  let count=0,repeated=0
  for(const [i,l]of L.entries()){
   sel=i+1
   for(const d of l.ds){
    slice=d;activeRun=null;render()
    const check=el=>{
     if(Math.abs(el.getBoundingClientRect().top-body.getBoundingClientRect().top)>2)throw Error(l.n+' '+area(d)+' not aligned '+body.scrollTop)
     const first=el.nextElementSibling
     if(pos(+first.dataset.go.slice(2),sel).d!==d)throw Error('wrong section '+l.n)
    }
    const heads=body.querySelectorAll('.run-head')
    check(heads[0])
    if(i===3&&d===1&&heads.length!==1)throw Error('split loop')
    if(heads.length>1){
     const spans=[]
     for(const n of [1,0]){
      body.querySelectorAll('.jump')[1-n].click()
      const h=body.querySelectorAll('.run-head')[n]
      check(h)
      if(h.dataset.stops!==activeRun.ids.join(',')||!activeRun.parts.length)throw Error('wrong run')
      const box=target()
      if(activeRun.ids.some(j=>!hitbox(...pos(j,sel).p,box)))throw Error('run bounds')
      const track=activeRun.parts.map(k=>l.pt[d][k])
      if(activeRun.ids.some(j=>trackDistance(track,...pos(j,sel).p,1)>.05))throw Error('highlight misses a platform')
      spans.push([X,Y,Z].join())
     }
     if(spans[0]===spans[1])throw Error('camera did not move')
     repeated++
    }
    if(body.scrollWidth>body.clientWidth+2)throw Error('overflow '+l.n+area(d))
    count++
   }
  }
  if(count!==89||repeated!==7)throw Error('run totals')
  home()
  return [count,repeated]
 }"""),flush=True)
 ready(p)
 query('十五号线闵行')
 check_top(7)
 snap('double'+str(w))
 tap('.run-head .jump')
 assert p.evaluate("stopName(activeRun.ids[0])==='虹梅南路'&&picture.state[3].run.ids.length===7")
 tap('.run-tail .station')
 p.evaluate('appBack()');ready(p)
 assert p.evaluate("stopName(activeRun.ids[0])==='虹梅南路'")
 tap('.run-tail .jump')
 assert p.evaluate("activeRun.ids.length===1&&stopName(activeRun.ids[0])==='吴中路'")
 tap('.run-head .whole')
 assert p.evaluate("activeRun===null&&slice===-1&&body.scrollTop===0")
 p.evaluate("()=>home()");ready(p)
p.evaluate("()=>{big=false;home();autoView=false;X=-3.2;Y=-1;Z=42;draw()}")
p.wait_for_timeout(280);ready(p)
def find_target(test):
 return p.evaluate("""kind=>{
  const ok=(x,y)=>x>40&&y>96&&x<W-52&&y<H-144
  if(kind==='station'){
   for(const m of markers)if(ok(m.x,m.y)&&hit(m.x,m.y,true)?.i===m.i)return [m.x,m.y,m.i]
  }
  for(const r of data.shared)for(let k=1;k<r.length;k++){
   const a=r[k-1],b=r[k]
   for(const t of [.5,.3,.7]){
    const [x,y]=screen([a[0]*t+b[0]*(1-t),a[1]*t+b[1]*(1-t)])
    if(ok(x,y)&&[0,-1,1].every(v=>hit(x+v,y,true)?.lines?.slice().sort().join()==='3,4'))return [x,y]
   }
  }
 }""",test)
pt=find_target('shared')
assert pt,pt
p.touchscreen.tap(*pt);p.wait_for_timeout(400)
assert p.evaluate("!probe.hidden&&pin.hidden&&probe.querySelectorAll('button.row').length===2")
assert p.evaluate("document.querySelector('.controls').getBoundingClientRect().bottom<=sheet.getBoundingClientRect().top")
snap('choice')
tap('#probe [data-go="l:4"]')
assert p.evaluate("mode==='l'&&sel===4&&probe.hidden")
p.evaluate('appBack()');ready(p)
station=find_target('station')
p.touchscreen.tap(*station[:2]);p.wait_for_timeout(400);ready(p)
assert p.evaluate("mode==='s'&&sel")==station[2]
print('marker and shared segment',pt,station,flush=True)
p.evaluate("()=>home()");ready(p)
print('nearest tracks',p.evaluate("""()=>{
 let samples=0,changed=0
 for(const [i,l]of L.entries())for(const r of l.geom)for(let j=1;j<r.length;j++){
  const x=(r[j-1][0]+r[j][0])/2,y=(r[j-1][1]+r[j][1])/2
  const [a,b]=screen([x,y])
  if(a<2||a>=W-2||b<80||b>=H-114||labels.some(o=>hitbox(a,b,o.box))||markers.some(m=>Math.hypot(a-m.x,b-m.y)<16))continue
  const other=L.map(t=>trackDistance(t.geom,x,y,10/Z)*Z)
  if(other.some((d,k)=>k!==i&&d<=1.01))continue
  const item=hit(a,b,true)
  if(!item||item.k!=='l'||item.i!==i+1)throw Error(l.n+' nearest failed '+JSON.stringify(item))
  samples++
  if(other.some((d,k)=>k<i&&d<=6.5))changed++
 }
 if(!samples||!changed)throw Error('insufficient map tests')
 return [samples,changed]
}"""))
p.close()
p=start(True)
p.set_default_timeout(6000)
for a in ['昆山','昆山市','江苏昆山','江苏昆山市']:
 query(a)
 check_top(16)
 p.evaluate('()=>home()');ready(p)
for text in ['浦东机场T1','浦东机场 ｔ２','浦东国际机场T2站']:
 query(text)
 assert p.evaluate("mode==='s'&&S[sel].n==='浦东1号2号航站楼'")
 p.evaluate('()=>home()');ready(p)
tap('#search')
p.locator('#q').fill('昆山')
assert p.evaluate("results.querySelector('.row').dataset.section==='16'&&results.querySelectorAll('.row').length===2")
tap('#results [data-go^="t:"]')
assert p.evaluate("mode==='t'&&T[sel].n==='小昆山镇'")
p.evaluate('()=>home()');ready(p)
tap('[data-page=options]')
for k in ['town','names','ring']:tap('[data-setting='+k+']')
tap('[data-back]')
query('江湾镇')
assert p.evaluate("layers.names&&!layers.town&&layers.ring")
tap('#body [data-go="l:3"]')
assert p.evaluate("lineFocus.station===whichStation('江湾镇')&&body.querySelector('.current-stop').innerText.includes('江湾镇')")
tap('.local-stop .whole')
assert p.evaluate("!lineFocus&&slice===-1&&body.scrollTop===0&&!layers.names")
p.evaluate('appBack()');ready(p)
assert p.evaluate("mode==='s'&&layers.names")
p.evaluate('appBack()');ready(p)
assert p.evaluate("page==='home'&&!layers.names&&!layers.town&&layers.ring")
query('陆家嘴街道')
tap('#body [data-go="l:2"]')
assert p.evaluate("layers.names&&layers.town&&lineFocus.ids.length===2&&body.querySelectorAll('.station').length===2")
tap('.local-head .whole')
assert p.evaluate("!lineFocus&&!layers.names&&!layers.town&&layers.ring")
p.evaluate('()=>home()');ready(p)
p.reload();ready(p)
assert p.evaluate("!layers.names&&!layers.town&&layers.ring&&layers.rail&&layers.district")
tap('[data-page=options]')
tap('[data-setting=rail]')
p.reload();ready(p)
assert p.evaluate("!layers.rail&&layers.district")
tap('[data-page=options]')
tap('[data-setting=district]')
p.reload();ready(p)
assert p.evaluate("layers.rail&&!layers.district")
tap('[data-page=options]');tap('#restore')
p.reload();ready(p)
assert p.evaluate("layers.names&&layers.town&&!layers.ring&&layers.rail&&layers.district")
print('Kunshan, airports, local buttons and layer storage OK',flush=True)
for w,h,font in [(320,568,True),(752,336,True),(393,850,False)]:
 p.set_viewport_size(dict(width=w,height=h))
 p.evaluate("large=>{big=large;home();select('s',whichStation('徐家汇'))}",font)
 p.wait_for_timeout(410);ready(p)
 result=p.evaluate("""()=>{
 let stationCount=0,townCount=0,missing=[],overflow=[],covered=[]
 const check=(line,expected,from,j)=>{
  let btn=body.querySelector('[data-go="l:'+line+'"]')
  if(!btn||!btn.hasAttribute('data-local'))throw Error('missing '+from+' '+j)
  btn.click()
  if(mode!=='l'||sel!==line||slice!==-1||!lineFocus||lineFocus.ids.length!==expected.length||expected.some(k=>!lineFocus.ids.includes(k)))throw Error('wrong context '+from+j)
  const box=target()
  if(expected.some(k=>!hitbox(...pos(k,line).p,box)))throw Error('out of bounds')
  if(from==='s'){
   let h=body.querySelector('.local-stop .current-stop')
   if(!h||h.dataset.go!=='s:'+j||lineFocus.station!==j)throw Error('wrong station '+j)
   const r=h.getBoundingClientRect(),b=body.getBoundingClientRect()
   if(r.top<b.top-2||r.bottom>b.bottom+2)missing.push([S[j].n,line,Math.round(r.bottom-b.bottom)])
   for(const route of L[line-1].routes){
    let n=route.indexOf(j)
    if(n>=0)for(const v of [-1,1]){
     let k=route[line===4?(n+v+route.length)%route.length:n+v]
     if(k!=null&&!hitbox(...pos(k,line).p,box))throw Error('missing neighbor')
    }
   }
  }else{
   const all=[...body.querySelectorAll('.station')].map(b=>+b.dataset.go.slice(2))
   if(lineFocus.town!==j||all.length!==expected.length||expected.some(k=>!all.includes(k)))throw Error('wrong town')
  }
  if(body.scrollWidth>body.clientWidth+2)overflow.push([from,j,line])
  for(let id of expected){
   const [x,y]=screen(pos(id,line).p),r=C.getBoundingClientRect()
   if([...document.querySelectorAll('#bar,.controls,.views')].some(n=>{
    const rect=n.getBoundingClientRect()
    return hitbox(x+r.left,y+r.top,[rect.left-3,rect.top-3,rect.right+3,rect.bottom+3])
   }))covered.push([from,j,line,stopName(id)])
  }
  if(!body.querySelector('.whole'))throw Error('full line action missing')
  appBack()
  if(mode!==from||sel!==j||lineFocus)throw Error('wrong back')
 }
 for(const [j,s]of S.entries()){
  select('s',j)
  for(const p of s.pos){check(p.l,[j],'s',j);stationCount++}
 }
 for(const [j,t]of T.entries()){
  select('t',j)
  for(const line of lineIds(addr(t.d,t.n),t.d,t.n)){
   const ids=L[line-1].ids.filter(k=>pos(k,line).d===t.d&&pos(k,line).t===t.n)
   check(line,ids,'t',j);townCount++
  }
 }
 home()
 return {stationCount,townCount,missing:missing.slice(0,5),overflow:overflow.slice(0,5),badRows:missing.length,covered:covered.slice(0,6),badMarkers:covered.length}
}""")
 print('local station and town links',w,result,flush=True)
 assert result['stationCount']==532 and result['townCount']==289
 assert not result['badRows'] and not result['overflow'] and not result['badMarkers']
 ready(p)
p.close()
for worker in (True,False):
 p=start(False,worker)
 p.set_default_timeout(4500)
 p.evaluate("()=>{big=true;home('center')}")
 ready(p)
 query('三号线虹口')
 check_top(5)
 assert p.evaluate("clean()&&picture.state[3].section===5")
 tap('#more')
 p.wait_for_timeout(270);check_top(5)
 tap('.run-head .whole')
 assert p.evaluate("slice===-1&&body.scrollTop===0")
 tap('#more')
 tap('[data-slice=\"8\"]')
 p.wait_for_timeout(270);check_top(8)
 tap('#more')
 p.wait_for_timeout(270);check_top(8)
 p.evaluate("()=>home()");ready(p)
 query('江湾镇')
 assert p.evaluate("body.querySelector('.line-hint small').getBoundingClientRect().bottom<innerHeight")
 p.evaluate("()=>{home();select('l',15,7)}")
 ready(p)
 assert p.evaluate("()=>{body.querySelector('.jump').click();return !!flight}")
 ready(p)
 assert p.evaluate("clean()&&activeRun.ids.length===7&&picture.state[3].run.ids.length===7")
 p.set_viewport_size(dict(width=752,height=336))
 p.wait_for_timeout(350);ready(p)
 check_top(7)
 assert p.evaluate("clean()&&stopName(activeRun.ids[0])==='虹梅南路'&&Math.abs(body.querySelector('.run-tail .run-head').getBoundingClientRect().top-body.getBoundingClientRect().top)<2")
 tap('.run-tail .jump')
 assert p.evaluate("clean()&&activeRun.ids.length===1")
 p.close()
b.close();pw.stop()
assert not errors,errors
print('OK')
