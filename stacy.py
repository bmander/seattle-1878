"""S485, northeast corner of Second and Columbia, survey metres.

Peterson S and AD constrain the visible roof. Peiser and Judkins resolve the
carpentry. The northern return, service ell and garden terrace are interpretations.
"""
from math import ceil, hypot
from middle_distance import tree

# West rake, wall dimensions, eave drop. The asymmetric roof puts the south
# peak over the first two bays, independent of the depth of the back rooms.
TIP, DEPTH, SPAN, DROP = -207.92, 7.18, 7.74, 2.79
CROSS = 2.39
GATE = -198.24
FLOOR = -35.415
# Approximate elevations below the north boards in S. Use the two Second
# walks and the fence corner as depth cues. The upper and lower ends tie
# back into the existing hillside, where the line is harder to follow.
PROFILE = [(-304,-48.84),(-291,-47.92),(-263,-43.73),(-244,-41.86),
           (-220,-39.62),(-209,-38.04),(-196.6,-36.21),(-176,-33.54),
           (-164,-31.7),(-141,-26.46),(-134,-25.02)]
WALK_WIDTH, WALK_OFFSET = 1.48, 8.52

def grade(x,y,h):
    if not (PROFILE[0][0]<x<PROFILE[-1][0] and -445<y<-365):return h
    for (a,b),(c,d) in zip(PROFILE,PROFILE[1:]):
        if x<=c:
            street=b+(x-a)*(d-b)/(c-a)
            break
    # A slight crossfall towards the cartway. Leave the lower cottage
    # shelf in place, then carry the incline beneath the entire Stacy lot.
    street+=.016*max(y+404,-15)+.03*min(0,y+419)
    north=min(1,max(0,(x+259)/20))
    w=min(1,(x-PROFILE[0][0])/12,(PROFILE[-1][0]-x)/7,(y+445)/25,
          (-395+30*north-y)/(5+17*north))
    return h+max(0,w)*(street-h)

def bank(x):
    # Same rise as Columbia, with a low timber retaining edge.
    return -35.69+.1475*(x+196.6)

def kitchen(main):
    x,y,d,w,_=main
    return [x+d/2+1.04,y+w/2-2.05,2.08,4.1,0]

