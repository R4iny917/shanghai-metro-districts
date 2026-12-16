() => {
 poster=true
 let big=document.createElement('canvas'),g=big.getContext('2d')
 const scale=2.5
 big.width=2400*scale;big.height=1520*scale;g.scale(scale,scale)
 const rect=(x,y,w,h,c,r=0)=>{g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()}
 function word(t,x,y,n=16,b=500,c='#173652',align='left'){
  g.fillStyle=c;g.font=font(n,b);g.textBaseline='middle';g.textAlign=align;g.fillText(t,x,y)
 }
 const hline=(x,y,w)=>rect(x,y,w,1,'#d3e0e8')
 rect(0,0,2400,1520,'#fff')
 rect(35,33,8,42,'#1555a2',3)
 word('上海轨道交通与行政区划',60,53,37,700)
 word('1—18 号线、浦江线、磁浮线、市域机场线',533,57,19,500,'#54728a')
 word('2026 年 12 月 13 日',2360,55,18,600,'#416681','right')
 function key(x,y,s,border,n){
  g.beginPath();g.arc(x,y,s,0,Math.PI*2);g.fillStyle='white';g.fill();g.strokeStyle=border;g.lineWidth=2;g.stroke()
  word(n,x+15,y,16)
 }
 key(1555,55,4,'#1e789e','车站');key(1655,55,6,'#203247','换乘站')
 for(let j=0;j<3;j++)rect(1760+12*j,54,8,2,'#415f77')
 word('区界',1805,55)
 rect(1878,52,35,6,L[3].color)
 for(let j=0;j<3;j++)rect(1878+12*j,52,7,6,L[2].color)
 word('3、4 号线共线段',1927,55)
 hline(35,95,2330)
 const city=[-60,-73,64,61],center=[-15.6,-11,16,11]
 function drawMap(x,y,w,h,extent,km,title){
  W=w;H=h;ratio=scale;C.width=w*scale;C.height=h*scale
  const [left,top,right,bottom]=extent
  X=(left+right)/2;Y=(top+bottom)/2
  Z=Math.min((w-56)/(right-left),(h-44)/(bottom-top))
  draw()
  g.drawImage(C,x,y,w,h)
  rect(x+15,y+15,158,42,'#fffffff5',7);word(title,x+94,y+36,19,650,'#173652','center')
  let len=km*Z
  rect(x+14,y+h-54,len+30,41,'#ffffffef',6)
  rect(x+29,y+h-23,len,2,'#173652');rect(x+29,y+h-30,2,7,'#173652');rect(x+27+len,y+h-30,2,7,'#173652')
  word(km+' 公里',x+29+len/2,y+h-37,13,600,'#173652','center')
  if(km===10){
   let ax=x+w-49,ay=y+54
   word('北',ax,ay-19,16,600,'#183f5e','center')
   g.beginPath();g.moveTo(ax,ay-6);g.lineTo(ax+9,ay+23);g.lineTo(ax,ay+18);g.lineTo(ax-9,ay+23);g.closePath();g.fillStyle='#183f5e';g.fill()
  }
 }
 drawMap(35,117,1260,1326,city,10,'全市轨交分布')
 drawMap(1317,117,1048,742,center,2,'中心城区放大')
 word('各线在各区的站点数',1320,899,23,700)
 word('数字表示站数，圆点表示仅途经，空白表示未经过',2365,899,15,500,'#4a6379','right')
 let left=1320,top=933,cw=45.1,rh=28.6
 L.forEach((l,j)=>{
  let x=left+97+cw*j
  rect(x+2,top,41,25,l.color,5)
  word(num(j+1),x+22.5,top+13,j>17?14:16,700,ink(j+1),'center')
 })
 let order=[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15]
 order.forEach((d,k)=>{
  let y=top+32+k*rh
  rect(left,y,91,rh-2,mix(paint[d],.62),3)
  word(area(d),left+45,y+rh/2-1,15,600,'#193652','center')
  L.forEach((l,j)=>{
   let x=left+97+cw*j
   let n=l.ids.filter(s=>pos(s,j+1).d===d).length
   rect(x+2,y,41,rh-2,n?mix(paint[d],Math.min(.82,.26+n*.038)):'#f1f5f7',3)
   if(n)word(n,x+22.5,y+rh/2,16,650,'#183752','center')
   else if(l.passby.some(p=>p.d===d))word('●',x+22.5,y+rh/2,10,600,'#577087','center')
  })
 })
 hline(35,1463,2330)
 word('按各线站台所在区统计，不含 11 号线昆山 3 站。未计入金山铁路、有轨电车及未开通线路。图中仅标注部分站名。',35,1490,15,500,'#45657c')
 word('上海地铁 · 高德地铁图 · © OpenStreetMap contributors (ODbL) · Geofabrik · OpenFreeMap　｜　地理学习参考',2365,1490,15,500,'#45657c','right')
 return big.toDataURL('image/png').split(',')[1]
}
