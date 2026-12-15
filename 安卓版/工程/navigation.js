const defaultLayers={district:true,rail:true,town:true,names:true,ring:false}
const preferred={...defaultLayers}
const stored=read('layers',null)
if(stored){
 for(const key of Object.keys(defaultLayers))if(typeof stored[key]==='boolean')preferred[key]=stored[key]
 if(!preferred.district&&!preferred.rail)preferred.rail=true
}
let revealed={}
function applyLayers(){
 Object.assign(layers,preferred,revealed)
}
function revealFor(k){
 revealed=k?{district:true,rail:true}:{}
 if(k==='t'||lineFocus&&lineFocus.town>=0)revealed.town=true
 if(k==='s'||lineFocus)revealed.names=true
 applyLayers()
}
function saveLayers(changes){
 Object.assign(preferred,changes)
 for(const k of Object.keys(changes)){
  delete revealed[k]
  for(const state of stack)delete state.revealed[k]
 }
 applyLayers()
 if(!put('layers',preferred))note('无法保存图层设置，关闭后会恢复')
}
function setLayer(k,on){
 const changes={[k]:on}
 if(!on&&k==='district'&&!preferred.rail)changes.rail=true
 if(!on&&k==='rail'&&!preferred.district)changes.district=true
 if(on&&k==='names')changes.rail=true
 if(on&&k==='town')changes.district=true
 saveLayers(changes)
 refreshPanel();draw()
}
applyLayers()

function neighbors(p){
 const ids=[]
 for(const route of L[p.l-1].routes){
  const i=route.indexOf(sel),last=route.length-1
  if(i<0)continue
  if(i>0||p.l===4)ids.push(route[i===0?last:i-1])
  if(i<last||p.l===4)ids.push(route[i===last?0:i+1])
 }
 return unique(ids)
}
function stationLines(s){
 const badges=nums(s.pos.map(p=>p.l))
 if(wide()||level===2)return badges
 const cross=new Map()
 for(const p of s.pos)for(const j of neighbors(p)){
  const d=pos(j,p.l).d
  if(d!==p.d)cross.set(j,d)
 }
 if(!cross.size)return badges
 const [j,d]=cross.entries().next().value
 const districts=unique([...cross.values()])
 const text=cross.size===1?'邻站 '+stopName(j)+' 在'+area(d):
  districts.length===1?cross.size+' 个邻站在'+area(d):cross.size+' 个跨区邻站'
 return '<div class="line-hint">'+badges+'<small>'+text+'</small></div>'
}
function adjacentStops(ids,p){
 const buttons=ids.map(j=>{
  const d=pos(j,p.l).d
  const next=d===p.d?'':`<small class="across" style="background:${mix(paint[d],.57)}">进入${area(d)}</small>`
  return `<button ${act('s',j)}><span>${stationLabel(j)}</span>${next}</button>`
 })
 return '<div class="muted">相邻车站</div><div class="chips neighbors">'+buttons.join('')+'</div>'
}

function lineTag(j){
 const line=S[j].pos[0].l
 return '<b class="num named-line" style="background:'+L[line-1].color+';color:'+ink(line)+'">'+L[line-1].n+'</b>'
}
function stationLabel(j){
 const name=stopName(j)
 if(name===S[j].n)return name
 return name+lineTag(j)
}

