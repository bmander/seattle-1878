"""Local fit to two distinct exposures of the Plummer residence.
UW Curtis 1250, SPL 2211. Plan prior from the georeferenced 1884 Sanborn.
Run after placing the two attributed library JPGs in public/survey.
No shared Viewfinder points or cameras modified.
"""
from math import sin,cos,tan,atan,pi,degrees
from pathlib import Path
import numpy as np, json
from scipy.optimize import least_squares
import pioneer_place as pl

# West wall, front centre, front width and length, rear width, south wall,
# eave and peak height above grade, gallery roof, gallery depth, two stacks.
prior=[112.45,-260.2,8.,9.05,7.86,-266.8,6.1,8.7,4.42,1.87,117,124.9,9.52,-259.9,-258.2,9.4]
uncertainty=[.2,.2,.42,.61,.5,.48,.48,.56,.33,.24,1.8,.93,.56,.63,2.15,.7]
level=-51.37
def labels(d):
 x,y,w,L,b,s,e,h,k,r,t1,t2,z,y1,y2,z2=d
 a=x+L;c=a+b/2;n=y+w/2;m=y-w/2
 return {
 'West peak':(x-.26,y,h),'North eave':(x-.23,n+.24,e),'South eave':(x-.23,m-.24,e),
 'Front gallery left':(x-r,n+.05,k),'Front gallery right':(x-r,m-.05,k),
 'Front rail left':(x-r,n,k+.69),'Front rail right':(x-r,m,k+.69),
 'West sash north':(x,y+1.39,k+1.49),'West sash south':(x,y-1.39,k+1.49),
 'Front return':(x,m,k),'Front valley':(a,m,e),
 'South peak':(c,s-.25,h),'Wing right eave':(a+b+.23,s-.25,e),
 'Wing left eave':(a-.23,s-.25,e),
 'South gallery left':(a-r,s-r,k),'South gallery right':(a+b,s-r,k),
 'South rail left':(a-r,s-r,k+.69),'South rail right':(a+b,s-r,k+.69),
 'West chimney':(t1,y1,z),'East chimney':(t2,y2,z2),
 'Corner post':(107.94,-269.15,1.62),'Corner base':(107.94,-269.15,.02),
 'Front door':(x,y+2.77,2.1)}
# Pixel picks on repository scans, without resizing.
first={'West peak':(130,225),'North eave':(14,323),'South eave':(244,317),
 'Front gallery right':(214,368),'Front rail right':(214,347),
 'West sash north':(95,333),'West sash south':(172,327),
 'Front valley':(389,334),'South peak':(544,249),'Wing right eave':(593,338),
 'Wing left eave':(497,329),'South gallery left':(529,371),'South gallery right':(635,379),
 'South rail left':(529,351),'South rail right':(635,359),
 'West chimney':(239,181),'East chimney':(287,205),'Corner post':(372,447),'Corner base':(372,510)}
second={'West peak':(239,44),'North eave':(84,163),'South eave':(402,150),
 'Front gallery left':(67,216),'Front gallery right':(366,203),
 'Front rail left':(67,188),'Front rail right':(366,177),
 'West sash north':(190,156),'West sash south':(291,151),
 'Front return':(390,216),'Front valley':(467,202),'South peak':(585,133),
 'Wing right eave':(598,212),'Wing left eave':(577,197),
 'South gallery left':(630,240),'South rail left':(630,219),
 'West chimney':(310,29),'Corner post':(687,299),'Corner base':(687,416)}
frames=[(first,768,651),(second,729,486)]
def axes(c):
 az,t,r=c[3:6]
 a=np.array([cos(az),sin(az),0]);d=np.array([-sin(az)*cos(t),cos(az)*cos(t),sin(t)]);b=np.cross(a,d)
 return np.array([a*cos(r)+b*sin(r),b*cos(r)-a*sin(r),d])
def project(c,P,W,H):
 x,y,z=axes(c)@(P-c[:3]).T
 return np.stack([x,-y],axis=-1)*c[6]/z[:,None]+[W/2,H/2]
def fit(show=False):
 def errors(p,report=False):
  d=p[:len(prior)]
  pts=labels(d)
  res=list((d-prior)/uncertainty)
  for (pick,W,H),c in zip(frames,p[len(prior):].reshape(2,7)):
   xy=project(c,np.array([pts[key] for key in pick]),W,H)
   delta=xy-list(pick.values())
   if report:
    print('pose',c.round(4),'rms',np.mean(np.sum(delta**2,axis=1))**.5)
    print(list(zip(pick,delta.round().astype(int).tolist())))
   for key,err in zip(pick,delta):
    sd=11 if key.startswith('Corner') else 8 if 'chimney' in key or 'valley' in key else 4
    res.extend(err/sd)
   res.extend([(c[2]-1.65)/.47,c[5]/.035,(c[6]-840)/230])
  return res
 initial=prior+[93,-284,1.7,-.87,.105,0,1080,91,-269,1.65,-1.3,.1,0,810]
 p=least_squares(errors,initial,loss='soft_l1',max_nfev=2000).x
 if show:print(p[:len(prior)].round(3));errors(p,True)
 return p[:len(prior)],p[len(prior):].reshape(2,7)