def build(t,parts,peak):
    (X,Y,d,w,_),(kx,ky,kd,kw,_)=parts
    x,_,z=peak
    west,east,south,north=X-d/2,X+d/2,Y-w/2,Y+w/2
    floor=FLOOR
    eave,roof=z-DROP,z-3.08
    px,py=west-1.24,south-1.42
    B,F=t.box,t.face
    def lod(n=0):t.chunk(X,Y,n)
    def slab(m,a,b,c,d,h,thick,ao=25):
        B(m,(a+b)/2,(c+d)/2,h-thick,b-a,d-c,thick,ao)
    def lower(P,h):return (*P[:2],P[2]-h)
    def board(a,b,h,m=4):
        F(m,a,b,lower(b,h),lower(a,h))
    def rake(a,b):
        board(a,b,.166)
        lod(1)
        t.pole(4,a,b,.045,N=4)
        t.pole(4,lower(a,.161),lower(b,.161),.026,N=4)
        lod()
    def wall(a,b,c,d,h):
        lod()
        slab(16,a+.03,b-.03,c+.03,d-.03,floor,3.1)
        slab(2,a,b,c,d,h,h-floor,17)
        slab(1,a-.046,b+.046,c-.046,d+.046,floor+.13,.16)
        for u in [a+.047,b-.047]:
            for v in [c+.047,d-.047]:
                B(1,u,v,floor,.151,.151,h-floor)
    wall(west,east,south,north,eave)
    # Hip cut by two unequal gables. Their ridges meet over the valley
    # junction, leaving continuous eaves on both sides of each projection.
    a,b,c,n=west-.235,east+.235,south-.23,north+.23
    ridge=x+CROSS
    A,D=(ridge,Y,z),(b-1.53,Y,z)
    sw,se,ne,nw=[(u,v,eave) for u,v in [(a,c),(b,c),(b,n),(a,n)]]
    # S shows the ridge continuing to the left of the small attic window.
    # Carry that ridge north, with the valley running back toward the ell.
    U=(ridge,n,z)
    F(2,(west,north,eave),(east,north,eave),(ridge,north,z-.08))
    rake(nw,U)
    rake(U,ne)
    F(15,A,D,ne)
    F(15,A,ne,U)
    for face in [(sw,se,D,A),(se,ne,D),(nw,sw,A,U)]:
        F(15,*face)
        board(*face[:2],.155)
    def dormer(tip,span,side,setback):
        # Under the dormer the hip plane closes the attic. Extend the
        # slates into the hip to meet it along both valley lines.
        def end(s,back,h):
            u,v=(s,back) if side else (back,s)
            return tip[0]+u,tip[1]+v,h
        left,right=[end(i*span,0,eave) for i in (-1,1)]
        F(2,end(-span,setback,eave),end(span,setback,eave),end(0,setback,z-.052))
        for corner in (left,right):
            F(15,tip,corner,A)
            rake(tip,corner)
            t.pole(16,corner,A,.033,N=4)
        # Fill the short returns from the projecting eave to the hip.
        for i in (-1,1):
            F(2,end(i*span,0,eave),end(i*span,setback,eave),
              end(i*(span-.14),setback,eave+.15))
    dormer((x,Y,z),1.39,False,west-x)
    dormer((ridge,south-.32,z),2.14,True,.32)
    # One-storey rear return from the 1884 dwelling outline.
    top=floor+2.73
    wall(east,east+kd,ky-kw/2,ky+kw/2,top)
    for sign in (-1,1):
        s=ky+sign*(kw/2+.18)
        F(15,(east,ky,top+1.24),(east+kd+.22,ky,top+1.24),
          (east+kd+.22,s,top-.09),(east,s,top-.09))
        board((east,s,top-.09),(east+kd+.22,s,top-.09),.135)
    F(2,(east+kd,ky-kw/2,top),(east+kd,ky+kw/2,top),(east+kd,ky,top+1.24))
    # Six lights over six in deeply cased rectangular sashes. Side gives
    # the outward normal in street coordinates, including the back walls.
    def window(x,y,normal,h,width=.87,height=1.71,glass=6,door=False):
        dx,dy=normal
        def at(u,v,k):return (x-dy*u+dx*k,y+dx*u+dy*k,h+v)
        def bar(m,u,v,k,L,H,T):
            B(m,*at(u,v,k),*((L,T) if dy else (T,L)),H)
        lod()
        r=width/2
        for i in (-1,1):bar(1,i*(r+.058),-.085,.046,.116,height+.19,.131)
        bar(1,0,height,.06,width+.27,.119,.151)
        bar(1,0,-.087,.081,width+.31,.09,.20)
        F(12 if door else glass,*(at(u,v,.062) for u,v in
          [(-r,0),(r,0),(r,height),(-r,height)]),uv=True)
        lod(1)
        bar(1,0,height+.097,.09,width+.33,.049,.19)
        if door:
            for i in (-1,1):
                for base,size in [(.17,.73),(1.07,.97)]:
                    bar(13,i*.22,base,.084,.35,size,.043)
                    bar(12,i*.22,base+.043,.111,.28,size-.086,.025)
            bar(14,.36,1.0,.157,.067,.074,.099)
        else:
            for i in (-1,1):bar(1,i*(r-.024),0,.096,.044,height,.047)
            for j in range(5):bar(1,0,j*height/4,.101,width,.067 if j==2 else .033,.052)
            for i in (-1,1):bar(1,i*width/6,0,.103,.026,height,.048)
        lod()
    W,S=(-1,0),(0,-1)
    for i,offset in enumerate((1.05,3.04,5.61)):
        window(west+offset,south,S,floor+.70,glass=8 if i==1 else 6)
    window(ridge,south,S,roof+.25,.78,1.39)
    window(west,Y,W,roof+.19,.59,1.57)
    window(west,Y,W,floor+.025,.97,2.19,door=True)
    window(west,Y,W,floor+2.34,.95,.38)
    for i in (-1,1):
        window(west,Y+i*2.38,W,floor+.70,glass=7 if i<0 else 6)
        window(X+i*1.91,north,(0,1),floor+.66,.81,1.56)
    window(east,south+1.61,(1,0),floor+.61)
    window(kx,ky-kw/2,S,floor+.67,.68,1.23,7)
    window(kx+kd/2,ky,(1,0),floor+.67,.76,1.23)
    # A single L-shaped upper deck. The open porch below has no handrail.
    treads=[]
    def walking(l,r,s,n,h):
        treads.append([l-X,r-X,(s+n)/2-Y,h,(n-s)/2])
    for l,r,s,n in [(px,west,py,north),(west,east,py,south)]:
        slab(22,l,r,s,n,floor,.21)
        walking(l,r,s,n,floor)
        slab(16,l,r,s,n,roof,.154,12)
        lod(2)
        for k in range(1,ceil((n-s)/.166)):
            B(16,(l+r)/2,s+k*.166,floor-.002,r-l,.009,.006)
        lod()
    # The paired uprights carry capitals, forked braces and a shallow
    # frieze. Small crossed panels sit above, between the capped newels.
    def veranda(side,length):
        def pt(u,h,off=0):
            return (px+u,py+off,h) if side else (px+off,py+u,h)
        def bar(u,h,w,d,b,off=0):
            B(4,*pt(u,h,off),*((w,d) if side else (d,w)),b)
        for base,h,thick in [(-.237,.226,.157),(.014,.061,.094),(.539,.067,.122)]:
            bar(length/2,roof+base,length,thick,h)
        # The gallery stays level while its sill climbs away from the ground.
        B(16,*pt(length/2,floor-.39,.12),*((length,.18) if side else (.18,length)),.19)
        step=(length-.24)/4
        for i in range(5):
            u=.12+i*step
            if i or side:
                base=bank(pt(u,0,.12)[0])-.16
                B(16,*pt(u,base,.12),.196,.196,floor-.38-base)
                if i<4 and floor-base>1.32:
                    lod(1)
                    t.pole(16,pt(u, floor-1.11,.12),pt(u+.73,floor-.35,.12),.077,N=4)
                    t.pole(16,pt(u+step,floor-1.11,.12),pt(u+step-.73,floor-.35,.12),.077,N=4)
                    lod()
                bar(u,roof,.108,.108,.66)
                bar(u,roof+.636,.17,.158,.049)
                bar(u,floor,.256,.155,.15,.12)
                bar(u,roof-.53,.267,.185,.072,.12)
                # Narrow collar above the paired shafts and a plinth below.
                bar(u,roof-.461,.303,.221,.042,.12)
                bar(u,floor+.15,.279,.186,.038,.12)
                for sign in (-1,1):
                    bar(u+sign*.086,floor,.067,.082,roof-floor-.23,.12)
                    if i==0 and sign<0 or i==4 and sign>0:continue
                    lod(1)
                    path=[pt(u+sign*v,roof-h,.12) for v,h in
                          [(.098,.478),(.188,.349),(.303,.273),(.416,.254)]]
                    for a,b in zip(path,path[1:]):t.pole(4,a,b,.03,N=4)
                    lod()
                t.block(*pt(u,floor,.12)[:2],.18,.18)
            if i==4:continue
            lod(1)
            for j in range(4):
                v=u+(j+.5)*step/4
                bar(v,roof+.073,.036,.054,.47)
                lod(2)
                for sign in (-1,1):
                    a=pt(v+sign*.185,roof+.083)
                    b=pt(v,roof+.306)
                    c=pt(v+sign*.185,roof+.533)
                    F(4,a,b,pt(v,roof+.25),pt(v+sign*.141,roof+.083))
                    F(4,c,b,pt(v,roof+.359),pt(v+sign*.141,roof+.533))
                lod(1)
            lod()
    veranda(True,east-px)
    veranda(False,north-py)
    for a,b,side in [(px,west,True),(py,south,False)]:
        for h in (0,.54):
            B(1,(a+b)/2 if side else east,north if side else (a+b)/2,
              roof+h,*((b-a,.08) if side else (.08,b-a)),.067)
    yard=courtyard(t,X,Y)
    # Turn west from the open gate onto three short veranda steps.
    def tread(l,r,s,n,h):
        slab(22,l,r,s,n,h,h-t.land(l,s)+.12)
        B(16,(l+r)/2,s+.035,h-.067,r-l,.08,.06)
        walking(l,r,s,n,h)
    landing=bank(GATE+.71)+.035
    gate_y=t.street.edge('Columbia',1,GATE)[1]
    foot=t.street.edge('Columbia',1,GATE,WALK_OFFSET)[1]+WALK_WIDTH/2-.14
    walk=t.land(GATE,foot)+.111
    run=(gate_y-foot)/2
    for i in range(2):
        tread(GATE-.71,GATE+.71,foot+run*i,foot+run*(i+1),
              walk+(landing-walk)*(i+1)/3)
    tread(GATE-.71,GATE+.71,gate_y,south,landing)
    run=(GATE-.71-east)/3
    for i in range(3):
        tread(east+i*run,east+(i+1)*run,py,south,floor+(landing-floor)*(i+1)/4)
    lod()
    return dict(origin=[X,Y],axis=[1,0],treads=treads,bank=yard,
                peaks=[[x,Y,z],[ridge,south-.32,z]],floor=floor)

