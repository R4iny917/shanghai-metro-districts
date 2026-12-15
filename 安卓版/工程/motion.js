const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)')
const overview=document.createElement('canvas')
overview.className='overview'
$('#raster').before(overview)
const world={camera:[2020,2040,0,0,12,1],padX:0,padY:0}
let worldKey='',flight=null,discardThrough=0

function prepareOverview(){
 const key=[layers.district,layers.rail,layers.ring].join('/')
 if(key===worldKey)return
 worldKey=key
 const job={...world,overview:true,box:[],state:['',-1,null,{...layers,bare:true}]}
 if(painter){painter.postMessage(job);return}
 const [w,h]=job.camera
 overview.width=w;overview.height=h
 const g=overview.getContext('2d',{alpha:false})
 g.fillStyle='#edf0ed';g.fillRect(0,0,w,h)
 g.translate(w/2,h/2);g.scale(12,12)
 g.lineWidth=.13;g.strokeStyle='#3e5e73'
 A.forEach((a,i)=>{g.fillStyle=layers.district?mix(paint[i],.46):'#fafbf8';g.fill(a.path,'evenodd');if(layers.district)g.stroke(a.path)})
 g.fillStyle='#99d2ea';for(let w of waters)g.fill(w.path,'evenodd')
 g.strokeStyle='#8ecfe5';g.lineWidth=.22;g.stroke(river)
 if(layers.rail)for(let l of L){g.strokeStyle=l.color;g.lineWidth=.27;g.stroke(l.path)}
}
function transfer(canvas,image){
 canvas.width=image.width;canvas.height=image.height
 canvas.getContext('2d',{alpha:false}).drawImage(image,0,0)
 image.close()
}
function storeOverview({job,image}){
 if(!job.id){transfer(overview,image);return}
 if(!flight||flight.id!==job.id||flight.progress>.57){image.close();return}
 const el=document.createElement('canvas')
 el.className='bridge'
 transfer(el,image)
 el.style.width=job.camera[0]+'px';el.style.height=job.camera[1]+'px'
 el.style.opacity=0
 overview.after(el)
 flight.bridge={el,job,arrival:flight.progress}
}
function prepareBridge(f){
 if(!painter)return
 const mid=f.at(.5)[2]
 const maximum=Math.max(f.position[2],Z)
 if(maximum<32||maximum/mid<1.22)return
 let l=Infinity,r=-Infinity,top=Infinity,bottom=-Infinity
 for(let n=0;n<=16;n++){
  const [x,y,z]=f.at(n/16)
  l=Math.min(l,x-W*.52/z);r=Math.max(r,x+W*.52/z)
  top=Math.min(top,y-H*.52/z);bottom=Math.max(bottom,y+H*.52/z)
 }
 const zoom=Math.min(mid*1.15,1700/Math.max(r-l,bottom-top))
 if(zoom<14)return
 const w=Math.ceil((r-l)*zoom),h=Math.ceil((bottom-top)*zoom)
 const d=Math.min(2,ratio,1900/Math.max(w,h))
 const state=[mode,sel,null,{...layers,big,bare:maximum/zoom>3.6}]
 painter.postMessage({id:f.id,overview:true,camera:[w,h,(l+r)/2,(top+bottom)/2,zoom,d],padX:0,padY:0,box:[],state})
}
const ease=t=>t*t*(3-2*t)
const fade=t=>ease(Math.min(1,Math.max(0,t)))
function route(a,b){
 const dx=b[0]-a[0],dy=b[1]-a[1],u=1/a[2],v=1/b[2]
 const d=1.45*Math.hypot(dx/W,dy/H)
 const length=Math.acosh(Math.max(1,(u*u+v*v+d*d)/(2*u*v)))
 if(length<.018)return null
 const total=Math.sinh(length),duration=Math.round(285+395*(1-Math.exp(-length*.68)))
 function at(t){
  if(t<=0)return a
  if(t>=1)return b
  const k=ease(t)*length
  const left=v*Math.sinh(length-k),right=u*Math.sinh(k)
  const p=right/(left+right)
  return [a[0]+dx*p,a[1]+dy*p,(left+right)/(u*v*total)]
 }
 return {duration,at}
}
function placeLayer(node,job,pos){
 const [w,h,cx,cy,z]=job.camera,[x,y,scale]=pos,k=scale/z
 const left=W*.5+(cx-x)*scale-(w*.5+job.padX)*k
 const top=H*.5+(cy-y)*scale-(h*.5+job.padY)*k
 node.style.transform='translate3d('+left+'px,'+top+'px,0) scale('+k+')'
 const margin=Math.min(-left/W,-top/H,(left+(w+2*job.padX)*k-W)/W,(top+(h+2*job.padY)*k-H)/H)
 return fade(margin/.13)*fade((2.15-k)/.85)
}
function drawMotion(f,t){
 const pos=f.position=f.at(t)
 if(f.bridge){
  const {el,job,arrival}=f.bridge
  placeLayer(el,job,pos)
  el.style.opacity=fade((t-arrival)/.105)
 }
 placeLayer(overview,world,pos)
 const start=placeLayer(front,picture,pos)
 let incoming=0
 if(f.next){
  const coverage=placeLayer(f.next,f.frame.job,pos)
  incoming=coverage*fade((t-.14)/.46)*fade((t-f.arrival)/Math.min(.22,1-f.arrival||.01))
  f.next.style.opacity=incoming
 }
 const outgoing=start*(1-fade((t-.31)/.4)*incoming)
 front.style.opacity=outgoing
 f.useNext=incoming*(1-outgoing)>outgoing
}
function stepMotion(now){
 const f=flight
 if(!f)return
 if(f.start===null)f.start=now
 const t=f.progress=Math.max(0,Math.min(1,(now-f.start)/f.duration))
 drawMotion(f,t)
 if(t===1){if(f.next)endMotion(true);return}
 f.raf=requestAnimationFrame(stepMotion)
}
function receiveMotion(m){
 if(m.job.id<=discardThrough){if(m.image&&m.image.close)m.image.close();return true}
 const f=flight
 if(!f)return false
 if(m.job.id!==f.id){if(m.image&&m.image.close)m.image.close();return true}
 const el=f.next=document.createElement('div')
 el.className='arrival'
 el.style.opacity=0
 setTiles(m.image,el)
 if(m.image.close)m.image.close()
 f.frame={job:m.job,markers:m.markers,labels:m.labels}
 f.arrival=f.progress
 front.before(el)
 if(f.progress>=1)endMotion(true)
 return true
}
function endMotion(done){
 const f=flight
 if(!f)return
 flight=null
 cancelAnimationFrame(f.raf)
 if(f.bridge)f.bridge.el.remove()
 if(!done){
  discardThrough=Math.max(discardThrough,f.id)
  ;[X,Y,Z]=f.position
 }
 if(f.next&&(done||f.useNext)){
  front.remove();front=f.next;front.id='raster';front.className=''
  picture=f.frame.job;labels=f.frame.labels;markers=f.frame.markers
 }else if(f.next)f.next.remove()
 main.classList.remove('flying')
 if(done){
  present(f.frame)
 }else{
  placeLayer(front,picture,[X,Y,Z])
  updateScale()
 }
}
let glideFrame=0,swipe=[]
function stopGlide(){
 if(!glideFrame)return false
 cancelAnimationFrame(glideFrame)
 glideFrame=0
 settle()
 return true
}
function sampleSwipe(e){
 const t=e.timeStamp
 while(swipe.length&&t-swipe[0].t>95)swipe.shift()
 swipe.push({t,x:e.clientX,y:e.clientY})
}
function glide(e){
 if(reduceMotion.matches||document.hidden||swipe.length<2)return false
 const first=swipe[0],last=swipe[swipe.length-1],pause=e.timeStamp-last.t
 const dt=Math.max(16,last.t-first.t+Math.max(0,pause-12))
 const dx=last.x-first.x,dy=last.y-first.y,d=Math.hypot(dx,dy)
 const speed=Math.min(1.9,d/dt)
 if(pause>58||d<12||speed<.32)return false
 const duration=Math.min(355,85+speed*155)
 const distance=Math.min(speed*duration/3,Math.min(W,H)*.42)
 const x=X,y=Y,z=Z,start=performance.now()
 function step(now){
  const t=Math.min(1,Math.max(0,(now-start)/duration))
  const k=distance*(1-(1-t)**3)/(d*z)
  X=x-dx*k;Y=y-dy*k;bound();panFrame()
  if(t<1)glideFrame=requestAnimationFrame(step)
  else{glideFrame=0;settle(0)}
 }
 glideFrame=requestAnimationFrame(step)
 return true
}
document.addEventListener('pointerdown',e=>{if(e.target!==C)stopGlide()},true)
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopGlide()})
function interruptMove(){
 if(stopGlide())return true
 if(!flight)return false
 endMotion(false)
 autoView=false;views('')
 draw()
 return true
}
let lastOpenLift=0
function moveMap(x,y,z,smooth=true){
 stopGlide()
 endMotion(false)
 const path=smooth&&!points.size&&picture&&!reduceMotion.matches&&!document.hidden&&route([X,Y,Z],[x,y,z])
 X=x;Y=y;Z=z
 if(!path){draw();return}
 clearTimeout(settleTimer)
 flight={...path,id:jobId+1,start:null,position:path.at(0),progress:0}
 main.classList.add('flying')
 overview.style.display='block'
 drawMotion(flight,0)
 flight.raf=requestAnimationFrame(stepMotion)
 draw()
 if(flight)prepareBridge(flight)
}
function fitCurrent(smooth=true){
 const [x,y,u,v]=target()
 const top=wide()?18:$('#bar').getBoundingClientRect().bottom+16
 let bottom=wide()?94:Math.max(0,lift)+96
 if(lineFocus){
  const controls=Math.min($('.controls').getBoundingClientRect().top,$('.views').getBoundingClientRect().top)
  bottom=Math.max(bottom,C.getBoundingClientRect().bottom-controls+12)
 }
 const avail=Math.max(lineFocus?60:100,H-bottom-top),pad=W<600?(!mode&&view==='center'?13:18):38
 const z=Math.max(.7,Math.min(205,(W-pad*2)/(u-x||1),avail/(v-y||1)))
 autoView=true;views(mode?'':view)
 moveMap((x+u)/2,(y+v)/2+(bottom-top)/(2*z),z,smooth)
}
function resize(smooth=false,restore=null){
 if(searching)return
 const moving=!!flight
 root.classList.toggle('large',big)
 height=main.clientHeight;homeHeight=wide()?0:height-$('#map').clientHeight
 const w=C.clientWidth,h=C.clientHeight
 if(!w||!h)return
 const changed=w!==W||h!==H
 W=w;H=h;ratio=Math.min(2.25,devicePixelRatio||1)
 heightSet(heightAt(level))
 if(changed&&ready)render()
 if(!ready||autoView&&level!==2)fitCurrent(ready&&(smooth||moving))
 else if(restore)moveMap(restore.X,restore.Y,restore.Z,smooth)
 else if(!moving||changed)moveMap(X,Y,Z,false)
 ready=true
}
function back(){
 if(searching)hideFind()
 const prev=stack.pop()
 if(!prev){home();return}
 ;({mode,sel,view,page,level,slice,activeRun,lineFocus,revealed,autoView}=prev)
 applyLayers()
 resize(true,prev);render();body.scrollTop=prev.scroll
 views(autoView&&!mode?view:'')
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden&&flight)moveMap(X,Y,Z,false)
})