let activeRun=null,lineFocus=null
function localLine(line){
 if(mode==='s')return {station:sel,town:-1,ids:[sel]}
 const t=T[sel]
 const ids=L[line-1].ids.filter(j=>{
  const p=pos(j,line)
  return p.d===t.d&&p.t===t.n
 })
 return {station:-1,town:sel,ids}
}
function localBounds(){
 const {station,ids}=lineFocus
 const at=j=>pos(j,sel).p
 if(station<0){
  const [x,y,u,v]=bounds(ids.map(at))
  const dx=Math.max(.65,1.35-(u-x)/2),dy=Math.max(.65,1.35-(v-y)/2)
  return [x-dx,y-dy,u+dx,v+dy]
 }
 const [x,y]=at(station)
 let dx=1.4,dy=1.4
 for(const r of L[sel-1].routes){
  const i=r.indexOf(station)
  if(i<0)continue
  for(const step of [-2,-1,1,2]){
   const j=r[sel===4?(i+step+r.length)%r.length:i+step]
   if(j==null)continue
   const [u,v]=at(j)
   dx=Math.max(dx,Math.abs(u-x)+.55)
   dy=Math.max(dy,Math.abs(v-y)+.55)
  }
 }
 return [x-dx,y-dy,x+dx,y+dy]
}
function townLine(){
 const {town,ids}=lineFocus,t=T[town]
 const name=swatch(t.d)+t.n
 return '<div class="local-head"><h2>'+name+'</h2><button class="whole" data-slice="-1">全线</button></div>'+
  '<div class="muted">'+area(t.d)+' · 本街镇 '+ids.length+' 站</div>'+ids.map(lineStop).join('')
}
function alignStation(){
 const j=lineFocus.station
 const rows=[...body.querySelectorAll('[data-go="s:'+j+'"]')]
 for(const row of rows)row.classList.add('current-stop')
 const row=rows[0],prev=row.previousElementSibling
 const tail=document.createElement('div'),group=document.createElement('div')
 tail.className='run-tail';group.className='local-stop'
 row.before(tail)
 while(tail.nextSibling)tail.append(tail.nextSibling)
 tail.prepend(group)
 group.append(row)
 group.insertAdjacentHTML('beforeend','<button class="whole" data-slice="-1">全线</button>')
 const above=prev&&prev.classList.contains('station')?prev.offsetHeight:0
 body.scrollTop+=group.getBoundingClientRect().top-body.getBoundingClientRect().top-above
}
function runHeading(d,ss){
 const title=band(d,ss.length+' 站')
 if(d!==slice)return title
 return `<div class="run-head" data-stops="${ss.join(',')}">${title}<button class="whole" data-slice="-1">全线</button></div>`
}
function runParts(ids,other){
 const tracks=L[sel-1].pt[slice]||[]
 const shared=ids.filter(j=>other.includes(j))
 const mine=ids.filter(j=>!shared.includes(j))
 const theirs=other.filter(j=>!shared.includes(j))
 const parts=[]
 tracks.forEach((pts,index)=>{
  const distance=stops=>Math.min(...stops.map(j=>trackDistance([pts],...pos(j,sel).p,Infinity)))
  const a=distance(mine),b=distance(theirs)
  if(a<=b||Math.min(a,b)>.1&&distance(shared)<Math.min(.32,b))parts.push(index)
 })
 return {ids,parts}
}
function alignRuns(){
 const heads=[...body.querySelectorAll('.run-head')]
 if(!heads.length)return
 const last=heads[heads.length-1]
 const tail=document.createElement('div')
 tail.className='run-tail'
 last.before(tail)
 while(tail.nextSibling)tail.append(tail.nextSibling)
 const stops=heads.map(h=>h.dataset.stops.split(',').map(Number))
 if(heads.length>1)heads.forEach((h,i)=>{
  const j=(i+1)%heads.length
  const branch=stops[i].some(k=>stops[j].includes(k))
  h.querySelector('small').textContent='本段'+stops[i].length+'站'
  const next=document.createElement('button')
  next.className='jump'
  next.textContent=branch?(j?'看支线':'看主线'):'另一段'
  next.onclick=()=>chooseSlice(slice,runParts(stops[j],stops[i]))
  h.lastElementChild.before(next)
 })
 const current=activeRun&&heads.find(h=>h.dataset.stops===activeRun.ids.join(','))
 const head=current||heads[0]
 body.scrollTop+=head.getBoundingClientRect().top-body.getBoundingClientRect().top
}
function chooseSlice(d,run=null){
 slice=d
 activeRun=run
 lineFocus=null
 revealFor('l')
 level=1
 render();heightSet(heightAt(level));fitCurrent()
}

