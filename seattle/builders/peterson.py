"""Roof and crown studies from Peterson F. Units are scan pixels and town metres.

Run python3 -m seattle.builders.peterson to refresh the estimated lots after changing picks.
These sightlines are deliberately separate from Viewfinder observations.
"""
from math import cos, sin, pi, ceil
import json
from random import Random
from seattle.paths import DATA, PUBLIC
from seattle.builders.middle_distance import tree as orchard_tree
from seattle.viewfinder import photos, sight
from seattle import trees

survey = PUBLIC/'survey'

def ray(u,v,x):
    """Intersect a photographic bearing with an assumed station up the slope."""
    return sight('F',u,v,x)

# Four sheds on piles. West rake tip (or near edge of ridge), x station,
# frontage, depth, roof rise, storeys, finish, form, other views, description.
roofs = {
 478:(1383,571,-353,3,6,1.1,1,22,'pier','S','Low shed at the waterline','The smallest shed stands lower and further out than its neighbours. The water hides its foundation.'),
 479:(1462,540,-350,4.5,8,1.95,1,18,'pier','S','Pile shed with a loft window','A bright square under the ridge and the open piles beneath the floor recur in S. The depth and working platform are inferred.'),
 480:(1547,552,-346,4.7,7,1.5,1,22,'pierSide','S','Shore shed · cross roof','A short side roof fills the gap between the taller gable and the row continuing south in S. The shared deck is conjectural.'),
 481:(1600,542,-351,4,7,1.8,1,23,'pier','S','Shore shed · south gable','Only the rake reaches the edge of F. S supplies the rest of the front and its height relative to the northern shed. S shows one window of six panes in it and no door.'),
}
over=.35

def lot(row):
    u,v,x,w,d = row[:5]
    return [round(x+over+d/2,5), round(tip(row)[1],5), d,w,0]

def register():
    path=DATA/'register.json'
    sites=json.loads(path.read_text())
    for n,r in roofs.items():
        key='S'+str(n)
        site=dict(id=key,stage='estimate',controls=[],name=r[-2],district='Peterson waterfront',
                  parts=[lot(r)],notes=r[-1],mesh='town',views=['F',*r[-3].split()],detailF=r[:2])
        old=next((s for s in sites if s['id']==key),None)
        if old:
            assert old['district']==site['district']
            sites[sites.index(old)]=site
        else:
            sites.append(site)
    path.write_text(json.dumps(sites,indent=1,ensure_ascii=False)+'\n')


def tip(row):
    u,v,x,w,d = row[:5]
    side=row[8]=='pierSide'
    return ray(u,v,x+over+d/2 if side else x)

def porch(t,x,y,w,floor,height,depth=1.65):
    t.chunk()
    t.box(16,x-depth/2,y,floor-.18,depth,w,.19)
    t.face(15,(x,y-w/2,floor+height+.51),(x,y+w/2,floor+height+.51),
           (x-depth-.18,y+w/2,floor+height),(x-depth-.18,y-w/2,floor+height))
    t.box(1,x-depth,y,floor+height-.14,.2,w,.17)
    count=ceil(w/2.7)
    for j in range(count+1):
        v=y+(w-.25)*(j/count-.5)
        t.box(1,x-depth+.07,v,floor,.14,.14,height)
        t.box(16,x-depth+.07,v,t.land(x-depth,v)-.4,.2,.2,max(.1,floor-t.land(x-depth,v)+.4))
    t.chunk(x,y,1)
    for sign in [-1,1]:
        t.box(1,x-depth,y+sign*w*.325,floor+.83,.092,w*.35,.09)
        for j in range(int(w*1.7)):
            t.box(1,x-depth,y+sign*(w*.15+j*.2),floor,.044,.044,.83)

def building(t,n,row):
    """One of the sheds on piles."""
    u,v,x,w,d,rise,_,paint,form=row[:9]
    lotbox=lot(row)
    X,Y=lotbox[:2]
    _,_,z=tip(row)
    west,east=x+over,x+d+over
    north,south=Y+w/2,Y-w/2
    side=form=='pierSide'
    floor={478:-54.06,479:-53.12,480:-53.31,481:-53.17}[n]
    eave=z-rise
    box,face=t.box,t.face
    t.chunk()
    t.footprints.append(lotbox)
    t.block(X,Y,d,w)
    box(43,X-.42,Y,floor-.21,d+1.6,w+.39,.21)
    for a in [west-.65,X,east]:
        for b in [south+.16,north-.16]:
            t.pole(39,(a,b,-55.4),(a,b,floor),.15,.136,6)
    for a in [west-.61,east]:
        box(16,a,Y,floor-.39,.18,w+.37,.21)
    box(paint,X,Y,floor,d,w,eave-floor)
    # For the cross roof the pick is halfway along the ridge. Split it at
    # the pick so the vertex survives quantization in the resident mesh.
    def local(a,b,h):
        return (X+b,Y+a,h) if side else (X+a,Y+b,h)
    L,R=(w/2,d/2) if side else (d/2,w/2)
    for s in (-1,1):
        face(paint,local(s*L,-R,eave),local(s*L,R,eave),local(s*L,0,z))
        for a,b in [(-L-over,0),(0,L+over)]:
            face(15,local(a,0,z),local(b,0,z),local(b,s*(R+over),eave-.16),local(a,s*(R+over),eave-.16))
        for a in [-L-over,L+over]:
            p,q=local(a,0,z),local(a,s*(R+over),eave-.16)
            face(16,p,q,(*q[:2],q[2]-.17),(*p[:2],z-.17))
        box(16,X,Y+s*(w/2+.02),eave-.14,d+.21,.13,.16)
    def sash(b,h,width,height):
        def board(m,y0,W,H,k):
            face(m,(west-k,b-W/2,y0),(west-k,b+W/2,y0),(west-k,b+W/2,y0+H),(west-k,b-W/2,y0+H),uv=True)
        t.chunk()
        board(16,h-.1,width+.24,height+.2,.045)
        board(6,h,width,height,.064)
        t.chunk(X,Y,1)
        board(4,h+height*.5,width,.055,.092)
        board(4,h,.045,height,.094)
        box(16,west,b,h-.115,.24,width+.38,.11)
    if n==479:sash(Y,eave+.12,.71,min(1.14,rise*.47))
    t.chunk()
    # S shows one window and no door in the front of 481.
    if n==481:sash(Y,-52.4,.74,1.28)
    else:box(16,west-.04,Y,floor,.09,1.23,min(1.95,eave-floor-.09))
    if n==479:sash(Y+1.33,floor+.77,.61,.93)

