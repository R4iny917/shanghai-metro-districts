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
 p.screenshot(path=n+'15.png',scale='css')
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
    slice=d;render()
    const check=el=>{
     if(Math.abs(el.getBoundingClientRect().top-body.getBoundingClientRect().top)>2)throw Error(l.n+' '+area(d)+' not aligned '+body.scrollTop)
     const first=el.nextElementSibling
     if(pos(+first.dataset.go.slice(2),sel).d!==d)throw Error('wrong section '+l.n)
    }
    const heads=body.querySelectorAll('.run-head')
    check(heads[0])
    if(heads.length>1){heads[0].querySelector('.jump').click();check(heads[1]);repeated++}
    if(body.scrollWidth>body.clientWidth+2)throw Error('overflow '+l.n+area(d))
    count++
   }
  }
  home()
  return [count,repeated]
 }"""),flush=True)
 ready(p)
 query('十五号线闵行')
 check_top(7)
 snap('double'+str(w))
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
 p.close()
b.close();pw.stop()
assert not errors,errors
print('OK')
