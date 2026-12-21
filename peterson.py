"""Roof and crown studies from Peterson F. Units are scan pixels and town metres.

Run python3 peterson.py to refresh the estimated lots after changing picks.
These sightlines are deliberately separate from Viewfinder observations.
"""
from math import cos, sin, pi, radians, tan, ceil
import json
from pathlib import Path
from random import Random
from middle_distance import tree as orchard_tree

survey = Path('public/survey')
camera = next(p for p in json.loads((survey/'controls.json').read_text())['photos'] if p['letter']=='F')
W,H = json.loads((survey/'thumb/sizes.json').read_text())['F']
focal = W / (2*tan(radians(camera['fov']/2)))

def ray(u,v,x):
    """Intersect a photographic bearing with an assumed station up the slope."""
    a,b,c = camera['cam']
    dx,dy,dz = [i*(u-W/2)+j*(H/2-v)+k*focal for i,j,k in zip(*camera['axes'])]
    return x, b+(x-a)*dy/dx, c+(x-a)*dz/dx

# West rake tip (or near edge of ridge), x station, frontage, depth, roof
# rise, storeys, finish, form, other reference views, description.
roofs = {
 455:(102,355,-196,8,9,2.4,2,24,'side','','Long eave by Plymouth','The light wall at the left of F runs across the slope below a dark crown. The end behind the church is uncertain.'),
 456:(243,383,-240,8.5,10,2.75,2,1,'gallery','','Gallery north of Brown Church','The west gable rises over a deep shadow and a row of slender porch posts. The side facing the church is hard to separate from the garden.'),
 457:(352,320,-105,8,11,3.0,2,2,'side','','Pale roof below the campus','The long pale building just left of the Brown Church spire is partly screened by trees. The ridge direction is provisional.'),
 458:(465,316,-78,7,10,2.1,1,24,'gable','','Spring slope · small gable','A low triangular end and a darker roof appear below Professor’s Row. F does not show the base.'),
 459:(600,298,-97,7.6,9,2.5,1,1,'gable','','Gable beside the schoolhouse','The little pale peak just north of the schoolhouse clears the roof of the Weed house in F. Its separation from the school is estimated.'),
 460:(357,468,-302,5.4,8,1.8,1,2,'front','','Narrow Front Street building','A pale square front and short roof stand just south of porch 242. The image does not establish continuity with the earlier John Denny site.'),
 461:(665,463,-302,6.9,10,2.35,1,1,'front','BA','Stepped front beside the Denny gable','Three tall openings face the bay under a raised central board. BA shows the earlier arrangement next to the little gable. The ridge behind is uncertain.'),
 462:(791,380,-235,6.2,6.35,2.15,1,22,'loft','AZ','Small gable above the Frye home','The end shows between trees above the Frye roof. A small building in the same opening in AZ supports a short footprint on the lower side of Second.'),
 463:(851,310,-157,8,11,2.85,2,1,'gallery','AB','Gallery above Madison','Two attic openings and a shaded band across the front distinguish the bright gable uphill from the Frye home. AB looks back across this slope, but the school hides part of the block.'),
 464:(916,318,-140,7,9,2.7,1,20,'gable','','Dark roof beside the gallery','A smaller gable sits between the gallery house and the square tower. Its lower wall merges into the fence line.'),
 465:(1064,301,-101,8,9,2.5,2,1,'gable','S','Third · gable south of the tower','The pale upper wall and dark roof appear at the left edge of S above the long low roof. The intervening walls are hidden.'),
 466:(1131,293,-100,6.5,9,2.3,2,24,'gable','S AL','Third · paired peaks, north','F and S show a small triangular peak immediately behind the long veranda. The corresponding pair in AL suggests a higher tier.'),
 467:(1166,284,-89,7.1,9,2.7,2,2,'gable','S AL','Third · paired peaks, south','The taller of two light roof ends behind the veranda. AL suggests these houses stand further uphill than the veranda. The gap between them is uncertain.'),
 468:(1150,307,-152,12,11,3.2,1,1,'veranda','S AL','Long veranda above Marion','The broad shingled slope and white open porch are particularly clear in S. A low roof crosses the sightline to the paired peaks in AL.'),
 469:(1232,289,-78,7,10,2.6,1,1,'gable','S','Small roof over the orchard','Just above the dark trees in F and S, a white rake turns into a short roof running uphill.'),
 470:(1277,268,-53,8,9,2.6,2,2,'gable','S','Upper Marion · high gable','Above the twin houses, the rake of a small pale gable breaks through the crowns. The grade and depth are approximate.'),
 471:(1386,277,-38,7,7,2.1,1,24,'gable','S','Upper Marion · low gable','A single pale triangle below the skyline building, with a dark flank to the right in S. The fence and trees conceal its base.'),
 472:(1459,276,-108,6,8,2.6,2,2,'gable','S','Upper slope · narrow north roof','A narrow light peak to the left of the broader roof above the white house. The ridge ends are difficult to separate in S.'),
 473:(1493,280,-92,8,9,3,2,1,'gable','S','Upper slope · broad south roof','A broad white gable above a stand of trees. Its wall below the eaves is mostly hidden in both wharf views.'),
 474:(1550,302,-146,6,8,2.5,1,24,'gable','S','Roof above the steep pair','A light gable at the right margin of F stands uphill from the steep paired roofs in S. The rear elevation is unknown.'),
 475:(1541,344,-207,7,9,3.2,1,2,'gable','S','Steep gable near Second','S separates this steep roof from the white house to its north. Only one of the close peaks is assigned a footprint.'),
 476:(1435,392,-266,6.4,8,2.9,2,22,'loft','S','Weathered gable below the terrace','F and S show an unpainted end with a deep rake below the terrace of the twin houses. Its lower storey is screened by Front Street.'),
 477:(1546,456,-304,10.4,10,2.55,1,20,'porch','S AZ','Broad gable at the end of the row','The low pitch, asymmetric openings and open south side recur at the right of AZ and beyond the four measured Front Street gables in S.'),
 478:(1383,571,-353,3,6,1.1,1,22,'pier','S','Low shed at the waterline','The smallest shed stands lower and further out than its neighbours. The water hides its foundation.'),
 479:(1462,540,-350,4.5,8,1.95,1,18,'pier','S','Pile shed with a loft window','A bright square under the ridge and the open piles beneath the floor recur in S. The depth and working platform are inferred.'),
 480:(1547,552,-346,4.7,7,1.5,1,22,'pierSide','S','Shore shed · cross roof','A short side roof fills the gap between the taller gable and the row continuing south in S. The shared deck is conjectural.'),
 481:(1600,542,-351,4,7,1.8,1,23,'pier','S','Shore shed · south gable','Only the rake reaches the edge of F. S supplies the rest of the front and its height relative to the northern shed.'),
 482:(1009,317,-144,9.3,9,2.7,1,1,'side','S','Long eave below the square tower','The low light wall runs in front of the larger gable in F. S shows the same horizontal roof just inside the left margin.'),
 483:(1250,420,-257,5.5,8,1.75,1,20,'front','S','Small building behind Front Street','A short pale front and sloping dark roof rise behind the wide porch on Front. S gives the clearest view of this secondary building.'),
}
over=.35

