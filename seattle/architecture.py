"""Export a picking cage and the exact baked vertex and collision runs it controls."""
from contextlib import contextmanager
import json
from seattle.paths import PUBLIC
from seattle.builders import pioneer_place as district

class Fittings:
 def __init__(self,town,boxes):
  self.t=town
  self.boxes=boxes
  self.runs={}

 def begin(self,site):
  self.site=site
  self.start=len(self.boxes)
  self.offsets={k:len(d[0]) for k,d in self.t.bins.items()}

 def end(self,exclude=()):
  tiles={}
  for k,d in self.t.bins.items():
   lo=self.offsets.get(k,0)
   if len(d[0])>lo: tiles[k]=[lo,len(d[0])]
  self.runs[self.site]=dict(tiles=tiles,boxes=[i for i in range(self.start,len(self.boxes)) if i-self.start not in exclude])

 @contextmanager
 def record(self,site):
  """Record the mesh and the walking obstacles added within the block."""
  first=len(self.t.obstacles)
  self.begin(site)
  with self.t.owners.of(site):yield
  self.end()
  self.runs[site]['obstacles']=[first,len(self.t.obstacles)]

 def save(self):
  from seattle.builders import plummer as p, soap_works as f, stable as s
  specs={}
  def site(key,name,walk,u,v,z,depth,width,eave,rise,feature):
   nonlocal pts,edges
   pts={};edges=[]
   specs[key]=dict(name=name,walk=walk,center=[u,v,z],size=[depth,width,eave,rise],
                   points=pts,edges=edges,feature=feature,**self.runs[key])
  def path(*keys):
   for a,b in zip(keys,keys[1:]):
    assert a in pts and b in pts
    edges.append([a,b])
  def rect(label,x,y,x2,y2,z):
   keys=[]
   for side,u,v in [('NW',x,y2),('SW',x,y),('SE',x2,y),('NE',x2,y2)]:
    k=label+' '+side;keys.append(k);pts[k]=[u,v,z]
   path(*keys,keys[0])
   return keys
  def walls(a,b):
   for i,j in zip(a,b):path(i,j)
  pts=edges=None
  site('S432','Plummer residence','plummer',(p.x+p.a+p.b)/2,(p.s+p.north)/2,p.Z,p.L+p.b,p.north-p.s,p.e,p.h-p.e,'West peak')
  # Reuse the exact feature definitions used when fitting the two cameras.
  from seattle.fits.fit_plummer import labels
  for q,point in labels(p.fit["d"]).items():
   if q.startswith('Corner'):continue
   pts[q]=[*point[:2],p.Z+point[2]]
  pts['North peak']=[p.c,p.north+.25,p.Z+p.h]
  pts['Roof junction']=[p.c,p.y,p.Z+p.h]
  path('North eave','West peak','South eave','Front valley','Wing left eave','South peak','Wing right eave')
  path('West peak','Roof junction','North peak')
  path('Roof junction','South peak')
  for j in ['Front','South']:
   path(j+' rail left',j+' gallery left',j+' gallery right',j+' rail right',j+' rail left')
  path('Front gallery right','Front return')
  path('South gallery left','Front valley')
  pts['Rear valley']=[p.a,p.n,p.Z+p.e]
  path('North eave','Rear valley','Roof junction','Front valley')
  for j,u in [('East',p.a+p.b+.23),('Inner',p.a-.23)]:
   k=j+' north eave';pts[k]=[u,p.north+.25,p.Z+p.e]
   path('North peak',k,'Wing right eave' if j=='East' else 'Rear valley')
  site('S438','Plummer stable','stable',s.u,s.v,s.floor,s.length,s.width,s.eave,s.ridge-s.eave,'Front peak')
  x,y,z=s.west,s.south,s.floor
  a,n=x+s.length,y+s.width
  r=rect('Eave',x,y-.34,a+.33,n+.34,z+s.eave-.16)
  walls(rect('Sill',x,y,a,n,z),r)
  pts.update({'Front peak':[x-.14,s.v,z+8.26],'Rear peak':[a+.33,s.v,z+s.ridge],
   'West ridge':[x+.04,s.v,z+s.ridge]})
  path('West ridge','Rear peak');path(r[2],'Rear peak',r[3])
  for pole,sign,end in [('North',1,r[0]),('South',-1,r[1])]:
   pts[pole+' shoulder']=[x-.14,s.v+sign*2.46,z+6.84]
   pts[pole+' parapet']=[x-.14,s.v+sign*s.width/2,z+6.84]
   pts[pole+' jamb']=[x-.12,s.v+sign*1.53,z+3.91]
   pts[pole+' threshold']=[x,s.v+sign*1.53,z]
   pts[pole+' loft window']=[x-.25,s.v+sign*1.22,z+5.6]
   path('Front peak',pole+' shoulder',pole+' parapet',end)
  path('North threshold','North jamb','South jamb','South threshold')
  site('S437','Seattle Soap Factory','soap',f.west+f.length/2,f.north-f.width/2,f.floor,f.length,f.width,f.eave-f.floor,f.ridge-f.eave,'Chimney cap')
  x,y,z=f.west,f.south,f.floor
  a,n=x+f.length,f.north
  r=rect('Eave',x,y-.29,a+.31,n+.29,f.eave-.075)
  walls(rect('Sill',x,y,a,n,z),r)
  pts.update({'North parapet':[x,n,f.ridge+.36],'South parapet':[x,y,f.ridge+.36],
   'West ridge':[x,(n+y)/2,f.ridge],'Rear peak':[a+.31,(n+y)/2,f.ridge],
   'Chimney cap':[*f.stack,f.cap],'Stack base':[*f.stack,z]})
  path(r[0],'North parapet','South parapet',r[1]);path('West ridge','Rear peak')
  path(r[2],'Rear peak',r[3])
  for sign,k in [(-1,'West'),(1,'East')]:
   pts[k+' lip']=[f.stack[0]+sign*.708,f.stack[1],f.cap]
   pts[k+' foot']=[f.stack[0]+sign*1.15,f.stack[1],z]
   path('Chimney cap',k+' lip',k+' foot')
  sh=rect('Shed',x+2.54,y-3.64,x+12.7,y,z+3.04)
  for i in [0,3]:pts[sh[i]][2]=z+4.08
  from seattle.fits.fit_landmarks import landmarks
  specs.update(landmarks(self))
  from seattle.fits import fit_marion
  for i in fit_marion.ids:
   key=f"S{i:03d}"
   specs[key]=fit_marion.cage(i,self.runs[key])
  from seattle.builders import brown_church
  from seattle.fits import fit_brown
  specs['S001']=fit_brown.cage(self.runs['S001'], brown_church.spire(self.t.CP[336]), brown_church.dimensions, brown_church.floor_drop)
  from seattle.builders import plymouth_church
  from seattle.fits import fit_plymouth
  specs['S002']=fit_plymouth.cage(self.runs['S002'], self.t.CP[315], plymouth_church.dimensions, plymouth_church.floor_drop)
  from seattle.fits import fit_house5
  from seattle.builders import house5
  specs['S005']=fit_house5.cage(self.runs['S005'],self.t.CP[249],house5.dims)
  from seattle.fits import fit_madison
  from seattle.builders import madison
  specs['S441']=fit_madison.cage(self.runs['S441'],madison.dims)
  from seattle.fits import fit_brotherhood
  from seattle.builders import brotherhood
  specs['S063']=fit_brotherhood.cage(self.runs['S063'],brotherhood.dims)
  from seattle.fits import fit_denny_home
  from seattle.builders import denny_home
  specs['S072']=fit_denny_home.cage(self.runs['S072'],denny_home.dims)
  from seattle.fits import fit_arthur
  from seattle.builders import arthur
  specs['S260']=fit_arthur.cage(self.runs['S260'],arthur.dims)
  from seattle.fits import fit_baxter
  from seattle.builders import baxter
  specs['S064']=fit_baxter.cage(self.runs['S064'],baxter.dims)
  from seattle.fits import fit_stewart
  specs.update(fit_stewart.cages(self.runs,self.t.CP))
  from seattle.fits.fit_storefronts import storefronts
  specs.update(storefronts(self))
  data=dict(origin=district.origin,angle=district.angle,sites=specs)
  (PUBLIC/'survey/architecture.json').write_text(json.dumps(data,indent=1,ensure_ascii=False)+'\n')