def courtyard(t,X,Y):
    # Both the surface mesh and the walking surface rise eastward.
    B,F,s=t.box,t.face,t.street
    x,y=s.edge('Second',1,-402.4)
    for i in range(3):
        _,y=s.edge('Columbia',1,x)
        x,_=s.edge('Second',1,y)
    right,back=-196.6,-390.
    q=s.edge('Columbia',1,right)
    r=s.edge('Second',1,back)
    t.chunk()
    F(25,*[(u,v,bank(u)) for u,v in [(x,y),q,(right,back),r]])

    def fence(name,a,b):
        x0,y0=a
        dx,dy=b[0]-x0,b[1]-y0
        if name:s.fences.append([name,1,*a,*b])
        length=hypot(dx,dy)
        n=ceil(length/2.55)
        def p(f,h):
            return (x0+dx*f,y0+dy*f,bank(x0+dx*f)+h)
        along=abs(dx)>abs(dy)
        def post(f,l,w,z,h,mat=4):
            B(mat,*p(f,z),*((l,w) if along else (w,l)),h)
        t.chunk()
        t.block(x0+dx/2,y0+dy/2,abs(dx)+.09,abs(dy)+.09)
        for k in range(5):
            h=-k*.193
            F(22,p(0,h),p(1,h),p(1,h-.193),p(0,h-.193),ao=29-k)
        F(54,p(0,.086),p(1,.086),p(1,.95),p(0,.95),ao=1)
        t.chunk(x0,y0,1)
        for k in range(n+1):
            f=k/n
            if along or 0<k<n:
                post(f,.157,.157,-.16,1.31)
                post(f,.20,.20,1.10,.052)
                t.pole(1,p(f,1.152),p(f,1.24),.129,.03,4)
            if k==n:continue
            for h,m,radius in [(0,16,.084),(.124,1,.043),(.838,1,.039)]:
                t.pole(m,p(f,h),p(f+1/n,h),radius,N=4)
        t.chunk(x0,y0,2)
        m=round(length/.157)
        for j in range(1,m):
            f=j/m
            if abs(f*n-round(f*n))*length/n<.105:continue
            post(f,.084,.037,.026,.90)
            tip=.042/length
            F(4,p(f-tip,.926),p(f+tip,.926),p(f,1.012))
        t.chunk()
    fence('Columbia',(x,y),s.edge('Columbia',1,GATE-.71))
    fence('Columbia',s.edge('Columbia',1,GATE+.71),q)
    fence('Second',(x,y),r)
    fence(None,r,(right,back))
    fence(None,q,(right,back))
    # Swing the gate into the lot beside the way in.
    z=bank(GATE+.71)+.055
    y=s.edge('Columbia',1,GATE)[1]
    t.chunk(GATE,y,1)
    for h in (.16,.81):
        B(1,GATE+.68,y+.68,z+h,.056,1.32,.079)
        B(16,GATE+.645,y+.19,z+h,.023,.31,.042)
    for j in range(9):
        v=y+.08+.15*j
        B(4,GATE+.727,v,z+.075,.042,.087,.84)
        F(4,(GATE+.707,v-.044,z+.915),(GATE+.707,v+.044,z+.915),
          (GATE+.707,v,z+1.0))
    t.pole(4,(GATE+.675,y+.09,z+.23),(GATE+.675,y+1.27,z+.81),.048,N=4)
    t.block(GATE+.68,y+.68,.052,1.32)
    t.chunk()
    for i in range(13):
        tree(t,-208.45+.679*i,-402.07,.55+.175*(i%3),i%8,.54,ground=lambda u,v:bank(u))
    for i in (0,1,2):
        tree(t,-208.22+4.04*i,-401.98,1.77-.2*i,i,.229,ground=lambda u,v:bank(u))
    for i in range(5):
        tree(t,-208.39+i*1.74,-391.24,1.87+(i%3)*.35,i,.58,ground=lambda u,v:bank(u))

    return [x-X,right-X,q[1]-Y,back-Y,bank(x),bank(right)]

