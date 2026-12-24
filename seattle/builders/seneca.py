"""The waterfront at Seneca. Coordinates are metres in the street grid.

Two large prints of Peterson's view AY, taken in June 1878, show one
continuous deck from the landing arm to the board barns below Madison, and
the log wall under Front. fit_quay.py turns their pixels into places.
The inshore edge of the deck and the two approaches are provisional.
"""
import json
from math import ceil, cos, pi, sin
from random import Random

from seattle.paths import DATA
from seattle.grades import grades
from seattle.builders.middle_distance import tree

# The foot of S379 lies 7.2 m below its ridge, point 116, in both AY and B.
LEVEL = -52.7
beach = grades["north_shore"]["seneca"]
# West, east, south, north. The slip west of the mill stays wet. The deck is
# continuous at the joins, even at low detail.
PIERS = [
    (-405.5, -362, -133, -65.5),
    (-362, -350, -133, -77.6),
    (-386.5, -357, -65.5, -41),
    (-386.5, -366, -41, -28),
    (-407, -362, -28, -.5),
    # Under the pile driver, and the arm to the steamer landing.
    (-418, -405.5, -121, -86),
    (-452, -405.5, -141, -121),
    # South to the board barns.
    (-405.5, -376, -137, -133),
    (-376, -357, -222, -133),
    (-357, -343, -205, -133),
]
# The planks of the older plan drew these random numbers. Freight, piles and
# plants keep their places if they are drawn again.
OLDER = (43.5, 8.5, 12, 45, 41, 37)
APPROACHES = [(-366, -37.25, 5.8), (-362, -75, 4.6)]
# Logs laid flat against the bank below Front, from y to y, and the foot.
LOG_WALLS = [(-54.5, 22, -46.8), (-95, -71.5, -46.4)]
# Height of eave, ridge, siding. S379 retains point 116. The bearings of B and
# AY cross at the south gable of S380 and at the edge of its lean-to, S448.
ROOFS = {'S379': (-49.12, -45.50723, 22), 'S380': (-45.6, -42.9, 24),
         'S447': (-45.4, -43.9, 22), 'S448': (-49.2, -46.3, 24)}
TRANSVERSE = {'S380', 'S448'}


