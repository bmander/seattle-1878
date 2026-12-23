"""S063 on Front. The two gables face the street and Elliott Bay."""
from seattle.fits.fit_brotherhood import fit, features
from seattle.builders import front_wall

dims = fit()
X,Y,length,width,eave,peak,base,over,bay,top,street,foot,side,landing,lower,west_over,offset = dims
W,E = X-length/2,X+length/2
S,N = Y-width/2,Y+width/2
lot = [X,Y,length,width,0]
marks = features(dims)

def build(t):
    box,face,pole = t.box,t.face,t.pole
    trim,shade,timber = 2,5,16
    def level(i):
        t.chunk(X,Y,i)

    level(0)
    t.footprints.append(lot)
    t.block(*lot[:4])
    box(1,X,Y,base,length,width,eave-base)
    box(timber,X,Y,base-.19,length+.13,width+.13,.22)
    # A shows a completely blind north wall and narrow corner boards.
    for x in (E,W):
        face(1,(x,S,eave),(x,N,eave),(x,Y+offset,peak-.12))
        for y in (N,S):
            box(trim,x,y,base,.175,.175,eave-base)
    for sign in (-1,1):
        y=Y+sign*(width/2+.32)
        a,b=(W-west_over,y,eave-.08),(E+over,y,eave-.08)
        p,q=marks["West ridge"],marks["East ridge"]
        face(15,a,b,q,p)
        def down(v):
            return (*v[:2],v[2]-.17)
        face(timber,down(p),down(q),down(b),down(a))
        face(16,a,b,down(b),down(a))
        pole(trim,a,p,.104,N=4)
        pole(trim,b,q,.104,N=4)
        box(shade,X,y-sign*.22,eave-.265,length+.2,.22,.16)
        pole(trim,(W,y-sign*.32,eave-.21),(W,Y+offset,peak-.31),.091,N=4)
        pole(trim,(E,y-sign*.32,eave-.21),(E,Y+offset,peak-.31),.091,N=4)
    box(16,X+(over-west_over)/2,Y+offset,peak-.04,length+over+west_over+.08,.24,.11)
    # Offset slot under the east gable. No legible sign in A.
    x,y,z=marks["Vent"]
    box(shade,x,y,z-.104,.1,2.06,.208)
    box(trim,x+.026,y,z+.105,.21,2.3,.12)
    for j in (-1,1):
        box(trim,x,y+j*1.09,z-.21,.15,.12,.45)

    def opening(name,w=.86,h=2.07,lit=False,door=False):
        x,y,z=marks[name]
        dx,dy=(1,0) if y<S else (0,1 if x>X else -1)
        def board(m,u,b,v,a,d,c):
            box(m,x+u*dx+v*dy,y+u*dy-v*dx,z+b,a if dx else d,a if dy else d,c)
        def pane(m,a,b,r,l,v):
            def pt(u,k):
                return x+u*dx+v*dy,y+u*dy-v*dx,z+k
            face(m,pt(a,b),pt(r,b),pt(r,l),pt(a,l),uv=True)
        level(0)
        # Leave the opening clear. A solid trim rectangle can quantize
        # onto the same depth as the glass in the city-wide mesh.
        for j in (-1,1):
            board(shade,j*(w/2+.14),-h/2-.12,-.03,.071,.06,h+.29)
            board(trim,j*(w/2+.06),-h/2-.085,.01,.12,.067,h+.21)
            board(trim,0,j*(h/2+.06)-.06,.01,w,.067,.12)
        pane(1 if name=="Bay door" else 12 if door else 9 if lit else 6,-w/2,-h/2,w/2,h/2,.044)
        if not door:
            board(trim,0,-.035,.089,w,.055,.07)
        level(1)
        for j in (-1,1):
            board(trim,j*(w/2+.058),-h/2-.08,.06,.113,.091,h+.2)
        board(trim,0,h/2+.05,.082,w+.39,.17,.116)
        board(trim,0,-h/2-.11,.078,w+.35,.19,.10)
        if name=="Bay door":
            # Light shutter in F. The centre opening has no visible balcony.
            for j in range(-2,3):
                board(24,j*w/6,-h/2,.058,.021,.014,h)
            for j in (-1,1):
                board(trim,0,j*h*.35,.077,w,.056,.107)
        elif door:
            for k in (.21,h*.46):
                board(13,0,k-h/2,.068,w-.23,.035,k+.34 if k<.3 else h*.42)
            board(14,w*.38,-.31,.118,.094,.12,.107)
        else:
            level(2)
            for j in (-1,1):
                board(trim,w*j/6,-h/2,.075,.024,.035,h)
                board(trim,0,j*h/4,.075,w,.035,.032)
        level(0)

    for i in range(1,4):
        opening(f"E{i}",.85,2.12,i==2)
        opening(f"W{i}",.91,2.01,i==3)
    for code in ("ES","EN","WN","WS","Lower north","Lower south"):
        opening(code,.88,1.96,code=="WN")
    for code,h in (("Bay door",2.22),("Lower door",2.63),("Upper side door",2.7),("Lower side door",3.03)):
        opening(code,1.14,h,door=True)
    # Wide, pale paired leaves below the three tall sashes in A.
    box(shade,E+.047,Y,foot-.04,.11,3.11,3.27)
    for j in (-1,1):
        box(trim,E+.122,Y+j*1.455,foot,.15,.166,3.15)
        box(1,E+.107,Y+j*.679,foot,.085,1.32,2.85)
        box(trim,E+.149,Y+j*.072,foot,.072,.104,2.85)
        box(14,E+.21,Y+j*.142,foot+1.1,.102,.099,.158)
        level(1)
        for k in range(1,7):
            box(24,E+.155,Y+j*k*.194,foot,.024,.019,2.84)
        level(0)
    box(trim,E+.115,Y,foot+2.85,.203,2.8,.176)
    box(trim,E+.126,Y,foot+3.09,.26,3.36,.14)

