import pickle,collections,json
from shapely import *
import math
from pathlib import Path
import mapbox_vector_tile as m
R,W,N,A,rts,riv=pickle.load(open('data.bin','rb'))
def unpack():
 tiles=[]
 for f in Path('tiles').glob('12*.pbf'):
  z,x,y=map(int,f.stem.split('_'))
  t=m.decode(f.read_bytes(),default_options={'y_coord_down':True})
  def ll(a,b):return (360*(x+a/4096)/2**z-180,math.degrees(math.atan(math.sinh(math.pi*(1-2*(y+b/4096)/2**z)))))
  for v in t.get('water',{}).get('features',[]):
   p=v['properties']; g=transform(from_geojson(json.dumps(v['geometry'])),lambda a:__import__('numpy').array([ll(*c)for c in a]))
   tiles.append(make_valid(g))
 return union_all(tiles)
if __name__=='__main__':
 water=unpack()
 parts=sorted(get_parts(water),key=lambda g:-g.area)
 for g in parts[:12]:print(round(g.area,4),g.bounds)
 pickle.dump(water,open('detail.bin','wb'))
