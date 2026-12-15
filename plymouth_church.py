"""First Plymouth Congregational Church on Second near Spring, S002."""
from math import cos, sin, pi
from fit_plymouth import west, east, south, north, cx, cy, r, plan, features

# Rounded vertical fit (fit_plymouth.py). The bottom of the wall, stair
# and bench cut are estimates. Heights are relative to the fixed finial.
dimensions = (8.43, 15.39, 8.34, 16.78)
floor_drop = 21.04


def grade(x,y,h,tip):
    u,v = x-tip[0],y-tip[1]
    # Cut into the rising north and east banks. Leave Second's walks
    # and the adjoining lots alone. Fall to the foot of the south stair.
    f = min(1,(u+13)/9,(27-u)/9,(v+13)/7,(19-v)/6)
    if f <= 0:
        return h
    bench = tip[2]-floor_drop-.55 + min(0,v+2.3)*.39 + min(0,u+3)*.16
    return h + min(0,bench-h)*f*f*(3-2*f)


def build(t):
    X,Y,Z = t.CP[315]
    ridge,eave,bell,head = (-v for v in dimensions)
    floor = -floor_drop
    wall, trim, shade, roof, sash = 1, 4, 24, 15, 28
    def pt(x,y,z):
        return X+x,Y+y,Z+z

    def box(m,x,y,z,w,d,h):
        t.box(m,*pt(x,y,z),w,d,h)

    def face(m,*points,**kw):
        t.face(m,*(pt(*p) for p in points),**kw)

    def rod(m,a,b,radius):
        t.pole(m,pt(*a),pt(*b),radius,N=5)

    def level(n):
        t.chunk(X+cx,Y+cy,n)

    level(0)
    for x,y,w,d in plan:
        t.footprints.append([X+x,Y+y,w,d,0])
        t.block(X+x,Y+y,w,d)
        box(22,x,y,floor-3.6,w-.1,d-.1,3.6)
        box(shade,x,y,floor-.15,w+.12,d+.12,.17)

    # The nave and shallow east projection have separate gables. Extend
    # the gable infill to the actual underside of each overhanging rake.
    def gable(x0,x1,width,h,k):
        half = width/2
        span = half+.35
        c = (x0+x1)/2
        L = x1-x0
        top = h+(k-h)*.35/span-.04
        box(wall,c,cy,floor,L,width,top-floor)
        for x in [x0,x1]:
            face(wall,(x,cy-half,top),(x,cy+half,top),(x,cy,k))
        for j in (-1,1):
            y = cy+j*span
            face(roof,(x0-.35,cy,k),(x1+.35,cy,k),(x1+.35,y,h),(x0-.35,y,h))
            box(5,c,y-j*.13,h-.18,L+.68,.32,.18)
            box(trim,c,y,h-.2,L+.76,.105,.23)
            for x in [x0-.35,x1+.35]:
                face(trim,(x,cy,k+.03),(x,y,h+.03),(x,y,h-.23),(x,cy,k-.23))
            for x in [x0+.08,x1-.08]:
                box(trim,x,cy+j*half,floor,.19,.15,h-floor)
        level(1)
        for j in [-1,1]:
            for x in [x0-.37,x1+.37]:
                rod(shade,(x,cy,k-.25),(x,cy+j*span,h-.25),.047)
            box(trim,c,cy+j*half,h-.32,L,.18,.18)
        box(16,c,cy,k-.035,L+.78,.18,.1)
        level(0)

    gable(west,east,11,eave,ridge)
    gable(east-.1,16,6.3,eave-.58,eave+2.54)

    # The short northwest return is distinct from the southwest tower
    # on the plan. Its small pyramidal cap is conjectural.
    _,(tx,ty,w,d),(nx,ny,nw,nd),_ = plan
    cap = eave+1.3
    box(wall,nx,ny,floor,nw,nd,cap-floor)
    box(trim,nx,ny,cap-.16,2.94,2.94,.18)
    corners = [(-1,-1),(1,-1),(1,1),(-1,1)]
    for i,(a,b) in enumerate(corners):
        c,d = corners[i-1]
        face(roof,(nx+1.54*a,ny+1.54*b,cap),(nx+1.54*c,ny+1.54*d,cap),(nx,ny,cap+1.7))
        box(trim,nx+1.23*a,ny+1.23*b,floor,.21,.21,cap-floor)

    # Square tower, belt courses, louvred bell stage, broached spire.
    box(wall,tx,ty,floor,w,w,bell-floor)
    for z,b,h in [(eave-.27,.095,.21),(eave+.12,.17,.14),
                  (bell-3.54,.11,.17),(bell-.43,.08,.16),(bell-.25,.2,.25)]:
        box(trim,0,0,z,w+2*b,w+2*b,h)
    for a,b in corners:
        box(trim,a*(r-.076),b*(r-.076),floor,.24,.24,bell-floor)
    tip = (0,0,-.38)
    # The dark edges in G diverge by ~16 pixels over the first 60
    # below the tip. Leave the foot square, narrow the upper facets.
    def ring(n,base):
        a = (n+.5)*pi/4
        u,v = cos(a),sin(a)
        length = 1.83/max(abs(u),abs(v)) if base else 1.01
        return (length*u,length*v,bell if base else bell+.91)

    for i in range(8):
        p,q = ring(i,False),ring(i+1,False)
        a,b = ring(i,True),ring(i+1,True)
        # Include all four corners in the square-to-octagon transition.
        if i%2==0:
            corner = (1.83*(1 if a[0]>0 else -1),1.83*(1 if b[1]>0 else -1),bell)
            face(roof,a,corner,p)
            face(roof,corner,b,q)
            face(roof,p,corner,q)
        else:
            face(roof,a,b,q,p)
        face(roof,p,q,tip)
        level(1)
        rod(16,p,tip,.028)
        level(0)
    # Little peaks in the light front edge in F. Return the flashing
    # into the broach and carry the cornice over each pair of louvres.
    for j in [-1,1]:
        for axis in ['x','y']:
            def front(u,v,z):
                return (j*v,u,bell+z) if axis=='x' else (u,j*v,bell+z)
            apex = front(0,1.81,.95)
            face(wall,front(-1.21,1.81,-.03),front(1.21,1.81,-.03),apex)
            for k in [-1,1]:
                foot = front(k*1.23,1.81,0)
                face(roof,foot,apex,front(0,.66,1.04))
                rod(trim,foot,apex,.066)
    rod(14,(0,0,-.6),(0,0,0),.038)
    t.pole(14,pt(0,0,-.43),pt(0,0,-.25),.12,.045,N=8)

    # Elevation in local coordinates. Form each pointed head from two
    # arcs and continue the jamb mouldings over the glass.
    def lancet(axis,side,x,y,z,width,height,mat,vent=False):
        def p(u,v,h):
            if axis=='x':
                return (x+side*v,y+u,z+h)
            return (x+u,y+side*v,z+h)
        def part(m,u,v,h,W,D,H):
            box(m,*p(u,v,h),*((D,W) if axis=='x' else (W,D)),H)
        a = width/2
        spring = height-a*1.36
        level(0)
        part(5,0,.012,-.06,width+.17,.06,spring+.08)
        face(mat,p(-a,.05,0),p(a,.05,0),p(a,.05,spring),p(-a,.05,spring),uv=True)
        part(trim,0,.081,-.12,width+.39,.23,.12)
        for sign in (-1,1):
            part(trim,sign*(a+.055),.075,0,.12,.13,spring)
            def arc(i,offset):
                u = i/5
                return p(sign*(a*(1-u*u)+offset*(1-u)),.054,spring+1.36*a*u+offset*u)
            for i in range(5):
                face(mat,p(0,.054,spring),arc(i,0),arc(i+1,0))
                face(trim,arc(i,0),arc(i+1,0),arc(i+1,.14),arc(i,.14))
            level(1)
            part(shade,sign*(a+.137),.061,-.02,.049,.1,spring+.03)
            for i in range(5):
                rod(shade,arc(i,.166),arc(i+1,.166),.035)
            level(0)
        level(1)
        if vent:
            for i in range(17):
                h = (i+.5)*height/17
                span = width*(1-(max(0,h-spring)/(height-spring))**2)
                part(16,0,.091,h,span,.09,.057)
        else:
            part(sash,0,.08,0,.052,.07,height)
            part(trim,0,.077,spring-.036,width,.074,.072)
            for j in [-1,1]:
                rod(sash,p(j*a,.084,spring),p(0,.084,spring+.78*a),.027)
            level(2)
            for i in range(1,7):
                part(sash,0,.082,i*spring/7,width,.052,.052 if i==4 else .022)
            for j in [-1,1]:
                part(sash,j*a/2,.082,0,.022,.04,spring)

    points = features(dimensions)
    for sign in [-1,1]:
        for i,k in enumerate(['West','Middle','East']):
            x = points[k+' sash'][0]
            lancet('y',sign,x,cy+5.5*sign,floor+.94,1.26,head-floor-.94,6 if i!=1 else 7)
        lancet('x',-1,west,cy+1.34*sign,floor+1.24,1.26,4.04,7)
        lancet('x',1,16,cy+1.42*sign,floor+1.1,1.04,2.87,6)
        for axis in ['x','y']:
            x,y = (sign*r,0) if axis=='x' else (0,sign*r)
            for j in [-1,1]:
                u,v = (0,j*.49) if axis=='x' else (j*.49,0)
                lancet(axis,sign,x+u,y+v,bell-3.1,.67,2.24,5,True)
    lancet('x',-1,west,cy,eave+.64,1.58,3.1,6)
    lancet('x',-1,-r,0,floor+1.08,1.07,3.18,6)
    lancet('x',-1,nx-1.3,ny,floor+1.08,.91,3.18,7)
    lancet('y',-1,0,-r,eave+.58,.86,1.58,6)
    lancet('x',-1,-r,0,eave+.58,.86,1.58,6)

    # Door and stair on the south face, interpreting the pale diagonal
    # descending to the right of the tower in Peterson's wharf view.
    level(0)
    lancet('y',-1,0,-r,floor,1.88,3.98,9)
    level(0)
    for j in [-1,1]:
        box(12,j*.47,-r-.142,floor,.93,.08,2.66)
        box(trim,j*1.04,-r-.106,floor,.19,.21,2.7)
        level(1)
        for k in [.19,1.32]:
            box(13,j*.47,-r-.196,floor+k,.69,.047,1.03)
        box(14,j*.128,-r-.24,floor+1.16,.077,.083,.18)
        level(0)
    box(trim,0,-r-.13,floor+2.64,2.32,.21,.14)
    steps = []
    run,rise,count,landing = .31,.182,11,1.33
    for i in range(count+1):
        b = -r if not i else -r-landing-(i-1)*run
        a = -r-landing-i*run
        h = floor-i*rise
        box(22,0,(a+b)/2,h-1.22,2.5,b-a,1.2)
        box(20,0,(a+b)/2,h-.066,2.58,b-a+.028,.066)
        steps.append([a,b,0,Z+h])
    level(1)
    for j in [-1,1]:
        x = j*1.22
        for i in [0,5,count]:
            y = -r-landing-i*run
            box(trim,x,y,floor-i*rise-.28,.14,.14,1.26)
            box(shade,x,y,floor-i*rise+.96,.197,.197,.076)
        box(trim,x,-r-landing/2,floor+.88,.13,landing,.11)
        rod(trim,(x,-r-landing,floor+.93),(x,a,h+.93),.075)
        for i in range(1,count*2):
            box(shade,x,-r-landing-i*run/2,floor-i*rise/2-.13,.045,.045,.99)
        for i in range(1,8):
            box(shade,x,-r-i*landing/8,floor,.047,.047,.9)
    # The timber skirt is most exposed by the west face and landing.
    for x,mid,span in [(west,cy,11),(-r,0,2*r),(nx-1.3,ny,nd)]:
        for i in range(1,8):
            box(23,x+.042,mid,floor-i*.178, .045,span-.1,.021)
    level(2)
    for i in range(1,30):
        z = floor+i*.185
        for j in [-1,1]:
            box(shade,cx,cy+j*5.5,z,15,.024,.014)
            box(shade,cx+j*7.5,cy,z,.024,11,.014)
    for i in range(1,50):
        z = floor+i*.18
        box(shade,0,-r,z,w,.024,.014)
        box(shade,-r,0,z,.024,w,.014)
    level(0)
    return dict(origin=[X,Y],axis=[0,1],width=1.25,treads=steps)
