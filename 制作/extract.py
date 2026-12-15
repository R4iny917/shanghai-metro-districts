import osmium as o,json,pickle,collections
from shapely.geometry import LineString, Point,shape, box
from shapely import polygonize,union_all,build_area, line_merge, make_valid
from pathlib import Path
p='sh.osm.pbf'
rts=[6800210,5611326,6817178,196854,6806163,9170632,214736,6819599,196737,214629,7452116,7452118,5611109,5611111,5498699,7451888,10557251,12231217,6803856,6325787,10095917,8167021,443258,16404066]
ids=rts+[3664161,15691562,194414,20979427,9064903,19289628,197357,1122227]
R={};ways=set();nodes=set()
for r in o.FileProcessor(p,o.osm.RELATION):
 if r.id in ids or r.tags.get('admin_level') in ('6','8','7','9') or r.id==913067:
  w=[m.ref for m in r.members if m.type=='w'];n=[m.ref for m in r.members if m.type=='n' and m.role=='stop']
  R[r.id]=(dict(r.tags),w,n,[m.ref for m in r.members if m.role=='subarea'])
  ways.update(w);nodes.update(n)
W={};N={};riv=[]
class H(o.SimpleHandler):
 def node(self,n):
  if n.id in nodes:N[n.id]=(n.tags.get('name'),(n.location.lon,n.location.lat))
 def way(self,w):
  if w.id in ways or w.tags.get('name') in ('黄浦江','吴淞江','苏州河') and w.tags.get('waterway')=='river':
   try:g=LineString([(n.lon,n.lat) for n in w.nodes])
   except:return
   if w.id in ways:W[w.id]=g
   if w.tags.get('waterway')=='river':riv.append((w.tags.get('name'),g))
H().apply_file(p,locations=True,idx='flex_mem')
for i in ids:
 t,w,n,_=R[i];g=line_merge(union_all([W[j] for j in w if j in W]))
 print(i,t['name'],t.get('colour',''),len(w),len(set(w)-W.keys()),round(g.length*100,1),len(getattr(g,'geoms',[g])),len(n),len(set(n)-N.keys()),[N.get(j,('- ',))[0] for j in n[:2]+n[-1:]])
A={}
for i,(t,w,n,sub) in R.items():
 if 'admin_level' in t:
  g=build_area(union_all([W[j]for j in w if j in W]))
  if not g.is_empty:A[i]=g
for i in R[913067][-1]:
 t,w,n,sub=R[i]
 print(t['name'],round(A[i].area*10540,1),len(sub),[(j,R.get(j,[{}])[0].get('name'))for j in sub if j not in A],round(A[i].difference(union_all([A[j] for j in sub if j in A])).area*10540,2))
print('river',len(riv))
pickle.dump((R,W,N,A,rts,riv),open('data.bin','wb'))
