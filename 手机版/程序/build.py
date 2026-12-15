from pathlib import Path
import re
p=Path(__file__).parent
src=p.parent.parent/'制作'
js=(src/'app.js').read_text()
renderer=(src/'renderer.js').read_text()
def section(a,b):return js[js.index(a):js.index(b,js.index(a))]
engine=section('const $=',"$$('[data-i]')")+section('function bootPainter','const presets=')+section('function hit(','function showTip')
engine=engine.replace(",list=$('#list'),nav=$('#nav'),tip=$('#tip'),q=$('#q'),res=$('#res')","")
engine=engine.replace('picture=job',"picture=job;$('#loading').hidden=true")
engine=engine.replace("hover,{...layers}","hover,{...layers,big}")
engine=engine.replace('16500000','6000000')
engine=engine.replace("front=$('#raster')","front=$('#raster')")
engine=engine.replace("touch?13:Z<10?4:7","touch?(Z>22?17:11):Z<10?4:7")
engine=engine.replace("if(!painter){","if(!painter){\n  layers.big=big")
renderer=renderer.replace("a.at(-1)","a[a.length-1]").replace("b.at(-1)","b[b.length-1]")
renderer=renderer.replace('function paintMap(){','function paintMap(){\n const more=layers.big?3:0')
renderer=renderer.replace('let size=active?15:Z>48?13:Z>18||hl?12:11','let size=(active?18:Z>45?16:Z>18||hl?14:13)+more')
renderer=renderer.replace("let size=Z>23?19:Z>12?17:Z>7?16:13","let size=(Z>23?20:Z>12?18:Z>7?16:14)+more")
renderer=renderer.replace('Z>=72?15:13','(Z>=72?17:15)+more').replace('t.n,x,y,15,','t.n,x,y,16+more,')
renderer=renderer.replace("if(i<7&&(dense||Z<9))", "if(i<7&&Z<11)")
renderer=renderer.replace("Z>=6.8&&(trans||end||Z>=9)", "Z>=8&&(trans||end||Z>=12)")
renderer=renderer.replace("Z>16))stationName(o)","Z>24||o.rank>625&&Z>=14))stationName(o)")
renderer=renderer.replace("const active=hs","const active=hs").replace('Math.min(4.65,1+Z*.074)','Math.min(5.5,1.45+Z*.067)')
renderer=renderer.replace("let lw=Math.max(1.7,Math.min(6,1.6+Z*.092))","let lw=Math.max(1.85,Math.min(6.4,1.65+Z*.089))")
renderer=renderer.replace('const screen=', 'const screen=')
renderer=renderer.replace("Math.max(1,8/Z)","Math.max(1,8/Z)")
f=(p/'phone.html').read_text()
for key,v in [('STYLE',(p/'phone.css').read_text()),('DATA',(src/'atlas.json').read_text()),('RENDER',renderer),('ENGINE',engine),('APP',(p/'phone.js').read_text())]:
 f=f.replace('__'+key+'__',v)
assert '__DATA__' not in f and '__ENGINE__' not in f
out=p/'网页'/'index.html'
tmp=out.with_suffix('.part')
tmp.write_text(f,encoding='utf8')
tmp.replace(out)
print(len(f))