def access(t):
    """Fixed platforms and treads tied to the street, outside the editable shell."""
    box,pole=t.box,t.pole
    t.chunk()
    deck=[]
    def platform(a,b,c,d,h):
        deck.append([a,b,c,d,h])
        t.owners.note('docks')
        t.docks.append([a,b,c,d])
        box(43,(a+c)/2,(b+d)/2,h-.159,c-a,d-b,.159)
    # The low apron in F lies just above water. A high continuous wharf
    # would slice through the openings at the base of the bay elevation.
    platform(W-1.7,S-1.76,W+.06,N+.26,base+.01)
    platform(W,S-1.76,E,S,base+.01)
    for h in (base-.27,base-.54):
        pole(39,(W-1.59,S-1.74,h),(W-1.59,N+.26,h),.147)
        pole(39,(W-1.65,S-1.61,h),(E,S-1.61,h),.147)
    for i in range(5):
        y=S+i*width/4
        box(22,W-1.53,y,-55.27,.22,.22,1.13)
        box(22,W-.27,y,-55.27,.24,.24,1.18)
    for j in (-1,1):
        pole(39,(W-1.66,Y+j*.94,-55.27),(W-1.66,Y+j*.94,base+1.76),.146,.112)
    for i in range(5):
        box(22,W+.24+i*(length-.48)/4,S-1.51,-55.27,.26,.26,1.13)
    # The hidden sides stand on the same piles.
    for i in range(5):
        box(22,W+.24+i*(length-.48)/4,N-.16,-55.27,.24,.24,base+55.1)
        if 0<i<4:box(22,E-.16,S+i*width/4,-55.27,.24,.24,base+55.1)
    # South flight and upper doorway visible in F, C and AC. Connect to
    # the street above the tidal landing. Rail and tread count inferred.
    lo,hi=S-1.55,S-.02
    a,b=side-1.04,side+1
    # F shows a diagonal falling from the wall to the foot of the
    # upper stair. The street does not extend to the doors.
    curb=front_wall.FACE
    end=E-.32
    turn=E+1.61
    h=-48.60
    platform(a,lo,b,hi,landing)
    platform(end,lo,turn,hi,h)
    count=16
    run=(end-b)/count
    for i in range(count):
        z=landing+(h-landing)*(i+1)/count
        platform(b+i*run,lo,b+(i+1)*run,hi,z)
    for y in (lo+.065,hi-.065):
        pole(16,(b,y,landing-.19),(end,y,h-.19),.139,N=4)
        for x in (a+.07,b,end):
            z=h if x==end else landing
            box(16,x,y,base,.145,.145,z-base+(.94 if y<S-1 else 0))
    y=lo+.065
    pole(16,(a,y,landing+.94),(b,y,landing+.94),.075,N=4)
    pole(16,(b,y,landing+.94),(end,y,h+.94),.075,N=4)
    pole(16,(a,y,landing+.94),(a,hi,landing+.94),.075,N=4)
    for i in range(1,4):
        x=b+(end-b)*i/4
        z=landing+(h-landing)*i/4
        box(16,x,y,z-.21,.091,.091,1.18)
    # The diagonal strut under the flight is especially clear from the bay.
    pole(16,(end,y,base+.16),(a,y,landing-.14),.105,N=4)
    pole(16,(b,y,base+.11),(end,y,h-.12),.133,N=4)
    t.block((a+end)/2,y,end-a,.1)
    # Narrow ramp on trestles across the gap. The crossing and both
    # stairs use the same individual board heights for feet and mesh.
    crest=t.land(curb,(lo+hi)/2)
    n=26
    for i in range(n):
        l=turn+(curb-turn)*i/n
        r=turn+(curb-turn)*(i+1)/n
        platform(l,lo,r,hi,h+(crest-h)*(i+.5)/n)
    for v in (lo+.06,hi-.06):
        for z in (-.265,.86):
            pole(16,(turn,v,h+z),(curb,v,crest+z),.117 if z<0 else .056,N=4)
        for i in range(4):
            x=turn+(curb-turn)*i/4
            z=h+(crest-h)*i/4
            bottom=-55.25 if i in (0,2) else z-.21
            box(16,x,v,bottom,.135,.135,z+.91-bottom)
        pole(22,(turn,v,-53.86),((turn+curb)/2,v,(h+crest)/2-.32),.11,N=4)
        pole(22,((turn+curb)/2,v,-54.48),(curb-.29,v,crest-.31),.123,N=4)
    # Follow the face north down to the wide doors. This lower flight
    # is screened in A, so its run and number of treads are inferred.
    toe=Y-1.57
    start=toe-9*.31
    platform(E,hi,turn,start,h)
    for i in range(9):
        platform(E,start+i*.31,turn,start+(i+1)*.31,h+(foot-h)*(i+1)/9)
    platform(E,toe,turn,Y+1.57,foot)
    for v,z in ((start,h),(toe,foot),(Y+1.5,foot)):
        box(16,turn-.06,v,-55.23,.125,.125,z+56.14)
        box(16,E+.11,v,-55.23,.145,.145,z+55.16)
    for x in (E+.1,turn-.06):
        pole(16,(x,start,h-.21),(x,toe,foot-.21),.115,N=4)
    for v,w,u,z in ((hi,h,start,h),(start,h,toe,foot),(toe,foot,Y+1.5,foot)):
        pole(16,(turn-.06,v,w+.87),(turn-.06,u,z+.87),.061,N=4)
    pole(16,(turn-.06,Y+1.5,foot+.87),(E,Y+1.5,foot+.87),.061,N=4)
    pole(16,(end,lo+.065,h+.94),(turn,lo+.065,h+.86),.07,N=4)
    front_wall.build(t,lo,hi)
    # A person approaching from the street steps onto the upper flight.
    # It shares a plan area with the landing several metres below it.
    return sorted(deck,key=lambda surface: -surface[4])
