"""The six roofs at Marion. Local +u is up the ridge, +v to the
right of somebody looking at the nearer gable. Elevations are absolute.
"""
from math import ceil
from fit_marion import anchor, dims, frame, ids, over, parts, points

def grade(x,y,h):
    # Ease the back of the Frye lot towards the visible sill. Taper
    # inside the fences, leaving both street profiles and walks alone.
    if -291<x<-260 and -308.1<y<-284:
        a=min(1,(x+291)/9,(-260-x)/7,(y+308.1)/1.13,(-284-y)/7)
        h+=a*max(0,anchor(6,dims[6])[2]-dims[6][3]-.52+.026*(x+276)-h)
    if -247<x<-228 and -307.8<y<-282:
        a=min(1,(x+247)/5,(-228-x)/4,(y+307.8)/1.8,(-282-y)/6)
        h+=a*max(0,-36.76-h)
    return h

def building(t,i):
    d=dims[i]
    length,width,rise,height=d[:4]
    p=points(i,d)
    x,y,z=anchor(i,d)
    floor=z-height
    eave=z-rise
    R=width/2
    f=frame(i,d)
    C=over+length/2
    M=over+length
    X,Y=f(C,0,0)[:2]
    B,F=t.box,t.face
    def at(u,v,h):return (*f(u,v,0)[:2],h)
    def box(m,u,v,h,a,b,c,ao=25):
        B(m,*at(u,v,h),*((b,a) if i==6 else (a,b)),c,ao)
    def sheet(m,*q,ao=26):F(m,*(at(*j) for j in q),ao=ao)
    def level(k=0):t.chunk(X,Y,k)
    walk=[]
    def deck(u1,u2,v1,v2,h,wood=22):
        box(wood,(u1+u2)/2,(v1+v2)/2,h-.17,u2-u1,v2-v1,.17)
        # Tread coordinates always use the grid X and Y axes.
        a,b,c,e=(v1,v2,u1,u2) if i==6 else (u1,u2,-v2,-v1)
        walk.append([a,b,(c+e)/2,h,(e-c)/2])
    def steps(u,v,span,side=False):
        # Lead down along -u or out along +v.
        def pos(s):return (u,v+s) if side else (u-s,v)
        def ground(s):return t.land(*at(*pos(s),0)[:2])
        n=1
        while n<16 and floor-ground(.55+.27*n)>.19*(n+1):n+=1
        h=ground(.55+.27*n)
        for j in range(n+1):
            a,b=(0,.55) if not j else (.55+.27*(j-1),.55+.27*j)
            q=floor+(h-floor)*j/(n+1)
            if side:deck(u-span,u+span,v+a,v+b,q)
            else:deck(u-b,u-a,v-span,v+span,q)
            if not j or j%3==0:
                for s in (-1,1):
                    k,m=pos((a+b)/2)
                    box(16,k+(s*(span-.1) if side else 0),m+(0 if side else s*(span-.1)),q-2.6,.114,.114,2.5)
    def opening(u,v,h,w=.88,H=1.65,side=0,light=6,door=False):
        # side ±1 on the long walls, 0 on the gabled end
        def P(a,b,k):return at(u+a if side else u-k,v+side*k if side else v+a,h+b)
        def bar(m,a,b,k,l,tall,deep):
            B(m,*P(a,b,k),*((l,deep) if (i==6) != bool(side) else (deep,l)),tall)
        level()
        for a in (-1,1):
            bar(5,a*(w/2+.025),0,.04,.085,H,.122)
        F(12 if door else light,*(P(a,b,.14) for a,b in [(-w/2,0),(w/2,0),(w/2,H),(-w/2,H)]),uv=True)
        level(1)
        for s in (-1,1):bar(1,s*(w/2+.085),-.072,.066,.094,H+.19,.16)
        for b in (-.094,H+.026):bar(1,0,b,.10,w+.33,.108,.21)
        if door:
            for a in (-1,1):
                for b in (.19,1.12):bar(13,a*w*.229,b,.17,w*.364,.765,.046)
            bar(14,w*.37,.94,.211,.082,.086,.094)
        else:
            bar(4,0,H*.5,.20,w,.064,.055)
            bar(4,0,0,.20,.045,H,.045)
            if i==6:
                for k in (.24,.76):bar(4,0,H*k,.19,w,.026,.041)
        level()

    level()
    for a,b,w,h,_ in parts(i):t.block(a,b,w,h)
    paint={4:18,6:1,7:2,68:1,461:2,462:24}[i]
    trim=16 if i==4 else 1
    box(16,C,0,floor-4,length-.035,width-.035,4)
    box(paint,C,0,floor,length,width,eave-floor+.19)
    box(trim,C,0,floor-.08,length+.1,width+.1,.174)
    for u in (over,M):
        sheet(paint,(u,-R,eave+.17),(u,0,z-.05),(u,R,eave+.17))
        for s in [-1,1]:box(trim,u,R*s,floor,.135,.135,eave-floor+.2)
    for name,s in [('Left',-1),('Right',1)]:
        a,b=p['Peak'],p['Far peak']
        c,e=p['Far '+name.lower()+' rake'],p[name+' rake']
        def low(v):return (*v[:2],v[2]-.139)
        F(15,a,b,c,e)
        F(16,low(a),low(b),low(c),low(e))
        for v,w in ((a,e),(b,c),(c,e)):F(trim,v,w,low(w),low(v))
        if i!=4:box(4,C,s*(R+.067),eave-.16,length+.36,.19,.16)
    level(2)
    if i==4:
        for j in range(1,int(length/.31)):
            box(16,over+j*.31,R,floor,.035,.075,height-rise)
        for j in range(1,int(width/.31)):
            box(16,over,-R+j*.31,floor,.075,.035,height-rise)
    else:
        for j in range(1,int(height/.193)):
            h=j*.193
            span=min(width,(height-h)*(width+2*over)/rise)
            box(paint,over-.008,0,floor+h,.019,span,.018,14)
            if h<height-rise:
                for s in (-1,1):box(paint,C,s*R,floor+h,length,.038,.017,13)
    level()
    if i==4:
        # The northern lean-to is lower and has a much gentler pitch.
        a=d[4]
        box(18,C,-R-a/2,floor-2,length,a,eave-floor+.85)
        sheet(15,(0,-R,eave),(M+over,-R,eave),(M+over,-R-a,eave-1.13),(0,-R-a,eave-1.13))
        for u in (over,M):sheet(18,(u,-R,eave),(u,-R-a,eave-1.13),(u,-R,eave-1.15))
        box(16,over-.034,0,floor,.104,2.36,2.84)
        for v in (-.56,.56):
            box(18,over-.11,v,floor,.083,1.08,2.69,16)
            t.pole(16,at(.08,v-.46,floor+.12),at(.08,v+.46,floor+2.58),.059,N=4)
        for k in range(1,12):
            box(16,over,-R-k*a/12,floor-.18,.08,.048,eave-floor+.17-k*.094)
    elif i==6:
        # AZ, BA and G resolve a narrow attic light. The long flank
        # has two sashes, neither of them centred on the gable.
        opening(over,0,z-2.51,.81,1.4)
        for v in (-1.65,0,1.65):opening(over,v,floor+.79,.86,1.60,light=9 if v==0 else 6)
        for u in d[6:]:opening(u,-R,floor+.91,.94,1.60,-1,9 if u==d[6] else 11)
        for u in (2.4,6.5):opening(u,R,floor+.89,.87,1.54,1)
        opening(4.47,R,floor,1.03,2.23,1,door=True)
        steps(4.47,R,.74,True)
        box(17,d[4],-.71,z-1.26,.51,.45,d[5]+1.26)
        box(17,d[4],-.71,z+d[5]-.14,.628,.59,.16)
        box(5,d[4],-.71,z+d[5]+.012,.39,.36,.026)
    elif i==7:
        opening(over,0,z-3.52,.93,1.68)
        for v in (-1.1,.02,1.15):opening(over,v,floor+1.12,.76,1.87,light=9 if v<0 else 6)
        # BA shows a lean veranda to the left, a lower wing and a
        # small triangular break in the porch roof on Marion.
        n=-R-d[4]+.23
        box(16,5.70,(n-R)/2,floor-3,4.74,-n-R,3)
        box(2,5.70,(n-R)/2,floor,4.74,-n-R,4.05)
        for a in (3.05,8.35):
            sheet(15,(a,n-.23,floor+4.03),(a,-R,floor+4.03),
                  (5.7,-R,floor+5.57),(5.7,n-.23,floor+5.57))
        sheet(2,(3.33,n,floor+4.04),(8.07,n,floor+4.04),(5.70,n,floor+5.48))
        for v in (-1,1):
            start,end,edge=(.35,M+.18,R+1.58) if v>0 else (n,-R,1.67)
            def Q(u,w,h):return at(u,w,h) if v>0 else at(w,u,h)
            inner=R if v>0 else 3.35
            h=floor+(4.47 if v>0 else 3.5)
            F(15,Q(start,inner,h+.55),Q(end,inner,h+.55),Q(end,edge,h),Q(start,edge,h))
            for j in range(6):
                a=start+(end-start)*j/5
                m=Q(a,edge,floor)
                B(1,*m,.14,.14,h-floor)
                t.block(*m[:2],.14,.14)
            t.pole(1,Q(start,edge,h),Q(end,edge,h),.105,N=4)
            if v>0:deck(start,end,R,edge,floor)
            else:deck(edge,inner,n,-R,floor)
        for u in (2.05,4.25,7.65,9.51):opening(u,R,floor+1.08,.9,1.91,1)
        opening(5.97,R,floor,1.12,2.6,1,door=True)
        for v in (-4.1,-6.08,-9.8,-11.7):opening(3.33,v,floor+.94,.93,1.82)
        opening(3.33,-8,floor,1.06,2.36,door=True)
        steps(1.67,-8,.74)
        for s in (-1,1):
            a=6.2+1.36*s
            sheet(15,(a,R-.32,floor+4.95),(a,R+1.65,floor+4.49),
                  (6.2,R+1.65,floor+6.85),(6.2,R-.32,floor+6.85))
        sheet(2,(4.84,R+1.63,floor+4.48),(7.56,R+1.63,floor+4.48),(6.2,R+1.63,floor+6.85))
        opening(6.2,R+1.63,floor+4.7,.59,1.12,1)
    elif i==68:
        opening(over,-.46,floor+1.06,1.06,1.84)
        for u in (5.55,7.40,10.44):opening(u,R,floor+.87,.88,1.95,1)
        opening(8.94,R,floor,1,2.48,1,door=True)
        steps(8.94,R,.68,True)
    elif i==461:
        # Two parapet heights, no ornamental central pediment.
        a=d[5]
        box(2,.118,0,floor,.22,width,height+.13)
        box(1,.09,0,z,.27,width+.085,.155)
        box(20,3.31,-R-a/2,floor-2,6.10,a,height+.05)
        box(2,.12,-R-a/2,floor,.21,a,height-1.86)
        box(1,.095,-R-a/2,z-1.99,.26,a,.142)
        # Two window centres picked in F and checked separately against BA.
        for v in (-R-a*.49,-.45,1.43):opening(0,v,floor+.92,.93,1.86)
        opening(0,-1.73,floor,1.04,2.63,door=True)
        steps(0,-1.73,.76)
    else:
        opening(over,0,z-1.77,.64,.67)
        opening(1.51,R,floor+1.05,.78,.97,1)
        opening(3.54,R,floor,.87,2.09,1,door=True)
        steps(3.54,R,.68,True)
    level()
    return dict(origin=[x,y],axis=[1,0],treads=walk)

