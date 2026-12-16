if(location.protocol==='https:'&&location.hostname.endsWith('.github.io')&&'serviceWorker' in navigator){
 navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>note('离线缓存未就绪，仍可在线使用'))
}
const desktopSize=matchMedia('(min-width:900px)')
const desktop=()=>desktopSize.matches
const tabBar=$('#tabs'),tip=$('#tip'),legend=$('#legend')
$('#logo').innerHTML=brand
sheet.prepend(tabBar)
sheet.append($('#footer'))
$('#map').append(tip,legend,$('#settings'))
$('.views button').insertAdjacentHTML('afterend','<button class="desktop" data-view="network">轨交全景</button>')
$('.controls').insertAdjacentHTML('afterbegin','<button class="desktop" data-view="network" title="返回轨交全景" aria-label="返回轨交全景">'+icon('home')+'</button>')
C.tabIndex=0
C.setAttribute('aria-label','上海轨交地图，拖动或用方向键平移，加减键缩放，长按或右键查位置')
q.placeholder='搜索站名、线路、区或街镇'
const stationMax=Math.max(...A.map(a=>a.ss.length))
function renderOverview(){
 for(const b of tabBar.querySelectorAll('[data-tab]'))b.setAttribute('aria-pressed',b.dataset.tab===tab)
 if(tab==='l'){
  body.innerHTML=L.map((_,i)=>row('l',i+1)).join('')
  return
 }
 body.innerHTML='<div class="stats"><span>行政区</span><span></span><span>线路</span><span>站点</span></div>'+
  sorted.map(i=>{
   const a=A[i]
   return '<button class="stats" '+act('d',i)+'><span>'+swatch(i)+a.n+'</span><span class="meter"><i style="width:'+a.ss.length*100/stationMax+'%;background:'+paint[i]+'"></i></span><span>'+a.ls.length+'</span><strong>'+a.ss.length+'</strong></button>'
  }).join('')+'<p class="muted">按站点数排列，跨区换乘站在两区分别计入。</p>'
}
tabBar.onclick=e=>{
 const b=e.target.closest('[data-tab]')
 if(!b)return
 if(b.dataset.tab==='stars')panel('stars')
 else{tab=b.dataset.tab;render()}
}
$('#layerBtn').onclick=()=>page==='options'?goBack():panel('options')
function pushPage(){
 try{history.pushState({metro:stack.length},'')}catch{}
}
function backPage(){
 cancelTap()
 if(closeProbe())return
 if(stack.length&&history.state?.metro)history.back()
 else back()
}
window.addEventListener('resize',()=>hideTip())
window.addEventListener('popstate',()=>{
 cancelTap()
 closeProbe()
 if(stack.length)back()
})
desktopSize.addEventListener('change',()=>{
 if(searching)main.inert=!desktop()
 else resize()
})
function dismissSearch(){
 if(searching&&desktop()){
  hideFind()
  stack.pop()
 }
}
q.onfocus=()=>{if(desktop()&&!searching)find()}
q.addEventListener('input',()=>{
 if(q.value.startsWith('上海市')){q.value=q.value.slice(3);searchList()}
})
$('#form').addEventListener('submit',()=>{
 if(desktop()&&searching)q.focus()
})
q.addEventListener('keydown',e=>{
 if(e.isComposing)return
 const items=[...results.querySelectorAll('button')]
 const active=items.findIndex(b=>b.classList.contains('focus'))
 if(e.key==='Enter'&&active!==-1){
  e.preventDefault();items[active].click();return
 }
 if(!items.length||!['ArrowDown','ArrowUp'].includes(e.key))return
 e.preventDefault()
 const base=active<0?(results.querySelector('.choose-result')?(e.key==='ArrowDown'?-1:0):0):active
 const index=(base+(e.key==='ArrowUp'?-1:1)+items.length)%items.length
 items.forEach((b,j)=>b.classList.toggle('focus',j===index))
 items[index].scrollIntoView({block:'nearest'})
})
document.addEventListener('pointerdown',e=>{
 hideTip()
 if(!finder.contains(e.target))dismissSearch()
 if(hover){hover=null;draw()}
},true)
document.onkeydown=e=>{
 if(e.isComposing||e.ctrlKey||e.metaKey||e.altKey)return
 if(e.key==='Escape'){
  e.preventDefault()
  if(!closeProbe()&&(searching||page!=='home'))goBack()
  return
 }
 if(e.target===q)return
 if(e.key==='/'){
  e.preventDefault()
  if(searching)q.focus()
  else{closeProbe();find()}
  return
 }
 if(e.target!==C||!['+','=','-','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return
 e.preventDefault()
 cancelTap();closeProbe();interruptMove();hideTip()
 if(!e.key.startsWith('Arrow')){
  zoom(e.key==='-'?1/1.4:1.4,W/2,(H-lift)/2);return
 }
 X+=({ArrowLeft:-1,ArrowRight:1}[e.key]||0)*65/Z
 Y+=({ArrowUp:-1,ArrowDown:1}[e.key]||0)*65/Z
 bound();autoView=false;views('');panFrame();settle()
}
let hoverFrame=0,tipFrame=0
function preview(next){
 if(hover?.k===next?.k&&hover?.i===next?.i)return
 hover=next
 if(!hoverFrame)hoverFrame=requestAnimationFrame(()=>{
  hoverFrame=0
  if(!flight&&!glideFrame&&!points.size)draw()
 })
}
body.addEventListener('pointerover',e=>{
 if(!desktop()||e.pointerType!=='mouse'||flight||glideFrame)return
 const b=e.target.closest('[data-go]')
 if(!b)return
 const [k,i]=b.dataset.go.split(':')
 if(!mode||k==='s')preview({k,i:+i})
})
body.addEventListener('pointerout',e=>{
 const b=e.target.closest('[data-go]')
 if(b&&!b.contains(e.relatedTarget))preview(null)
})
function hideTip(){
 cancelAnimationFrame(tipFrame);tipFrame=0
 tip.hidden=true;C.style.cursor=''
}
function showTip(x,y){
 if(flight||glideFrame||points.size||!probe.hidden||searching)return hideTip()
 if(processing||waiting||hoverFrame){
  tipFrame=requestAnimationFrame(()=>showTip(x,y))
  return
 }
 const item=hit(x,y)
 if(!item?.k)return hideTip()
 const {k,i}=item
 tip.innerHTML=k==='s'?S[i].n+'<small>'+place(S[i])+'</small>'+nums(S[i].pos.map(p=>p.l)):
  k==='l'?L[i-1].n+'<small>'+ends(L[i-1])+'</small>':
  k==='d'?A[i].n+'<small>'+A[i].ls.length+' 条线路设站 · '+A[i].ss.length+' 站</small>':T[i].n+' · '+area(T[i].d)
 C.style.cursor='pointer';tip.hidden=false
 tip.style.left=Math.max(4,x+tip.offsetWidth+22>W?x-tip.offsetWidth-14:x+14)+'px'
 tip.style.top=Math.max(4,y+tip.offsetHeight+22>H?y-tip.offsetHeight-14:y+14)+'px'
}
C.addEventListener('pointermove',e=>{
 if(e.pointerType!=='mouse'||e.buttons||!desktop())return
 const {x,y}=local(e)
 cancelAnimationFrame(tipFrame)
 tipFrame=requestAnimationFrame(()=>{tipFrame=0;showTip(x,y)})
})
C.addEventListener('pointerleave',hideTip)
C.addEventListener('wheel',()=>{closeProbe();hideTip();cancelTap()},{passive:true})
C.addEventListener('contextmenu',e=>{
 if(e.pointerType==='touch'||points.size||searching||!picture)return
 hideTip();cancelTap();closeProbe();interruptMove()
 showProbe(local(e))
})
function syncLegend(){legend.hidden=!layers.rail||!layers.district}
new MutationObserver(syncLegend).observe(head,{childList:true})
syncLegend()
