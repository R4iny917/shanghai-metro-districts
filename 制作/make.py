from prep import *
from shapely.geometry import mapping
from shapely.ops import unary_union
def raw(g):return mapping(g)['coordinates']
def xy(p):return (p.x,p.y)
def parts(g,typ=Polygon):
 if isinstance(g,typ):return [g] if not g.is_empty else []
 return [q for k in getattr(g,'geoms',[])for q in parts(k,typ)]
def polygons(g,tol=.00008,amin=.000001):
 return [raw(a.simplify(tol))for a in parts(g) if a.area>amin]
def lines(g,tol=.00004):
 return [raw(a.simplify(tol))for a in parts(g,LineString) if a.length>.00005]
coarse=pickle.load(open('water.bin','rb'))
fine=pickle.load(open('detail.bin','rb'))
mask=box(121.21,31.06,121.63,31.42)
sea=max(parts(coarse),key=lambda a:a.area).simplify(.00024)
sea=sea.buffer(-.004,quad_segs=2).buffer(.004,quad_segs=2).simplify(.00025)
clip=box(120.7,30.55,122.45,31.97).difference(sea)
water=polygons(coarse.difference(mask),.00028,.000023)+polygons(fine.intersection(mask),.00004,.000002)
print('water',len(water))
def zone(g,tol=.00007):
 a=g.intersection(clip)
 main=max(parts(a),key=lambda x:x.area)
 return dict(geom=polygons(a,tol),center=xy(polylabel(main,tolerance=.00035)))
areas=[];towns=[]
for idx,d in enumerate(D):
 a=zone(A[d])
 print(name(d),len(a['geom']),a['center'],round(A[d].intersection(clip).area*10550))
 areas.append(dict(n=name(d),**a))
 for j in R[d][-1]:
  if j in A:towns.append(dict(n=name(j),d=idx,**zone(A[j],.000055)))
def loc(p):
 d=district(p)
 if not d:return (16,'花桥镇',[])
 ts=[name(t) for t in R[d][-1] if t in A and A[t].covers(p)]
 assert ts
 return (D.index(d),ts[0],[D.index(d2)for d2 in D if d!=d2 and A[d2].distance(p)<.0008])
S=[]
for k,ss in stops.items():
 ps=[dict(l=n,p=xy(q),d=d,t=t,near=b)for n,q in ss.items()for d,t,b in [loc(q)]]
 S.append(dict(n=k,pos=ps,p=xy(MultiPoint(list(ss.values())).centroid)))
Ls=[]
for n in summ:
 routes=[(g,o) for i,g,o in tracks if i==n]
 gs=union_all([g for g,o in routes])
 floor=[D.index(d)for d in D if gs.intersection(A[d]).length>.0003]
 ids=list(dict.fromkeys(list(stops).index(k)for g,o in routes for k in o))
 districts=list(dict.fromkeys(p['d'] for j in ids for p in S[j]['pos'] if p['l']==n))
 for d in districts:assert d in floor or d==16
 pc={d:lines(gs.intersection(A[D[d]])) for d in floor}
 wh=[dict(d=d,p=xy(g.interpolate(.5,normalized=True))) for d in floor if d not in districts for g in [mainpart(line_merge(gs.intersection(A[D[d]])))]]
 Ls.append(dict(n=summ[n],color=R[rts[next(j for j,v in enumerate(tracks) if v[0]==n)]][0].get('colour','#657E89'),routes=[[list(stops).index(k)for k in o] for g,o in routes],ids=ids,ds=districts,passby=wh,geom=lines(line_merge(gs)),pt=pc))
rings=[dict(n=s,geom=lines(merged(i),.00011),p=xy(nearest_points(merged(i),Point(121.49,y))[0]))for s,i,y in [('内环',3664161,31.285),('中环',15691562,31.312),('外环',20979427,31.364)]]
shared=next(g for n,g,o in tracks if n==3)
shared=substring(shared,shared.project(stops['宜山路'][3]),shared.project(stops['宝山路'][3]))
data=dict(areas=areas,towns=towns,water=water,stations=S,lines=Ls,rings=rings,river=lines(merged(19289628)),creek=lines(merged(9064903)),shared=lines(shared))
json.dump(data,open('unprojected.json','w'),ensure_ascii=False,separators=(',',':'))
