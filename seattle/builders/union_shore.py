"""Beach below Arthur Denny's house. East, north and elevation in town metres.

AY and AC supply silhouettes. The later West Street sheets give the bend of
the shore, not the limit of dry sand in 1878. See docs/research/beach-below-front.md.
"""
from bisect import bisect_right
from math import ceil, cos, hypot, sin
from random import Random
import gzip
import json

import numpy as np
from scipy.interpolate import RegularGridInterpolator
from seattle.paths import DATA, PUBLIC
from seattle.builders import coal_wharf
from seattle import houses
from seattle.builders.middle_distance import tree
from seattle.builders import seneca
from seattle.grades import TIDE, grades, pike_beach

# Map constraints at University and the little bight below Union. Ease the
# ends into the older distant mesh on its actual 16 m rows.
waterline = [(0,-404),(39,-396),(57,-394),(84,-401),(111,-403),
             (130,-407),(156,-409),(180,-421),(194,-428),(222,-424),
             (247,-438),(275,-447),(304,-458)]
# The turns are an interpretation of the light diagonal across the bluff.
path = [(-325,154),(-333,154),(-345,141),(-351,140),(-363,150),
        (-379,145),(-392,144),(-401,143)]
# Floor, eave, ridge, paint. Footprints are stored only in the register.
roofs = {
    'S442': (-52.2,-49.6,-47.8,2),
    'S443': (-50.2,-45.8,-43.8,1),
    'S444': (-52.0,-47.1,-43.9,19),
    'S445': (-50.61,-47.42,-44.28,16),
    'S446': (-52.1,-49.7,-48.1,2),
}
decks = [
    [-398.1, -381.6, 124.8, 131.7, -52.34],
    [-393.3, -389.2, 131.7, 132.45, -52.34],
    [-381.6, -376.5, 124.08, 125.3, -52.34],
]

# Two buildings of about 1881 stand higher on the bank than its even slope would be. BB and AC
# give the foot of both: middle, half sizes, ground.
benches = [(-376,98,7.6,4.4,-46.4),(-392.8,171.2,3.8,3.8,-47.8)]

levels = grades["north_shore"]
beach = levels["union"]

def ease(v):
    u = max(0,min(1,v))
    return u*u*(3-2*u)

def distance(x,y,line):
    best = 1e6
    for (a,b),(c,d) in zip(line,line[1:]):
        dx,dy = c-a,d-b
        k = min(1,max(0,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy)))
        best = min(best,hypot(x-a-k*dx,y-b-k*dy))
    return best

def surface(xs,ys,grid,x,y):
    """Height on the triangles of the beach."""
    i,j = bisect_right(xs,x)-1,bisect_right(ys,y)-1
    a,b = (x-xs[i])/(xs[i+1]-xs[i]),(y-ys[j])/2
    lo,hi = grid[j],grid[j+1]
    return (lo[i]*(1-max(a,b))+hi[i+1]*min(a,b)
            +lo[i+1]*max(0,a-b)+hi[i]*max(0,b-a))

def lots():
    sites = {s['id']:s['parts'][0] for s in json.loads((DATA/'register.json').read_text())
             if s['id'] in roofs}
    assert sites.keys()==roofs.keys()
    return sites

