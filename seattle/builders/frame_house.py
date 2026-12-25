"""The plain frame house or shop of the first model, from a few numbers. Most have since been replaced."""
import numpy as np

# Local facade coordinates: u across the face, v into the building.
def house(t,x,y,w,d,orient='S',stories=1,kind='',title='',color=None,peak=None,custom=None,parapet=None):
 chunk,face,box,pole,block,transform=t.chunk,t.face,t.box,t.pole,t.block,t.transform
 land,CP,footprints,rand,choice=t.land,t.CP,t.footprints,t.rand,t.choice
 shop=kind=='shop';mill=kind=='mill';school=kind=='school';barn=kind in ['mill','barn']
 inferred=not kind and not custom and peak is None and parapet is None
 color=color or choice([1,1,24,20,2,18,22] if not barn else [22,23,18])
 trim=choice([2,4,24,1]) if not barn else 16
 dx,dy={'S':(1,0),'N':(-1,0),'E':(0,1),'W':(0,-1)}[orient]
 W,D=(w,d) if dx else (d,w)
 h=stories*3.25+.32
 # Modest raised floors and slimmer bays on the unsurveyed house lots.
 if inferred:
  h=3.48*stories+.41
  w=min(w,7.36+.47*stories)
  W,D=(w,d) if dx else (d,w)
 if mill:h=5.7
 rise=w*(.18 if shop or mill else .33)
 ground=land(x+dy*d*.5,y-dx*d*.5)
 z=ground+(.654 if inferred else .43)
 if peak and abs(peak-(z+h+rise))<2.5:h=peak-z-rise
 if custom:
  z,ridge,rise=custom;h=ridge-z-rise-.1
 if parapet:
  if shop and orient in ('E','W'):
   # Keep the photographed parapet at its solved height. A shallow roof
   # behind it allows proper upper window clearance at the new entrance.
   rise=min(rise,max(.43,parapet-z-.48-5.88))
   if parapet-z-rise-.48<5.55:stories=1
  h=parapet-z-rise-.48
 top=z+h
 def P(u,v,t):return (x+dx*u-dy*(v-d/2),y+dy*u+dx*(v-d/2),t)
 def B(m,u,v,t,a,b,c,ao=25):
  X,Y,_=P(u,v,t);box(m,X,Y,t,*((a,b) if dx else (b,a)),c,ao)
 def F(m,*q,**kw):face(m,*[P(*p) for p in q],**kw)
 def L(m,p,q,r,R=None):pole(m,P(*p),P(*q),r,R)
 block(x,y,W,D);footprints.append([*transform(x,y),W,D,t.angle])
 chunk()
 B(5,0,d/2,z-4,w,d,4,16)
 B(color,0,d/2,z,w,d,h)
 a=w*.5
 for s in [-1,1]:
  F(color,(-a,0 if s<0 else d,top),(a,0 if s<0 else d,top),(0,0 if s<0 else d,top+rise))
  F(15,(0,-.35,top+rise+.1),(0,d+.35,top+rise+.1),(s*(a+.38),d+.35,top-.06),(s*(a+.38),-.35,top-.06))
 if not barn and not custom:
  B(17,w*.175,d*.7,top+.15, .62,.83,rise+.57)
 if shop:B(color,0,-.45,top-.4,w+.14,.26,rise+.76)
 if school:
  z0=CP[338][2]-3.98 if -180<y<-160 else top+rise*.98;b=1.45
  B(1,0,.72,z0-2,b,b,3.4)
  z1=z0+(1.4)
  L(15,(0,.72,z1),(0,.72,z1+(2.22)),b*.86,.04)
  B(3,0,.72,z1-.14,b+.45,b+.45,.23)
  for j in range(3):B(5,(j-1)*b*.23,.71-b/2,z1-b*.46,b*.135,.07,b*.33)
  L(14,(0,.72,z1),(0,.72,z1+(2.58)),.048)
 if barn:
  B(5,0,-.03,z,4.2,.08,3.78)
  for u in [-2.2,2.2]:B(23,u,-.13,z,.21,.21,4.08)
  B(20,0,-.13,z+3.86,4.58,.16,.24)
 chunk(x,y,1)
 for s in [-1,1]:
  B(trim,s*(a-.086),d*.5,z,.21,d+.1,h)
  B(5,s*(a+.05),d*.5,top-.15,.34,d+.64,.18)
  B(trim,s*(a+.36),d*.5,top-.2,.1,d+.72,.2)
  for v0 in [-.35,d+.35]:
   F(trim,(0,v0,top+rise+.11),(s*(a+.42),v0,top-.05),(s*(a+.42),v0,top-.27),(0,v0,top+rise-.11))
 B(trim,0,-.05,z-.1,w,.14,.2)
 if shop:
  for off,tall in [(.36,.22),(.07,.11),(-.76,.15)]:
   B(trim,0,-.59,top+rise+off-.1,w+.52,.5,tall)
  if title:
   B(13,0,-.611,top+rise-1.04,w-.12,.12,1.1)
   t.bins[t.tile][2].append([title,*transform(*P(0,-.695,0)[:2]),top+rise-.48,orient,w-.42,1.02,t.angle])
 def window(u,v,bottom,width,height,side,lit):
  def pt(q,z,ofs):
   return (u+q,v-ofs,z) if side==0 else (u+side*ofs,v+q,z)
  def part(m,q,z,a,h,t=.06):
   X,Y,_=pt(q,z,.116)
   B(m,X,Y,z,*((a,t) if side==0 else (t,a)),h)
  chunk(x,y,0 if -278<y<60 and -308<x<0 else 1)
  A=width/2
  part(5,0,bottom-.1,width+.26,height+.23,.16)
  F(lit,pt(-A,bottom,.208),pt(A,bottom,.208),pt(A,bottom+height,.208),pt(-A,bottom+height,.208),uv=True)
  chunk(x,y,2)
  for j in [-1,1]:part(trim,j*(A+.055),bottom-.1,.11,height+.18,.23)
  for off in [-.1,height]:part(trim,0,bottom+off,width+.35,.105,.29)
  for j in range(1,4 if shop else 2):
   part(28,-A+width*j/(4 if shop else 2),bottom,.049,height,.24)
  for r in ([.28,.68] if not shop else [.74]):part(5,0,bottom+height*r,width,.05,.24)
 if inferred:
  # Slender attic sash, returned eaves, a built-up chimney cap.
  window(0,0,top+.07,.612,1.167,0,6)
  B(17,w*.175,d*.7,top+rise+.424,.827,.983,.159)
  for j in [-1,1]:
   B(trim,j*(a-.24),-.12,top-.26,.971,.32,.146)
   B(trim,j*a,d/2,z,w*.017,d+.29,.141)
 for floor in range(stories):
  H=z+h*floor/stories
  for j in [-1,1]:
   if not barn or w>9:window(j*w*.31,0,H+(.46 if shop else .8),(w*.296 if shop else .878 if inferred else w*.128),2.12 if shop else 1.963 if inferred else 1.64,0,choice([6,8,9,10,11]) if not barn else 6)
   for k in range(0 if mill or custom else max(2,int(d/3.45))):
    window(j*a,d*(k+.5)/max(2,int(d/3.45)),H+(2.58 if mill else .83),1.5 if barn else .839 if inferred else 1.04,1.89 if inferred else 1.54,j,choice([8,9,6,6,6,11]))
  if floor:window(0,0,H+.76,1.14,1.68,0,choice([6,8,9]))
 if not shop and not barn and not school and not custom and rise>2:window(0,0,top+.25,.82,1.04,0,choice([6,8]))
 chunk(x,y,0 if -233<y<60 and -308<x<0 else 1)
 if not barn:
  B(5,0,-.08,z,1.62,.19,2.68)
  B(12,0,-.16,z,1.24,.12,2.41)
  for j in [-1,1]:B(trim,j*.75,-.18,z,.115,.16,2.65)
  B(trim,0,-.18,z+2.59,1.76,.18,.19)
  F(9,(-.59,-.23,z+2.12),(.59,-.23,z+2.12),(.59,-.23,z+2.42),(-.59,-.23,z+2.42),uv=True)
  veranda=shop or not custom and rand.random()<.56
  V=w if veranda else 2.44;dep=1.85 if veranda else .8
  B(22,0,-dep/2,z-.23,V,dep,.23)
  for i in range(3):B(16,0,-dep-.15-.27*i,z-.36-.15*i,2.12,.31,.16)
  xx,yy,_=P(0,-dep/2,z);block(xx,yy,*((V,dep) if dx else (dep,V)))
  if veranda:
   B(15,0,-1,z+2.8,w+.25,2.31,.16)
   B(trim,0,-2.08,z+2.63,w+.25,.16,.22)
   for j in [-.475,-.16,.16,.475]:
    B(trim,j*w,-1.72,z,.118,.118,2.84)
    B(trim,j*w,-1.72,z+2.34,.22,.22,.35)
    B(16,j*w,-1.72,z-2,.2,.2,2)
   chunk(x,y,2)
   for j in [-1,1]:
    B(trim,j*w*.318,-1.73,z+.84,w*.315,.12,.095)
    if not shop:
     for k in range(9):B(trim,j*w*(.18+k*.034),-1.73,z,.04,.04,.85)
  chunk(x,y,2)
  for j in [-1,1]:
   for k in [.21,1.03]:B(13,j*.282,-.236,z+k,.43,.046,.69)
  B(14,.47,-.29,z+.91,.09,.09,.1)
 if barn:
  for j in np.arange(-a+.12,a,.38):
   if abs(j)>2.16:B(16,j,-.024,z,.06,.07,h)
  for j in np.arange(.08,d,.42):
   for s in [-1,1]:B(16,s*a,j,z,.055,.058,h)
 chunk(x,y,2)
 for k in range(1,int(h/.24)):
  if not barn:
   for j in [-1,1]:B(16,j*a,d/2,z+.24*k,.018,d,.015,13)
   B(16,0,-.015,z+.24*k,w,.024,.014,13)
