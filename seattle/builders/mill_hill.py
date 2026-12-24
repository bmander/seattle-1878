"""S449. Upper Mill Street in K. Dimensions in Pioneer Place metres.
The proposed Seventh Street address is a hypothesis, not a control.
"""
from math import cos,sin,pi
from random import Random
from seattle.builders.pioneer_place import world,local,angle
from seattle.grades import grades, plane
from seattle import trees

# West wall, centre of the cross gable, floor and roof levels. The plan
# uses the proportions of the dwelling in the 1888 Sanborn, block 344.
U,V=566.,-14.35
floor,eave,peak,ridge=-4.92,-.79,1.77,3.68
half,depth=4.25,7.8
axis=.9  # Offset picked from the west gable in K, relative to the lot centre.
parts=[(U+depth/2,V,depth,2*half),(U+4,V-half-2.7,7,5.4)]
lots=[[*world(u,v),w,d,angle] for u,v,w,d in parts]

def smooth(t):
    t=min(1,max(0,t))
    return t*t*(3-2*t)

upper=grades["mill_street"]["upper"]

def grade(x,y,h):
    # Only the uphill approach. Leave the separate lower road and its
    # grade switch untouched. Clear the sightline to the foot of K's wall.
    if y>-705:return h
    u,v=local(x,y)
    w=smooth((u-292)/85)*smooth((42-abs(v))/20)*smooth((615-u)/30)
    if not w:return h
    ramp=plane(upper["ramp"],u,v)
    pad=smooth((u-552)/12)*smooth((589-u)/11)*smooth((-v-2)/8)*smooth((35+v)/8)
    yard=plane(upper["yard"],u,v)
    return h+w*(ramp+pad*(yard-ramp)-h)

def southern(t):
    """Rows of the walking grid south of its former edge, and their ground."""
    rows=t.axis([-944,-870],-944,-870)[:-1]
    return rows,[[round(t.surface(x,y),3) for x in t.xs] for y in rows]

def extend(t):
    # The yard falls just beyond the former edge of the walking grid.
    # Add rows after the original bake to preserve existing vertex IDs.
    rows,land=southern(t)
    t.ys[:0]=rows
    t.grid[:0]=land
    t.rotate()
    t.chunk()
    for j,y in enumerate(rows):
        for i,x in enumerate(t.xs[:-1]):
            if x < -71:continue
            t.face(41,*[(t.xs[a],t.ys[b],t.grid[b][a]) for a,b in
                       [(i,j),(i+1,j),(i+1,j+1),(i,j+1)]])