def shape(t):
    """The beach and its decks as one walks on them, and how worn the sand is."""
    sites = lots()
    with gzip.open(PUBLIC/'distance/shore.gz') as f:
        meta = json.loads(f.readline())
        raw = np.frombuffer(f.read(),'u1').reshape(2,len(meta['y']),len(meta['x']))
    heights = raw.transpose(1,2,0).copy().view('<i2')[:,:,0]*meta['step']
    original = RegularGridInterpolator((meta['y'],meta['x']),np.maximum(heights,-8))
    xs = list(range(-544,-464,8))+list(range(-464,-325,2))+[-325]
    # From Madison, where the timber face begins, to the bight below Union.
    ys = list(range(-224,305,2))
    xx,yy = np.meshgrid(xs,ys)
    coarse = original((yy,xx))+TIDE-(xx*xx+yy*yy)/14700000
    grid,worn = [],[]
    for j,y in enumerate(ys):
        row,wears = [],[]
        grid.append(row)
        worn.append(wears)
        shore = t.interp(y,waterline)+.82*sin(.195*y)+.42*sin(.54*y)
        top = t.land(-325,y)
        weight = ease(min(y/39,(304-y)/72))
        for i,x in enumerate(xs):
            d = x-shore
            tread = distance(x,y,path)
            # Strand, low bench and the woody bank above it. Break up the
            # slope with two small draws but keep the approach smooth.
            k = (d-12)/(-325-shore-12)
            z = t.interp(d,beach)
            z += (top-beach[-1][1])*ease(k)
            rough = (1.22*sin(.082*y+.055*x)+.74*sin(.21*y-.13*x)+.31*sin(.6*y+x*.427))
            z += rough*ease(d/19)*ease((-325-x)/12)*ease((tread-1)/7)
            if d>0:
                z -= .16*(1-ease(tread/2))*ease((-325-x)/5)
            for a,b,w,h,floor in benches:
                z = max(z,floor-.58*max(0,abs(x-a)-w,abs(y-b)-h))
            for key,(a,b,w,h,turned) in sites.items():
                if turned:w,h=h,w
                gap = max(abs(a-x)-w/2,abs(b-y)-h/2)
                z = min(z, roofs[key][0]-.61+max(0,gap-1)*.58)
            z = min(z,levels["union_landing"]["level"]+max(0,abs(y-128.5)-6,x+376.2)*.48)
            z = float(pike_beach(x,y,z-TIDE))+TIDE
            z = coarse[j,i]+weight*(z-coarse[j,i])
            if y < 36:
                z = seneca.bank(t,x,y,top,coarse[j,i],z,ease)
            # The bank was cut for the beach house S809. BB and AY show it on level ground.
            z = min(z,-46.35+.65*max(0,abs(x+414.6)-7.4,abs(y-273.4)-4.2))
            # So it was for the large barn above the soap works, in BB and AC.
            z = min(z,-44.2+.65*max(0,abs(x+356.3)-7.4,abs(y-95.2)-9.8))
            z += (top-z)*ease((x+328)/3)
            z = round(float(z),3)
            row.append(z)
            # Wear is interpolated with the terrain, avoiding a floating strip.
            sand = abs(d-4.9)+.5*sin(.17*y)
            wears.append(round(255*max(1-ease((tread-.35)/2.35),.45*(1-ease(sand/2.6)))*weight))
    strand = dict(xs=xs,ys=ys,grid=grid,bounds=[xs[0],xs[-1],ys[0],ys[-1]],decks=decks+seneca.decks(t),path=path)
    return strand,worn

