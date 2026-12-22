"""The waterfront at Seneca. Coordinates are metres in the street grid.

The 1884 plan suggests the two slips and cross pier. Their exact 1878
limits and the two approaches from Front are provisional.
"""
import json
from math import ceil, cos, pi, sin
from pathlib import Path
from random import Random

from grades import grades
from middle_distance import tree

LEVEL = -52.0
beach = grades["north_shore"]["seneca"]
# West, east, south, north. Leave the central basin and the two inshore
# openings wet. The deck is continuous at the joins, even at low detail.
PIERS = [
    (-405.5, -362, -115, -65.5),
    (-374.5, -366, -65.5, -28),
    (-386.5, -374.5, -65.5, -47),
    (-407, -362, -28, -.5),
]
APPROACHES = [(-366, -37.25, 5.8), (-362, -82, 4.6)]
# Height of eave, ridge, siding. S379 retains point 116. S380 reverses
# the later move and uses the proportions of the south elevation in B.
ROOFS = {'S379': (-48.92, -45.50723, 22), 'S380': (-44.92, -42.25, 24),
         'S447': (-49.08, -46.85, 24), 'S448': (-49.45, -47.53, 22)}
TRANSVERSE = {'S380', 'S448'}


def bank(t, x, y, top, coarse, north, ease):
    edge = t.interp(y, [(-160,-336),(-110,-344),(-91,-351),(-67,-355),
                       (-40,-349),(-18,-361),(0,-366),(36,-397)])
    d = x-edge+.62*sin(.32*y)
    h = t.interp(d,beach)
    h += (top-beach[-1][1])*ease((d-5)/(-325-edge-5))
    h += .46*sin(.37*x-.21*y)*ease(d/9)*ease((-325-x)/6)
    for start, center, width in APPROACHES:
        if abs(y-center) < width/2+4:
            slope = (t.land(-325,center)-LEVEL)/(-325-start)
            cap = LEVEL+(x-start)*slope-.6+max(0,abs(y-center)-width/2)*.56
            h = min(h,cap)
    # The original mill straddled the bank. Bring the toe of the fill
    # to the inshore sill, feathering it away on either side of the site.
    apron = ease((x+367)/7)*ease((-350-x)/6)*ease((y+23)/8)*ease((3-y)/7)
    h += max(0, LEVEL-.44-h)*apron
    h = coarse+(h-coarse)*ease((y+160)/42)
    return h+(north-h)*ease((y-2)/34)


def build(t,ground,skiff):
    sites = {s['id']:s['parts'] for s in json.loads(Path('register.json').read_text())
             if s['id'] in ROOFS}
    assert sites.keys()==ROOFS.keys()
    rng = Random(379380)
    decks = [[*rect,LEVEL] for rect in PIERS]
    for start,y,w in APPROACHES:
        decks.append([start,-325,y-w/2,y+w/2,LEVEL,(t.land(-325,y)-LEVEL)/(-325-start)])
    for deck in decks:
        build_deck(t,ground,rng,*deck)
    # Short shore apron under the mill, independently framed so its
    # support spacing and boards do not reseed the rest of the wharf.
    decks.append([-362,-357.75,-19,-.5,LEVEL])
    build_deck(t,ground,Random(380),*decks[-1])
    for sid,parts in sites.items():
        for part in parts:
            t.footprints.append(part)
            t.block(*part[:4])
        building(t,sid,parts)
    quay(t,ground,rng)
    # A moored skiff tucked under the inshore side of the slip.
    skiff(t,-376.14,-40.8,-54.76,.08)
    t.chunk(-376,-41,1)
    t.pole(16,(-376.34,-38.34,-54.05),(-374.3,-37.15,-51.66),.023,N=4)
    t.chunk()
    return decks