if __name__=='__main__':fit(True)

def export():
 d,cams=fit()
 root=Path('public/survey')
 R=np.array([[pl.C,-pl.S,0],[pl.S,pl.C,0],[0,0,1]])
 def scene(p):
  return [*pl.world(*p[:2]),level+p[2]]
 file=root/'controls.json'
 index=json.loads(file.read_text())
 index['photos']=[q for q in index['photos'] if q['letter'] not in ('AW','AX')]
 for i,((picks,W,H),c) in enumerate(zip(frames,cams)):
  j,letter,title,credit,source,note=(
  ('plummer','AW','Plummer home · Jackson and Occidental','UW Libraries, Asahel Curtis Collection 1250','https://digitalcollections.lib.washington.edu/digital/collection/curtis/id/1250','The stereo view shows two street trees, a side gallery and a gate on Jackson. UW dates this copy to about 1875–85. The Prosch album gives an earlier range for a matching view.'),
  ('plummer-west','AX','Plummer home · west porch','Seattle Public Library, spl_shp_15007','https://cdm16118.contentdm.oclc.org/digital/collection/p15015coll4/id/2211','Sammis, copied by Curtis. SPL labels this 1885. UW dates a duplicate to about 1861–65. The second chimney could not be matched reliably. Trees and fence details reflect the other photograph.'))[i]
  pts=labels(d)
  xy=project(c,np.array([pts[key] for key in picks]),W,H)
  marks=[]
  for (key,obs),uv in zip(picks.items(),xy):
   marks.append(dict(i=-1-list(pts).index(key),id='plummer-'+key.lower().replace(' ','-'),name=key,obs=list(np.array(obs)/[W,H]),fit=list(uv/[W,H]),xyz=scene(pts[key]),err=float(np.linalg.norm(uv-obs)),modeled=False,sigma=[None]*3))
  rms=float(np.mean([a['err']**2 for a in marks])**.5)
  q=dict(j=j,letter=letter,cam=scene(c),axes=(axes(c)@R.T).tolist(),lat=(c[1]-689.192831)/111182+47.60791294304874,lng=(c[0]+10.070102)/75191-122.33430300313955,alt=level+c[2]+55,az=c[3],tilt=c[4],roll=c[5],aspect=W/H,fov=degrees(2*atan(W/(2*c[6]))),station=None,photo=None,window=dict(captured_at_lower=None,captured_at_upper=None),title=title,credit=credit,source=source,localFit=True,fit=None,rms=rms,notes=note+' Local camera and roof fit using the 1884 Sanborn footprint. These image picks guided the model. Absolute height and lot position are approximate.',marks=marks)
  index['photos'].append(q)
 # Bracket the building's horizontal span, without assigning an image
 # pick to any obscured part of the distant roof.
 ab=next(q for q in index['photos'] if q['letter']=='AB')
 xf,yf,W,D,width,sy,eave,peak=d[:8]
 rays=[scene([u,v,peak]) for u in [xf-d[9],xf+D+width] for v in [sy-d[9],-252.86]]
 right,up,depth=np.array(ab['axes'])@(np.array(rays)-ab['cam']).T
 x0=.5+right/(depth*2*tan(np.radians(ab['fov'])/2))
 ab['plummerSpan']=[float(min(x0)),float(max(x0))]
 file.write_text(json.dumps(index,ensure_ascii=False,separators=(',',':')))
 Path('public/survey/plummer-fit.json').write_text(json.dumps(dict(d=d.tolist(),level=level,about="Local dimensions in metres. Coordinates run east and north from Mill and Commercial. See fit_plummer.py."),indent=1))
 import plummer
 reg=Path('register.json')
 rows=[q for q in json.loads(reg.read_text()) if q['id'] not in ['S432','S433']]
 for sid,name,lots,views,note in [
 ('S432','Charles and Ellander Plummer home',plummer.parts()[:2],['AB','AW','AX'],'The 1884 and 1888 Sanborn sheets show the cross wing on the northeast corner of Jackson and Occidental. Two street photographs guide the verandas and shutters. AB looks toward the property through a much larger stand of trees. Its individual roof is uncertain.'),
 ('S433','Plummer yard · service building',plummer.parts()[2:],['AW'],'The low service roof east of the Jackson gallery in AW is near the wood shed mapped in 1884. The roof shape and extent are inferred.')]:
  rows.append(dict(id=sid,name=name,district='Jackson Street',stage='estimate',mesh='town',parts=[[round(f,5) for f in (*pl.world(u,v),w,h,pl.angle)] for u,v,w,h in lots],controls=[],views=views,walk='plummer',source=index['photos'][-2]['source'],notes=note))
 reg.write_text(json.dumps(rows,ensure_ascii=False,indent=1))
if __name__=='__main__':export()