def build(t):
    t.rotate()
    t.chunk()
    rng = Random(1878151)
    sites = lots()
    strand,worn = shape(t)
    xs,ys,grid = strand['xs'],strand['ys'],strand['grid']
    vertices,indices,_ = t.bins['base']
    for j,y in enumerate(ys):
        for i,x in enumerate(xs):
            v = len(vertices)
            vertices.append((x,y,grid[j][i],62,worn[j][i],0,26))
            if i and j:
                b = v-len(xs)
                indices.extend((b-1,b,v,b-1,v,v-1))

    def ground(x,y):
        if x>=-325:return t.land(x,y)
        return surface(xs,ys,grid,x,y)

    def timber(x,y,z,w,d,h,m=22):
        t.box(m,x,y,z,w,d,h)
    def pile(x,y,z):
        t.pole(39,(x,y,min(z-.4,ground(x,y)-.23)),(x,y,z),.16,.134,7)

    # The bright lower silhouette in AY reads as a shed right over the tide.
    # A short working deck, a narrow return and exposed braces below.
    for a,b,c,d,z in decks:
        t.chunk()
        timber((a+b)/2,(c+d)/2,z-.25,b-a,d-c,.25,43)
        n = ceil((b-a)/2.55)
        for j in range(n+1):
            x = a+.13+(b-a-.26)*j/n
            for y in (c+.16,d-.16):
                pile(x,y,z-.15)
                if j and ground(x,y)<z-1.4:
                    t.pole(22,(x,y,z-.35),(x-(b-a-.26)/n,y,z-1.86),.093,N=4)
        t.chunk(a,c,1)
        n = ceil((b-a)/.285)
        for j in range(n):
            x = a+j*(b-a)/n
            u = x+.96*(b-a)/n
            t.face(48,(x,c,z+.006),(u,c,z+.006),(u,d,z+.006),(x,d,z+.006),uv=True,ao=rng.randint(18,27))
        for y in (c,d):
            timber((a+b)/2,y,z-.29,b-a,.18,.25)
    for key,(x,y,length,width,turned) in sites.items():
        # S445 lies along the shore.
        t.rotate(x,y,turned)
        a,b = x-length/2,x+length/2
        r = width/2
        floor,eave,peak,paint = roofs[key]
        t.chunk()
        t.footprints.append(sites[key])
        t.block(x,y,length,width)
        def pile(u,v,z,turned=turned,x=x,y=y):
            t.pole(39,(u,v,min(z-.4,(ground(x-(v-y),y+u-x) if turned else ground(u,v))-.23)),(u,v,z),.16,.134,7)
        timber(x,y,floor-.26,length+.12,width+.16,.26,16)
        timber(x,y,floor,length,width,eave-floor,paint)
        for u in np.linspace(a+.17,b-.17,ceil(length/2.4)+1):
            for v in (y-r+.16,y+r-.16):pile(u,v,floor-.12)
        for u in (a+.17,b-.17):pile(u,y,floor-.12)
        for end in (a,b):
            t.face(paint,(end,y-r,eave),(end,y,peak),(end,y+r,eave))
        for sign in (-1,1):
            edge = y+sign*(r+.24)
            low = eave-.24*(peak-eave)/r
            t.face(19,(a-.24,y,peak),(b+.24,y,peak),(b+.24,edge,low),(a-.24,edge,low))
            timber(x,edge,low-.116,length+.54,.10,.13,16)
            for end in (a-.24,b+.24):
                t.pole(2 if paint<=2 else 24,(end,edge,low-.036),(end,y,peak),.092,N=4)
            for end in (a,b):timber(end,y+sign*r,floor,.13,.13,eave-floor,2 if paint<=2 else 16)
        if key=='S444':
            timber(x+1.8,y-.6,peak-1.1,.44,.51,2.06,17)
            timber(x+1.8,y-.6,peak+.96,.55,.62,.14,17)

        def opening(X,Y,side,w,h,sill,mat):
            # West end or a long face. Openings below the eaves are inferred.
            normal = 1 if Y>y else -1
            def frame(u,d,z,span,thick,height,m):
                if side:timber(X+u,Y+normal*d,z,span,thick,height,m)
                else:timber(X-d,Y+u,z,thick,span,height,m)
            z = floor+sill
            frame(0,.043,z,w,.084,h,5)
            if mat:
                def pt(u,v):return (X+u,Y+normal*.092,v) if side else (X-.092,Y+u,v)
                t.face(mat,pt(-w/2,z),pt(w/2,z),pt(w/2,z+h),pt(-w/2,z+h),uv=True)
            t.chunk(x,y,1)
            for k in (-1,1):frame(k*(w+.084)/2,.095,z-.06,.085,.104,h+.12,2 if paint<=2 else 24)
            for level in (z-.074,z+h):frame(0,.105,level,w+.25,.126,.085,2 if paint<=2 else 24)
            if mat:
                frame(0,.128,z+h*.47,w,.052,.044,2)
                frame(0,.126,z,.039,.045,h,2)
            else:
                frame(-.23*w,.11,z,.54*w,.053,h,22)
                for level in (z+.26,z+h-.26):frame(-.23*w,.144,level,.54*w,.052,.11,16)
            t.chunk()
        if key in ('S442','S445','S446'):
            opening(a,y,False,1.36 if key=='S446' else 2.1,2.28,0,0)
        elif key=='S443':  # BB has one window in this end, and none in that of S444
            opening(a,y-.6,False,.83,1.56,1.6,6)
        if key=='S442':  # dark boards stand before the east half of this side, in AY and in BB
            for u in np.arange(x,b-.2,.3):timber(u+.15,y-r-.1,floor,.28,.05,2.05,22 if round(u*3.3)%3 else 16)
        elif key!='S446':
            opening(x+length*.22,y-r,True,1.21,2.34,0,0)
            for j in range(1 if key=='S445' else 2):
                opening(a+1.52+j*2.25,y-r,True,.86,1.29,1.02,8 if key=='S443' and j==1 else 6)
        if key=='S443':
            for j,u in enumerate((-2.56,0,2.56)):
                opening(x+u,y+r,True,.91,1.67,1.04,[8,6,9][j])
            for u in (-2.56,2.56):opening(x+u,y+r,True,.74,.88,3.57,6)
        if key=='S444':
            for u in (-3.12,.2,3.12):opening(x+u,y+r,True,.85,1.12,1.86,6)
        if key=='S442':
            opening(x+1.16,y+r,True,1.54,2.25,0,0)
            for u in (-4.07,-2.39,4):opening(x+u,y+r,True,.75,.9,1.21,6)
        if key in ('S445','S446'):
            opening(x,y+r,True,.75,1.24,.92,6)
        t.chunk(x,y,2)
        if paint>2 or key=='S442':
            for u in np.arange(a+.18,b,.29):
                for sign in (-1,1):
                    timber(u,y+sign*(r+.015),floor,.046,.044,eave-floor,24)
        t.chunk()
    t.rotate()
    dress(t,ground,sites,rng)
    seneca.build(t,ground,skiff)
    return strand