const extraNames={
 '浦东1号2号航站楼':['浦东机场T1','浦东机场T2','浦东国际机场T1','浦东国际机场T2'],
 '上海火车站':['上海站'],
 '虹桥火车站':['虹桥高铁站','上海虹桥站','上海虹桥火车站'],
 '虹桥1号航站楼':['虹桥T1','虹桥机场T1'],
 '虹桥2号航站楼':['虹桥机场T2']
}
const stationWords=S.map(({n},i)=>{
 const names=unique([n,stopName(i),short(n),...(aliases[n]||[]),...(extraNames[n]||[])])
 return names.concat(names.filter(name=>!name.endsWith('站')).map(name=>name+'站'))
})
const lineNames=L.map((l,i)=>{
 const names=[l.n,...(aliases[l.n]||[])]
 if(i<18)names.push((i+1)+'线')
 if(i===20)names.push('机场线')
 return names
})
const districtWords=d=>d===16?['昆山','昆山市','江苏昆山','江苏昆山市']:d===10?['浦东新区','浦东','浦东区']:[area(d),area(d).slice(0,-1)]
function normalizeQuery(text){
 return text.normalize('NFKC').toUpperCase().replace(/\s+/g,'').replace(/上海地铁|地铁/g,'')
  .replace(/(十[一二三四五六七八九]?|[一二两三四五六七八九])号?线/g,(_,v)=>{
   const digit=c=>c==='两'?2:'零一二三四五六七八九'.indexOf(c)
   return (v[0]==='十'?10+(v.length>1?digit(v[1]):0):digit(v))+'号线'
  })
}
function splitLine(s){
 const match=s.match(/^(\d+)号?线|([0-9]+)号?线$/)
 if(match){
  const i=Number(match[1]||match[2])
  if(i>0&&i<=18)return [i,s.replace(match[0],'')]
  return [0,s]
 }
 for(let i=18;i<L.length;i++)for(const name of lineNames[i]){
  if(s.startsWith(name)||s.endsWith(name))return [i+1,s.replace(name,'')]
 }
 return [0,s]
}
function searchList(){
 const s=normalizeQuery(q.value)
 if(!s){
  results.innerHTML=(saved.length?'<h3>常用站</h3>'+links(saved.map(whichStation).filter(i=>i>=0)):'')+(recent.some(n=>!saved.includes(n))?'<h3>最近看过</h3>'+savedRows(recent.filter(n=>!saved.includes(n)).slice(0,3)):'')+'<h3>常查车站</h3>'+savedRows(['人民广场','徐家汇','虹桥火车站','上海火车站','陆家嘴','浦东1号2号航站楼'])
  return
 }
 const kunshan=districtWords(16).includes(s)
 const [line,word]=kunshan?[11,s]:splitLine(s)
 let matches=[],prefix=''
 if(line){
  const l=L[line-1]
  if(!word)prefix=row('l',line)
  else{
   const d=l.ds.find(d=>districtWords(d).includes(word))
   if(d!=null){
    const count=l.ids.filter(j=>pos(j,line).d===d).length
    prefix=`<button class="row" ${act('l',line)} data-section="${d}">${badge(line)}<span class="grow">${l.n} · ${area(d)}<small>${count} 站 · 查看这段线路</small></span>${icon('right')}</button>`
   }else{
    const pass=l.passby.find(p=>districtWords(p.d).includes(word))
    if(pass)prefix=row('l',line,'途经'+area(pass.d)+'，未设站')
   }
  }
 }
 if(word)for(const [k,arr] of [['s',S],['l',L],['d',A],['t',T]]){
  if(line&&k!=='s'&&!(kunshan&&k==='t'))continue
  arr.forEach((v,j)=>{
   if(line&&k==='s'&&!pos(j,line))return
   const i=k==='l'?j+1:j,n=v.n
   let names=[n]
   if(k==='s')names=stationWords[i]
   if(k==='l')names=i<=18?[...lineNames[j],String(i)]:lineNames[j]
   if(k==='d')names=districtWords(i)
   if(names.some(x=>x.includes(word)))matches.push([k,i,n===word?0:names.includes(word)?1:names.some(x=>x.startsWith(word))?2:3])
  })
 }
 matches.sort((a,b)=>a[2]-b[2])
 const ambiguous=!prefix&&matches.length>1&&matches[0][2]===matches[1][2]&&matches[0][0]===matches[1][0]
 results.innerHTML=(ambiguous?'<h3 class="choose-result">请选择要查看的结果</h3>':'')+prefix+matches.map(([k,i])=>row(k,i)).join('')||'<p class="note">没找到，试试站名里的两个字，或输入“三号线虹口”。</p>'
 results.scrollTop=0
}
q.oninput=searchList
$('#form').onsubmit=e=>{
 e.preventDefault()
 if(!normalizeQuery(q.value))return
 const first=results.querySelector('button')
 if(results.querySelector('.choose-result')||!first){q.blur();return}
 first.click()
}