def lot(row):
    u,v,x,w,d = row[:5]
    return [round(x+over+d/2,5), round(tip(row)[1],5), d,w,0]

def register():
    path=Path('register.json')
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
    side=row[8] in ('side','veranda','pierSide')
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
    u,v,x,w,d,rise,levels,paint,form=row[:9]
    lotbox=lot(row)
    X,Y=lotbox[:2]
    _,_,z=tip(row)
    west,east=x+over,x+d+over
    north,south=Y+w/2,Y-w/2
    pier=form.startswith('pier')
    side=form in ('side','veranda','pierSide')
    floor=({478:-54.06,479:-53.12,480:-53.31,481:-53.17}[n] if pier
           else t.land(west,Y)+min(.83,max(.31,z-rise-3.63*levels-.1-t.land(west,Y))))
    if n==461:floor=-47.34
    eave=z-rise
    trim=16 if pier or form=='loft' else 1
    box,face=t.box,t.face
    t.chunk()
    t.footprints.append(lotbox)
    t.block(X,Y,d,w)
    if pier:
        box(43,X-.42,Y,floor-.21,d+1.6,w+.39,.21)
        for a in [west-.65,X,east]:
            for b in [south+.16,north-.16]:
                t.pole(39,(a,b,-55.4),(a,b,floor),.15,.136,6)
        for a in [west-.61,east]:
            box(16,a,Y,floor-.39,.18,w+.37,.21)
    else:
        box(16,X,Y,min(floor-1,t.land(x,Y)-1),d-.06,w-.06,max(1,floor-t.land(x,Y)+1))
    box(paint,X,Y,floor,d,w,eave-floor)
    # For cross roofs the pick is halfway along the ridge. Split it at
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
            face(trim,p,q,(*q[:2],q[2]-.17),(*p[:2],z-.17))
        box(trim,X,Y+s*(w/2+.02),eave-.14,d+.21,.13,.16)
    if form=='front':
        box(paint,west-.34,Y,eave-.1,.24,w,rise+.04)
        span=w*.46 if n==461 else w+.18
        box(trim,west-.36,Y,z-.14,.34,span,.22)
        if n==461:
            box(paint,west-.35,Y,z-.2,.27,span,.62)
            face(paint,(west-.49,Y-span/2,z+.42),(west-.49,Y+span/2,z+.42),(west-.49,Y,z+1.36))
    if not pier and form not in ('loft','front') and n not in (458,459,471):
        a,b=(X,Y+.23*w) if side else (X+d*.19,Y)
        box(17,a,b,z-.85,.51,.54,1.49)
        box(17,a,b,z+.58,.66,.69,.14)
    def sash(a,b,h,width,height,across=False,lit=False):
        def pt(q,z,k):
            return (a+q,b-k,z) if across else (a-k,b+q,z)
        def board(m,y0,W,H,k):
            face(m,pt(-W/2,y0,k),pt(W/2,y0,k),pt(W/2,y0+H,k),pt(-W/2,y0+H,k),uv=True)
        t.chunk()
        board(trim,h-.1,width+.24,height+.2,.045)
        board(9 if lit else 6,h,width,height,.064)
        t.chunk(X,Y,1)
        board(4,h+height*.5,width,.055,.092)
        board(4,h,.045,height,.094)
        box(trim,a,b,h-.115,*((width+.38,.24) if across else (.24,width+.38)),.11)
    if not side and rise>1.85 and form!='front' and n!=478:
        for j in ([-1,1] if n in (456,463) else [0]):
            sash(west,Y+j*1.06,eave+.12,.71,min(1.14,rise*.47))
    t.chunk()
    if pier:
        box(16,west-.04,Y,floor,.09,1.23,min(1.95,eave-floor-.09))
        if n==479:sash(west,Y+1.33,floor+.77,.61,.93)
        return
    step=(eave-floor)/levels
    door=west-(.48 if form=='front' else .06)
    box(5,door,Y,floor,.14,1.21,2.27)
    box(18,door-.08,Y,floor,.07,1.02,2.18)
    for j in range(levels):
        for s in ([-1,1] if j==0 else [-1,0,1]):
            if n==461:
                sash(door,Y+s*w*.31,floor+.83,1.08,2.26)
            else:
                sash(door,Y+s*w*.31,floor+j*step+.64,.94,min(step-.94,1.78),lit=(n+3*j+s)%13==0)
        for k in range(1,4):
            a=west+k*d/4
            sill=floor+j*step+.73
            if sill>t.land(a,south)+.1:
                sash(a,south,sill,.84,min(1.67,step-1),True,(n+j+k)%17==0)
    t.chunk(X,Y,1)
    for a in (west,east):
        for b in (north,south):
            box(trim,a,b,floor,.125,.135,eave-floor)
    for j in range(1,ceil((floor-t.land(west,Y))/.17)+1):
        box(16,door-.16*j,Y,floor-.17*j-.15,.32*j,1.64,.15)
    if form in ('gallery','veranda'):
        porch(t,west,Y,w+.1,floor,min(3.03,step-.32),2.1)
    if form=='porch':
        porch(t,west,Y-w*.27,w*.46,floor,2.69,1.46)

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
 (1381,307,-193),(1418,305,-191),(1467,303,-201),(1491,314,-207),
 (1511,385,-262),(1524,404,-270),(1572,276,-158),(1592,290,-172)]
