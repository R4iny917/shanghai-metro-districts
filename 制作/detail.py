from pathlib import Path
import json, math, concurrent.futures as cf, requests
url=json.load(open('osm'))['tiles'][0]
def xy(lon,lat,z):
 n=2**z
 return (int(n*(lon+180)/360),int(n*(1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2))
def load(k):
 z,x,y=k
 f=Path(f'tiles/{z}_{x}_{y}.pbf')
 if f.exists():return
 for _ in range(3):
  try:
   r=requests.get(url.format(z=z,x=x,y=y),timeout=12)
   r.raise_for_status()
   if len(r.content)>0:f.write_bytes(r.content);return
  except Exception as e:err=str(e)
 print(k,err)
Path('tiles').mkdir(exist_ok=True)
jobs=[]
for z,l,b,r,t in [(12,121.276,31.08,121.62,31.39)]:
 x1,y1=xy(l,t,z);x2,y2=xy(r,b,z);jobs.extend([(z,x,y) for x in range(x1,x2+1) for y in range(y1,y2+1)])
print(len(jobs))
with cf.ThreadPoolExecutor(5) as p:list(p.map(load,jobs))