function trackDistance(paths,x,y,limit){
 let best=limit*limit
 for(const pts of paths){
  for(let k=1;k<pts.length;k++){
   const a=pts[k-1],b=pts[k]
   if(x<Math.min(a[0],b[0])-limit||x>Math.max(a[0],b[0])+limit||
      y<Math.min(a[1],b[1])-limit||y>Math.max(a[1],b[1])+limit)continue
   const dx=b[0]-a[0],dy=b[1]-a[1],u=x-a[0],v=y-a[1]
   const t=Math.min(1,Math.max(0,(u*dx+v*dy)/(dx*dx+dy*dy||1)))
   best=Math.min(best,(u-dx*t)**2+(v-dy*t)**2)
  }
 }
 return Math.sqrt(best)
}
function hit(px,py,touch=false){
 const [u,v]=geo(px,py)
 const [dx,dy,k]=picture?offsets():[0,0,1]
 const x=(px-dx)/k,y=(py-dy)/k
 const label=labels.find(o=>hitbox(x,y,o.box))
 if(label&&label.k==='s')return label
 let station=null,radius=touch?(Z>22?19:14):7
 if(layers.rail)for(const m of markers){
  const distance=Math.hypot(x-m.x,y-m.y)*k
  if(distance<radius){radius=distance;station=m}
 }
 if(station&&radius<=station.r*k+2)return station
 if(label)return label
 if(station&&S[station.i].n.includes('(')){
  const other=markers.find(m=>m.i!==station.i&&stopName(m.i)===stopName(station.i)&&Math.hypot(x-m.x,y-m.y)*k<=radius+1.5)
  if(other)return {stations:[station.i,other.i]}
 }
 if(station&&radius<=Math.max(8,station.r*k+4))return station
 if(layers.rail){
  const limit=touch?8:4
  const tracks=[]
  for(let i=0;i<L.length;i++){
   const l=L[i]
   if(!visible(l.box))continue
   const distance=trackDistance(l.geom,u,v,(limit+1)/Z)*Z
   if(distance<=limit)tracks.push({k:'l',i:i+1,distance})
  }
  tracks.sort((a,b)=>a.distance-b.distance)
  if(tracks.length){
   const best=tracks[0]
   if(station&&best.distance>3)return station
   const near=tracks.filter(a=>a.distance<=best.distance+1)
   const active=mode==='l'&&near.find(a=>a.i===sel)
   if(active)return active
   if(near.length>1&&touch)return {lines:near.map(a=>a.i)}
   return best
  }
 }
 if(station)return station
 if(layers.district){
  const d=A.findIndex(a=>hitbox(u,v,a.box)&&boundaryTest.isPointInPath(a.path,u,v,'evenodd'))
  if(d>=0)return {k:'d',i:d}
 }
 return null
}
function openHit(item){
 if(!item)return
 if(item.k){select(item.k,item.i);return}
 const title=item.lines?'请选择线路':'请选择车站'
 probe.innerHTML='<div class="probeHead"><h2>'+title+'</h2><button id="closeProbe">关闭</button></div>'+
  (item.lines||item.stations).map(i=>row(item.lines?'l':'s',i)).join('')
 openProbe()
}
