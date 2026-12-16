let ctx
const {areas:A,stations:S,lines:L,towns:T}=data
const paint=['#ff7f78', '#94e4db', '#69b760', '#de84ce', '#f5b8ac', '#58e3ac', '#e59263', '#b2a2f8', '#689cf8', '#fdc85d', '#e8d35c', '#9eb8f6', '#b8d77f', '#4eb6a6', '#ec8991', '#aad195', '#bdc7ca']
const mix=(col,f)=>'rgb('+[1,3,5].map(i=>Math.round(parseInt(col.slice(i,i+2),16)*f+255*(1-f))).join(',')+')'
const area=i=>i===16?'江苏昆山':A[i].n
const chip=i=>`<i class="chip" style="background:${paint[i]}"></i>`
const ink=i=>[2,3,5,9,10,13,15,16,17,18,19].includes(i)?'#0f293f':'white'
const num=i=>i<19?i:['浦江','磁浮','机场'][i-19]
const badge=i=>`<b class="num" style="background:${L[i-1].color};color:${ink(i)}">${num(i)}</b>`
const unique=x=>[...new Set(x)]
const stopName=i=>S[i].n.split('(')[0]
const act=(k,i)=>`data-go="${k}:${i}"`
const place=s=>unique(s.pos.map(p=>area(p.d)+' · '+p.t)).join(' / ')
const pos=(j,l)=>S[j].pos.find(p=>p.l===l)
const addr=(d,t)=>S.map((s,j)=>s.pos.some(p=>p.d===d&&(!t||t===p.t))?j:-1).filter(i=>i>=0)
const lineIds=(ss,d,t)=>unique(ss.flatMap(k=>S[k].pos.filter(p=>d==null||p.d===d&&(!t||p.t===t)).map(p=>p.l))).sort((a,b)=>a-b)
A.forEach((a,i)=>{a.ss=addr(i);a.ls=lineIds(a.ss,i)})
const sorted=A.map((a,i)=>i).sort((a,b)=>A[b].ss.length-A[a].ss.length)
const short=n=>n.replace('浦东1号2号航站楼','浦东机场').replace('蟠祥路·国家会计学院','蟠祥路').replace('虹桥2号航站楼','虹桥T2')
const ends=l=>{const [a,b]=l.routes;return l.n==='4号线'?'环线 · 宜山路':short(stopName(a[0]))+(b&&a[0]!==b[0]?' / '+stopName(b[0]):'')+' — '+short(stopName(a[a.length-1]))+(b&&a[a.length-1]!==b[b.length-1]?' / '+stopName(b[b.length-1]):'')}
let mode='',sel=-1,tab='d',historyStack=[],hover=null,view='network',W,H,X,Y,Z,ratio,poster=false,frame,anim=0
const layers={district:true,rail:true,names:true,town:true,ring:false}
function path(arr,polygon=false){
 let p=new Path2D()
 for(let seg of polygon?arr.flat():arr){p.moveTo(...seg[0]);for(let i=1;i<seg.length;i++)p.lineTo(...seg[i]);if(polygon)p.closePath()}
 return p
}
function bounds(pts){
 let x1=1e6,y1=1e6,x2=-1e6,y2=-1e6
 for(let [x,y]of pts){x1=Math.min(x1,x);y1=Math.min(y1,y);x2=Math.max(x2,x);y2=Math.max(y2,y)}
 return [x1,y1,x2,y2]
}
for(let a of [...A,...T]){a.path=path(a.geom,true);a.box=bounds(a.geom.flat(2))}
for(let l of L){l.path=path(l.geom);l.box=bounds(l.geom.flat());l.parts={};for(let [d,p] of Object.entries(l.pt))l.parts[d]=path(p)}
const waters=data.water.map(p=>({path:path([p],true),box:bounds(p.flat())})),river=path(data.river),creek=path(data.creek),shared=path(data.shared)
for(let r of data.rings)r.path=path(r.geom)
const screen=([x,y])=>[(x-X)*Z+W/2,(y-Y)*Z+H/2],geo=(x,y)=>[(x-W/2)/Z+X,(y-H/2)/Z+Y]
const visible=([a,b,c,d])=>a<X+(W/2+marginX)/Z&&c>X-(W/2+marginX)/Z&&b<Y+(H/2+marginY)/Z&&d>Y-(H/2+marginY)/Z
const inView=([x,y],m)=>x>=m&&y>=m&&x<=W-m&&y<=H-m
const hitbox=(x,y,b)=>x>=b[0]&&x<=b[2]&&y>=b[1]&&y<=b[3]
function stroke(path,col,w,dash=[]){
 ctx.lineWidth=w/Z;ctx.strokeStyle=col;ctx.setLineDash(dash.map(v=>v/Z));ctx.stroke(path);ctx.setLineDash([])
}
function fill(path,col){ctx.fillStyle=col;ctx.fill(path,'evenodd')}
function dot(x,y,r,col,edge,w=1){
 ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=col;ctx.fill()
 if(edge){ctx.lineWidth=w;ctx.strokeStyle=edge;ctx.stroke()}
}
let markers=[],labels=[],blocks=[]
const priority=['人民广场','陆家嘴','徐家汇','虹桥火车站','浦东1号2号航站楼','上海南站','龙阳路','莘庄','静安寺','世纪大道','上海火车站','滴水湖','花桥','迪士尼','南京东路','中山公园','上海松江站','五角场','豫园']
const endsAt=S.map((s,j)=>s.pos.filter(p=>p.l!==4&&L[p.l-1].routes.some(r=>r[0]===j||r[r.length-1]===j)).map(p=>p.l))
const font=(n,b=500)=>`${b} ${n}px "Microsoft YaHei UI","PingFang SC",sans-serif`
const inside=(x,y,margin=0)=>x>=margin-marginX&&y>=margin-marginY&&x<=W+marginX-margin&&y<=H+marginY-margin
function free(b){
 if((b[0]<3&&b[2]>0||b[2]>W-3&&b[0]<W||b[1]<3&&b[3]>0||b[3]>H-3&&b[1]<H)&&b[0]<W&&b[2]>0&&b[1]<H&&b[3]>0)return false
 return inside(b[0],b[1],3)&&inside(b[2],b[3],3)&&!blocks.some(r=>r[0]<b[2]&&r[2]>b[0]&&r[1]<b[3]&&r[3]>b[1])
}
function textAt(txt,x,y,size,color,b=600,halo=3){
 ctx.font=font(size,b);ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round'
 if(halo){ctx.strokeStyle='#ffffffed';ctx.lineWidth=halo;ctx.strokeText(txt,x,y)}
 ctx.fillStyle=color;ctx.fillText(txt,x,y)
}
function label(txt,x,y,size,col,k,i,positions=[[0,0]],bold=600,halo=3,bg=null){
 ctx.font=font(size,bold);let w=ctx.measureText(txt).width/2+(bg?7:3),h=size*.6+(bg?4:1)
 for(let [dx,dy]of positions){
  let a=x+dx,b=y+dy,box=[a-w,b-h,a+w,b+h]
  if(!free(box))continue
  if(bg){ctx.beginPath();(ctx.roundRect||ctx.rect).call(ctx,a-w+1,b-h+1,w*2-2,h*2-2,5);ctx.fillStyle=bg;ctx.fill()}
  textAt(txt,a,b,size,col,bold,halo);blocks.push(box)
  if(k)labels.push({k,i,box})
  return true
 }
 return false
}
const districtAnchors=[ [1.28,1.6],[-4.3,7.4],[-10.86,2.4],[-2.9,-6.8],[-8.6,-4.9],[.9,-5.9],[5.9,-9],[-3.5,21.8],[-10.7,-17.7],[-22.5,-15.2],[23,12],[-17.3,46],[-22.4,23],[-32,3],[6,37],[15,-49] ]
const leaders=[[16.5,2],[-11,13],[-20,5],[-10,-12],[-18,-6],[9,-16],[15,-10]]
function paintMap(){
 const more=layers.big?3:0
 if(!Z)return
 ctx.setTransform(ratio,0,0,ratio,marginX*ratio,marginY*ratio);ctx.fillStyle='#edf0ed';ctx.fillRect(-marginX,-marginY,W+2*marginX+1,H+2*marginY+1)
 ctx.save();ctx.translate(W/2,H/2);ctx.scale(Z,Z);ctx.translate(-X,-Y)
 ctx.lineJoin='round';ctx.lineCap='round'
 let hl=(hover&&hover.k)==='l'?hover.i:mode==='l'?sel:0,hs=(hover&&hover.k)==='s'?hover.i:mode==='s'?sel:-1
 let hd=(hover&&hover.k)==='d'?hover.i:mode==='d'?sel:mode==='t'?T[sel].d:-1
 const linked=hl&&layers.linked
 const town=linked?linked.town:-1
 if(linked)hs=linked.station
 if(town>=0)hd=T[town].d
 let activeLines=hl?[hl]:mode==='s'?S[sel].pos.map(p=>p.l):null
 let focus=hl?[...L[hl-1].ds,...L[hl-1].passby.map(p=>p.d)]:hd>=0?[hd]:mode==='s'?S[sel].pos.map(p=>p.d):null
 const section=hl&&layers.section>=0&&layers.section<16?layers.section:-1
 if(section>=0)focus=[section]
 if(town>=0)focus=[hd]
 const inSection=i=>town>=0?linked.ids.includes(i):section<0||(layers.run?layers.run.ids.includes(i):pos(i,hl).d===section)
 let areas=layers.district,local=areas&&layers.town&&(Z>=39||mode==='t'||town>=0),rail=layers.rail
 const onScreen=A.map((a,i)=>visible(a.box)?i:-1).filter(i=>i!==-1)
 for(let i of onScreen){
  let a=A[i]
  fill(a.path,areas?mix(paint[i],!(focus&&focus.includes(i))?(focus&&focus.length) ? .14 : .46:.68):'#fafbf8')
 }
 if(local)for(let [j,t] of T.entries())if(visible(t.box)){
  if(town===j||mode==='t'&&sel===j)fill(t.path,mix(paint[t.d],.95))
  stroke(t.path,'#52678080',.85,[2,3])
 }
 if(areas)for(let i of onScreen)stroke(A[i].path,'#ffffffc0',2.7)
 for(let w of waters)if(visible(w.box))fill(w.path,'#99d2ea')
 stroke(river,'#8ecfe5',Math.max(1.8,Z*.095))
 stroke(creek,'#77bfda',Math.max(.8,Z*.044))
 if(areas)for(let i of onScreen){
  let active=hd===i&&!hl
  stroke(A[i].path,active?'#1b5178':focus&&!focus.includes(i)?'#788f9a80':'#3e5e73',active?2.5:Z>18?1.65:1.25,active?[]:[5,3])
 }
 if((town>=0||mode==='t')&&areas)stroke(T[town>=0?town:sel].path,'#214a72',2)
 if(layers.ring)for(let r of data.rings){stroke(r.path,'#ffffffcc',3.6);stroke(r.path,'#576776',1.65,[5,3])}
 let lw=Math.max(1.85,Math.min(6.4,1.65+Z*.089))
 const localFocus=hd>=0&&!activeLines
 const trackColor=l=>l.color
 if(rail){
  for(let l of L)if(visible(l.box))stroke(l.path,'#ffffffbb',lw+1.8)
  for(let [j,l]of L.entries())if(visible(l.box)){
   if((activeLines&&activeLines.includes(j+1)))continue
   stroke(l.path,activeLines||localFocus?mix(l.color,.31):trackColor(l),activeLines||localFocus?lw*.72:lw)
  }
  if(localFocus)for(let l of L)if(l.parts[hd])stroke(l.parts[hd],trackColor(l),lw+1.15)
  if(!activeLines&&(!localFocus||A[hd].ls.includes(3)&&A[hd].ls.includes(4))){
   if(localFocus){ctx.save();ctx.clip(A[hd].path,'evenodd')}
   stroke(shared,L[3].color,lw+.45);stroke(shared,L[2].color,lw+.45,[6,6])
   if(localFocus)ctx.restore()
  }
  if(activeLines)for(let i of activeLines){
   const l=L[i-1]
   let track=l.path
   if(town>=0){
    stroke(l.path,mix(l.color,.43),lw)
    ctx.save();ctx.clip(T[town].path,'evenodd')
   }
   if(section>=0&&l.parts[section]){
    stroke(l.path,mix(l.color,.43),lw)
    track=layers.run?path(layers.run.parts.map(j=>l.pt[section][j])):l.parts[section]
   }
   stroke(track,'white',lw+3.5);stroke(track,l.color,lw+1.6)
   if(town>=0)ctx.restore()
  }
 }
 ctx.restore()
 if(layers.bare){markers=[];labels=[];return}if(poster&&W===1260){
  let [u,v]=screen([-15.6,-11]),[r,b]=screen([16,11])
  ctx.save();ctx.strokeStyle='#fff';ctx.lineWidth=3.2;ctx.setLineDash([8,6]);ctx.strokeRect(u,v,r-u,b-v)
  ctx.strokeStyle='#21578d';ctx.lineWidth=1.4;ctx.strokeRect(u,v,r-u,b-v);ctx.restore()
 }
 labels=[];markers=[];blocks=poster?[]:obstacles.slice()
 const mset=[]
 if(rail)for(let [i,s]of S.entries()){
  let active=hs===i,ps=s.pos.filter(p=>hl?p.l===hl:localFocus?p.d===hd&&(mode!=='t'||p.t===T[sel].n):!activeLines||activeLines.includes(p.l))
  if(active&&!hl)ps=s.pos
  if(!ps.length)continue
  let trans=s.pos.length>1,end=endsAt[i].length>0,rank=priority.indexOf(s.n)
  let pts=Z>48?ps.map(p=>p.p):[ps.length===1?ps[0].p:s.p]
  let screens=pts.map(screen),[x,y]=screens[0]
  if(!inside(x,y,-45))continue
  let r=active?6:Math.max(1.15,Math.min(5.5,1.45+Z*.067))+(trans?1:0)+(hl||localFocus ? .6 : 0)
  if(pts.length>1){
   for(let [a,b]of screens.slice(1)){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.strokeStyle='#203954';ctx.lineWidth=5;ctx.stroke();ctx.strokeStyle='white';ctx.lineWidth=2.1;ctx.stroke()}
  }
  if(!inSection(i))ctx.globalAlpha=.48
  for(let [a,b]of screens){
   if(active)dot(a,b,14,'#0b4d9736','#fff',2)
   if(Z>=8&&(trans||end||Z>=12)||active||hl||localFocus)dot(a,b,r,'white',active?'#0d427b':trans?'#203247':L[ps[0].l-1].color,active?3:trans?Math.min(2,r*.53):Math.min(2,r*.5))
   if(Z>=8&&(trans||end||Z>=12)||active||hl||localFocus)markers.push({x:a,y:b,k:'s',i,r})
  }
  ctx.globalAlpha=1
  mset.push({i,x,y,r,active,end,trans,rank:active?999:end?560+(rank<0?0:100-rank):rank>=0?640-rank:trans?100+s.pos.length:0})
 }
 if(town>=0)for(const o of mset)if(inSection(o.i))o.rank+=1000
 if(hl&&layers.section>=0)for(const o of mset){
  const platform=pos(o.i,hl)
  if(platform&&platform.d===layers.section&&inSection(o.i))o.rank+=1000
 }
 mset.sort((a,b)=>b.rank-a.rank)
 function stationName(o){
  let {i,x,y,r,active,end,trans}=o
  let size=(active?18:Z>45?16:Z>18||hl?14:13)+more
  let n=short(stopName(i));if(Z>35||active)n=S[i].n
  ctx.font=font(size,active||trans?650:500)
  let a=ctx.measureText(n).width/2+r+6,b=size*.56+r+5
  let positions=[[a,0],[-a,0],[0,-b],[0,b],[a-1,-b],[-a+1,b],[-a+1,-b],[a-1,b]]
  if(active)positions.unshift([0,-b-9],[a+6,0],[-a-6,0],[0,b+9])
  return label(n,x,y,size,active?'white':inSection(i)?'#20394d':'#657788','s',i,positions,active||trans?650:500,active?0:3,active?'#123f70':null)
 }
 for(let m of markers)if(m.i===hs){let a=m.r+2;blocks.push([m.x-a,m.y-a,m.x+a,m.y+a])}
 if(layers.names)for(let o of mset)if(o.active)stationName(o)
 if(hl||localFocus)for(let m of markers){
  let r=m.r+1;blocks.push([m.x-r,m.y-r,m.x+r,m.y+r])
 }
 const dense=Z<14&&rail
 if(areas){
  let seq=[0,1,2,3,4,5,6,7,10,8,9,13,12,14,11,15].filter(i=>onScreen.includes(i))
  if(focus)seq.sort((a,b)=>Number(focus.includes(b))-Number(focus.includes(a)))
  for(let i of seq){
   let [x,y]=screen(districtAnchors[i])
   let size=(Z>23?20:Z>12?18:Z>7?16:14)+more
   let col=focus&&!focus.includes(i)?'#647786':'#243d53'
   if(i<7&&Z<11){
    if(!inside(x,y)||W<540&&!(focus&&focus.includes(i)))continue
    let factor=Math.max(1,7.4/Z),[a,b]=screen(leaders[i].map(v=>v*factor))
    let w=31,h=13,box=[a-w,b-h,a+w,b+h]
    if(!free(box))continue
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.strokeStyle='#ffffffdd';ctx.lineWidth=2.8;ctx.stroke();ctx.strokeStyle='#334a60';ctx.lineWidth=1.4;ctx.stroke()
    dot(x,y,2.65,'#283e54','white',1.4)
    label(area(i),a,b,13,col,'d',i,[[0,0]],650,0,mix(paint[i],.65))
   }else{
    if((x<34||x>W-34||y<34||y>H-34)&&Z>10){
     let alt=[[20,7],[12,6],[-18,1],[-19,3],[-11,12],[-8,-11],[3.5,-5],[.6,.5],[3,-2],[-2,3],[-4,-2],[-2,-4],[7,4],[-2,8],[-.5,15],[-10,6],[-7,4],[-6,17],[-23,1],[-23,5],[-6,-13],[-1.5,-9],[5,-7],[21,-4]]
     let options=[A[i].center,...alt,...(Z>40?[[X-W/Z*.25,Y-H/Z*.24],[X+W/Z*.26,Y-H/Z*.28],[X-W/Z*.23,Y+H/Z*.27],[X+W/Z*.31,Y+H/Z*.23]]:[]),[X,Y]]
     if(hl)options.push(...L[hl-1].ids.map(j=>pos(j,hl).p))
     if(Z>35)options.push(...T.filter(t=>t.d===i).map(t=>t.center))
     ctx.save();ctx.setTransform(1,0,0,1,0,0)
     let p=options.find(a=>inView(screen(a),42)&&ctx.isPointInPath(A[i].path,...a,'evenodd'))
     ctx.restore()
     if(p)[x,y]=screen(p)
    }
    let opts=[[0,0],[0,-18],[0,18],[0,-32],[0,32],[36,0],[-36,0],[36,-26],[-36,-26],[36,26],[-36,26]]
    ctx.save();ctx.setTransform(1,0,0,1,0,0)
    opts=opts.filter(([dx,dy])=>ctx.isPointInPath(A[i].path,...geo(x+dx,y+dy),'evenodd'))
    ctx.restore()
    label(area(i),x,y,size,col,'d',i,opts,700,4)
   }
  }
 }
 if(layers.names&&rail&&Z>6.9&&Z<14&&!hl&&!localFocus){
  for(let o of mset)if(['虹桥火车站','浦东1号2号航站楼','迪士尼','上海松江站','人民广场','滴水湖','奉贤新城','花桥'].includes(S[o.i].n)){
   if(Math.hypot(o.x-W/2,o.y-H/2)<Z*7)continue
   stationName(o)
  }
 }
 for(let [text,coords] of [['黄浦江',[[8.8,-6.6],[-.42,11.88],[2.54,-.09],[1.33,22.86],[-8.57,26.95]]],['苏州河',[[-9.86,.61],[-4.41,-1.03],[-.29,-1.3]]]]){
  if(Z<(text==='黄浦江'?8:19))continue
  for(let pt of coords){let [x,y]=screen(pt);if(label(text,x,y,12,'#156087',null,null,[[0,0]],600,3))break}
 }
 if(layers.ring)for(let [idx,r] of data.rings.entries()){
  strokeLabel:for(let seg of [[r.p],...r.geom])for(let pt of seg){
   let [x,y]=screen(pt)
   if(inView([x,y],34)&&label(r.n,x,y,12,'white',null,null,[[0,0]],600,0,['#5b5770','#4d6073','#3e6472'][idx]))break strokeLabel
  }
 }
 if(rail)for(let m of markers){
  let a=m.r+.35;blocks.push([m.x-a,m.y-a,m.x+a,m.y+a])
 }
 if(rail&&!hl&&Z<47&&W>475&&Z>5.9){
  for(let o of mset.filter(o=>o.end)){
   let {i,x,y}=o
   for(let id of endsAt[i]){
    if(localFocus&&!A[hd].ls.includes(id))continue
    let t=String(num(id)),a=t.length===1?17:t.length===2&&id<=18?20:25
    label(t,x,y,Z<7?11:12,ink(id),'l',id,[[a,0],[-a,0],[0,-18],[0,18],[a,-17],[-a,17],[-a,-17],[a,17]],700,0,L[id-1].color)
   }
  }
 }
 if(local&&mode==='s'){
  for(let p of S[sel].pos){
   let t=T.find(t=>t.d===p.d&&t.n===p.t)
   if(t){let [x,y]=screen(t.center);label(t.n,x,y,16+more,'#2f4f6c','t',T.indexOf(t),[[0,0],[0,16],[0,-16]],600,3)}
  }
 }
 if(layers.names&&rail&&Z>=7&&Z<14&&!mode){
  for(let o of mset)if(!labels.some(a=>a.k==='s'&&a.i===o.i)&&['人民广场','虹桥火车站','浦东1号2号航站楼','龙阳路','徐家汇','陆家嘴'].includes(S[o.i].n))stationName(o)
 }
 if(layers.names)for(let o of mset)if(!labels.some(a=>a.k==='s'&&a.i===o.i)&&!o.active&&(hl||localFocus||Z>(poster?33:37)||o.rank>=560&&Z>=8&&(Z>=14||o.rank>624||Math.hypot(o.x-W/2,o.y-H/2)>Z*17)||o.trans&&Z>24||o.rank>625&&Z>=14))stationName(o)
 if(local)for(let [j,t]of T.entries()){
  if(labels.some(e=>e.k==='t'&&e.i===j))continue
  let [x,y]=screen(t.center)
  if(inside(x,y))label(t.n,x,y,(Z>=72?17:15)+more,'#506278','t',j,[[0,0],[0,16],[0,-16]],600,3)
 }
 const refs=[['长　江',28,-24],['东　海',63,14],['杭州湾',16,53],['淀山湖',-44,12],['江苏 · 昆山',-41,-12],['浙江省',-49,39]]
 for(let [n,u,v]of refs){
  if((n==='黄浦江'||n==='苏州河')&&Z<14)continue
  let [x,y]=screen([u,v]);label(n,x,y,Z>18?14:13,n.includes('省')||n.includes('昆山')?'#718179':'#21749b',null,null,[[0,0]],500,2)
 }
}
let marginX=0,marginY=0,obstacles=[]
let picture=null,painter=null,processing=false,waiting=null,settleTimer=0,front,jobId=0
function renderJob(job){
 const {camera,padX,padY,box,state}=job
 ;[W,H,X,Y,Z,ratio]=camera
 ;[mode,sel,hover]=state
 Object.assign(layers,{bare:false,section:-1,run:null,linked:null},state[3])
 marginX=padX; marginY=padY; obstacles=box
 const w=Math.ceil((W+2*padX)*ratio),h=Math.ceil((H+2*padY)*ratio)
 if(!ctx||ctx.canvas.width!==w||ctx.canvas.height!==h){
  const target=new OffscreenCanvas(w,h)
  ctx=target.getContext('2d',{alpha:false,willReadFrequently:true})
 }
 paintMap()
 const image=ctx.canvas.transferToImageBitmap()
 postMessage({job,image,markers,labels},[image])
}
if(typeof document==='undefined')self.onmessage=e=>renderJob(e.data)
