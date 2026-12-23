"""Local image measurements. Re-run against the bundled Viewfinder cameras.
P uses a 1600 x 973 working copy. AV is a 1450 x 865 crop of photo 18
from (54%,41%) to (100%,91.9%). No changes to the bundle or its controls.
"""
import json
from math import tan,radians,cos,sin
import numpy as np
from seattle.paths import PUBLIC
from seattle.builders import pioneer_place as pl

def survey():
 return {q['letter']:q for q in json.load(open(PUBLIC/'survey/controls.json'))['photos']}

def ray(q,x,y):
 a=pl.angle
 rot=np.array([[cos(a),-sin(a),0],[sin(a),cos(a),0],[0,0,1]])
 if q['letter']=='AV':u,v=.54+x*.46/1450,.41+y*.509/865
 else:u,v=x/1600,y/973
 return (np.r_[pl.local(*q['cam'][:2]),q['cam'][2]],
         np.array([u-.5,(.5-v)/q['aspect'],.5/tan(radians(q['fov'])/2)])@q['axes']@rot)

def cross(q,p,a):
 l,d=ray(q['P'],*p)
 r,f=ray(q['AV'],*a)
 s,t=np.linalg.lstsq(np.array([d,-f]).T,r-l,rcond=None)[0]
 assert min(s,t)>0
 L,R=l+s*d,r+t*f
 return (L+R)/2,np.linalg.norm(L-R)

def intersect(q,x,y,v):
 l,d=ray(q['P'],x,y)
 return l+d*((v-l[1])/d[1])

# The west roof lies under the small cap. Compare the two unobstructed
# east corners separately, rather than constraining them to be rectangular.
ties=[
 ('West south peak',(587,244),(725,328)),
 ('West east eave',(645,286),(765,356)),
 ('East south peak',(935,276),(790,310)),
 ('East east eave',(982,298),(825,328))]
def project(q,pt,width=1600):
 x,y=pl.world(*pt[:2])
 a,b,d=np.asarray(q['axes'])@(np.array([x,y,pt[2]])-q['cam'])
 assert d>0
 return width*(np.array([.5,.5/q['aspect']])+np.array([a,-b])/(2*d*tan(radians(q['fov'])/2)))