def build(t):
    extend(t)
    t.footprints.extend(lots)
    t.place['boxes'].extend(lots)
    for u,v,w,d in [(U-.72,V+axis,1.53,1.84),(U+3.9,V+half+.72,1.84,1.53),
                    (560.45,-10.2,14.9,.13),(575,-10.2,6,.13)]:
        t.place['boxes'].append([*world(u,v),w,d,angle])
    X,Y=world(U,V)
    t.rotate(X,Y,angle)
    def tile(n=0): t.chunk(X+4,Y,n)
    def box(m,x,y,z,w,d,h,ao=26):
        t.box(m,X+x,Y+y,z,w,d,h,ao)
    def face(m,*points,uv=False):
        t.face(m,*[(X+x,Y+y,z) for x,y,z in points],uv=uv)
    def beam(m,a,b,r):
        t.pole(m,(X+a[0],Y+a[1],a[2]),(X+b[0],Y+b[1],b[2]),r,N=4)
    def wing(x,y,w,d,top,paint=2):
        box(22,x,y,floor-2.3,w-.08,d-.08,2.3)
        box(16,x,y,floor-.27,w+.1,d+.1,.26)
        box(paint,x,y,floor,w,d,top-floor)
        box(4,x,y,floor-.08,w+.16,d+.16,.14)
        box(4,x,y,top-.26,w+.13,d+.13,.24)
        tile(1)
        for a in (-1,1):
            for b in (-1,1):
                box(4,x+a*(w/2-.035),y+b*(d/2-.035),floor,.16,.16,top-floor)
        tile()
    tile()
    wing(depth/2,0,depth,2*half,eave)
    for y in (-half,half):
        face(2,(0,y,eave),(depth,y,eave),(depth/2,y,ridge))
    # A small central gable breaks the long downhill eave. Clip the
    # shingle planes along both valleys so no fascia crosses the window.
    pitch=(ridge-eave)/(depth/2)
    reach=(peak-eave)/pitch
    span=1.92
    lip=.39
    low=eave-lip*pitch
    outer=span*(1+lip/reach)
    for s in (-1,1):
        y=s*(half+.4)
        face(15,(depth+lip,0,low),(depth+lip,y,low),(depth/2,y,ridge),(depth/2,0,ridge))
        edge=axis+s*outer
        face(15,(-lip,edge,low),(-lip,y,low),(depth/2,y,ridge),(depth/2,axis,ridge))
        face(15,(-lip,edge,low),(depth/2,axis,ridge),(reach,axis,peak))
        face(15,(-lip,edge,low),(reach,axis,peak),(-lip,axis,peak))
        face(2,(0,axis,eave),(0,axis+s*span,eave),(0,axis,peak))
        beam(4,(-lip,edge,low),(-lip,axis,peak),.115)
        beam(4,(-lip,y,low),(depth/2,y,ridge),.115)
        beam(4,(depth+lip,y,low),(depth/2,y,ridge),.115)
        box(4,-lip,(edge+y)/2,low-.15,.13,abs(y-edge),.16)
    box(4,depth+lip,0,low-.15,.13,2*half+.8,.16)
    box(16,depth/2,0,ridge-.045,.16,2*half+.84,.13)
    # Rear one-storey return and chimney are inferred.
    back=floor+3.04
    wing(4,-half-2.7,7,5.4,back,22)
    face(22,(.5,-9.65,back),(7.5,-9.65,back),(4,-9.65,back+1.78))
    for x in (.13,7.87):
        face(15,(x,-9.98,back-.18),(x,-4.22,back-.18),(4,-4.22,back+1.78),(4,-9.98,back+1.78))
        beam(4,(x,-9.98,back-.18),(4,-9.98,back+1.78),.105)
        box(4,x,-7.1,back-.32,.12,5.76,.15)
    box(17,4.64,-2.83,eave,.58,.55,4.82)
    box(17,4.64,-2.83,eave+4.76,.73,.7,.17)
    box(5,4.64,-2.83,eave+4.92,.43,.39,.04)

    def sash(x,y,a,sill,w=1.,h=1.73,lit=False):
        def panel(m,l,r,b,h,n,glass=False):
            face(m,*[(x+i*cos(a)+n*sin(a),y+i*sin(a)-n*cos(a),sill+j)
                     for i,j in [(l,b),(r,b),(r,h),(l,h)]],uv=glass)
        r=w/2
        panel(5,-r-.1,r+.1,-.10,h+.16,.03)
        panel(9 if lit else 6,-r,r,0,h,.05,True)
        tile(1)
        for i in [-r-.1,r]:panel(4,i,i+.10,-.06,h+.08,.09)
        panel(4,-r-.15,r+.15,-.1,0,.11)
        panel(4,-r-.15,r+.15,h,h+.12,.11)
        panel(4,-r,r,h/2-.035,h/2+.035,.10)
        tile(2)
        for i in (-w/6,w/6):panel(28,i-.016,i+.016,0,h,.08)
        for j in (h/4,h*.75):panel(28,-r,r,j-.015,j+.015,.08)
        tile()
    sash(0,axis,-pi/2,eave-.21,.83,1.26)
    for y in (-2.38,3.09):sash(0,y,-pi/2,floor+.82,lit=y>0)
    for x in (1.4,6.4):sash(x,half,pi,floor+.82,lit=x>4)
    sash(3.9,half,pi,eave+.38,.95,1.55)
    for y in (-3,0,3):sash(depth,y,pi/2,floor+.8)
    for y in (-6.1,-8.3):sash(.5,y,-pi/2,floor+.82,.85,1.48,lit=False)
    sash(7.5,-7.2,pi/2,floor+.82,.85,1.45)
    sash(4,-9.65,0,floor+.82,.88,1.5)
    # Panelled door, fixed transom and a timber stoop.
    def entry(x,y,a):
        def board(m,i,j,z,w,d,h):
            w,d=(d,w) if a else (w,d)
            box(m,x-j if a else x+i,y+i if a else y+j,floor+z,w,d,h)
        board(4,0,.036,0,1.45,.15,2.94)
        board(14,0,.12,0,1.11,.10,2.42)
        board(6,0,.121,2.48,1.1,.09,.32)
        tile(1)
        for i in [-.257,.257]:
            for z,h in [(.19,.72),(1.05,1.2)]:
                board(5,i,.18,z,.41,.04,h)
                board(16,i,.21,z+.047,.33,.032,h-.094)
        board(4,0,.18,2.89,1.65,.31,.13)
        board(12,.42,.24,1,.09,.12,.09)
        tile()
        for j in range(4):board(22,0,.32+j*.33,-.19*j-.2,1.84,.38,.19)
    entry(0,axis,True)
    entry(3.9,half,False)
    t.rotate()
    tile()
    yard(t)

def yard(t):
    # Sparse surviving conifers and a low fence. Leave the downhill
    # sightline open. No random houses or vegetation on the cartway.
    rng=Random(449)
    for u,v,h in [(538,13,21),(551,20,27),(581,14,18),(584,-34,19),
                  (570,-29,15),(555,-26,13),(546,-21,12),(543,-35,21),(561,24,19)]:
        x,y=world(u,v)
        z=t.land(x,y)
        h=trees.clear(x,y,h,.165*h)
        if h:
            t.pole(39,(x,y,z-.3),(x,y,z+h),.2,.025,6)
            t.block(x,y,.42,.42)
        phase=rng.uniform(0,pi)
        for i in range(3):
            a=phase+i*pi/3
            r=h*rng.uniform(.11,.165)
            def branch(side,level):
                return x+side*r*cos(a),y+side*r*sin(a),z+level
            shade=rng.randrange(8)
            if h:t.face(52,branch(-1,0),branch(1,0),branch(1,h),branch(-1,h),uv=True,ao=shade)

    for a,b in [(553,567.9),(572,578)]:
        last=None
        for i in range(round((b-a)/2.4)+1):
            x,y=world(a+(b-a)*i/round((b-a)/2.4),-10.2)
            z=t.land(x,y)
            t.box(16,x,y,z-.14,.125,.125,1.18)
            if last:
                for d in (.35,.91):t.pole(16,(*last[:2],last[2]+d),(x,y,z+d),.064,N=4)
            last=(x,y,z)
    t.chunk()
