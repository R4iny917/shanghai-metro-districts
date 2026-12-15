const main=$('main'),head=$('#head'),sheet=$('#sheet'),body=$('#body'),finder=$('#finder'),q=$('#q'),results=$('#results')
const moreIcons={settings:'M4 7h6m4 0h6M4 17h10m4 0h2M14 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M19 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',star:'M12 2l3 6.3 7 .9-5.1 5 1.3 7-6.2-3.4-6.2 3.4 1.3-7-5.1-5 7-.9z',line:'M5 6a2.6 2.6 0 1 0 5.2 0 2.6 2.6 0 1 0-5.2 0M14 18a2.6 2.6 0 1 0 5.2 0 2.6 2.6 0 1 0-5.2 0M10.2 6H18a3 3 0 1 1 0 6H6a3 3 0 1 0 0 6h8',district:'M2 6l6-3 8 3 6-3v15l-6 3-8-3-6 3zM8 3v15m8-12v15',down:'M6 9l6 6 6-6'}
Object.assign(icons,moreIcons)
$$('[data-i]').forEach(e=>e.outerHTML=icon(e.dataset.i))
const brand='<svg class="brand" viewBox="0 0 44 44" aria-hidden="true"><g fill="none" stroke-width="3.3" stroke-linecap="round"><path d="M10 34V21Q10 14 17 14H34" stroke="#FFDA60"/><path d="M17 34V25Q17 21 21 21H26Q33 21 33 14V9" stroke="white"/><path d="M24 34V31Q24 28 27 28H35" stroke="#70e1c6"/></g><circle cx="17" cy="14" r="3" fill="white"/><circle cx="17" cy="25" r="4" fill="white"/><circle cx="17" cy="25" r="1.8" fill="#1555a2"/></svg>'
const read=(name,empty)=>{try{return JSON.parse(localStorage.getItem('metro.'+name))??empty}catch{return empty}}
function put(name,value){try{localStorage.setItem('metro.'+name,JSON.stringify(value));return true}catch{return false}}
let saved=read('stars',[]),recent=read('recent',[]),big=read('big',false),toastId
function note(msg){clearTimeout(toastId);$('#toast').textContent=msg;toastId=setTimeout(()=>$('#toast').textContent='',2100)}
const wide=()=>innerWidth>=760
const swatch=i=>`<i class="district" style="background:${paint[i]}"></i>`
const nums=ls=>`<span class="nums">${ls.map(badge).join('')}</span>`
const title=(k,i)=>k==='d'?area(i):k==='s'?S[i].n:k==='l'?L[i-1].n:T[i].n
const row=(k,i,hint='')=>{
 const t=title(k,i)
 const mark=k==='s'?nums(S[i].pos.map(p=>p.l)):k==='l'?badge(i):swatch(k==='d'?i:T[i].d)
 let sub=hint||(k==='l'?ends(L[i-1]):k==='d'?A[i].ls.length+' 条线路 · '+A[i].ss.length+' 个站点':k==='s'?place(S[i]):area(T[i].d))
 return `<button class="row" ${act(k,i)}>${k==='s'?'':mark}<span class="grow">${t}<small>${sub}</small></span>${k==='s'?mark:''}${icon('right')}</button>`
}
const links=ids=>`<div class="chips">${ids.map(j=>`<button ${act('s',j)}>${stopName(j)}</button>`).join('')}</div>`
const band=(d,txt)=>`<button class="band" style="--bg:${mix(paint[d],.41)}" ${d===16?'disabled':act('d',d)}>${swatch(d)}${area(d)}<small>${txt}</small>${d!==16?icon('right'):''}</button>`
const pageTitles={lines:'查线路',districts:'看各区',stars:'常用站',options:'地图设置',help:'使用帮助'}
let page='home',level=0,slice=-1,ready=false,searching=false,stack=[],autoView=true
let height=0,homeHeight=0,shown=0,lift=0
const root=document.documentElement
const homeButtons=`<div class="homeMenu"><button data-page="lines">${icon('line')}查线路</button><button data-page="districts">${icon('district')}看各区</button><button data-page="stars">${icon('star')}常用站</button></div>`
function districtDetail(){
 let t=mode==='t'?T[sel]:null,d=t?t.d:sel
 let ids=addr(d,t?.n),ls=lineIds(ids,d,t?.n)
 let h=`<div class="summary"><h2>${swatch(d)}${title(mode,sel)}</h2><p>${t?area(d)+'　':''}${ls.length} 条线路设站 · ${ids.length} 个站点</p></div>`
 if(t)h+=band(d,'查看全区')
 if(!ids.length)h+='<div class="note">这里没有本图收录的运营车站。'+(d===11?'金山铁路未计入。':'')+'</div>'
 for(let i of ls){
  let ss=L[i-1].ids.filter(j=>pos(j,i).d===d&&(!t||pos(j,i).t===t.n))
  h+=row('l',i,'本区段 '+ss.length+' 站')+links(ss)
 }
 if(!t){
  let pass=L.filter(l=>l.passby.some(p=>p.d===d))
  if(pass.length)h+='<h3>经过本区，未设站</h3>'+pass.map(l=>row('l',L.indexOf(l)+1)).join('')
 }
 return h
}
function lineDetail(){
 let l=L[sel-1],routes=l.routes.map(r=>r.slice())
 let h=`<div class="summary"><h2>${badge(sel)}${l.n}</h2><p>${ends(l)}<br>${l.ids.length} 站 · 在上海 ${l.ds.filter(d=>d!==16).length} 个区设站${l.ds.includes(16)?'，另至昆山':''}</p></div>`
 h+='<div class="segments">'+l.ds.map(d=>`<button data-slice="${d}" style="--bg:${mix(paint[d],.54)}">${area(d).replace('浦东新区','浦东').replace(/区$/,'')} ${l.ids.filter(j=>pos(j,sel).d===d).length}站</button>`).join('')+'<button data-slice="-1">全线</button></div>'
 if(l.passby.length)h+='<p class="muted">另途经'+l.passby.map(p=>area(p.d)).join('、')+'，未设站。</p>'
 if(sel===11)routes[1]=routes[1].slice(0,routes[1].indexOf(routes[0].find(j=>routes[1].includes(j)))+1).reverse()
 else if(routes[1])routes[1]=routes[1].slice(routes[1].findLastIndex(j=>routes[0].includes(j)))
 for(let [index,r] of routes.entries()){
  if(index)h+='<h3>支线 · 从'+stopName(r[0])+'分岔</h3>'
  let groups=[]
  for(let j of r){
   let p=pos(j,sel)
   if(p.d!==groups[groups.length-1]?.d)groups.push({d:p.d,ss:[]})
   groups[groups.length-1].ss.push(j)
  }
  for(let {d,ss} of groups){
   h+=band(d,ss.length+' 站')
   for(let j of ss)h+=`<button class="station" style="--color:${l.color}" ${act('s',j)}><i></i><span class="grow">${stopName(j)}</span>${nums(S[j].pos.filter(p=>p.l!==sel).map(p=>p.l))}</button>`
  }
 }
 if(sel===4)h+='<p class="note">下一站回到宜山路。</p>'
 return h
}
function stationDetail(){
 let s=S[sel],ds=unique(s.pos.map(p=>p.d)),star=saved.includes(s.n)
 let h=`<div class="summary"><h2><span class="grow">${s.n}</span><button id="save" class="save" aria-pressed="${star}">${icon('star')}${star?'已收藏':'收藏'}</button></h2><p>${place(s)}</p>${nums(s.pos.map(p=>p.l))}</div>`
 let near=unique(s.pos.flatMap(p=>p.near)).filter(i=>!ds.includes(i))
 if(ds.length>1||near.length)h+='<p class="note">'+(ds.length>1?'不同线路的站台分属两个区。':'本站靠近'+near.map(area).join('、')+'的区界。')+'出入口可能在另一个区。</p>'
 for(let p of s.pos){
  h+=row('l',p.l,area(p.d)+' · '+p.t)
  let adj=unique(L[p.l-1].routes.flatMap(r=>{let i=r.indexOf(sel);return i<0?[]:[r[i-1]??(p.l===4?r[r.length-1]:null),r[i+1]??(p.l===4?r[0]:null)]})).filter(j=>j!=null)
  h+='<div class="muted">相邻车站</div>'+links(adj)
 }
 for(let d of ds){
  h+=band(d,'查看所在区')
  for(let t of unique(s.pos.filter(p=>p.d===d).map(p=>p.t))){
   let j=T.findIndex(x=>x.n===t&&x.d===d)
   if(j>=0)h+=row('t',j,'查看街镇范围')
  }
 }
 let other=S.findIndex((x,j)=>sel!==j&&stopName(j)===stopName(sel))
 if(other!==-1)h+='<h3>同名的另一座车站</h3>'+row('s',other)
 return h
}
const whichStation=n=>S.findIndex(s=>s.n===n)
function savedRows(items){return items.map(whichStation).filter(i=>i>=0).map(i=>row('s',i)).join('')}
function options(){
 return [['big','特大字','同时放大菜单和地图文字'],['district','行政区划'],['rail','地铁线路和车站'],['names','车站名称'],['town','街道和镇','放大地图后显示边界和名称'],['ring','内环、中环、外环']].map(([k,t,sub])=>`<label class="option"><span>${t}${sub?'<br><small>'+sub+'</small>':''}</span><input type="checkbox" data-setting="${k}" ${(k==='big'?big:layers[k])?'checked':''}></label>`).join('')+'<button class="row" data-page="help"><span class="grow">使用帮助和数据来源</span>'+icon('right')+'</button><button class="link" id="restore">恢复默认设置</button>'
}
const help=`<h3>找车站</h3><p>点上方搜索框，输入站名的一部分即可。选中车站可以看所在区、街镇和相邻站。点“收藏”后，下次在“常用站”里找。</p><h3>看线路和各区</h3><p>点“查线路”选一条线，再点彩色区名看这一段。也可以点“看各区”查一个区有哪些站。</p><h3>看大图</h3><p>点加减号放大、缩小。双击地图也能放大。点“全市”看全图，点“市中心”回到市中心。上下拖动面板顶端的横条，可以多看地图或多看列表。</p><h3>图例</h3><p>不同颜色的地块代表各区，虚线是区界。粗黑边圆点表示多线车站，黄紫交替的线是 3、4 号线共线段。</p><h3>家庭版</h3><p>连着家里的 Wi-Fi，用浏览器菜单添加到主屏幕。常用站和最近看过的站只存在本机浏览器。电脑休眠或离开家庭网络后，已打开的地图仍可操作，重新加载需要连回家中电脑。</p><h3>地图说明</h3><p class="muted">2026 年 12 月 13 日线网，含 1 至 18 号线、浦江线、磁浮线和市域机场线，不含金山铁路、有轨电车和未开通线路。共 418 个去重站点，包含昆山 3 站。按各线站台位置估算街镇和行政区，跨区站可分别计入，出入口可能在别的区。图中换乘标记不保证站内连通。仅供地理参考，乘车请以车站公告为准。</p><p class="muted">站名参考上海地铁、高德地铁图。边界、轨道、水系来自 <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap 贡献者</a>，使用 ODbL 许可，由 Geofabrik、OpenStreetMap 和 OpenFreeMap 提供。</p>`
function render(){
 let home=page==='home',detail=page==='detail'
 main.toggleAttribute('data-home',home)
 let caption=detail?(level?({d:'区内车站',s:'车站详情',t:'街镇车站',l:'沿线各站'})[mode]:title(mode,sel)):pageTitles[page]
 head.innerHTML=home?`<h1>${brand}上海轨交地图</h1><button data-page="help">${icon('info')}帮助</button>`:`<button data-back class="back">${icon('back')}返回</button><h2>${caption}</h2>${detail&&!wide()?`<button id="more">${level===2?'收起':'展开'}${icon(level===2?'down':'up')}</button>`:'<button data-home>首页</button>'}`
 if(home)body.innerHTML=homeButtons+(wide()?'<h3>常用站</h3>'+(savedRows(saved)||'<p class="muted">找到车站后点收藏，就能在这里直接打开。</p>')+'<h3>常用地点</h3>'+savedRows(['人民广场','徐家汇','虹桥火车站','陆家嘴']):'')
 if(detail)body.innerHTML=mode==='s'?stationDetail():mode==='l'?lineDetail():districtDetail()
 if(page==='lines')body.innerHTML=L.map((l,i)=>row('l',i+1)).join('')
 if(page==='districts')body.innerHTML=A.map((a,i)=>row('d',i)).join('')+'<p class="muted">跨区站点按站台所在区分别计入。</p>'
 const unsaved=recent.filter(n=>!saved.includes(n));  if(page==='stars')body.innerHTML=(savedRows(saved)||'<p class="note">点车站名称，再点“收藏”，下次就能在这里找到它。</p><button class="link" data-find>去查车站</button>')+(unsaved.length?'<h3>最近看过</h3>'+savedRows(unsaved)+'<button class="link" id="clear">清除最近记录</button>':'')
 if(page==='options')body.innerHTML=options()
 if(page==='help')body.innerHTML=help
 body.scrollTop=0
 $$('.segments button').forEach(b=>b.classList.toggle('chosen',+b.dataset.slice===slice))
}
const points=new Map()
let touchMoved=false,first,lastTap,delayed
const cityBox=[-61,-73,63,61],centralBox=[-10,-11,10,11]
const views=v=>{$$('[data-view]').forEach(b=>b.classList.toggle('on',b.dataset.view===v))}
function heightAt(l){
 if(wide())return height-82
 if(page==='home')return homeHeight
 if(!l)return 79
 if(l===2)return height-82
 return Math.min(height-88,Math.max(231,height*.355))
}
function heightSet(h){
 shown=h;lift=wide()?0:h-homeHeight
 root.style.setProperty('--drop',h+'px')
 root.style.setProperty('--lift',lift+'px')
 main.dataset.level=level
}
function sheetTo(l,refit=true){
 let old=lift,scroll=body.scrollTop
 level=l;render();heightSet(heightAt(level))
 if(l!==0)body.scrollTop=scroll
 if(!refit)return
 if(autoView)fitCurrent()
 else{Y+=(lift-old)/2/Z;translatePicture();settle()}
}
function target(){
 if(mode==='s'){
  let [x,y]=S[sel].p
  return [x-1.48,y-1.4,x+1.48,y+1.4]
 }
 if(mode==='l'){
  let l=L[sel-1]
  if(slice<0)return l.box
  let [x,y,u,v]=bounds(l.ids.map(j=>pos(j,sel)).filter(p=>p.d===slice).map(p=>p.p))
  return [x-.84,y-.84,u+.84,v+.84]
 }
 if(mode==='d')return A[sel].box
 if(mode==='t')return T[sel].box
 return view==='city'?cityBox:centralBox
}
function fitCurrent(){
 let [x,y,u,v]=target()
 let top=wide()?18:$('#bar').getBoundingClientRect().bottom+16
 let bottom=wide()?94:Math.max(0,lift)+96
 let avail=Math.max(100,H-bottom-top),pad=W<600?18:38
 if(!mode&&view==='center'&&W<600)pad=13
 Z=Math.max(.7,Math.min(205,(W-pad*2)/(u-x||1),avail/(v-y||1)))
 X=(x+u)/2;Y=(y+v)/2+(bottom-top)/(2*Z)
 autoView=true;views(mode?'':view)
 draw()
}
function resize(){
 if(searching)return
 root.classList.toggle('large',big)
 height=main.clientHeight;homeHeight=wide()?0:height-$('#map').clientHeight
 let w=C.clientWidth,h=C.clientHeight
 if(!w||!h)return
 let changed=w!==W||h!==H
 W=w;H=h;ratio=Math.min(2.25,devicePixelRatio||1)
 heightSet(heightAt(level))
 if(changed&&ready)render()
 if(!ready||autoView&&level!==2)fitCurrent()
 else draw()
 ready=true
}
const camera=()=>({mode,sel,view,page,level,slice,X,Y,Z,autoView,scroll:body.scrollTop})
function remember(){
 stack.push(camera())
 if(stack.length>60)stack.shift()
 try{history.pushState({step:stack.length},'')}catch{}
}
function hideFind(){
 q.blur();finder.hidden=true;searching=false;main.inert=false
}
function back(){
 if(searching)hideFind()
 const prev=stack.pop()
 if(!prev){home();return}
 ;({mode,sel,view,page,level,slice,X,Y,Z,autoView}=prev)
 resize();render();body.scrollTop=prev.scroll
 views(autoView&&!mode?view:'')
}
function goBack(){
 if(stack.length&&history.state?.step)history.back()
 else back()
}
window.addEventListener('popstate',back)
function home(v='center'){
 hideFind();page='home';level=0;mode='';sel=-1;slice=-1;view=v
 stack=[];autoView=true;render();resize()
}
function panel(k){
 remember();page=k;level=2
 render();heightSet(heightAt(2))
}
function select(k,i){
 if(searching){hideFind();resize()}else remember()
 page='detail';level=1;mode=k;sel=i;slice=-1
 layers.district=true;layers.rail=true
 if(k==='t')layers.town=true
 if(k==='s'){
  layers.names=true
  let n=S[i].n
  recent=[n,...recent.filter(a=>a!==n)].slice(0,6)
  put('recent',recent)
 }
 render();heightSet(heightAt(1));fitCurrent()
}
function find(){
 remember();searching=true;main.inert=true;finder.hidden=false;q.value='';searchList();q.focus()
}
const aliases={'浦东南路(2号线)':['东昌路'],'国家会展中心(2号线)':['徐泾东'],'国家会展中心(17号线)':['诸光路'],'上海松江站':['松江南站'],'浦东1号2号航站楼':['浦东机场','浦东国际机场'],'虹桥2号航站楼':['虹桥机场'],'虹桥1号航站楼':['虹桥机场'],'市域机场线':['机场联络线'],'人民广场':['人广']}
function searchList(){
 let s=q.value.normalize('NFKC').replace(/\s+/g,'').replace('上海地铁','').replace('地铁','')
 if(!s){
  results.innerHTML=(saved.length?'<h3>常用站</h3>'+links(saved.map(whichStation).filter(i=>i>=0)):'')+(recent.some(n=>!saved.includes(n))?'<h3>最近看过</h3>'+savedRows(recent.filter(n=>!saved.includes(n)).slice(0,3)):'')+'<h3>常查车站</h3>'+savedRows(['人民广场','徐家汇','虹桥火车站','上海火车站','陆家嘴','浦东1号2号航站楼'])
  return
 }
 let ms=[]
 for(let [k,arr] of [['s',S],['l',L],['d',A],['t',T]])arr.forEach((v,j)=>{
  let i=k==='l'?j+1:j,n=v.n
  let names=[n,...(aliases[n]||[])]
  if(k==='s')names.push(stopName(i)+'站',short(n))
  if(k==='l'&&i<=18)names.push(''+i,i+'线')
  if(k==='d')names.push(n.replace('浦东新区','浦东').replace(/区$/,''))
  if(names.some(x=>x.includes(s)))ms.push([k,i,names.includes(s)?0:names.some(x=>x.startsWith(s))?1:2])
 })
 ms.sort((a,b)=>a[2]-b[2])
 results.innerHTML=ms.map(([k,i])=>row(k,i)).join('')||'<p class="note">没找到，试试输入站名里的两个字，或输入线路数字。</p>'
 results.scrollTop=0
}
q.oninput=searchList
$('#form').onsubmit=e=>{e.preventDefault();if(q.value.trim())results.querySelector('button')?.click()}
function refreshPanel(){let p=body.scrollTop;render();body.scrollTop=p}
document.onclick=e=>{
 const b=e.target.closest('button')
 if(!b)return
 cancelTap()
 let d=b.dataset
 if(d.go){let [k,i]=d.go.split(':');select(k,+i)}
 else if(d.page)panel(d.page)
 else if('home'in d)home()
 else if('back'in d)goBack()
 else if(b.id==='search'||'find'in d)find()
 else if(d.view)home(d.view)
 else if(b.id==='more')sheetTo(level===2?1:2)
 else if(b.id==='save'){
  let n=S[sel].n,on=!saved.includes(n)
  saved=on?[n,...saved]:saved.filter(x=>x!==n)
  note(put('stars',saved)?on?'已加入常用站':'已取消收藏':'浏览器无法保存，关闭后会清空')
  refreshPanel()
 }
 else if(d.slice!=null){
  slice=+d.slice
  let sc=body.scrollTop
  level=1;render();heightSet(heightAt(1));body.scrollTop=sc;fitCurrent()
 }
 else if(b.id==='clear'){recent=[];put('recent',recent);refreshPanel()}
 else if(b.id==='restore'){
  Object.assign(layers,{rail:true,district:true,town:true,names:true,ring:false})
  big=false;put('big',big);refreshPanel();resize();note('已恢复默认设置')
 }
 else if(b.id==='plus'||b.id==='minus')zoom(b.id==='plus'?1.6:1/1.6,W/2,(H-lift)/2)
 else if(b.id==='fresh')location.reload()
}
document.onchange=e=>{
 let k=e.target.dataset.setting
 if(!k)return
 if(k==='big'){big=e.target.checked;put('big',big);resize();refreshPanel()}
 else{
  layers[k]=e.target.checked
  if(!layers.district&&!layers.rail){layers[k==='district'?'rail':'district']=true;refreshPanel()}
  if(k==='names'&&layers.names||k==='town'&&layers.town){layers[k==='names'?'rail':'district']=true;refreshPanel()}
  draw()
 }
}
document.onkeydown=e=>{if(e.key==='Escape'&&(searching||page!=='home'))goBack()}
let handleStart
for(let el of [$('#grip'),head]){
 el.onpointerdown=e=>{
  if(e.target.closest('button')||wide()||page==='home')return
  el.setPointerCapture(e.pointerId);sheet.classList.add('moving')
  handleStart=[e.clientY,shown,performance.now()]
 }
 el.onpointermove=e=>{
  if(!handleStart||!el.hasPointerCapture(e.pointerId))return
  heightSet(Math.max(heightAt(0),Math.min(heightAt(2),handleStart[1]+handleStart[0]-e.clientY)))
 }
 el.onpointerup=el.onpointercancel=e=>{
  if(!handleStart)return
  let [y,h,t]=handleStart,delta=y-e.clientY
  sheet.classList.remove('moving');handleStart=null;heightSet(h)
  if(page!=='detail'){
   if(delta< -40)goBack()
   return
  }
  let l=Math.abs(delta)<7?(level===2?1:2):Math.abs(delta)>34&&performance.now()-t<400?Math.max(0,Math.min(2,level+Math.sign(delta))):[0,1,2].sort((a,b)=>Math.abs(heightAt(a)-h-delta)-Math.abs(heightAt(b)-h-delta))[0]
  sheetTo(l)
 }
}
function cancelTap(){clearTimeout(delayed);lastTap=null}
function bound(){
 X=Math.max(-60,Math.min(64,X));Y=Math.max(-73,Math.min(60,Y))
}
function zoom(f,x,y,a=x,b=y){
 let [u,v]=geo(a,b)
 Z=Math.min(420,Math.max(Math.min((W-28)/126,(H-130)/136),Z*f))
 X=u-(x-W/2)/Z;Y=v-(y-H/2)/Z;bound()
 autoView=false;views('');panFrame();updateScale();settle(90)
}
function gesture(){
 let [a,b]=points.values()
 return [(a.x+b.x)/2,(a.y+b.y)/2,Math.hypot(a.x-b.x,a.y-b.y)||1]
}
function local(e){let b=C.getBoundingClientRect();return {x:e.clientX-b.left,y:e.clientY-b.top}}
C.onpointerdown=e=>{
 if(e.button!==0)return
 C.setPointerCapture(e.pointerId)
 let p=local(e)
 if(!points.size){touchMoved=false;first=p}
 points.set(e.pointerId,p)
 if(points.size>1){touchMoved=true;cancelTap()}
 clearTimeout(settleTimer)
}
C.onpointermove=e=>{
 let old=points.get(e.pointerId)
 if(!old)return
 let p=local(e)
 if(!touchMoved&&Math.hypot(p.x-first.x,p.y-first.y)<6)return
 if(!touchMoved){touchMoved=true;cancelTap();autoView=false;views('')}
 let prev=points.size===2?gesture():null
 points.set(e.pointerId,p)
 if(prev){let [x,y,d]=gesture();zoom(d/prev[2],x,y,prev[0],prev[1])}
 else if(points.size===1){X-=(p.x-old.x)/Z;Y-=(p.y-old.y)/Z;bound();panFrame()}
}
C.onpointerup=e=>{
 if(!points.has(e.pointerId))return
 points.delete(e.pointerId)
 if(points.size)return
 if(touchMoved){settle();return}
 let {x,y}=local(e)
 if(page!=='home'&&page!=='detail'){goBack();return}
 if(level===2&&!wide()){sheetTo(1);return}
 if(lastTap&&performance.now()-lastTap.time<290&&Math.hypot(x-lastTap.x,y-lastTap.y)<38){
  cancelTap();zoom(1.85,x,y);return
 }
 cancelTap()
 lastTap={x,y,time:performance.now()}
 let item=hit(x,y,true)
 delayed=setTimeout(()=>{if(item)select(item.k,item.i);lastTap=null},265)
}
C.onpointercancel=e=>{points.delete(e.pointerId);cancelTap();if(!points.size)settle()}
C.onwheel=e=>{e.preventDefault();zoom(Math.exp(Math.max(-.45,Math.min(.45,-e.deltaY*.0025))),e.offsetX,e.offsetY)}
let initialVersion='',checking=false
async function checkUpdate(){
 if(location.protocol==='file:'||checking||document.hidden)return
 checking=true
 try{
  let r=await fetch('/version',{cache:'no-store'})
  if(!r.ok)return
  let code=await r.text()
  if(initialVersion&&code!==initialVersion)$('#fresh').hidden=false
  else initialVersion=code
 }catch{}finally{checking=false}
}
document.addEventListener('visibilitychange',checkUpdate)
setInterval(checkUpdate,60000);checkUpdate()
bootPainter();view='center';render();resize()
let pendingResize
new ResizeObserver(()=>{clearTimeout(pendingResize);pendingResize=setTimeout(()=>{if(!searching&&(W!==C.clientWidth||H!==C.clientHeight||height!==main.clientHeight))resize()},80)}).observe(main)