def bank(t, x, y, top, coarse, north, ease):
    edge = t.interp(y, [(-224,-332),(-200,-337),(-160,-337),(-110,-344),(-91,-351),(-67,-355),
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
    # The log walls stand clear of the bank below them.
    for low,high,foot in LOG_WALLS:
        h = min(h, foot+max(0,low-y,y-high)*1.1+max(0,-341-x)*-.35)
    # Onto the older distant slope just south of the board barns.
    h = coarse+(h-coarse)*ease((y+224)/12)
    return h+(north-h)*ease((y-2)/34)


def decks(t):
    """West, east, south and north edge of each deck, its level and its slope."""
    level = [[*rect,LEVEL] for rect in PIERS]
    return level+[[start,-325,y-w/2,y+w/2,LEVEL,(t.land(-325,y)-LEVEL)/(-325-start)] for start,y,w in APPROACHES]


def build(t,ground,skiff):
    sites = {s['id']:s['parts'] for s in json.loads((DATA/'register.json').read_text())
             if s['id'] in ROOFS}
    assert sites.keys()==ROOFS.keys()
    rng = Random(379380)
    for i,deck in enumerate(decks(t)):
        build_deck(t,ground,Random(380+i),*deck)
    for long in OLDER:
        for _ in range(2+ceil(long/.265)):rng.randint(19,28)
    log_walls(t,ground)
    vents(t)
    landing(t,ground)
    for sid,parts in sites.items():
        for part in parts:
            t.footprints.append(part)
            t.block(*part[:4])
        building(t,sid,parts)
    quay(t,ground,rng)
    # A moored skiff in the slip.
    skiff(t,-389.4,-42.8,-54.76,.08)
    t.chunk(-389,-43,1)
    t.pole(16,(-389.6,-40.34,-54.05),(-386.4,-39.15,-52.36),.023,N=4)
    t.chunk()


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


def log_walls(t,ground):
    """Cribbing of whole logs under Front, butts of the cross ties showing."""
    rng = Random(18780604)
    for low,high,foot in LOG_WALLS:
        # Lower where an approach passes over.
        cuts = [low,high]+[y+s*(w/2+.45) for _,y,w in APPROACHES for s in (-1,1) if low<y<high]
        cuts = sorted(v for v in cuts if low<=v<=high)
        cuts = [a+(b-a)*i/ceil((b-a)/8.5) for a,b in zip(cuts,cuts[1:]) for i in range(ceil((b-a)/8.5))]+[high]
        for a,b in zip(cuts,cuts[1:]):
            crossed = [y for _,y,w in APPROACHES if abs((a+b)/2-y)<w/2+.4]
            top = min(t.land(-325,a),t.land(-325,b))-(2.1 if crossed else .12)
            t.chunk()
            t.face(5,(-328.35,a,foot-.6),(-328.35,b,foot-.6),(-328.35,b,top),(-328.35,a,top))
            if not crossed:t.box(22,-326.7,(a+b)/2,top-.1,3.5,b-a,.1)
            rows = ceil((top-foot)/.44)
            for j in range(rows+1):
                z = foot+(top-.18-foot)*j/rows
                x = -328.62-(rows-j)*.035
                t.pole(39,(x,a-rng.uniform(-.1,.5),z),(x,b+rng.uniform(-.1,.5),z),.225,.2,6)
            t.chunk(-328,(a+b)/2,1)
            for j in range(0,rows+1,2):
                z = foot+(top-.18-foot)*(j+.5)/rows
                x = -328.62-(rows-j)*.035
                for k in range(4):
                    y = a+(b-a)*(k+.5+(.25 if j%4 else -.25))/4
                    t.pole(5,(x-.36,y,z),(x+.2,y,z),.15,.15,6)
            if not crossed:t.block(-328.5,(a+b)/2,.7,b-a)
    t.chunk()


def vents(t):
    """The white louvred vents on the ridges of the two board barns."""
    # Middle on the ridge, height of the ridge, length, width, turn.
    for x,y,z,l,w,a in [(-342.3,-161.7,-44.9,3.7,1.5,0),(-369.6,-211.4,-45.1,4.3,1.8,pi/2+.075)]:
        t.rotate(x,y,a)
        t.chunk()
        t.box(5,x,y,z-.5,l-.3,w-.3,1.3)
        for s in (-1,1):
            for j in range(4):t.box(2,x,y+s*(w/2-.12),z-.25+j*.24,l-.2,.07,.1)
            for e in (-1,1):t.box(2,x+e*(l/2-.1),y+s*(w/2-.12),z-.5,.12,.12,1.3)
            t.face(2,(x-l/2-.2,y,z+1.25),(x+l/2+.2,y,z+1.25),(x+l/2+.2,y+s*(w/2+.25),z+.75),(x-l/2-.2,y+s*(w/2+.25),z+.75))
    t.rotate()
    t.chunk()


def landing(t,ground):
    """The loading slope at the root of the arm, the close piles along the
    outer edge, and the pile driver with its boiler house."""
    rng = Random(18780605)
    def pile(x,y,z,r=.2):t.pole(39,(x,y,min(ground(x,y)-.3,-55.6)),(x,y,z),r,r*.85,6)
    # Outer edges, west to east and then south.
    edge = [(-452,-121),(-452,-141),(-405.5,-141),(-405.5,-137),(-376.2,-137),(-376.2,-222),(-357,-222)]
    for i,((x,y),(u,v)) in enumerate(zip(edge,edge[1:])):
        length = abs(u-x)+abs(v-y)
        n = ceil(length/1.55)
        for j in range(n):
            if not j%10:t.chunk()
            k = (j+rng.uniform(.3,.7))/n
            a,b = x+(u-x)*k,y+(v-y)*k
            # Leave the slope open.
            if i==1 and -434<a<-428:continue
            tall = j%4==0
            z = LEVEL+(rng.uniform(.5,1.2) if tall else -.35)
            pile(a,b,z,.17)
            if tall:t.block(a,b,.34,.34)
        t.chunk()
        t.box(22,(x+u)/2,(y+v)/2,LEVEL,max(.26,abs(u-x)),max(.26,abs(v-y)),.24)
    # Planks from the deck down to the water.
    t.chunk()
    l,r = -433.5,-428.5
    t.face(43,(l,-147.5,-55.1),(r,-147.5,-55.1),(r,-141,LEVEL),(l,-141,LEVEL),uv=True,ao=24)
    t.face(16,(l,-141,LEVEL-.2),(r,-141,LEVEL-.2),(r,-147.5,-55.3),(l,-147.5,-55.3))
    for x in (l,r):t.pole(16,(x,-147.5,-55.2),(x,-141,LEVEL-.1),.14,N=4)
    # Pile driver. The top is at row 509 of the larger print, about 13.7 m
    # above the deck if it stood where the legs meet the rail.
    x,y,top = -409.6,-96,LEVEL+13.7
    t.chunk()
    for s in (-1,1):
        t.pole(22,(x-2.1,y+s*2.1,LEVEL),(x+.1,y+s*.45,top),.15,.1,5)
        t.pole(22,(x+2.3,y+s*1.6,LEVEL),(x+.5,y+s*.4,top-.5),.13,.09,5)
        t.box(16,x-.9,y+s*.38,LEVEL,.2,.16,13)
    for k in (.2,.42,.64,.84):
        w = 2.1-1.65*k;z = LEVEL+13.7*k
        t.box(22,x-2.1+2.2*k,y,z,.13,2*w,.16)
        t.pole(22,(x-2.1+2.2*k,y-w,z),(x-2.1+2.2*(k-.2),y+w+.3,LEVEL+13.7*(k-.2)),.06,N=4)
        for s in (-1,1):t.pole(22,(x-2.1+2.2*k,y+s*w,z),(x+2.3-1.8*k,y+s*(1.6-1.2*k),z),.06,N=4)
    t.box(5,x-.9,y,LEVEL+5.2,.55,.6,1.1)
    t.box(16,x+.1,y,top-.1,.9,1.3,.22)
    t.block(x,y,4.6,4.4)
    # Bushes and small trees on the bank at Spring, north of the board barns.
    for _ in range(26):
        u,v = rng.uniform(-336,-327.5),rng.uniform(-150,-119)
        tree(t,u,v,rng.uniform(2.5,6.8),rng.randrange(8),.45,False,ground)
    for _ in range(46):
        tree(t,rng.uniform(-333.5,-326.8),rng.uniform(-221,-151),rng.uniform(.8,2.8),rng.randrange(8),.55,False,ground)
    x,y = -411,-103.5
    t.box(2,x,y,LEVEL,2.6,3,2.25)
    t.face(24,(x-1.45,y-1.65,LEVEL+2.25),(x+1.45,y-1.65,LEVEL+2.45),(x+1.45,y+1.65,LEVEL+2.45),(x-1.45,y+1.65,LEVEL+2.25))
    t.block(x,y,2.6,3)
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
    trim = 2 if sid=='S380' else 24
    base = LEVEL+.035
    t.chunk()
    if sid=='S448':
        # Against the west wall of the mill. The bay side is low and blank.
        # B shows a door at the south end.
        l,e,s,n = x-w/2,x+w/2,y-d/2,y+d/2
        t.box(paint,x,y,base,w,d,eave-base)
        for v in (s,n):t.face(paint,(l,v,eave),(e,v,eave),(e,v,peak))
        low = eave-.3*(peak-eave)/w
        t.face(15,(e,s-.2,peak),(e,n+.2,peak),(l-.3,n+.2,low),(l-.3,s-.2,low))
        t.box(16,l-.3,y,low-.12,.14,d+.45,.14)
        t.box(5,x+.5,s-.04,base,1.15,.09,2.2)
        for u in (-.65,.65):t.box(trim,x+.5+u,s-.08,base,.12,.12,2.3)
        t.box(trim,x+.5,s-.09,base+2.2,1.5,.14,.13)
        t.chunk(x,y,2)
        for j in range(1,ceil(d/.33)):t.box(paint,l-.017,s+j*d/ceil(d/.33),base,.038,.035,eave-base)
        t.chunk()
        return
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
        # AY shows only the top of the wall and the roof.
        opening(False,-1,length*.39,.04,2.21,2.3)
        opening(True,1,0,.04,1.98,2.26)
    t.chunk(x,y,2)
    for side in [-1,1]:
        for j in range(1,ceil(length/.33)):
            u = j*length/ceil(length/.33)
            box(paint,u,side*(r+.017),base,.035,.038,eave-base)
    t.chunk()


def quay(t,ground,rng):
    # High fender piles, timber curbs and freight. Keep working edges open.
    for x,y,n,dx,dy in [(-405.28,-85.5,11,0,1.9),(-406.77,-27,7,0,4.23),
                         (-450,-121.2,9,3.6,0),(-404,-27.79,6,4.6,0),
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
    for x,y in [(-386.1,-37.15),(-386.1,-45.5),(-386.1,-53),
                (-386.1,-60),(-440,-140.4),(-426,-140.4)]:
        t.chunk(x,y,1)
        t.box(16,x,y,LEVEL,.23,.23,.38)
        t.box(22,x,y,LEVEL+.32,.25,.65,.12)
        t.block(x,y,.21,.38)
    for y in (-46.6,-42.5,-37,-31.5,-28.3):
        t.chunk()
        t.pole(39,(-386.7,y,-55.9),(-386.7,y,LEVEL+.11),.19,.18,8)
    for _ in range(240):
        x,y = rng.uniform(-355,-326),rng.uniform(-131,16)
        if ground(x,y)<-53.4 or any(abs(y-v)<w/2+2 for _,v,w in APPROACHES):continue
        h=rng.uniform(1,8.7)
        # Logs and bare earth in AY, with a green gully between the two walls.
        if y<-24 and not -71<y<-55:h=max(.8,h*.28)
        tree(t,x,y,h,rng.randrange(8),.37,False,ground)
    t.chunk()