conifers=[(719,266,-88),(772,213,-58),(817,258,-60),(908,243,-55),
          (1152,249,-63),(1190,251,-44),(1226,239,-54),(1348,217,55),(1437,225,45)]

# The two overlapping background meshes extend beyond the surveyed grid.
# Cap their speculative relief and second growth with the skyline between
# identifiable trees. Taper out on either side of F, keeping both seams.
skyline=[(140,316),(305,304),(455,295),(600,288),(740,286),(855,284),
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
    # Sparse whorls let the sky show through the high solitary fir.
    for j in range(14):
        p=j/14
        r=h*.143*(1-p)**.71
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
    # The west wall under the long Frye eave shows two dark sashes.
    x,y,z=t.CP[89]
    x-=4.43
    for v in (y+3.25,y+9.1):
        b=t.land(*t.CP[89][:2])+1.34
        t.box(1,x+.05,v,b-.09,.17,1.22,1.94)
        t.face(6,(x-.05,v-.45,b),(x-.05,v+.45,b),(x-.05,v+.45,b+1.71),(x-.05,v-.45,b+1.71),uv=True)
    # S shows the portico across the wide house and the porch next door.
    for idx,depth in [(327,2.1),(326,1.55)]:
        x,y,z=t.CP[idx]
        w=t.fits[str(idx)]['halfWidth']*2-.76
        porch(t,x+over,y,w,t.land(x,y)+.33,2.65,depth)
    for picks,fir in [(hardwoods,False),(conifers,True)]:
        for pick in picks:
            tree(t,pick,fir)
    t.chunk()
    return dict(eye=camera['cam'],rim=[ray(u,v,275) for u,v in skyline])

if __name__=='__main__':
    register()