def build(t,index):
    t.rotate()
    entries={}
    for i in dims:
        key=f'S{i:03d}'
        lots=parts(i)
        if i in ids:
            t.footprints[index[i]]=lots[0]
            t.footprints.extend(lots[1:])
            t.fittings.begin(key)
        else:t.footprints.extend(lots)
        first=len(t.obstacles)
        entries[key]=building(t,i)
        if i in ids:
            t.fittings.end()
            t.fittings.runs[key]['obstacles']=[first,len(t.obstacles)]
    # The orchard fence skirts the house and turns up the north side
    # of Marion. Break it for the side approach. No change to the ROW.
    t.chunk()
    def fence(x,y,a,b):
        n=ceil(((a-x)**2+(b-y)**2)**.5/2.1)
        last=None
        for j in range(n+1):
            u,v=x+(a-x)*j/n,y+(b-y)*j/n
            h=t.land(u,v)
            t.box(16,u,v,h-.16,.131,.131,1.56)
            if last:
                X,Y,Z=last
                for r in (.24,1.2):t.pole(22,(X,Y,Z+r),(u,v,h+r),.056,N=4)
                for m in range(1,11):
                    t.box(20,X+(u-X)*m/11,Y+(v-Y)*m/11,Z+(h-Z)*m/11+.12,
                          *([.13,.046] if a!=x else [.046,.13]),1.19)
            last=u,v,h
        t.block((x+a)/2,(y+b)/2,abs(a-x)+.08,abs(b-y)+.08)
    fence(-285,-281,-285,-307.28)
    for a,b in [(-285,-274.5),(-271,-259),(-259,-245)]:fence(a,-307.28,b,-307.28)
    t.chunk()
    # F shows a nearly continuous orchard across the garden, with the
    # near ridge in front of the crowns. Keep the Marion cut open.
    from peterson import tree
    for sample in [(671,407,-252),(705,419,-265),(737,425,-267),(777,411,-260),
                   (804,402,-256),(823,394,-246),(851,390,-244),(878,387,-255),
                   (930,391,-249),(974,390,-245),(756,444,-275),(731,432,-274)]:
        tree(t,sample,False)
    t.chunk()
    return entries