def street_corner(t):
    s=t.street
    # Finish each run at the inside edge of the perpendicular run. The
    # northern footway continues across Second in Peterson's view.
    crossing=[]
    for side in (-1,1):
        for sign,end in [(1,-349.69 if side==1 else -345),(-1,-455)]:
            width,off=(WALK_WIDTH,WALK_OFFSET) if sign==1 else (1.86,8.33)
            start=s.edge('Columbia',sign,-219+side*8.36,off)[1]-sign*width/2
            x,y=s.edge('Second',side,start,8.36)
            if sign==1 and side==1:
                s.boards(x,y,*s.edge('Second',1,-355,8.36),1.86)
                s.boards(*s.edge('Second',1,-355,8.36),-209.66,end,1.86)
            else:s.boards(x,y,*s.edge('Second',side,end,8.36),1.86)
            if sign==1:crossing.append(x-side*.93)
            limit=x+side*.93
            other=(-307 if side<0 else -131.5) if sign==1 else (-252 if side<0 else -184)
            s.walk('Columbia',sign,min(limit,other),max(limit,other),width=width,off=off)
    s.walk('Columbia',1,*crossing,width=WALK_WIDTH,off=WALK_OFFSET)
    # Sparse uprights at the street edge, outside the walking line.
    for x in (-205.6,-200.1,-194.5,-188.8,-183.2):
        _,y=s.edge('Columbia',1,x,7.70)
        z=t.land(x,y)
        t.box(16,x,y,z-.13,.115,.115,1.36)
        t.block(x,y,.115,.115)
    # The southeast pickets return east toward the church. Keep a break
    # for the path visible beyond the tree in the parade photographs.
    corner=s.edge('Second',1,-422.4)[0]
    s.rail('Columbia',-1,corner,-203,1,height=1.01)
    s.rail('Columbia',-1,-201.43,-185,1,height=1.01)
    s.rail('Second',1,-438,s.edge('Columbia',-1,corner)[1],1,height=1.01)
    s.rail('Second',1,-389.99,-372,1,height=1.01)
    for i,(x,y,h) in enumerate([(-201.15,-420.46,5.5),(-231,-386.2,6.1),
                                 (-207.41,-386,6.47),(-207.55,-380.9,4.84)]):
        tree(t,x,y,h,i+1,.39)
    t.chunk()
