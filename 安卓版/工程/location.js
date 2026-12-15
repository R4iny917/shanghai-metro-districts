const probe=document.createElement('section'),pin=document.createElement('i')
probe.id='probe';probe.hidden=true;probe.setAttribute('aria-live','polite')
pin.id='mapPoint';pin.hidden=true;pin.setAttribute('aria-hidden','true')
sheet.append(probe);$('#map').append(pin)
const boundaryTest=document.createElement('canvas').getContext('2d')
let pressTimer,probeScroll=0
function pointInfo(x,y){
 const contains=o=>hitbox(x,y,o.box)&&boundaryTest.isPointInPath(o.path,x,y,'evenodd')
 const district=A.findIndex(contains)
 const town=district<0?null:T.find(o=>o.d===district&&contains(o))
 let station=-1,km=Infinity
 S.forEach((s,i)=>{
  for(const p of s.pos){
   const d=Math.hypot(x-p.p[0],y-p.p[1])
   if(d<km){station=i;km=d}
  }
 })
 const distance=km<.05?'不足 50 米':km<.975?'约 '+Math.round(km*20)*50+' 米':'约 '+(km<10?km.toFixed(1):Math.round(km))+' 公里'
 return {district,town,station,distance}
}
function closeProbe(){
 clearTimeout(pressTimer)
 if(probe.hidden)return false
 probe.hidden=pin.hidden=true
 sheet.classList.remove('probing')
 $('#map').style.removeProperty('--lift')
 body.scrollTop=probeScroll
 return true
}
function showProbe(p){
 const {district:d,town,station:i,distance}=pointInfo(...geo(p.x,p.y))
 const placeName=d<0?'未覆盖此处区划':area(d)+(town?' · <span>'+town.n+'</span>':'')
 const symbol=d<0?'':swatch(d)
 probe.innerHTML='<div class="probeHead"><h2>'+symbol+placeName+'</h2><button type="button" id="closeProbe">关闭</button></div>'+
  '<button class="nearby" '+act('s',i)+'><small>图内最近站 · 直线'+distance+'</small><strong class="grow">'+S[i].n+'</strong>'+nums(S[i].pos.map(p=>p.l))+icon('right')+'</button>'
 pin.style.left=p.x+'px';pin.style.top=p.y+'px'
 pin.hidden=false
 openProbe()
}
function openProbe(){
 probeScroll=body.scrollTop
 sheet.classList.add('probing')
 probe.hidden=false
 const offset=wide()?0:Math.max(0,sheet.offsetHeight-homeHeight)
 $('#map').style.setProperty('--lift',offset+'px')
 probe.scrollTop=0
}
function startProbe(e,p){
 clearTimeout(pressTimer)
 if(!picture||searching||(!wide()&&level===2)||points.size!==1||e.button!==0)return
 const id=e.pointerId
 pressTimer=setTimeout(()=>{
  if(!points.has(id)||points.size!==1||document.hidden)return
  cancelTap();touchMoved=true;swipe=null
  showProbe(p)
 },520)
}
C.addEventListener('contextmenu',e=>e.preventDefault())
C.addEventListener('pointermove',e=>{
 if(!points.has(e.pointerId))return
 const p=local(e)
 if(Math.hypot(p.x-first.x,p.y-first.y)>=6){
  if(closeProbe()){autoView=false;views('')}
 }else if(!probe.hidden)e.stopImmediatePropagation()
},true)
for(const name of ['pointerup','pointercancel','lostpointercapture'])C.addEventListener(name,()=>clearTimeout(pressTimer))
document.addEventListener('pointerdown',e=>{
 if(e.target!==C&&!probe.contains(e.target))closeProbe()
},true)
probe.onclick=closeProbe
window.addEventListener('resize',closeProbe)
document.addEventListener('visibilitychange',closeProbe)
