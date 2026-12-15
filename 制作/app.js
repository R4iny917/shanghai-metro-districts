const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)]
const C=$('#c'),list=$('#list'),nav=$('#nav'),tip=$('#tip'),q=$('#q'),res=$('#res')
ctx=C.getContext('2d',{willReadFrequently:true})
const icons={search:'M16 16L21 21M18 10.5a7.5 7.5 0 1 1-15 0a7.5 7.5 0 1 1 15 0',layers:'M2 7L12 2L22 7L12 12ZM2 12L12 17L22 12M2 17L12 22L22 17',info:'M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12M12 11V17M12 7V7.5',up:'M6 15L12 9L18 15',right:'M9 6L15 12L9 18',back:'M19 12H4L11 5M4 12L11 19',plus:'M5 12H19M12 5V19',minus:'M5 12H19',home:'M3 9V4H8M16 4H21V9M21 15V20H16M8 20H3V15M15 12A3 3 0 1 1 9 12A3 3 0 1 1 15 12',close:'M6 6L18 18M18 6L6 18'}
const icon=k=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[k]}"/></svg>`
$$('[data-i]').forEach(e=>e.outerHTML=icon(e.dataset.i))
const layerNames=['行政区划','轨交线路与站点','车站名称','街镇边界与名称','内环、中环、外环']
$('#layers').innerHTML=Object.keys(layers).map((k,i)=>`<label><input type="checkbox" data-key="${k}" ${layers[k]?'checked':''}>${layerNames[i]}</label>${i===3?'<small>放大到街区后显示</small>':''}`).join('')
const stripe=(d,txt='')=>`<button class="areaBtn" ${d!==16?act('d',d):'disabled'}>${chip(d)}${area(d)}<small>${txt}</small>${d!==16?icon('right'):''}</button>`
const lrow=(i,txt='')=>`<button class="row lrow" ${act('l',i)}>${badge(i)}<strong>${i<19?L[i-1].n:i===21?'市域机场线':L[i-1].n}</strong><small class="ends">${txt||ends(L[i-1])}</small>${icon('right')}</button>`
const stopLinks=ids=>`<div class="stationLinks">${ids.map(j=>`<button ${act('s',j)}>${stopName(j)}</button>`).join('')}</div>`
function panel(){
 let h=''
 nav.innerHTML=mode?`<button class="back" id="back">${icon('back')}${historyStack.length>1?'上一步':'返回总览'}</button>`:`<div class="tabs"><button data-tab="d" class="${tab==='d'?'active':''}">按区查看</button><button data-tab="l" class="${tab==='l'?'active':''}">按线路查看</button></div>`
 const intro=(title,txt)=>`<div class="intro"><h2>${title}</h2><p>${txt}</p></div>`
 if(!mode){
  if(tab==='d'){
   h='<div class="cols"><span class="grow">行政区</span><em>线路</em><em>站点</em></div>'
   for(let i of sorted){let a=A[i];h+=`<button class="row" ${act('d',i)}>${chip(i)}<strong style="width:58px">${a.n}</strong><span class="bar"><i style="background:${paint[i]};width:${a.ss.length/1.29}%"></i></span><em>${a.ls.length}</em><em>${a.ss.length}</em></button>`}
   h+='<p class="note">按站点数排列，跨区换乘站在两区分别计入。</p>'
  }else h=L.map((l,i)=>lrow(i+1)).join('')
 }else if(mode==='d'||mode==='t'){
  let town=mode==='t'?T[sel]:null,d=town?town.d:sel,t=town?.n,ss=addr(d,t),ls=lineIds(ss,d,t)
  h=intro(chip(d)+(t||area(d)),(t?area(d)+'　':'')+ls.length+' 条线路设站　'+ss.length+' 个站点')
  if(t)h+=stripe(d,'查看全区')
  if(!ss.length)h+='<div class="hint">这里没有本图收录的运营站点。'+(d===11?'金山铁路不在本图的地铁线网统计范围内。':'')+'</div>'
  for(let i of ls){
   let ids=L[i-1].ids.filter(j=>pos(j,i).d===d&&(!t||pos(j,i).t===t))
   h+=lrow(i,ids.length+' 站')+stopLinks(ids)
  }
  let more=L.filter(l=>l.passby.some(p=>p.d===d))
  if(!t&&more.length)h+='<h3>仅途经，未设站</h3>'+more.map(l=>lrow(L.indexOf(l)+1)).join('')
 }else if(mode==='l'){
  let l=L[sel-1],routes=l.routes.map(a=>[...a])
  h=intro(badge(sel)+l.n,ends(l)+'<br>'+l.ids.length+' 站　'+l.ds.filter(i=>i!==16).length+' 个上海行政区设站'+(l.ds.includes(16)?'，另至昆山':''))
  h+='<div class="jump">'+l.ds.map(d=>`<button data-segment="${d}" style="background:${mix(paint[d],.56)}">${area(d).replace('浦东新区','浦东').replace(/区$/,'')} ${l.ids.filter(j=>pos(j,sel).d===d).length}</button>`).join('')+'<button data-segment="-1">全线</button></div>'
  if(l.passby.length)h+=`<div class="hint">另途经 ${l.passby.map(x=>`<button class="link" ${act('d',x.d)}>${area(x.d)}</button>`).join('、')}，按站台位置统计，该区未设站。</div>`
  if(sel===11)routes[1]=routes[1].slice(0,routes[1].indexOf(routes[0].find(j=>routes[1].includes(j)))+1).reverse()
  else if(routes[1])routes[1]=routes[1].slice(routes[1].findLastIndex(j=>routes[0].includes(j)))
  for(let [index,r]of routes.entries()){
   if(index)h+='<h3>支线 · 从'+stopName(r[0])+'分岔</h3>'
   let groups=[]
   for(let j of r){let p=pos(j,sel);if(p.d!==groups.at(-1)?.d)groups.push({d:p.d,ss:[]});groups.at(-1).ss.push(j)}
   for(let {d,ss}of groups){
    h+=`<div class="group" style="--ln:${l.color}">${stripe(d,ss.length+' 站')}`
    for(let j of ss)h+=`<button class="stop" ${act('s',j)}><i class="dot"></i>${stopName(j)}<span class="grow"></span>${S[j].pos.filter(p=>p.l!==sel).map(p=>badge(p.l)).join('')}</button>`
    h+='</div>'
   }
  }
  if(sel===4)h+='<div class="hint">从上海体育馆继续行驶，即回到宜山路。</div>'
 }else{
  let s=S[sel],ds=unique(s.pos.map(p=>p.d))
  h=intro(s.n,ds.map(area).join(' / ')+'　'+s.pos.length+' 条线路')
  for(let d of ds){
   let ps=s.pos.filter(p=>p.d===d)
   h+=stripe(d)
   for(let p of ps){
    let t=T.findIndex(v=>v.n===p.t&&v.d===d)
    h+=lrow(p.l,p.t)
    if(t!==-1&&ps.findLast(x=>x.t===p.t)===p)h+=`<button class="note link" ${act('t',t)}>查看${p.t}</button>`
   }
  }
  let near=unique(s.pos.flatMap(p=>p.near)).filter(d=>!ds.includes(d))
  if(ds.length>1||near.length)h+='<div class="hint">'+(ds.length>1?'不同线路的站台分属两个区。':'本站靠近'+near.map(area).join('、')+'边界。')+'出入口所在区可能不同。</div>'
  let same=S.findIndex((a,j)=>j!==sel&&stopName(j)===stopName(sel))
  if(same!==-1)h+=`<div class="hint">另有同名站 <button class="link" ${act('s',same)}>${S[same].n}</button>，两站分开标注。</div>`
  h+='<div class="divider"></div><h3>相邻车站</h3>'
  for(let p of s.pos){
   let adj=unique(L[p.l-1].routes.flatMap(r=>{let j=r.indexOf(sel);return j<0?[]:[r[j-1]??(p.l===4?r.at(-1):null),r[j+1]??(p.l===4?r[0]:null)]})).filter(j=>j!=null)
   h+='<div style="padding:0 8px">'+badge(p.l)+'</div>'+stopLinks(adj)
  }
 }
 list.innerHTML=h;list.scrollTop=0
}

