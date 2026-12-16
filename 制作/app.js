const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)]
const C=$('#c')
ctx=C.getContext('2d',{willReadFrequently:true})
const icons={search:'M16 16L21 21M18 10.5a7.5 7.5 0 1 1-15 0a7.5 7.5 0 1 1 15 0',layers:'M2 7L12 2L22 7L12 12ZM2 12L12 17L22 12M2 17L12 22L22 17',info:'M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12M12 11V17M12 7V7.5',up:'M6 15L12 9L18 15',right:'M9 6L15 12L9 18',back:'M19 12H4L11 5M4 12L11 19',plus:'M5 12H19M12 5V19',minus:'M5 12H19',home:'M3 9V4H8M16 4H21V9M21 15V20H16M8 20H3V15M15 12A3 3 0 1 1 9 12A3 3 0 1 1 15 12',close:'M6 6L18 18M18 6L6 18'}
const icon=k=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[k]}"/></svg>`
function bootPainter(){
 front=$('#raster')
 if(!window.Worker||!window.OffscreenCanvas)return
 const url=URL.createObjectURL(new Blob([$('#atlas-code').textContent],{type:'text/javascript'}))
 try{
  painter=new Worker(url)
  painter.onmessage=({data:m})=>{
   if(m.job.overview){storeOverview(m);return}
   processing=false
   if(!waiting||(!picture&&m.job.key===waiting.key))present(m)
   else m.image.close()
   if(waiting)submit(waiting)
  }
  painter.onerror=e=>{
   console.warn('地图切换到本地绘制',e.message)
   if(flight)endMotion(false);worldKey='';painter.terminate();painter=null;processing=false;waiting=null;draw()
  }
 }catch{painter=null}
 finally{URL.revokeObjectURL(url)}
}
function updateScale(){
 const km=[.1,.2,.5,1,2,5,10,20,50].filter(n=>n*Z<=100).pop()||.1
 const bar=$('#scale'),text=km<1?km*1000+' 米':km+' 公里'
 bar.style.width=km*Z+'px'
 if(bar.textContent!==text)bar.textContent=text
}
function cameraKey(){
 return [mode,sel,slice,activeRun&&activeRun.ids,lineFocus&&lineFocus.station,lineFocus&&lineFocus.town,big,(hover&&hover.k),(hover&&hover.i),W,H,ratio,...Object.values(layers)].join('/')
}
function draw(){if(flight&&jobId>=flight.id)endMotion(false)
 if(poster){marginX=marginY=0;paintMap();return}
 if(!Z)return
 clearTimeout(settleTimer)
 updateScale()
 const m=C.getBoundingClientRect(),box=[]
 for(let e of $$('.float,#credit,#scale')){
  let b=e.getBoundingClientRect()
  if(b.width)box.push([b.left-m.left-3,b.top-m.top-3,b.right-m.left+3,b.bottom-m.top+3])
 }
 const extra=Math.min(.60,Math.max(.26,(Math.sqrt(6000000/(W*H*ratio**2))-1)/2))
 const padX=Math.round(W*extra*ratio)/ratio,padY=Math.round(H*extra*ratio)/ratio
 const job={id:++jobId,key:cameraKey(),camera:[W,H,X,Y,Z,ratio],state:[mode,sel,hover,{...layers,big,section:slice,run:activeRun,linked:lineFocus}],padX,padY,box}
 if(!painter){
  layers.big=big;layers.section=slice;layers.run=activeRun;layers.linked=lineFocus
  marginX=padX;marginY=padY;obstacles=box
  C.width=Math.ceil((W+2*padX)*ratio);C.height=Math.ceil((H+2*padY)*ratio)
  paintMap()
  marginX=marginY=0
  present({job,markers,labels,image:C});C.width=1;C.height=1;return
 }
 if(processing)waiting=job
 else submit(job)
}
function submit(job){
 waiting=null;processing=true;painter.postMessage(job)
}
function setTiles(image,dest=front){
 const size=1680
 let i=0
 for(let y=0;y<image.height;y+=size)for(let x=0;x<image.width;x+=size){
  let c=dest.children[i++]
  if(!c){
   c=document.createElement('canvas')
   c.style.cssText='position:absolute;pointer-events:none;will-change:transform'
   dest.append(c)
  }
  const w=Math.min(size,image.width-x),h=Math.min(size,image.height-y)
  if(c.width!==w||c.height!==h){c.width=w;c.height=h}
  c.style.left=x/ratio+'px';c.style.top=y/ratio+'px'
  c.style.width=w/ratio+'px';c.style.height=h/ratio+'px'
  c.getContext('2d',{alpha:false}).drawImage(image,x,y,w,h,0,0,w,h)
 }
 while(dest.children.length>i)dest.lastChild.remove()
}
function present(m){
 if(receiveMotion(m))return
 front.style.opacity=''
 overview.style.display=''
 prepareOverview()
 const {job,image}=m
 if(image){setTiles(image);if(image.close)image.close()}
 picture=job;$('#loading').hidden=true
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