def foreground(q):
 """Working picks in P. Compare the previous walk with the street-width
 hypothesis using unchanged camera axes, focal length and full scan."""
 from seattle.builders import lava
 p=q['P']
 def cp(i):
  x,y,z=next(m['xyz'] for m in p['marks'] if m['i']==i)
  return *pl.local(x,y),z
 old={150:(*cp(178)[:2],11.8,21.6,0,cp(178)[2],-45.27,-51.15),
      425:(70.9,-82,9.5,10.5,0,-44.84,-47.92,-50.82),
      426:(80.28,-76,7.42,8.34,0,-45.52,-48.12,-50.91),
      427:(85.85,-61.9,10.3,20.7,1.57,-43.36,-47.17,-51.2),
      428:(117.34,-84.83,6.02,11.45,-1.57,-45.75,-48.13,-51.15)}
 new={r[0]:r[2:10] for r in lava.sites(cp)}
 # Intersect the near_sill rays at a common reference depth. Since
 # the two picks are on opposite sides of the road, the angular span
 # fixes scale given a frontage separation of 66 feet.
 l,a=ray(p,461,504)
 _,b=ray(p,1331,540)
 dist=66*.3048/(b[0]/b[1]-a[0]/a[1])
 print('Equal-depth estimate (m)',round(dist,2),'from P')
 for r in (a,b):print('sill', (l+r*dist/r[1]).round(2))
 def landmarks(block,before):
  u,v,w,d,_,z,e,f=block[150];a=u-w/2
  yield 'White ridge',(1528,120),(u,v,z)
  yield 'White front eave',(1336,243),(a-.23,v-.18,e-.13)
  yield 'White back eave',(1235,247),(a-.23,v+d+.18,e-.13)
  yield 'White front foot',(1331,540),(a,v,f)
  yield 'White back foot',(1231,497),(a,v+d,f)
  fs=[.117,.362,.607,.86] if before else [.239,.478,.699,.907]
  for j,x in enumerate([1257,1280,1305,1330]):
   yield 'Upper sash '+str(j+1),(x,298),(a-.186,v+d*(1-fs[j]),f+(4.395 if before else 5.43))
  yield 'White door head',(1292,432),(a-.17,v+d*(1-(fs[2] if before else .64)),f+(2.46 if before else 2.28))
  u,v,w,d,_,z,e,f=block[425]
  yield 'Plank ridge',(75,222),(u,v,z)
  yield 'Plank east eave',(208,326),(u+w/2+.23,v-.18,e-.13)
  for j,x in enumerate([40,111]):
   yield 'Loft sash '+str(j+1),(x,295),(u+([-1.34,1.34] if before else [-.72,.86])[j],v-.18,f+(3.72 if before else 3.825))
  u,v,w,d,_,z,e,f=block[426]
  yield 'Yard ridge',(358,255),(u,v,z)
  yield 'Yard east eave',(454,345),(u+w/2+.23,v-.18,e-.13)
  front=v-(6.22 if before else 4.35)
  for j,x in enumerate([194,458]):
   yield 'Lean-to eave '+str(j+1),(x,[405,418][j]),(u+(2*j-1)*(3.89 if before else 2.71+.28*j),front-(.27 if before else .2),f+2.11 if before else -49.31)
  yield 'Lean-to sash',(314,441),(u-(.31 if before else .11),front-.18,f+(1.395 if before else 1.185))
  yield 'Chimney cap',(265,242),(u-(1.98 if before else 1.95),v-(1.76 if before else 1.2),e+3.12 if before else -45.67)
  u,v,w,d,_,z,e,f=block[427]
  for j,x in enumerate([192,379]):
   yield 'Smithy sign '+str(j+1),(x,[233,242][j]),((74.94 if before else 78.02)+(2*j-1)*(4.11 if before else 3.525),v-.413,z+(.75 if before else .415))
  u,v,w,d,_,z,e,f=block[428]
  yield 'Dark ridge',(1372,220),(u,v,z)
  yield 'Dark south eave',(1395,335),(u-.18,v-w/2-.23,e-.13)
  yield 'Dark north eave',(1339,333),(u-.18,v+w/2+.23,e-.13)
  yield 'Dark loft sash',(1374,337),(u-.18,v-(0 if before else .41),e+(.84 if before else -.12))
 errors=[]
 for (name,pick,last),(_,_,now) in zip(landmarks(old,True),landmarks(new,False)):
  xy=project(p,np.array(now)-[0,0,3])
  vals=[np.linalg.norm(project(p,last)-pick),np.linalg.norm(xy-pick)]
  print('%-20s %6.1f -> %5.1f px'%(name,*vals),xy.round(1))
  errors.append(vals)
 print('P working picks:',len(errors),'median errors',np.median(errors,0).round(2),'RMS',np.sqrt(np.mean(np.square(errors),0)).round(2))
 assert len(errors)==26 and np.median(errors,0)[1]<6 and max(e[1] for e in errors)<18
 print('AU near hypothesis at 1500 px',project(q['AU'],[new[150][0],new[150][1],new[150][5]],1500).round(1))

if __name__=='__main__':
 q=survey()
 pts=[]
 for title,p,a in ties:
  m,gap=cross(q,p,a)
  print(title,m.round(2),'ray separation (m)',round(gap,2))
  assert gap<.6
  pts.append(m)
 for j in [0,2]:
  a,b=pts[j:j+2]
  print('width and rise if symmetric',round(2*(b[0]-a[0]),2),round(a[2]-b[2],2))
 foreground(q)