function bootPainter(){
 front=$('#raster')
 if(!window.Worker||!window.OffscreenCanvas)return
 const url=URL.createObjectURL(new Blob([$('#atlas-code').textContent],{type:'text/javascript'}))
 try{
  painter=new Worker(url)
  painter.onmessage=({data:m})=>{
   processing=false
   if(!waiting||(!picture&&m.job.key===waiting.key))present(m)
   else m.image.close()
   if(waiting)submit(waiting)
  }
  painter.onerror=e=>{
   console.warn('地图切换到本地绘制',e.message)
   painter.terminate();painter=null;processing=false;waiting=null;draw()
  }
 }catch{painter=null}
 finally{URL.revokeObjectURL(url)}
}
function updateScale(){
 const km=[.1,.2,.5,1,2,5,10,20,50].filter(n=>n*Z<=100).at(-1)||.1
 const bar=$('#scale'),text=km<1?km*1000+' 米':km+' 公里'
 bar.style.width=km*Z+'px'
 if(bar.textContent!==text)bar.textContent=text
}
function cameraKey(){
 return [mode,sel,hover?.k,hover?.i,W,H,ratio,...Object.values(layers)].join('/')
}
function draw(){
 if(poster){marginX=marginY=0;paintMap();return}
 if(!Z)return
 clearTimeout(settleTimer)
 updateScale()
 const m=C.getBoundingClientRect(),box=[]
 for(let e of $$('.float,#credit,#scale')){
  let b=e.getBoundingClientRect()
  if(b.width)box.push([b.left-m.left-3,b.top-m.top-3,b.right-m.left+3,b.bottom-m.top+3])
 }
 const extra=Math.min(.60,Math.max(.26,(Math.sqrt(16500000/(W*H*ratio**2))-1)/2))
 const padX=Math.round(W*extra*ratio)/ratio,padY=Math.round(H*extra*ratio)/ratio
 const job={id:++jobId,key:cameraKey(),camera:[W,H,X,Y,Z,ratio],state:[mode,sel,hover,{...layers}],padX,padY,box}
 if(!painter){
  marginX=padX;marginY=padY;obstacles=box
  C.width=Math.ceil((W+2*padX)*ratio);C.height=Math.ceil((H+2*padY)*ratio)
  paintMap();setTiles(C);C.width=1;C.height=1
  marginX=marginY=0
  present({job,markers,labels});return
 }
 if(processing)waiting=job
 else submit(job)
}
function submit(job){
 waiting=null;processing=true;painter.postMessage(job)
}
function setTiles(image){
 const size=1680
 let i=0
 for(let y=0;y<image.height;y+=size)for(let x=0;x<image.width;x+=size){
  let c=front.children[i++]
  if(!c){
   c=document.createElement('canvas')
   c.style.cssText='position:absolute;pointer-events:none;will-change:transform'
   front.append(c)
  }
  const w=Math.min(size,image.width-x),h=Math.min(size,image.height-y)
  if(c.width!==w||c.height!==h){c.width=w;c.height=h}
  c.style.left=x/ratio+'px';c.style.top=y/ratio+'px'
  c.style.width=w/ratio+'px';c.style.height=h/ratio+'px'
  c.getContext('2d',{alpha:false}).drawImage(image,x,y,w,h,0,0,w,h)
 }
 while(front.children.length>i)front.lastChild.remove()
}
function present(m){
 const {job,image}=m
 if(image){setTiles(image);image.close()}
 picture=job
 labels=m.labels;markers=m.markers
 const [w,h,,,,dpr]=job.camera
 front.style.width=Math.ceil((w+job.padX*2)*dpr)/dpr+'px'
 front.style.height=Math.ceil((h+job.padY*2)*dpr)/dpr+'px'
 translatePicture()
}
function offsets(){
 const [w,h,x,y,z]=picture.camera,k=Z/z
 return [W/2+(x-X)*Z-w*k/2,H/2+(y-Y)*Z-h*k/2,k]
}
function translatePicture(){
 if(!picture)return
 const [dx,dy,k]=offsets()
 if(k<.55||k>3.2||Math.abs(dx)>W*1.45||Math.abs(dy)>H*1.45)return
 let ax=dx-picture.padX*k,ay=dy-picture.padY*k
 if(k===1){ax=Math.round(ax*ratio)/ratio;ay=Math.round(ay*ratio)/ratio}
 front.style.transform='translate3d('+ax+'px,'+ay+'px,0) scale('+k+')'
}
function panFrame(){
 translatePicture()
 if(!picture||processing)return
 const [dx,dy,k]=offsets()
 if(Math.abs(dx)>picture.padX*.76||Math.abs(dy)>picture.padY*.76||k<.77||k>1.38)draw()
}
function settle(ms=80){
 clearTimeout(settleTimer)
 settleTimer=setTimeout(()=>{if(!points.size)draw()},ms)
}