def build_deck(t,ground,rng,a,b,c,d,floor,slope=0):
    def z(x):return floor+(x-a)*slope
    def slab(l,r,s,n,h,material):
        t.face(material,(l,s,z(l)+h),(r,s,z(r)+h),(r,n,z(r)+h),(l,n,z(l)+h),uv=True,
               ao=rng.randint(19,28))
    t.chunk()
    slab(a,b,c,d,0,43)
    slab(a,b,c,d,-.32,16)
    for y in [c,d]:
        t.face(22,(a,y,z(a)),(b,y,z(b)),(b,y,z(b)-.39),(a,y,z(a)-.39))
    for x in [a,b]:
        t.box(22,x,(c+d)/2,z(x)-.38,.09,d-c,.38)
    nx,ny = ceil((b-a)/3.55),ceil((d-c)/3.8)
    for i in range(nx+1):
        x = a+.2+i*(b-a-.4)/nx
        t.chunk(x,(c+d)/2,1)
        t.box(16,x,(c+d)/2,z(x)-.56,.29,d-c,.29)
        for j in range(ny+1):
            y = c+.22+j*(d-c-.44)/ny
            h = min(ground(x,y)-.28,z(x)-.83)
            if i in (0,nx) or j in (0,ny):t.chunk()
            else:t.chunk(x,y,1)
            t.pole(39,(x,y,h),(x,y,z(x)-.26),.205,.169,7)
            if j and i in (0,nx) and h<z(x)-2:
                t.pole(22,(x,y,z(x)-.62),(x,y-(d-c-.44)/ny,z(x)-2.12),.106,N=4)
        if slope:
            t.chunk()
            for y in (c+.18,d-.18):
                t.box(16,x,y,z(x)-.19,.14,.14,1.16)
                t.block(x,y,.14,.14)
                if i:
                    u=x-(b-a-.4)/nx
                    for h in (.46,.94):
                        t.pole(22,(u,y,z(u)+h),(x,y,z(x)+h),.061,N=4)
    n = ceil((b-a)/.265)
    for i in range(n):
        x = a+i*(b-a)/n
        t.chunk(x,(c+d)/2,1)
        slab(x,x+(b-a)/n-.012,c,d,.009,48)
    t.chunk()