def dress(t,ground,sites,rng):
    U = rng.uniform
    # The broken fringe along Front is especially legible in AR. Leave
    # openings across the slope and a gap opposite the Denny stair.
    for a,b in [(62,109),(113,151.6),(156.2,177),(202,238)]:
        last = None
        for y in np.linspace(a,b,ceil((b-a)/2.72)+1):
            x = -319.25+.15*sin(.21*y)
            z = ground(x,y)
            t.chunk()
            t.box(22,x,y,z-.29,.13,.14,1.34)
            t.block(x,y,.13,.14)
            if last:
                for h in (.42,.94):t.pole(16,(last[0],last[1],last[2]+h),(x,y,z+h),.064,N=4)
                t.block(x,(y+last[1])/2,.1,y-last[1])
            last = x,y,z

    # Short timber rails on the outside of two bends. The uprights follow
    # the cut instead of bridging it with a level fence.
    for rows in [[(-325,152),(-332,152),(-342,141)], [(-365,151.6),(-379,146.8)]]:
        last = None
        for (a,b),(u,v) in zip(rows,rows[1:]):
            for f in np.linspace(0,1,ceil(hypot(u-a,v-b)/2.4)+1):
                if last and f==0:continue
                x = a+(u-a)*f
                y = b+(v-b)*f
                z = ground(x,y)
                t.box(22,x,y,z-.25,.115,.115,1.29)
                t.block(x,y,.13,.13)
                if last:
                    for h in (.42,.91):
                        t.pole(16,(last[0],last[1],last[2]+h),(x,y,z+h),.059,N=4)
                last = (x,y,z)
    # The other houses on this bank and the incline of the coal wharf.
    others = [p for s in houses.sites() for p in s.get('parts') or () if p[0]<-325 and 0<p[1]<310]
    incline = [p[:2] for p in coal_wharf.INCLINE]
    def clear(x,y,buffer):
        return (distance(x,y,path)>buffer+1.15 and distance(x,y,incline)>buffer+1.6 and
                all(hypot(x-a,y-b)>hypot(w,h)/2+buffer for a,b,w,h,*_ in others) and
                all(abs(x-a)>w/2+buffer or abs(y-b)>h/2+buffer for a,b,w,h,_ in sites.values())
                and all(x<a-buffer or x>b+buffer or y<c-buffer or y>d+buffer for a,b,c,d,_ in decks))
    # Keep the dark band below the street. Mix short alder crowns with
    # occasional firs and leave irregular gaps over the two draws.
    trunks = []
    for j in range(1290):
        y = U(24,283)
        x = U(t.interp(y,waterline)+11,-325.6)
        z = ground(x,y)
        size = U(3.2,9.2) if j<560 else U(.8,3.7)
        if z< -51.6 or not clear(x,y,size*.42):continue
        if x< -371 and 55<y<147:continue
        if abs(x+334)<8 and 120<y<176 and size>2.7:continue
        if abs(x+355)<15 and 133<y<162 and size>4:continue
        if sin(.091*x+.078*y)+cos(.14*y-.031*x)<-.45 and size>3:continue
        if any(hypot(x-u,y-v)<(size+h)*.28 for u,v,h in trunks):continue
        fir = j<560 and rng.random()<.20
        tree(t,x,y,size,rng.randrange(8),.198 if fir else U(.33,.56),fir,ground)
        trunks.append((x,y,size))
    # Windfall, bucked stumps and fine growth are streamed with the bank.
    for _ in range(1250):
        y = U(36,255)
        x = U(t.interp(y,waterline)+11,-326)
        z = ground(x,y)
        if z< -52 or not clear(x,y,.85):continue
        t.chunk(x,y,2)
        if rng.random()<.065:
            r = U(.18,.53)
            t.pole(39,(x,y,z-.54),(x,y,z+r*1.74),r*1.29,r*.83,8)
            for i in range(6):
                dx,dy = cos(i*1.047)*r*1.95,sin(i*1.047)*r*1.95
                t.pole(39,(x,y,z+.17),(x+dx,y+dy,ground(x+dx,y+dy)-.14),r*.58,r*.25,4)
        else:
            for i in range(5):
                a,b = x+U(-.35,.35),y+U(-.35,.35)
                t.face(40,(a-.045,b,z-.06),(a+.045,b,z-.06),(a+U(-.18,.18),b+.1,z+U(.1,.32)))
    for j in range(500):
        y = U(40,225)
        x = t.interp(y,waterline)+U(-1,9.4)
        z = ground(x,y)
        if not clear(x,y,1.5) or not -54.91<z<-52.4:continue
        t.chunk(x,y,2)
        if j<65:
            u,v = x+U(-1.2,1.2),y+U(1,6)
            if not clear(u,v,1.25):continue
            r = U(.078,.23)
            t.pole(rng.choice([16,22,39]),(x,y,z+.54*r),(u,v,ground(u,v)+.62*r),r,r*.71,7)
        else:
            r = U(.05,.33)
            t.pole(24,(x,y,z-.10),(x+.03,y,z+r*.39),r*1.19,r*.68,6)
    # Piles and rubbing strips around the small landing.
    for y in [125.0,128.1,131.4]:
        t.chunk()
        t.pole(39,(-398.12,y,-57.9),(-398.12,y,-51.46),.19,.16,8)
        t.block(-398.12,y,.3,.3)
        t.chunk(-398,y,1)
        for i in range(4):
            z = -51.93+i*.048
            t.pole(16,(-398.12,y,z),(-398.12,y,z+.042),.184,N=9)
    # Launching side of the deck. A few loose planks and a low timber curb.
    t.chunk(-397,127.5,1)
    for i in range(4):
        t.box(16,-386.7,125.51,-52.34+i*.069,3.5-i*.13,.45,.068)
    for j in range(6):
        t.box(24,-386.7,125.34+.103*j,-52.06,3.02,.10,.056)
    t.box(22,-397.96,128.21,-52.34,.15,6.8,.22)
    for x in (-397.25,-383.5):
        t.box(22,x,125.01,-52.34,.22,.22,.47)
        t.box(16,x,125.01,-51.91,.43,.29,.091)
    # An open clinker skiff hauled up above the water. Dressing only.
    skiff(t,-403.5,150,ground(-403.5,150)+.05,-.32)


def skiff(t,x,y,z,angle):
    t.rotate(x,y,angle)
    t.chunk(x,y,1)
    def rib(i,side,k):
        f = i/12
        beam = (.56+.55*f)*(1-f**3)
        return (x+side*beam*(.47+.53*k),y-2.48+f*4.96,z+.22*f**3+.49*k)
    for i in range(12):
        for side in (-1,1):
            for j in range(4):
                t.face(22 if j<3 else 24,rib(i,side,j/4),rib(i+1,side,j/4),
                       rib(i+1,side,(j+1)/4),rib(i,side,(j+1)/4))
            t.pole(2,rib(i,side,1),rib(i+1,side,1),.034,N=4)
        t.face(16,rib(i,-1,0),rib(i,1,0),rib(i+1,1,0),rib(i+1,-1,0))
        if i in (2,6,9):
            t.box(24,x,y-2.48+i*4.96/12,z+.383,2*(rib(i,1,.8)[0]-x),.26,.05)
    t.face(22,rib(0,-1,0),rib(0,1,0),rib(0,1,1),rib(0,-1,1))
    t.rotate()
    t.block(x,y,1.12,3.9)
    t.chunk()