const presets={city:[-60,-73,68,62],network:[-51,-22,46,38],center:[-15,-12,15,12]}
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches
function move(x,y,z,smooth=true){
 if(Z&&(z<Z*.52||z>Z*2.6||Math.abs(x-X)*Z>W*.73||Math.abs(y-Y)*Z>H*.73))smooth=false
 let id=++anim,ox=X,oy=Y,oz=Z,start=performance.now()
 function step(now){
  if(id!==anim)return
  let u=reduce||!smooth||!oz?1:Math.min(1,Math.max(0,(now-start)/320)),f=u*(2-u)
  X=ox+(x-ox)*f;Y=oy+(y-oy)*f;Z=oz*Math.pow(z/oz,f)
  if(u===1){X=x;Y=y;Z=z}
  if(u===1){if(smooth&&!reduce)translatePicture();draw()}
  else{panFrame();requestAnimationFrame(step)}
 }
 step(start)
}
function fit([x,y,r,b],smooth=true){
 let top=poster?22:W<600?60:83,bot=poster?22:W<600?41:81,pad=poster?28:W<600?22:55
 let z=Math.max(.7,Math.min(205,Math.max(105,W-2*pad)/(r-x||1),Math.max(105,H-top-bot)/(b-y||1)))
 move((x+r)/2,(y+b)/2+(bot-top)/2/z,z,smooth)
}
function target(){
 if(view)return presets[view]
 if(mode==='s'){let [x,y]=S[sel].p;return [x-2,y-1.55,x+2,y+1.55]}
 if(mode==='l')return L[sel-1].box
 if(mode==='t')return T[sel].box
 if(mode==='d')return A[sel].box
 return presets.network
}
function resize(){
 if(poster)return
 if(W===C.clientWidth&&H===C.clientHeight&&ratio===Math.min(devicePixelRatio||1,2.5))return
 W=C.clientWidth;H=C.clientHeight;ratio=Math.min(devicePixelRatio||1,2.5)
 C.width=1;C.height=1
 fit(target(),false)
}
function request(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;if(!points.size)draw()})}
function clearSearch(){res.innerHTML='';q.value='';q.blur()}
function markView(){for(let el of $$('[data-view]'))el.classList.toggle('on',view===el.dataset.view)}
function go(k='',i=-1,v='',push=true){
 if(push&&mode===k&&sel===i&&mode)push=false
 if(push&&k)historyStack.push({mode,sel,view,X,Y,Z,scroll:list.scrollTop})
 if(!k)historyStack=[]
 mode=k;sel=i;hover=null;view=v;tip.style.display='none';clearSearch()
 $('aside').classList.remove('expand');$('#layers').classList.remove('open')
 if(k){
  for(let key of k==='t'?['district','town']:k==='d'?['district','rail']:['rail','district']){
   layers[key]=true;$('[data-key='+key+']').checked=true
  }
 }
 $('.legend').style.display=layers.rail&&layers.district?'':'none'
 panel();markView();fit(target())
}
function back(){
 let h=historyStack.pop()
 if(!h)return go('',-1,'network')
 go(h.mode,h.sel,h.view,false);list.scrollTop=h.scroll;move(h.X,h.Y,h.Z)
}
function choose(s){let [k,i]=s.split(':');go(k,+i)}
function manual(){$$('.jump .chosen').forEach(b=>b.classList.remove('chosen'));if(view){view='';markView()}++anim;tip.style.display='none';hover=null}
function zoom(f,x=W/2,y=H/2){
 let [a,b]=geo(x,y);manual();Z=Math.max(Math.min(W/155,H/160),Math.min(520,Z*f))
 X=a-(x-W/2)/Z;Y=b-(y-H/2)/Z;panFrame();updateScale();settle(100)
}
document.addEventListener('click',e=>{
 let b=e.target.closest('button')
 if(!e.target.closest('#layers,#layerBtn'))$('#layers').classList.remove('open')
 if(!e.target.closest('#res,.search'))res.innerHTML=''
 if(!b)return
 if(b.dataset.segment!=null&&mode==='l'){
  let d=+b.dataset.segment,l=L[sel-1]
  let ps=l.ids.map(j=>pos(j,sel)).filter(p=>p.d===d).map(p=>p.p)
  for(let el of $$('.jump button'))el.classList.toggle('chosen',el===b)
  if(d===-1)fit(l.box)
  else{let [x,y,u,v]=bounds(ps);fit([x-1.5,y-1.5,u+1.5,v+1.5])}
 }
 if(b.dataset.go)choose(b.dataset.go)
 if(b.dataset.view)go('',-1,b.dataset.view)
 if(b.dataset.tab){tab=b.dataset.tab;hover=null;panel();request()}
 if(b.id==='layerBtn')$('#layers').classList.toggle('open')
 if(b.id==='back')back()
 if(b.id==='home')go('',-1,'network')
 if(b.id==='plus'||b.id==='minus')zoom(b.id==='plus'?1.55:1/1.55)
 if(b.id==='about')$('#info').showModal()
 if(b.id==='expand')$('aside').classList.toggle('expand')
})
$('#layers').onchange=e=>{
 let k=e.target.dataset.key;layers[k]=e.target.checked
 if(!layers.rail&&!layers.district){let other=k==='rail'?'district':'rail';layers[other]=true;$('[data-key='+other+']').checked=true}
 $('.legend').style.display=layers.rail&&layers.district?'':'none';request()
}
list.onmouseover=e=>{
 let a=e.target.closest('[data-go]');if(!a||a.contains(e.relatedTarget))return
 let [k,i]=a.dataset.go.split(':');if(!mode||k==='s'){hover={k,i:+i};request()}
}
list.onmouseout=e=>{if(!e.target.closest('[data-go]')?.contains(e.relatedTarget)){hover=null;request()}}
let matches=[],focusIndex=0
function search(){
 let str=q.value.replaceAll(' ','').replace('地铁','').replace('上海市','')
 if(!str){res.innerHTML='';return}
 matches=[]
 for(let [k,items] of [['l',L],['d',A],['s',S],['t',T]]){
  items.forEach((v,j)=>{
   let i=k==='l'?j+1:j
   let names=[v.n]
   if(k==='s')names.push(short(v.n),stopName(i)+'站',...({'浦东南路(2号线)':['东昌路'],'上海松江站':['松江南站'],'国家会展中心(2号线)':['徐泾东'],'国家会展中心(17号线)':['诸光路'],'浦东1号2号航站楼':['浦东国际机场'],'一大会址·新天地':['新天地']}[v.n]||[]))
   if(k==='l')names.push(String(num(i)),i===21?'机场联络线':'')
   if(!names.some(n=>n.includes(str)))return
   let sub=k==='l'?v.ids.length+' 站':k==='d'?v.ss.length+' 站':k==='s'?unique(v.pos.map(p=>area(p.d))).join('/') : area(v.d)+' · 街镇'
   matches.push({k,i,v,sub,rank:names.includes(str)?0:names.some(n=>n.startsWith(str))?1:2})
  })
 }
 matches.sort((a,b)=>a.rank-b.rank);focusIndex=0
 res.innerHTML=matches.map(({k,i,v,sub},idx)=>`<button class="${idx?'':'focus'}" ${act(k,i)}>${k==='l'?badge(i):k==='d'?chip(i):k==='t'?chip(v.d):'<i class="dot"></i>'}${v.n}<small>${sub}</small></button>`).join('')||'<p class="note">没有匹配项，试试站名或线路编号</p>'
 res.scrollTop=0
}
q.oninput=q.onfocus=search
q.onkeydown=e=>{
 if(e.isComposing)return
 if(e.key==='Enter'&&res.firstChild&&matches[focusIndex]){let m=matches[focusIndex];go(m.k,m.i)}
 if(['ArrowDown','ArrowUp'].includes(e.key)&&matches.length){
  e.preventDefault();focusIndex=(focusIndex+(e.key==='ArrowDown'?1:-1)+matches.length)%matches.length
  $$('#res button').forEach((el,j)=>el.classList.toggle('focus',j===focusIndex));res.children[focusIndex]?.scrollIntoView({block:'nearest'})
 }
}
document.onkeydown=e=>{
 if($('#info').open)return
 if(e.key==='Escape'){if(document.activeElement===q||res.innerHTML)clearSearch();else if($('#layers').classList.contains('open'))$('#layers').classList.remove('open');else back()}
 if(e.target!==q&&e.key==='/'){e.preventDefault();q.focus()}
 if(e.target===C){
  if(e.key==='+'||e.key==='=')zoom(1.4)
  if(e.key==='-')zoom(1/1.4)
  if(e.key.startsWith('Arrow')){manual();X+=({ArrowLeft:-1,ArrowRight:1}[e.key]||0)*65/Z;Y+=({ArrowUp:-1,ArrowDown:1}[e.key]||0)*65/Z;request()}
 }
}
function hit(x,y,touch=false){
 let [u,v]=geo(x,y)
 if(picture){
  const [dx,dy,k]=offsets()
  x=(x-dx)/k;y=(y-dy)/k
 }
 let a=labels.find(v=>hitbox(x,y,v.box));if(a)return a
 let distance=touch?13:Z<10?4:7,st=null
 for(let m of markers){let d=Math.hypot(x-m.x,y-m.y);if(d<distance){distance=d;st=m}}
 if(st)return st
 ctx.save();ctx.resetTransform();ctx.lineWidth=(touch?13:8)/Z
 let l=layers.rail?L.findIndex(z=>visible(z.box)&&ctx.isPointInStroke(z.path,u,v)):-1
 if(l>=0&&mode==='l'&&ctx.isPointInStroke(L[sel-1].path,u,v))l=sel-1
 let d=layers.district?A.findIndex(z=>hitbox(u,v,z.box)&&ctx.isPointInPath(z.path,u,v,'evenodd')):-1
 ctx.restore()
 if(l>=0)return {k:'l',i:l+1}
 if(d>=0)return {k:'d',i:d}
 return null
}
function showTip(x,y){
 let v=hit(x,y)
 C.style.cursor=v?'pointer':'grab'
 if(!v){tip.style.display='none';return}
 let {k,i}=v
 tip.innerHTML=k==='s'?S[i].n+'<small>'+place(S[i])+'</small>'+S[i].pos.map(p=>badge(p.l)).join(' '):k==='l'?L[i-1].n+'<small>'+ends(L[i-1])+'</small>':k==='d'?A[i].n+'<small>'+A[i].ls.length+' 条线路设站 · '+A[i].ss.length+' 站</small>':T[i].n+' · '+area(T[i].d)
 tip.style.display='block';tip.style.left=Math.max(3,x+tip.offsetWidth+20>W?x-tip.offsetWidth-12:x+12)+'px';tip.style.top=Math.max(4,y+tip.offsetHeight+18>H?y-tip.offsetHeight-12:y+12)+'px'
}
const points=new Map()
let dragged=false,start
function distance(){let [a,b]=[...points.values()];return Math.hypot(a.x-b.x,a.y-b.y)}
C.onpointerdown=e=>{
 if(e.button!==0)return
 C.setPointerCapture(e.pointerId);tip.style.display='none'
 let p={x:e.offsetX,y:e.offsetY}
 clearTimeout(settleTimer)
 points.set(e.pointerId,p);dragged=points.size>1;start=p;++anim
}
C.onpointermove=e=>{
 let x=e.offsetX,y=e.offsetY
 let p=points.get(e.pointerId)
 if(!p){if(e.pointerType==='mouse'&&!points.size)showTip(x,y);return}
 if(!dragged&&Math.hypot(x-start.x,y-start.y)<4)return
 if(!dragged)manual()
 dragged=true
 if(points.size===2){
  let dist=distance();points.set(e.pointerId,{x,y});let [a,b]=[...points.values()]
  zoom(distance()/Math.max(1,dist),(a.x+b.x)/2,(a.y+b.y)/2)
 }else{X-=(x-p.x)/Z;Y-=(y-p.y)/Z;points.set(e.pointerId,{x,y});panFrame()}
}
C.onpointerup=e=>{
 if(!points.has(e.pointerId))return
 points.delete(e.pointerId)
 if(dragged&&!points.size)settle()
 if(!dragged){let a=hit(e.offsetX,e.offsetY,e.pointerType==='touch');if(a)go(a.k,a.i);else settle()}
}
C.onpointercancel=e=>{points.delete(e.pointerId);settle()}
C.onpointerleave=()=>tip.style.display='none'
C.onwheel=e=>{e.preventDefault();zoom(Math.exp(Math.max(-.45,Math.min(.45,-e.deltaY*.0023))),e.offsetX,e.offsetY)}
bootPainter();panel();resize();new ResizeObserver(resize).observe(C)