def building(t,sid,parts):
    x,y,w,d,_ = parts[0]
    eave,peak,paint = ROOFS[sid]
    # In the local frame u runs up the ridge, v runs across it.
    cross = sid in TRANSVERSE
    length,width = (d,w) if cross else (w,d)
    r = width/2
    def pt(u,v,z):
        return (x-v,y+u-length/2,z) if cross else (x+u-length/2,y+v,z)
    def box(m,u,v,z,du,dv,h):
        t.box(m,*pt(u,v,z),*( (dv,du) if cross else (du,dv) ),h)
    def beam(p,q,size,mat=16):
        t.pole(mat,pt(*p),pt(*q),size,N=4)
    def face(mat,*points,**kw):
        t.face(mat,*(pt(*p) for p in points),**kw)
    trim = 2 if sid in ('S380','S447') else 24
    base = LEVEL+.035
    t.chunk()
    box(paint,length/2,0,base,length,width,eave-base)
    box(16,length/2,0,base,length+.07,width+.08,.18)
    for u in (0,length):
        face(paint,(u,-r,eave),(u,0,peak),(u,r,eave))
        for side in [-1,1]:
            box(trim,u,side*r,base,.14,.14,eave-base)
    for side in [-1,1]:
        v = side*(r+.27)
        low = eave-(peak-eave)*.27/r
        face(15,(-.2,0,peak),(length+.2,0,peak),(length+.2,v,low),(-.2,v,low))
        box(16,length/2,v,low-.12,length+.48,.13,.15)
        for end in (-.2,length+.2):
            beam((end,0,peak),(end,v,low),.106,trim)
    box(16,length/2,0,peak-.042,length+.5,.15,.095)

    def opening(end,sign,pos,sill,w,h,light=None):
        # end selects a gable. pos increases west on the south-facing gable.
        def uv(p,out):
            a=(length if sign>0 else 0)+sign*out if end else sign*(r+out)
            return (a,pos+p) if end else (pos+p,a)
        def part(m,p,out,z,span,depth,height):
            box(m,*uv(p,out),base+sill+z,*( (depth,span) if end else (span,depth) ),height)
        def vertex(p,out,z):return (*uv(p,out),base+sill+z)
        t.chunk()
        part(5,0,.039,0,w,.09,h)
        if light:
            face(light,vertex(-w/2,.09,0),vertex(w/2,.09,0),vertex(w/2,.09,h),
                 vertex(-w/2,.09,h),uv=True)
        t.chunk(x,y,1)
        for k in (-1,1):part(trim,k*(w+.11)/2,.104,-.04,.108,.11,h+.15)
        part(trim,0,.11,h,w+.38,.17,.126)
        part(trim,0,.124,-.063,w+.28,.19,.084)
        if light:
            for z in (h*.25,h*.5,h*.75):part(trim,0,.142,z,w,.055,.038)
            part(trim,0,.142,0,.04,.055,h)
        else:
            # Dark recess with heavy sliding leaves and diagonal bracing.
            leaf = .48*w
            part(16,0,.17,h+.13,w*1.91,.11,.089)
            for k in (-1,1):
                p = k*w*.57
                part(22,p,.21,0,leaf,.075,h)
                for z in (.12,h-.18):part(16,p,.27,z,leaf,.07,.112)
                beam(vertex(p-k*leaf*.45,.28,.21),vertex(p+k*leaf*.45,.28,h-.19),.063)
        t.chunk()

    if sid=='S379':
        opening(False,-1,5.0,.06,3.02,2.41)
        for j,u in enumerate((7.92,10.93,13.99,17.18)):
            opening(False,-1,u,1.13,.84,1.36,8 if j==1 else 6)
        opening(True,-1,0,.04,3.13,2.82)
        opening(True,-1,0,4.06,.87,.87,6)
        opening(False,1,12,.04,2.63,2.55)
        for u in (2.2,5.2,8.2,16.6):opening(False,1,u,1.32,.83,1.12,6)
    elif sid=='S380':
        # Windward, original 4273 px scan. Peak (4200,860), eaves about
        # (4132,902) and (4268,902), sill near row 994. The vertical scale
        # comes from the gable width, independent of the later ridge Z.
        # Freight openings narrow on each successive floor. The top hatch
        # has a folded shutter and a short projecting tackle.
        for level in (0,1):
            floor = .28+level*3.24
            for v in ((-2.54,2.48) if not level else (-2.18,2.09)):
                opening(True,-1,v,floor+.83,.98,1.6,8 if level and v>0 else 6)
            for sign in (-1,1):
                for j,u in enumerate((1.92,4.64,7.59,10.34)):
                    opening(False,sign,u,floor+.85,.91,1.56,8 if (level,j,sign)==(0,1,1) else 6)
            for v in (-2.18,2.09):
                opening(True,1,v,floor+.83,.98,1.6,6)
        opening(True,1,0,.27,1.65,2.42)
        opening(True,1,0,7.05,.73,1.12,6)
        for floor,span,height in [(.28,1.63,2.47),(3.52,1.03,2.41),(7.02,.75,1.06)]:
            z = base+floor
            box(5,-.04,0,z,.095,span,height)
            box(16,-.14,0,z-.13,.36,span+.36,.14)
            box(trim,-.105,0,z+height,.19,span+.36,.13)
            for side in (-1,1):
                box(trim,-.105,side*(span+.105)/2,z,.16,.11,height)
            t.chunk(x,y,1)
            # Plank leaves folded against the wall. The attic has one.
            for side in ((1,) if floor>7 else (-1,1)):
                width = span if floor>7 else span/2
                mid = side*(span/2+.13+width/2)
                for j in range(6):
                    box(22,-.115,mid+(j-2.5)*width/6,z,.088,width/6-.009,height)
                for h in (.13,height-.21):
                    box(16,-.17,mid,z+h,.062,width,.088)
                    box(5,-.207,mid-side*width*.31,z+h+.02,.025,width*.58,.041)
                beam((-.174,mid-side*width*.44,z+.21),(-.174,mid+side*width*.44,z+height-.16),.045,22)
            t.chunk()
        # Inferred boiler flue on the bank side. Keep the gable clear.
        u,v = 7.65,-2.23
        t.pole(5,pt(u,v,peak-1.81),pt(u,v,peak+1.12),.215,.203,12)
        t.chunk(x,y,1)
        for h in (-1.18,-.27,.51,1.05):
            t.pole(16,pt(u,v,peak+h),pt(u,v,peak+h+.067),.233,N=12)
        box(16,-.40,0,base+8.53,1.45,.18,.19)
        beam((-.08,0,base+9.16),(-1,0,base+8.7),.057)
        box(5,-.95,0,base+8.31,.13,.16,.25)
        t.pole(16,pt(-.95,-.095,base+8.27),pt(-.95,.095,base+8.27),.124,N=10)
        beam((-.94,0,base+8.27),(-.94,0,base+3.02),.019)
        beam((-.83,0,base+8.29),(-.26,.81,base+1.33),.018)
        box(16,-.23,.81,base+1.25,.16,.059,.38)
        box(22,-.48,0,base,.74,2.01,.13)
        box(22,-.33,0,base+.13,.45,1.91,.14)
        for h in (3.29,6.71):
            box(22,-.045,0,base+h,.108,2*r,.11)
        # Close boarding on the loading face, above and below the eaves.
        t.chunk(x,y,2)
        for j in range(1,53):
            h = j*.18
            extent = r*min(1,(peak-base-h)/(peak-eave))
            box(paint,-.008,0,base+h,.03,extent*2,.025)
        # A small consignment at the door. Keep the hoist run clear.
        t.chunk(x,y,1)
        u,v = -.84,-2.9
        for z1,z2,r1,r2 in [(0,.43,.272,.316),(.43,.86,.316,.272)]:
            t.pole(22,pt(u,v,base+z1),pt(u,v,base+z2),r1,r2,14)
        for h in (.06,.29,.54,.77):
            t.pole(5,pt(u,v,base+h),pt(u,v,base+h+.032),.323-abs(h-.42)*.1,N=14)
        t.block(*pt(u,v,base)[:2],.6,.6)
        t.block(*pt(-.99,2.62,base)[:2],1.5,1.22)
        for i,(u,v) in enumerate([(-.69,2.22),(-.7,2.94),(-1.29,2.51)]):
            rings = []
            for h,rad in [(0,.236),(.09,.324),(.36,.333),(.65,.27),(.79,.062),(.9,.117)]:
                rings.append([(
                    u+rad*.83*cos(j*pi/5)+h*h*.12*sin(i*4),
                    v+rad*sin(j*pi/5)+h*h*.12*cos(i*4),
                    base+h*(1-.056*i)+.019*sin(j*4+i)) for j in range(10)])
            for l,m in zip(rings,rings[1:]):
                for j in range(10):
                    face(24,l[j-1],l[j],m[j],m[j-1])
            t.pole(16,pt(*rings[-2][0]),pt(*rings[-2][5]),.025,N=5)
            for j in range(10):
                face(22,rings[-1][j-1],rings[-1][j],rings[-2][0])
    else:
        opening(True,-1,0,.04,1.98,2.26)
        if sid=='S448':
            opening(True,1,-1.16,.07,1.85,2.17)
            opening(True,1,2,1.02,.88,1.06,8)
            opening(True,1,0,2.94,.78,.57,6)
        for sign in (-1,1):
            opening(False,sign,length*.39,.04,2.21,2.3)
            for u in (1.68,length*.67,length-.1*length):
                opening(False,sign,u,1.24,.93,.89,6 if sign<0 else 8)
    t.chunk(x,y,2)
    for side in [-1,1]:
        for j in range(1,ceil(length/.33)):
            u = j*length/ceil(length/.33)
            box(paint,u,side*(r+.017),base,.035,.038,eave-base)
    t.chunk()


