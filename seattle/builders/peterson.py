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
from seattle.builders import waterfront_1878

survey = PUBLIC/'survey'

def ray(u,v,x):
    """Intersect a photographic bearing with an assumed station up the slope."""
    return sight('F',u,v,x)

# Four sheds on piles: the tip of the roof in F, name and note. waterfront_1878.py has their shapes.
roofs = {
 478:((1379,583),'Cabin on a float below the log wall','The smallest of the row stands on a float. F shows it at high tide with the water at its sill, S at low tide on the beach. It has upright boards and a roof of a few loose planks. No opening shows. Its depth and its back are inferred.'),
 479:((1461,539),'Pile shed with a loft window','A shed of upright boards on piles, in F and S. A white square under the ridge, a pale patch and a white door at the right show in both. The back is inferred.'),
 480:((1541.75,550.59),'Shore shed · cross roof','Its roof runs along the shore between two gables, in F and S. A rail, two dark openings and a pale door show in the front, and a white cloth lies on the roof. A narrow boarded lean-to stands at its north end.'),
 481:((1600,542),'Shore shed · south gable','Only the rake reaches the edge of F. S supplies the rest: a gable of upright boards with one window of six panes and no door. A low lean-to fills the gap to the next gable.'),
}
over=.35

def register():
    path=DATA/'register.json'
    sites=json.loads(path.read_text())
    for n,(pick,name,note) in roofs.items():
        key='S'+str(n)
        site=dict(id=key,stage='estimate',controls=[],name=name,district='Peterson waterfront',
                  parts=waterfront_1878.lots(n),notes=note,mesh='town',views=['F','S'],detailF=list(pick))
        old=next((s for s in sites if s['id']==key),None)
        if old:
            assert old['district']==site['district']
            sites[sites.index(old)]=site
        else:
            sites.append(site)
    path.write_text(json.dumps(sites,indent=1,ensure_ascii=False)+'\n')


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

lots=[waterfront_1878.lot(n) for n in roofs]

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
    for n in roofs:
        waterfront_1878.shore(t,n)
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