# Silhouette samples. A crown may stand for several trees. Keep the roads,
# the school yard and the open ascent at Madison clear.
hardwoods=[
 (111,298,-163),(136,315,-159),(159,324,-155),(181,361,-230),(197,371,-234),
 (249,337,-150),(285,342,-149),(317,340,-171),(365,287,-157),
 (327,385,-236),(366,386,-244),(413,365,-205),
 (439,323,-194),(458,334,-194),(480,338,-196),(500,345,-196),(517,357,-199),
 (841,258,-60),(700,403,-256),(745,393,-243),(773,410,-256),
 (894,382,-248),(918,372,-242),(1009,356,-206),(1034,332,-206),(1055,351,-206),
 (1112,415,-260),(1201,303,-162),(1231,297,-147),(1255,307,-135),(1302,284,-106),
 (1381,307,-189),(1418,305,-190),(1467,303,-201),(1491,314,-207),
 (1511,385,-269),(1524,404,-272),(1572,276,-158)]
conifers=[(719,266,-88),(772,213,-58),(817,258,-60),(908,243,-55),
          (1152,249,-63),(1190,251,-44),(1226,239,-60),(1348,217,55),(1437,225,45)]

# The two overlapping background meshes extend beyond the surveyed grid.
# Cap their speculative relief and second growth with the skyline between
# identifiable trees. Taper out on either side of F, keeping both seams.
skyline=[(0,330),(140,316),(305,304),(455,295),(600,288),(740,286),(855,284),
         (1000,274),(1150,276),(1280,265),(1390,261),(1500,250),(1600,242)]

def backdrop(x,y,z,clearance=0):
    if x<155 or y < -480 or y>370:
        return z
    _,a,b=ray(*skyline[0],x)
    for point in skyline[1:]:
        _,c,d=ray(*point,x)
        if y>=c or point==skyline[-1]:
            f=max(0,min(1,(y-c)/(a-c)))
            limit=d+f*(b-d)-clearance
            weight=max(0,min(1,(x-155)/32,1-(y-a)/82,1-(c-y)/95))
            return z+weight*min(0,limit-z)
        a,b=c,d

def horizon():
    """The camera of F and the skyline above, for the cap on the far slope."""
    return dict(eye=photos['F']['cam'],rim=[ray(u,v,275) for u,v in skyline])

def on_lot(x,y):
    return any(abs(x-a)<w/2+1.5 and abs(y-b)<d/2+1.5 for a,b,w,d,_ in lots)

def replaced(x,y):
    # Keep consuming the town's original seeded draws outside this study.
    return (-302<x<0 and -398<y<-145) or on_lot(x,y)

lots=[lot(r) for r in roofs.values()]

def tree(t,pick,fir):
    u,v,x=pick
    x,y,top=ray(u,v,x)
    z=t.land(x,y)
    h=top-z
    t.chunk()
    if not fir:
        orchard_tree(t,x,y,h+.18,(u+v)%8,.47+.025*(u%6))
        return
    t.block(x,y,.27,.27)
    rng=Random(u*905+v)
    U=rng.uniform
    t.pole(39,(x,y,z-.52),(x,y,top),h*.015,.038,6)
    # Narrow beside a wall. The tips reach a quarter beyond r.
    wide=min(h*.143,max(.3,(trees.room(x,y)-.1)/1.25))
    # Sparse whorls let the sky show through the high solitary fir.
    for j in range(14):
        p=j/14
        r=wide*(1-p)**.71
        b=top-h*(.67-.65*p)
        for k in range(7):
            if rng.random()<.17:continue
            a=k*2*pi/7+j*2.38
            def point(offset,length,lift):
                return x+cos(a+offset)*length*r,y+sin(a+offset)*length*r,b+h*lift
            t.face(rng.choice([38,40]),point(0,0,.072),point(-.36,.64,.009),
                   point(0,U(.83,1.25),U(-.037,.014)),point(.36,.62,0))

def build(t):
    t.rotate()
    for n,row in roofs.items():
        building(t,n,row)
    t.chunk()
    # S shows the portico across the wide house and the porch next door.
    for idx,depth in [(327,2.1)]:
        x,y,z=t.CP[idx]
        w=t.fits[str(idx)]['halfWidth']*2-.76
        porch(t,x+over,y,w,t.land(x,y)+.33,2.65,depth)
    for picks,fir in [(hardwoods,False),(conifers,True)]:
        for pick in picks:
            tree(t,pick,fir)
    t.chunk()
    return horizon()

if __name__=='__main__':
    register()