def quay(t,ground,rng):
    # High fender piles, timber curbs and freight. Keep working edges open.
    for x,y,n,dx,dy in [(-405.28,-114,11,0,4.62),(-406.77,-27,7,0,4.23),
                         (-403,-114.75,9,4.65,0),(-404,-27.79,6,4.6,0),
                         (-404,-65.72,4,4.5,0),(-386.3,-65,4,0,5.5)]:
        t.chunk()
        for i in range(n):
            a,b=x+dx*i,y+dy*i
            h=LEVEL+rng.uniform(.45,1.44)
            t.pole(39,(a,b,-56),(a,b,h),.245,.213,8)
            t.block(a,b,.4,.4)
            t.chunk(a,b,1)
            for k in (0,.09):t.pole(16,(a,b,h-.24+k),(a,b,h-.18+k),.22,N=8)
            if i:
                t.pole(22,(a-dx,b-dy,LEVEL+.14),(a,b,LEVEL+.14),.119,N=4)
            t.chunk()
    for x,y in [(-401,-87),(-377,-108),(-392,-78),(-390,-13),(-380,-5),(-381,-24)]:
        t.chunk(x,y,1)
        t.block(x,y,3.4,1.42)
        for j in range(5):
            u=x+(j%3-1)*1.13
            z=LEVEL+.02+(j//3)*.94
            t.box(24,u,y,z,1.08,1.36,.91)
            for s in (-1,1):
                t.box(22,u+.41*s,y,z,.085,1.41,.94)
                t.pole(22,(u-.45,y+s*.69,z+.06),(u+.45,y+s*.69,z+.84),.049,N=4)
    for x,y in [(-398,-5),(-399,-99),(-368,-100),(-375,-16),(-394,-83)]:
        t.chunk(x,y,1)
        t.block(x,y,1.36,5.1)
        for i in range(6):
            for j in range(4):
                t.box(22 if j%2 else 24,x-.5+j*.33,y,LEVEL+i*.123,.315,rng.uniform(4.2,5.1),.117)
    for x,y in [(-374.24,-37.15),(-374.24,-45.5),(-366.31,-48),
                (-379.3,-47.3),(-383.9,-47.3),(-366.31,-62.1)]:
        t.chunk(x,y,1)
        t.box(16,x,y,LEVEL,.23,.23,.38)
        t.box(22,x,y,LEVEL+.32,.25,.65,.12)
        t.block(x,y,.21,.38)
    for y in (-46.6,-42.5,-37,-31.5,-28.3):
        t.chunk()
        t.pole(39,(-374.67,y,-55.9),(-374.67,y,LEVEL+.11),.19,.18,8)
    for _ in range(240):
        x,y = rng.uniform(-355,-326),rng.uniform(-131,16)
        if ground(x,y)<-53.4 or any(abs(y-v)<w/2+2 for _,v,w in APPROACHES):continue
        h=rng.uniform(1,8.7)
        tree(t,x,y,h,rng.randrange(8),.37,False,ground)
    t.chunk()
