"""Bay-window house between Second and the alley, site S441."""
from math import hypot
from fit_madison import fit, features

dims = fit()
X,Y,Z,w,length,offset,span,H,rise = dims
N,S = Y+w/2,Y-w/2
L,R = X+offset,X+offset+span
south = S-length
east = R+1.55
mid = (L+R)/2
marks = features(dims)

def grade(x,y,h):
    # A bench above the steep Second Avenue frontage. Blend back to the
    # existing ground before either street, the alley or the next yard.
    weight = min(1,(x+201)/16,(-163-x)/6,(y+216)/7,(-180-y)/9)
    if weight<=0:
        return h
    bench = Z-.85+.038*(x-X)+.012*(y-Y)
    return h+max(0,bench-h)*weight**2*(3-2*weight)

def build(t):
    box,face,pole=t.box,t.face,t.pole
    wall,trim,dark,wood,roof=1,4,5,16,15
    def level(n):
        t.chunk(X,Y,n)
    def rect(m,x,y,u,v,z,h,ao=25):
        box(m,(x+u)/2,(y+v)/2,z,u-x,v-y,h,ao)
    def wing(x,y,u,v,h):
        lot=[(x+u)/2,(y+v)/2,u-x,v-y,0]
        t.footprints.append(lot)
        t.block(*lot[:4])
        rect(22,x+.05,y+.05,u-.05,v-.05,Z-2.45,2.45)
        rect(wood,x-.08,y-.08,u+.08,v+.08,Z-.25,.23)
        rect(trim,x-.07,y-.07,u+.07,v+.07,Z-.08,.12)
        rect(wall,x,y,u,v,Z,h)
        rect(trim,x-.09,y-.09,u+.09,v+.09,Z+h-.48,.28)
        rect(dark,x-.14,y-.14,u+.14,v+.14,Z+h-.22,.12)
        level(1)
        for i in (x+.055,u-.055):
            for j in (y+.055,v-.055):
                box(trim,i,j,Z,.165,.165,h-.4)
        level(0)

    def sash(p,q,z,height,lit=False):
        # A divided double-hung sash on an arbitrary wall or canted face.
        x,y=p
        dx,dy=q[0]-x,q[1]-y
        size=hypot(dx,dy)
        def at(s,n,h):
            return x+(s*dx+n*dy)/size,y+(s*dy-n*dx)/size,z+h
        def panel(m,i,j,b,a,n,uv=False):
            face(m,at(i,n,b),at(j,n,b),at(j,n,a),at(i,n,a),uv=uv)
        panel(dark,-.12,size+.12,-.13,height+.16,.034)
        panel(9 if lit else 6,0,size,0,height,.09,True)
        level(1)
        for i in (-.105,size):
            panel(trim,i,i+.105,-.07,height+.1,.106)
        panel(trim,-.16,size+.16,-.105,0,.15)
        panel(trim,-.16,size+.16,height,height+.12,.13)
        panel(trim,0,size,height/2-.038,height/2+.038,.12)
        level(2)
        for i in (size/3,2*size/3):
            panel(28,i-.016,i+.016,0,height,.115)
        for i in (height/4,3*height/4):
            panel(28,0,size,i-.015,i+.015,.116)
        for i in (0,height+.13):
            pole(trim,at(-.19,.115,i),at(size+.19,.115,i),.047,N=4)
        level(0)
    def west(x,y,z,lit=False,width=1.06):
        sash((x,y+width/2),(x,y-width/2),z-.99,1.98,lit)
    def front(x,y,z,lit=False,width=1.06):
        sash((x-width/2,y),(x+width/2,y),z-.99,1.98,lit)
    def bay(name,depth,rad,lit):
        x,y,cap=marks[name]
        if name=="Madison bay":
            t.block(x,y+depth/2,rad*1.58,depth)
        else:
            t.block(x+depth/2,y,depth,rad*1.58)
        def pt(u,v):
            return (x+u,y+depth-v) if name=="Madison bay" else (x+depth-v,y-u)
        outline=[pt(i,j) for i,j in [(-rad,0),(-.56,depth),(.56,depth),(rad,0)]]
        for i,(a,b) in enumerate(zip(outline,outline[1:])):
            for m,bot,top in [(22,Z-2.1,Z),(wall,Z,cap-.34),(trim,cap-.34,cap-.21),(wood,cap-.21,cap-.15)]:
                face(m,(*a,bot),(*b,bot),(*b,top),(*a,top))
            face(roof,(*a,cap-.15),(*b,cap-.15),(*pt(0,0),cap+.16))
            def inset(u):
                return tuple(s+u*(e-s) for s,e in zip(a,b))
            sash(inset(.105),inset(.895),Z+.75,2.32,lit and i==1)
            level(1)
            for p in (a,b):
                box(trim,*p,Z,.105,.105,cap-.16-Z)
            for z in (Z+.13,Z+.53,cap-.46):
                pole(trim,(*a,z),(*b,z),.049,N=4)
            level(0)

    level(0)
    wing(X,S,east,N,H)
    wing(L,south,R,S,H)
    # The low form at the left edge of F. Later maps extend it uphill.
    wing(L,N,R,N+5.15,4.02)
    upper,lower=Z+.742*H,Z+1.89
    for label,b,lit in [('north','North',False),('south','South',True)]:
        j=marks['West '+label+' sash'][1]
        west(X,j,upper,lit)
        bay(b+' bay',.65,1.28,not lit)
    west(L,south+1.3,upper)
    west(L,south+1.3,lower,True)
    front(mid,south,upper)
    bay('Madison bay',1.12,1.38,False)
    west(L,N+3.1,lower,False,.85)
    for z in (upper,lower):
        if z==upper:
            for x in (X+2.05,east-1.92):
                sash((x+.5,N),(x-.5,N),z-.94,1.88)
        for y in (Y-1.92,Y+1.92):
            sash((east,y-.49),(east,y+.49),z-.92,1.84,z==lower and y>Y)
        sash((R,south+1.69),(R,south+2.67),z-.92,1.84)
    for x in (L+2.15,R-2.15):
        sash((x+.45,N+5.15),(x-.45,N+5.15),Z+.86,1.86)

    # Two low intersecting hips. Both hips and the return valley survive
    # in the permanent mesh so distant photo views keep the same outline.
    e=Z+H
    a,b,c,d=X-.48,east+.48,S-.48,N+.48
    l,r,v=L-.48,R+.48,south-.48
    left=marks['West hip']
    right=(b-w*.38,Y,e+rise)
    peak=marks['South hip']
    ridge=marks['Ridge']
    face(roof,(a,c,e),(a,d,e),left)
    face(roof,(a,d,e),(b,d,e),right,left)
    face(roof,(b,d,e),(b,c,e),right)
    face(roof,(b,c,e),(a,c,e),left,right)
    face(roof,(l,v,e),(r,v,e),peak)
    face(roof,(l,v,e),(l,Y,e),ridge,peak)
    face(roof,(r,v,e),(r,Y,e),ridge,peak)
    def cornice(x,y,u,v,z):
        rect(dark,x,y,u,v,z-.145,.145,8)
        rect(trim,x-.03,y-.03,u+.03,v+.03,z-.16,.085,18)
        rect(wood,x+.09,y+.09,u-.09,v-.09,z-.235,.09,11)
    cornice(a,c,b,d,e-.012)
    cornice(l,v,r,c+.12,e-.022)
    k=Z+4.02
    cornice(l,N,r,N+5.45,k)
    face(roof,(l,N,k+1.22),(r,N,k+1.22),(r,N+5.45,k),(l,N+5.45,k))
    for x in (l,r):
        face(wall,(x,N,k),(x,N,k+1.22),(x,N+5.45,k))
    # A dark shaft at the junction of the hips in F.
    for z,wid,h in [(e+.92,.52,1.73),(e+2.61,.64,.115),(e+2.73,.56,.11)]:
        box(17,mid-.92,Y+.68,z,wid,.54,h)
    # A thin folded cap on each visible hip catches light from the sky.
    for p,q in [(left,right),(peak,ridge),((a,c,e),left),((l,v,e),peak),((r,v,e),peak)]:
        pole(24,p,q,.048,N=4)
    level(1)
    for p,q in [((a,d,e),left),((b,c,e),right),((b,d,e),right)]:
        pole(wood,p,q,.06,N=5)
    for i in range(10):
        j=S+.29+i*(w-.58)/9
        box(trim,X-.16,j,e-.59,.34,.12,.36)
        box(trim,L+.28+i*(span-.56)/9,south-.16,e-.59,.12,.34,.36)
    level(0)

    # Porch in the southwest recess. Its door, posts and stair are inferred.
    door=X+offset/2
    edge=S-2.02
    rect(wood,X,edge,L,S,Z-.29,.29)
    rect(trim,X-.06,edge-.065,L,S,Z-.18,.16)
    rect(dark,X-.18,edge-.2,L,S,Z+3.64,.17)
    rect(trim,X-.22,edge-.26,L,S,Z+3.78,.13)
    face(roof,(X-.22,edge-.26,Z+3.92),(L,edge-.26,Z+3.92),
         (L,S,Z+4.26),(X-.22,S,Z+4.26))
    face(trim,(X-.22,edge-.26,Z+3.91),(X-.22,S,Z+3.91),(X-.22,S,Z+4.26))
    box(trim,X+.12,S-.07,Z+3.5,.18,.14,.24)
    for x in (X+.13,L-.13):
        box(wood,x,edge+.11,Z-2,.2,.2,2)
        box(trim,x,edge+.11,Z,.145,.145,3.65,16)
        for h,dz,wid in [(0,.78,.215),(.78,.09,.26),(3.38,.24,.25)]:
            box(trim,x,edge+.11,Z+h,wid,wid,dz,18)
    box(trim,door,S-.055,Z,1.51,.11,3.11,14)
    box(5,door,S-.13,Z,1.25,.09,2.94)
    box(16,door,S-.19,Z,1.12,.06,2.47,10)
    box(9,door,S-.195,Z+2.56,1.1,.06,.31)
    front(door,S,upper,False,.91)
    level(1)
    for i in (-.27,.27):
        for dz in (.63,1.79):
            box(5,door+i,S-.23,Z+dz-.46,.44,.049,.92)
            box(16,door+i,S-.26,Z+dz-.4,.355,.034,.8,15)
    level(0)
    treads=[[0,2.02,0,Z,offset/2]]
    depth=.305
    steps=6
    step=(Z-t.land(door,edge-steps*depth))/(steps+1)
    for i in range(steps):
        z=Z-(i+1)*step
        y=edge-depth*(i+.5)
        box(wood,door,y,z-.65,1.74,depth+.005,.63)
        box(trim,door,y,z-.07,1.8,depth+.026,.07,17)
        treads.append([-(i+1)*depth,-i*depth,0,z,.865])
    for x in (door-.85,door+.85):
        for i in (0,steps):
            box(wood,x,edge-depth*i,Z-step*i-.35,.125,.125,1.23)
        pole(trim,(x,edge,Z+.89),(x,edge-depth*steps,Z-step*steps+.89),.073,N=5)
        level(1)
        for i in range(1,steps):
            box(trim,x,edge-depth*i,Z-step*i-.11,.058,.058,.97)
        level(0)
    return dict(origin=[door,edge],axis=[0,1],treads=treads)


def yard(t):
    # Pale line climbing away from the Madison bay in F. Keep it fixed on
    # the ground if the user tries a different fit for the building.
    y=-210.65
    start,end=-177.85,-166.85
    t.block((start+end)/2,y,end-start,.11)
    t.chunk()
    for i in range(6):
        x=start+i*2.2
        z=t.land(x,y)
        t.box(4,x,y,z-.19,.16,.16,1.33)
        t.box(24,x,y,z+1.12,.2,.2,.08)
        if i==5:
            break
        top=t.land(x+2.2,y)
        for h in (.27,.89):
            t.pole(4,(x,y,z+h),(x+2.2,y,top+h),.068,N=4)
        # Wide boards at the foot and narrow pickets above.
        t.face(1,(x,y,z-.1),(x+2.2,y,top-.1),(x+2.2,y,top+.32),(x,y,z+.32))
        for j in range(1,13):
            u=x+2.2*j/13
            b=t.land(u,y)
            t.box(1,u,y-.056,b+.19,.098,.048,.826)
            t.chunk(start,y,1)
            t.face(4,(u-.05,y-.08,b+1.01),(u+.05,y-.08,b+1.01),(u,y-.08,b+1.105))
            t.chunk()
