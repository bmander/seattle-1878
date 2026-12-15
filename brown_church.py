"""Brown Church at Second. Local x points uphill, y north, z from the spire tip.

The west peak in AV predates the 1878 wharf view. Retain the existing lot
and check that peak independently. No photographic control on the doorstep.
"""
from math import cos, sin, pi
from fit_brown import features

# Rounded fit from fit_brown.py. Drops from 336, half tower, dormer
# distances west, offset from ridge, and drop to dormer glass centres.
dimensions = (7.21, 11.11, 15.05, 1.29, 10.19, 4.38, 4.08, 13.10)
floor_drop = 19.9


def grade(x,y,h,tip):
    # Keep one cell of shoulder at the side walls and carry the cut out
    # along the west side of Second. Ease back into the original grades
    # before the next house or the centre of the crossing at stop four.
    u, v = x-tip[0], y-tip[1]
    weight = min(1, (u+23)/5, (15-u)/3.4, (v+21.0)/11.8, (21-v)/11.8)
    if weight <= 0:
        return h
    z = tip[2]-floor_drop-.54 + min(0,u+3.5)*.19 + max(0,u-4.35)*.419
    return h + (z-h)*weight*weight*(3-2*weight)


def build(t):
    X,Y,Z = t.CP[336]
    pts = features(dimensions)
    bell, ridge, eave, r, *_ = dimensions
    h, top, base, sill = -eave, -ridge, -bell, -floor_drop
    west, east, half = -15.28, .72, 5.5
    cx = (east+west)/2
    wall, trim, paint, roof = 18, 24, 2, 15

    def point(x,y,z):
        return X+x,Y+y,Z+z

    def box(m,x,y,z,w,d,height):
        t.box(m,*point(x,y,z),w,d,height)

    def face(m,*p,**kw):
        t.face(m,*(point(*q) for q in p),**kw)

    def rod(m,a,b,radius):
        t.pole(m,point(*a),point(*b),radius,N=5)

    def level(n):
        t.chunk(X+cx,Y,n)

    # Continuous skirt on the downhill side. Keep the openings and the
    # silhouette resident even when the trim and fine joinery stream out.
    level(0)
    t.footprints.append([X+cx,Y,16,11,0])
    t.block(X+cx,Y,16,11)
    t.block(X+(east+r)/2,Y,r-east,2*r)
    box(22,cx,0,sill-4,15.85,10.85,4)
    box(wall,cx,0,sill,16,11,h-sill)
    for x in [west,east]:
        face(wall,(x,-half,h),(x,half,h),(x,0,top))
    for j in [-1,1]:
        face(roof,(-15.63,0,top),(1.07,0,top),(1.07,j*5.85,h),(-15.63,j*5.85,h))
        box(trim,cx,j*5.8,h-.16,16.73,.14,.18)
        for x in [-15.63,1.07]:
            face(trim,(x,0,top+.02),(x,j*5.87,h+.02),(x,j*5.87,h-.19),(x,0,top-.19))
        box(trim,cx,j*half,sill-.14,16.09,.18,.2)
        for x in [west+.09,east-.09]:
            box(trim,x,j*half,sill,.19,.15,h-sill)
        box(trim,cx+j*8,0,sill-.14,.18,11,.2)

    # A single tall vent per face above a square tower. The pale spire
    # starts on a square skirt and folds into an eight-sided needle.
    box(22,0,0,sill-1,2*r-.08,2*r-.08,1)
    box(wall,0,0,sill,2*r,2*r,top-sill)
    box(trim,r,0,sill-.14,.18,2*r,.18)
    box(1,0,0,top,2*r,2*r,base-top)
    for z,span,depth in [(top-.13,r+.14,.2),(base-.23,r+.12,.13),(base-.1,r+.21,.14)]:
        box(paint,0,0,z,2*span,2*span,depth)
    for i in range(8):
        a,b = i*pi/4,(i+1)*pi/4
        def ring(t,z,radius):
            return (radius*cos(t),radius*sin(t),z)
        def skirt(t):
            return ring(t,base+.04,(r+.17)/max(abs(cos(t)),abs(sin(t))))
        p,q = ring(a,base+.65,r+.025),ring(b,base+.65,r+.025)
        face(1,skirt(a),skirt(b),q,p)
        face(1,p,q,(0,0,-.65))
    rod(14,(0,0,-.93),(0,0,0),.044)
    rod(14,(0,-.25,-.33),(0,.25,-.33),.036)

    # Work in elevation coordinates so the glazing has consistent UVs
    # on both gables, both long walls and all four faces of the lantern.
    def opening(axis,side,x,d,z,w,height,m,vent=False):
        def part(mat,u,v,b,width,depth,tall):
            a,b1 = x+u,side*(d+v)
            if axis=='x':
                box(mat,b1,a,b,depth,width,tall)
            else:
                box(mat,a,b1,b,width,depth,tall)
        def pt(u,k):
            a,b = x+u,side*(d+.04)
            return (b,a,z+k) if axis=='x' else (a,b,z+k)
        a = w/2
        level(0)
        part(5,0,0,z-.06,w+.18,.06,height+.12)
        face(m,pt(-a,0),pt(a,0),pt(a,height),pt(-a,height),uv=True)
        frame = paint if vent else trim
        for j in [-1,1]:
            part(frame,j*(a+.045),.064,z-.06,.095,.11,height+.14)
        part(frame,0,.08,z-.11,w+.32,.19,.12)
        part(frame,0,.066,z+height,w+.27,.14,.12)
        level(2)
        part(frame,0,.093,z+height+.12,w+.37,.19,.047)
        if vent:
            for i in range(15):
                part(16,0,.06,z+.06+i*height/15,w,.055,.045)
        else:
            part(28,0,.065,z,.04,.048,height)
            for j in range(1,6):
                part(28,0,.065,z+j*height/6,w,.048,.065 if j==3 else .027)

    for j in [-1,1]:
        for axis in ['x','y']:
            opening(axis,j,0,r,(top+base)/2-1.02,.96,2.04,5,True)
        for i in range(5):
            opening('y',j,cx+(i-2)*2.91,half,sill+1.02,1.09,3.04,7 if i%2 else 6)
        for end in [-1,1]:
            opening('x',end,3.29*j,east if end>0 else -west,sill+1.02,1.09,3.04,6)
        for end in ['west','east']:
            x,v,k = pts[('North' if j>0 else 'South')+' '+end+' dormer']
            level(0)
            # Cheeks die into the main roof. The windows sit just above it.
            for s in [-1,1]:
                a = x+.54*s
                face(1,(a,v,k-.83),(a,v,k+.89),(a,j*1.4,k+.89))
                face(roof,(x,v+j*.14,k+1.21),(a+.12*s,v+j*.14,k+.87),
                     (a+.12*s,j*1.4,k+.87),(x,j*1.05,k+1.21))
                rod(paint,(x,v+j*.14,k+1.21),(a+.12*s,v+j*.14,k+.87),.065)
            face(1,(x-.54,v,k+.85),(x+.54,v,k+.85),(x,v,k+1.21))
            opening('y',j,x,abs(v),k-.71,.83,1.42,7)

    # Entrance and stair are inferred. Return exactly the same treads
    # for the walking surface that we render here.
    level(0)
    box(5,r,0,sill,.15,1.94,3.16)
    for j in [-1,1]:
        box(12,r+.09,j*.406,sill,.085,.79,2.56)
        box(trim,r+.11,j*.9,sill,.19,.17,3.13)
    box(trim,r+.12,0,sill+3.1,.21,2.1,.17)
    face(9,(r+.1,-.8,sill+2.62),(r+.1,.8,sill+2.62),
         (r+.1,.8,sill+3.05),(r+.1,-.8,sill+3.05),uv=True)
    steps=[]
    for i,(a,b) in enumerate([(r,r+1.25),(r+1.25,r+1.59),(r+1.59,r+1.93)]):
        z=sill-.18*i
        box(22,(a+b)/2,0,z-.55,b-a,2.56,.53)
        box(20,(a+b)/2,0,z-.06,b-a+.04,2.61,.06)
        steps.append([a,b,0,Z+z])
    level(1)
    for j in [-1,1]:
        for k in [.22,1.27]:
            box(13,r+.15,j*.406,sill+k,.04,.56,.85)
        box(14,r+.19,j*.115,sill+1.12,.07,.075,.16)
        for a in [r,r+1.18,r+1.89]:
            box(trim,a,j*1.23,sill-.54,.105,.105,1.44 if a<r+1.8 else 1.07)
        box(trim,r+.59,j*1.23,sill+.86,1.31,.13,.1)
        rod(trim,(r+1.18,j*1.23,sill+.91),(r+1.89,j*1.23,sill+.54),.06)
        for x in [-r,r]:
            box(paint,x,j*r,top,.145,.145,base-top)
        box(trim,r,j*r,sill,.16,.16,top-sill)
        # Tall exposed western foundation with a timber water table.
        for i in range(8):
            box(23,west+i*2.12,j*5.45,sill-3.95,.16,.16,3.94)
        for i in range(4):
            x = west+2.12*i
            rod(23,(x,j*5.52,sill-.24),(x+2.12,j*5.52,sill-1.97+i*.29),.085)
    for i in range(12):
        box(23,west+.035,-5.28+i*.96,sill-3.95,.21,.16,3.94)
    for i in range(1,16):
        box(16,west+.068,0,sill-.20*i,.032,10.81,.024)
    level(2)
    for i in range(1,24):
        z = sill+.194*i
        for j in [-1,1]:
            box(22,cx,j*half,z,16,.031,.018)
            box(22,cx+j*8,0,z,.031,11,.018)
        box(22,r,0,z,.031,2*r,.018)
    level(0)
    return dict(origin=[X,Y],axis=[1,0],width=1.28,treads=steps)
