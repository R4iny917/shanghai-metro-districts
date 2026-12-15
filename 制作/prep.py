from base import *
from shapely.ops import nearest_points,substring,polylabel
from math import sin,cos,pi,radians,sqrt
def gcj(x,y):
 a,b=x-105,y-35
 c=(20*sin(6*a*pi)+20*sin(2*a*pi))*2/3
 dy=-100+2*a+3*b+.2*b*b+.1*a*b+.2*sqrt(abs(a))+c+(20*sin(b*pi)+40*sin(b*pi/3)+160*sin(b*pi/12)+320*sin(b*pi/30))*2/3
 dx=300+a+2*b+.1*a*a+.1*a*b+.1*sqrt(abs(a))+c+(20*sin(a*pi)+40*sin(a*pi/3)+150*sin(a*pi/12)+300*sin(a*pi/30))*2/3
 t=radians(y);m=1-.006693421622965943*sin(t)**2
 return Point(x-dx*180*sqrt(m)/(6378245*cos(t)*pi),y-dy*180*m**1.5/(6378245*(1-.006693421622965943)*pi))
for j in (343970795,343970796):
 a=json.load(open(str(j)+'.json'))['elements']
 w=next(x for x in a if x['type']=='way');nu={x['id']:(x['lon'],x['lat'])for x in a if x['type']=='node'}
 W[j]=LineString([nu[i] for i in w['nodes']])
 for k in nu:
  if k in R[5611111][2]:N[k]=(next(x for x in a if x['id']==k).get('tags',{}).get('name'),nu[k])
def merged(i):
 return line_merge(union_all([W[j]for j in R[i][1] if j in W]))
def mainpart(g):return max(get_parts(g),key=lambda x:x.length)
D=R[913067][-1];T=[j for i in D for j in R[i][-1] if j in A]
def name(i):return R[i][0]['name']
def district(p):return next((i for i in D if A[i].covers(p)),0)
l=json.load(open('metro'))['l']
coords={};stops=collections.defaultdict(dict);tracks=[];summ={}
off=json.load(open('official'))
for idx,i in enumerate(rts):
 v=l[idx if idx<21 else {21:22,22:21,23:23}[idx]]
 num=int(v['ln'][:-2]) if idx<21 else idx-2
 g=mainpart(merged(i))
 ls=v['st'][::-1] if idx in (1,2,7,9) else v['st']
 if idx==13:ls=ls[::-1]
 order=[]
 for s in ls:
  key=s['n'].replace('(原东昌路)','(2号线)')
  if key=='浦东南路':key+='(14号线)'
  p=gcj(*map(float,s['sl'].split(',')))
  coords[key]=p
  qs=[Point(N[k][1]) for k in R[i][2] if k in N and N[k][0].replace('・','·') in [key.split('(')[0],('东昌路' if key.startswith('浦东南路') else key)]]
  q=min(qs,key=lambda h:p.distance(h)) if qs else nearest_points(g,p)[0]
  if p.distance(q)>.005 or g.distance(q)>.0006:print('check',num,key,round(p.distance(q)*1e5),round(g.distance(q)*1e5))
  stops[key][num]=q
  order.append(key)
 if num!=4:
  if g.project(stops[order[0]][num])>g.project(stops[order[-1]][num]):g=reverse(g)
  ps=[g.project(stops[k][num])for k in order]
  if ps!=sorted(ps):print('order',num,ps)
  g=substring(g,ps[0],ps[-1])
 tracks.append((num,g,order))
 summ[num]=v['ln']
if __name__=='__main__':
 print('d',[(i,name(i)) for i in D])
 for k,p in coords.items():
  d=district(p);ts=[name(j)for j in T if A[j].covers(p)]
  if not ts or any(district(q)!=d for q in stops[k].values()) or (d and A[d].boundary.distance(p)<.00055):print(k,name(d)if d else '-',ts,[(i,name(district(q))if district(q)else '-')for i,q in stops[k].items()])
 print('2',[(k,name(district(coords[k])))for k in tracks[1][-1]])
