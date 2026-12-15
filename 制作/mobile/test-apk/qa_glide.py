from pathlib import Path
exec(Path('qa_motion.py').read_text().split('p=start()')[0])
for reduced in (False,True):
 p=start(reduced)
 c=p.context.new_cdp_session(p)
 def finger(kind,*xs):
  c.send('Input.dispatchTouchEvent',{'type':'touch'+kind,'touchPoints':[{'x':x,'y':185,'id':i} for i,x in enumerate(xs)]})
 def pos():return p.evaluate('[X,Y,Z,!!glideFrame]')
 def drag(step=15,pause=0):
  finger('Start',70)
  for i in range(1,9):
   p.wait_for_timeout(13)
   finger('Move',70+i*step)
  if pause:p.wait_for_timeout(pause)
  finger('End')
  return pos()
 def check_stop(a):
  p.wait_for_timeout(400)
  assert not a[3] and pos()==a,(a,pos())
 a=drag()
 if reduced:
  check_stop(a);print('reduced OK');p.close();continue
 assert a[3],a
 p.wait_for_timeout(70);mid=pos()
 p.wait_for_timeout(390);z=pos()
 print('fast',a,mid,z)
 assert a[0]>mid[0]>z[0] and a[2]==z[2] and not z[3] and (a[0]-z[0])*a[2]<153
 check_stop(drag(3));check_stop(drag(15,100))
 a=drag();assert a[3];p.wait_for_timeout(40);finger('Start',200)
 halted=pos();finger('End');check_stop(halted)
 assert p.evaluate("page==='home'")
 finger('Start',100,220);finger('Move',60,255);finger('Move',30,270);finger('End')
 check_stop(pos())
 finger('Start',70);finger('Move',115);finger('Move',166);finger('Cancel');check_stop(pos())
 a=drag();assert a[3];p.evaluate("byName('宝山区')");ready(p)
 assert p.evaluate("!glideFrame&&clean()&&area(sel)==='宝山区'")
 print('slow, paused, touch stop, pinch, cancel, retarget OK')
 p.close()
b.close();pw.stop()
assert not errors,errors
