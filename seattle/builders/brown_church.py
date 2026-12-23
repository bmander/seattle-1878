"""Brown Church at Second. Local x points uphill, y north, z from the spire tip.

F, of June 1878, shows a flat deck with a white edge over steep slate sides,
two dormers on the south and a white bay at the back. AR shows the same roof
from the north. BA and AZ show an earlier low gable, so the mansard was new.
"""
from math import cos, sin, pi
from seattle.fits.fit_brown import features
from seattle.grades import bench

# Rounded fit from fit_brown.py. First where the spire stands from 336, then
# the deck west, east, half its width and its drop, the eave out and its drop,
# half the tower, the drop to its cornice, and the two dormers west.
shift = (.08, .88, .28)
dimensions = (-15.32, .98, 3.48, 11.16, .86, 14.94, 1.32, 7.28, 9.98, 4.32)
# F shows the frame of the south window nearest Second down to 18.85. The floor
# is hidden. It lies as high under that sill as it can, near the street.
floor_drop = 19.3


def spire(tip):
    return [float(a+b) for a,b in zip(tip,shift)]


def grade(x,y,h,tip):
    return bench("brown_church",x-tip[0],y-tip[1],h,tip[2]+shift[2]-floor_drop)


def build(t):
    X,Y,Z = spire(t.CP[336])
    pts = features(dimensions)
    deck_west, deck_east, deck, top, out, eave, r, bell, *_ = dimensions
    h, top, base, sill = -eave, -top, -bell, -floor_drop
    # The walls stand under the slate. The eave runs 0.36 m beyond them.
    west, east, half = deck_west-.5, deck_east+.5, deck+.5
    cx, long = (east+west)/2, east-west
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

    def ring(grow,z):
        """Corners of the deck moved outward."""
        a,b,c = deck_west-grow,deck_east+grow,deck+grow
        return [(a,-c,z),(b,-c,z),(b,c,z),(a,c,z)]

    # Keep the openings and the silhouette resident even when the trim and
    # fine joinery stream out.
    level(0)
    t.footprints.append([X+cx,Y,long,2*half,0])
    t.block(X+cx,Y,long,2*half)
    box(22,cx,0,sill-5,long-.15,2*half-.15,5)
    box(wall,cx,0,sill,long,2*half,h-sill)
    lower, upper = ring(.56,h+.06), ring(-.14,top-.3)
    for i in range(4):
        face(roof,lower[i-1],lower[i],upper[i],upper[i-1])
    # A white cornice closes the slate, and the deck lies inside it.
    box(4,cx,0,top-.34,deck_east-deck_west-.12,2*deck-.12,.2)
    box(4,cx,0,top-.16,deck_east-deck_west,2*deck,.16)
    box(roof,cx,0,top,deck_east-deck_west-.3,2*deck-.3,.03)
    # The eave is a gutter on a boxed soffit.
    box(paint,cx,0,h-.1,deck_east-deck_west+2*out,2*(deck+out),.16)
    box(trim,cx,0,h-.33,long+.3,2*half+.3,.24)
    for j in [-1,1]:
        box(trim,cx,j*half,sill-.14,long+.09,.18,.2)
        for x in [west+.09,east-.09]:
            box(trim,x,j*half,sill,.19,.15,h-sill)
        box(trim,cx+j*long/2,0,sill-.14,.18,2*half,.2)

    # The white bay under the back eave, seen in F over the shrubs. Its door,
    # the landing and what carries them below the shrubs are inferred.
    back, v, w = west-1.2, .65, 4.5
    foot = -18.45
    t.footprints.append([X+west-.6,Y+v,1.2,w,0])
    t.block(X+west-.6,Y+v,1.2,w)
    box(paint,west-.6,v,foot,1.2,w,h-.34-foot)
    box(22,west-.6,v,sill-4,1.1,w-.1,foot-sill+4)
    box(5,back-.02,v+.3,foot+.02,.06,.86,2.55)
    for j in [-1,1]:
        box(4,back,v+j*(w/2-.09),foot,.1,.2,h-.4-foot)
        box(4,back-.04,v+.3+j*.5,foot,.1,.13,2.62)
    box(4,back-.04,v+.3,foot+2.57,.12,1.2,.13)
    box(4,back-.45,v,foot-.24,1,w+.1,.24)
    for j in range(5):
        y = v+(j-2)*(w-.1)/4
        box(4,back-.88,y,foot-.75,.11,.11,.55)
        box(23,back-.88,y,sill-4,.14,.14,foot-sill+3.3)
    box(4,back-.88,v,foot-.8,.09,w,.1)

    # A tall vent in each face of the square white tower. The spire starts on
    # a square skirt, folds into an eight-sided needle and ends in a dark rod.
    box(1,0,0,top,2*r,2*r,base-top)
    for z,span,depth in [(top,r+.1,.18),(base-.23,r+.12,.13),(base-.1,r+.24,.14)]:
        box(paint,0,0,z,2*span,2*span,depth)
    def eight(a,z,radius):
        return (radius*cos(a),radius*sin(a),z)
    for i in range(8):
        a,b = i*pi/4,(i+1)*pi/4
        def skirt(a):
            return eight(a,base+.04,(r+.2)/max(abs(cos(a)),abs(sin(a))))
        rows = [[skirt(k),eight(k,base+.55,r*1.22),eight(k,base+1.8,r*.98),eight(k,0,.16)] for k in (a,b)]
        for p,q,u,v1 in zip(rows[0],rows[1],rows[1][1:],rows[0][1:]):
            face(1,p,q,u,v1)
    rod(5,(0,0,-.1),(0,0,1.8),.12)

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
            opening(axis,j,0,r,-10.05,.98,2.2,5,True)
        # F shows the white frame nearest Second, AR two more on the north.
        for i in range(4):
            opening('y',j,-3.7-3.2*i,half,-18.85,1.05,3.2,7 if i%2 else 6)
        opening('x',1,2.45*j,east,-18.85,1.05,3.2,6)
        for end in ['west','east']:
            x,v,k = pts[('North' if j>0 else 'South')+' '+end+' dormer']
            level(0)
            # A box stands on the slate. Its back is lost in the roof.
            a,b = k-1.15,k+1.0
            box(1,x,j*(abs(v)-.45),a,1.3,.9,b-a)
            for s in [-1,1]:
                face(roof,(x,v+j*.13,b+.36),(x+.78*s,v+j*.13,b-.03),(x+.78*s,j*2.9,b-.03),(x,j*2.9,b+.36))
                rod(paint,(x,v+j*.13,b+.34),(x+.76*s,v+j*.13,b-.04),.065)
            face(1,(x-.65,v,b),(x+.65,v,b),(x,v,b+.33))
            opening('y',j,x,abs(v),k-1.0,.74,1.85,7)

    # Entrance and stair are inferred. Return exactly the same treads
    # for the walking surface that we render here.
    level(0)
    box(5,east,0,sill,.15,1.94,3.16)
    for j in [-1,1]:
        box(12,east+.09,j*.406,sill,.085,.79,2.56)
        box(trim,east+.11,j*.9,sill,.19,.17,3.13)
    box(trim,east+.12,0,sill+3.1,.21,2.1,.17)
    face(9,(east+.1,-.8,sill+2.62),(east+.1,.8,sill+2.62),
         (east+.1,.8,sill+3.05),(east+.1,-.8,sill+3.05),uv=True)
    steps=[]
    for i,(a,b) in enumerate([(east,east+1.25),(east+1.25,east+1.59),(east+1.59,east+1.93)]):
        z=sill-.12*i
        box(22,(a+b)/2,0,z-.55,b-a,2.56,.53)
        box(20,(a+b)/2,0,z-.06,b-a+.04,2.61,.06)
        steps.append([a,b,0,Z+z])
    level(1)
    for j in [-1,1]:
        for k in [.22,1.27]:
            box(13,east+.15,j*.406,sill+k,.04,.56,.85)
        box(14,east+.19,j*.115,sill+1.12,.07,.075,.16)
        for a in [east,east+1.18,east+1.89]:
            box(trim,a,j*1.23,sill-.45,.105,.105,1.35 if a<east+1.8 else 1.11)
        box(trim,east+.59,j*1.23,sill+.86,1.31,.13,.1)
        rod(trim,(east+1.18,j*1.23,sill+.91),(east+1.89,j*1.23,sill+.67),.06)
        for x in [-r,r]:
            box(paint,x,j*r,top,.145,.145,base-top)
        # Tall exposed western foundation with a timber water table.
        for i in range(8):
            box(23,west+i*2.12,j*(half-.05),sill-3.95,.16,.16,3.94)
        for i in range(4):
            x = west+2.12*i
            rod(23,(x,j*(half+.02),sill-.24),(x+2.12,j*(half+.02),sill-1.97+i*.29),.085)
    for i in range(9):
        box(23,west+.035,-half+.2+i*(half-.2)/4,sill-3.95,.21,.16,3.94)
    for i in range(1,16):
        box(16,west+.068,0,sill-.20*i,.032,2*half-.19,.024)
    level(2)
    for i in range(1,26):
        z = sill+.194*i
        for j in [-1,1]:
            box(22,cx,j*half,z,long,.031,.018)
            box(22,cx+j*long/2,0,z,.031,2*half,.018)
    level(0)
    return dict(origin=[X,Y],axis=[1,0],width=1.28,treads=steps)
