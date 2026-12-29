"""First Plymouth Congregational Church on Second near Spring, S002."""
from math import cos, sin, pi
from seattle.grades import bench
from seattle.fits.fit_plymouth import (west, east, cx, cy, r, plan, features,
                          west_lights, cap_drop, cap_overhang, cap_thickness,
                          cornice_drop, gable_drop, cornice_radius, gable_depth,
                          vent_drop, vent_width, vent_height,
                          belt_drop, arch_ratio, cap_depth)

# Rounded vertical fit (fit_plymouth.py). The bottom of the wall, stair
# and bench cut are estimates. Heights are relative to the fixed finial.
dimensions = (8.56, 15.41, 8.69, 16.78)
floor_drop = 21.04
# F shows a needle 9 pixels wide at its foot, V one 11 wide.
throat = .8


def grade(x,y,h,tip):
    return bench("plymouth_church",x-tip[0],y-tip[1],h,tip[2]-floor_drop)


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
        # F shows pale boards going on down to the ground.
        box(wall,x,y,floor-3.6,w-.1,d-.1,3.6)
        box(shade,x,y,floor-.15,w+.12,d+.12,.17)

    # The nave and shallow east projection have separate gables. Extend
    # the gable infill to the actual underside of each overhanging rake.
    def gable(x0,x1,width,h,k):
        half = width/2
        span = half+.35
        c = (x0+x1)/2
        L = x1-x0
        top = h+(k-h)*.35/span
        box(wall,c,cy,floor,L,width,top-floor)
        for x in [x0,x1]:
            face(wall,(x,cy-half,top),(x,cy+half,top),(x,cy,k))
        for j in (-1,1):
            y = cy+j*span
            face(roof,(x0-.35,cy,k),(x1+.35,cy,k),(x1+.35,y,h),(x0-.35,y,h),ao=31)
            box(5,c,y-j*.13,h-.18,L+.68,.32,.18)
            box(trim,c,y,h-.2,L+.76,.105,.23)
            for x,inner in [(x0-.35,x0),(x1+.35,x1)]:
                face(trim,(x,cy,k+.03),(x,y,h+.03),(x,y,h-.29),(x,cy,k-.29))
                face(5,(x,cy,k-.29),(x,y,h-.29),(inner,y,h-.29),(inner,cy,k-.29))
            for x in [x0+.08,x1-.08]:
                box(trim,x,cy+j*half,floor,.19,.15,h-floor)
        level(1)
        for j in [-1,1]:
            for x in [x0-.37,x1+.37]:
                rod(shade,(x,cy,k-.29),(x,cy+j*span,h-.29),.047)
            box(trim,c,cy+j*half,h-.32,L,.18,.18)
        box(16,c,cy,k-.035,L+.78,.18,.1)
        level(0)

    gable(west,east,11,eave,ridge)
    gable(east-.1,east+1.7,6.3,eave-.58,eave+2.54)

    # The Germania Hall view shows a square, corniced north projection.
    # Its top is below the main peak but well above the nave eaves.
    _,(tx,ty,w,_),(nx,ny,nw,nd),_ = plan
    corners = [(-1,-1),(1,-1),(1,1),(-1,1)]
    cap = ridge - cap_drop
    belt = bell - belt_drop
    # Only a shallow return is visible beyond the rake from Seneca.
    # Stop the square plan at the eave and carry a pilaster up the front.
    box(wall,nx,ny,floor,nw,nd,eave-floor)
    x0 = nx-nw/2
    depth = cap_depth
    box(wall,x0+depth/2,ny,eave,depth,nd,cap-eave)
    for a,b in corners:
        box(trim,x0+.071 if a<0 else west,ny+1.23*b,floor,.21,.21,cap-floor)
    for m,z,extra,h in [(shade,belt-.14,.08,.11),(trim,belt-.03,.16,.09),
                        (5,cap-.49,.075,.09),(trim,cap-.4,.115,.19),
                        (shade,cap-.21,.22,.12),(trim,cap-.09,.32,.09),
                        (roof,cap,cap_overhang,cap_thickness)]:
        box(m,x0+depth/2,ny,z,depth+2*extra,nd+2*extra,h)

    # The four projecting cornice returns and recessed soffits sit
    # lower than the crest of the nave. The gable peaks do too.
    spring = bell - cornice_drop
    peak = bell - gable_drop
    box(wall,tx,ty,floor,w,w,spring-floor)
    for a,b in corners:
        box(trim,a*(r-.076),b*(r-.076),floor,.24,.24,spring-floor)
        for m,z,outer,h in [(trim,-.32,1.68,.13),(5,-.19,1.85,.085),
                            (shade,-.105,1.93,.07),(trim,-.035,cornice_radius,.06)]:
            size = outer-.95
            box(m,a*(outer-size/2),b*(outer-size/2),spring+z,size,size,h)
    for m,z,b,h in [(shade,-.145,.06,.105),(trim,-.04,.115,.09)]:
        box(m,0,0,belt+z,w+2*b,w+2*b,h)

    # Fold the hips from the cornice corners into the octagonal spire.
    # The measured spire foot stays independent of the later tower trim.
    tip = (0,0,-.38)
    def ring(n):
        a = (n+.5)*pi/4
        return (throat*cos(a),throat*sin(a),bell)

    for i in range(8):
        p,q = ring(i),ring(i+1)
        if i%2==0:
            corner = (cornice_radius*(1 if p[0]>0 else -1),
                      cornice_radius*(1 if q[1]>0 else -1),spring)
            face(roof,p,corner,q)
            for end in [p,q]:
                x,y = corner[:2]
                if abs(end[0])>abs(end[1]):
                    y = 1.04 if y>0 else -1.04
                else:
                    x = 1.04 if x>0 else -1.04
                face(roof,end,corner,(x,y,spring))
    # The spire has an end of its own. Without it the folds close on a flat lid.
    face(roof,*(ring(i) for i in range(8)))
    with t.owners.within('spire:plymouth'):
        for i in range(8):
            face(roof,ring(i),ring(i+1),tip)
            level(1)
            rod(16,ring(i),tip,.025)
            level(0)
        rod(14,(0,0,-.6),(0,0,0),.038)
        t.pole(14,pt(0,0,-.43),pt(0,0,-.25),.12,.045,N=8)

    for j in [-1,1]:
        for axis in ['x','y']:
            def front(u,v,z):
                return (j*v,u,z) if axis=='x' else (u,j*v,z)
            face(wall,front(-1.04,r,spring),front(1.04,r,spring),front(0,r,peak))
            apex = front(0,gable_depth,peak)
            lo = throat*cos(pi/8)
            half = throat*sin(pi/8)
            # Close the back of the gable at the octagonal throat.
            face(roof,front(-half,lo,bell),front(half,lo,bell),apex)
            for k in [-1,1]:
                foot = front(k*1.04,cornice_radius,spring)
                face(roof,apex,foot,front(k*half,lo,bell))
                face(roof,foot,front(k*1.04,gable_depth,spring),apex)
                # Fascia with a dark soffit and a narrow inner molding.
                def rake(t,z=0,d=gable_depth):
                    return front(k*1.04*t,d,peak+(spring-peak)*t+z)
                face(trim,rake(0),rake(1),rake(1,-.184),rake(0,-.184))
                face(5,rake(0,-.184),rake(1,-.184),rake(1,-.184,r),rake(0,-.184,r))
                level(1)
                rod(shade,rake(0,-.22,r+.04),rake(1,-.22,r+.04),.05)
                # A shallow cusp at the jamb runs into a curved bracket.
                def scroll(t):
                    return front(k*(.59+.87*t),r+.068,
                                 spring-.64+.15*sin(t*pi)-.68*t**4)
                for i in range(10):
                    rod(trim,scroll(i/10),scroll((i+1)/10),.043)
                level(0)
    # The same sweeping trim is visible beneath the west rake in the
    # Second and Spring view. The middle of the tympanum stays solid.
    level(1)
    for j in [-1,1]:
        # The two projections leave unequal spans. Return the trim
        # to each pilaster with a short ogee just above the window.
        extent = (ny-nd/2-cy if j>0 else cy-r) + .04
        def mould(t):
            return (west-.09,cy+j*(extent-.49)*(2*t-t*t),ridge-1.32-3.69*t)
        def ogee(t):
            return (west-.09,cy+j*(extent-.49+.49*t),ridge-5.01-.52*t*t*(3-2*t))
        for curve,n in [(mould,14),(ogee,8)]:
            for i in range(n):
                rod(trim,curve(i/n),curve((i+1)/n),.062)

    # Work in elevation coordinates. On the two west windows, keep the
    # diagonal cames and upper tracery in the detail tile, with continuous
    # glazing behind them in the resident mesh.
    def opening(axis,side,x,y,z,width,height,mat,kind='lancet'):
        def p(u,v,h):
            if axis=='x':
                return (x+side*v,y+u,z+h)
            return (x+u,y+side*v,z+h)
        def part(m,u,v,h,W,D,H):
            box(m,*p(u,v,h),*((D,W) if axis=='x' else (W,D)),H)
        a = width/2
        rise = a*dict(vent=1.78,diamond=arch_ratio,sash=.66).get(kind,1.36)
        spring = height-rise
        # Tag opalescent panes for the glass shader. Interpolate the same
        # UVs over the arch and the rectangular part below its spring.
        def pane(*uv):
            if kind=='diamond':
                pts = [(*p(u,.05,h),round(255*(u+a)/width),round(255*h/height),255)
                       for u,h in uv]
                t.face(mat,*[(*pt(*q[:3]),*q[3:]) for q in pts])
            else:
                face(mat,*(p(u,.05,h) for u,h in uv),uv=True)
        level(0)
        part(5,0,.012,-.06,width+.17,.06,spring+.06)
        pane((-a,0),(a,0),(a,spring),(-a,spring))
        part(trim,0,.081,-.12,width+.39,.23,.12)
        for sign in (-1,1):
            part(trim,sign*(a+.055),.075,0,.12,.13,spring)
            def curve(i,offset=0):
                u = i/8
                # A low, rounded hood over the side sash, pointed arches
                # on the west glass and tower vents.
                if kind=='sash':
                    return (sign*(a+offset)*cos(u*pi/2),spring+(rise+offset)*sin(u*pi/2))
                return (sign*(a*(1-u*u)+offset*(1-u)),spring+(rise+offset)*u)
            def arc(i,offset,depth=.067):
                u,h = curve(i,offset)
                return p(u,depth,h)
            for i in range(8):
                pane((0,spring),curve(i),curve(i+1))
                face(trim,arc(i,0),arc(i+1,0),arc(i+1,.14),arc(i,.14))
            level(1)
            part(shade,sign*(a+.137),.061,-.02,.049,.10,spring+.03)
            for i in range(8):
                rod(shade,arc(i,.155),arc(i+1,.155),.035)
            if kind=='diamond':
                # Double hood, with a small cap at its point.
                for i in range(8):
                    rod(trim,arc(i,.255,.105),arc(i+1,.255,.105),.055)
                part(trim,sign*(a+.19),.096,spring-.25,.18,.16,.28)
            level(0)
        level(1)
        if kind=='vent':
            for i in range(11):
                h = (i+.5)*height/11
                span = width*(1-(max(0,h-spring)/rise)**2)
                b = span/2
                face(16,p(-b,.074,h+.082),p(b,.074,h+.082),
                     p(b,.17,h-.06),p(-b,.17,h-.06))
                part(shade,0,.163,h-.077,span,.044,.039)
        elif kind=='diamond':
            part(16,0,.097,spring-.036,width,.085,.072)
            part(shade,0,.101,height+.17,.21,.15,.17)
            part(trim,0,.115,height+.34,.36,.21,.084)
            # Each half of the head contains a smaller pointed light.
            # Cross the inner branches to form the central lozenge.
            for j in [-1,1]:
                for k in [-1,1]:
                    def branch(t):
                        return p(j*a*.5+k*a*.5*(1-t*t),.09,spring+rise*.70*t)
                    for i in range(5):
                        rod(sash,branch(i/5),branch((i+1)/5),.027)
                rod(sash,p(j*.5*a,.09,spring),p(0,.09,height),.024)
            # Clip two families of slender diagonal strips to the jambs.
            # Flat strips avoid thousands of tiny cylinder triangles.
            pitch = width/(3 if width>1.5 else 2)
            for j in [-1,1]:
                for i in range(-int(spring/pitch*1.55)-1,2):
                    b = i*pitch
                    lo,hi = max(-a,b),min(a,b+spring/1.22)
                    if hi-lo < .02:
                        continue
                    def lead(u,h):
                        return p(j*u,.083,1.22*(u-b)+h)
                    face(sash,lead(lo,-.022),lead(hi,-.022),lead(hi,.022),lead(lo,.022))
        else:
            part(shade if kind=='sash' else sash,0,.08,0,.065,.07,height)
            part(trim,0,.077,spring-.036,width,.074,.072)
            if kind=='sash':
                # A projecting, segmental hood over the paired lights.
                for sign in [-1,1]:
                    for i in range(8):
                        rod(trim,arc(i,.213,.128),arc(i+1,.213,.128),.054)
                    part(trim,sign*(a+.15),.118,spring-.12,.19,.23,.145)
            else:
                for j in [-1,1]:
                    rod(sash,p(j*a,.084,spring),p(0,.084,spring+.78*a),.027)
            level(2)
            for i in range(1,6):
                part(sash,0,.082,i*spring/6,width,.052,.052 if i==3 else .022)
            if kind!='sash':
                for j in [-1,1]:
                    part(sash,j*a/2,.082,0,.022,.04,spring)

    points = features(dimensions)
    for sign in [-1,1]:
        for i,k in enumerate(['West','Middle','East']):
            x = points[k+' sash'][0]
            opening('y',sign,x,cy+5.5*sign,floor+.94,1.12,head-floor-.94,6 if i!=1 else 7,'sash')
        opening('x',1,east+1.7,cy+1.42*sign,floor+1.1,1.04,2.87,6)
        for axis in ['x','y']:
            x,y = (sign*r,0) if axis=='x' else (0,sign*r)
            opening(axis,sign,x,y,bell-vent_drop,vent_width,vent_height,5,'vent')
    for x,y,z,width,height in west_lights.values():
        opening('x',-1,x,y,floor+z,width,height,7,'diamond')

    # Door and stair on the south face, interpreting the pale diagonal
    # descending to the right of the tower in Peterson's wharf view.
    level(0)
    opening('y',-1,0,-r,floor,1.88,3.98,9)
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
            box(2,x+.042,mid,floor-i*.178, .045,span-.1,.021)
    # The wall shader already draws the siding. A second set of strips
    # at a different pitch produced distracting bands in the close views.
    level(0)
    return dict(origin=[X,Y],axis=[0,1],width=1.25,treads=steps)
