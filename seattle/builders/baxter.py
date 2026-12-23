"""S064. Baxter's warehouse, Front Street gallery and lower landing."""
from seattle.fits.fit_baxter import X, S, H, fit, features

dims = fit()
E, depth, span, eave, rise, gallery, floor, drop, pitch, spacing = dims
W, N, mid = E-depth, S+span, S+span/2
marks = features(dims)
lot = [round(E-depth/2,3),round(mid,4),depth,span,0]
sign = "S. BAXTER & CO."

def build(t):
    box,face,pole = t.box,t.face,t.pole
    trim,shadow,wood,siding = 2,5,16,18
    def level(i):
        t.chunk(E,mid,i)
    def rect(m,l,b,r,n,z,h):
        box(m,(l+r)/2,(b+n)/2,z,r-l,n-b,h)
    def rail(m,x,y,u,v,z,h,breadth):
        rect(m,min(x,u)-breadth/2,min(y,v)-breadth/2,
             max(x,u)+breadth/2,max(y,v)+breadth/2,z,h)
    def balustrade(x,y,u,v,z,count):
        rail(trim,x,y,u,v,z+.845,.085,.123)
        rail(trim,x,y,u,v,z+.065,.083,.095)
        level(1)
        for k in range(1,count):
            a=k/count
            box(trim,x+(u-x)*a,y+(v-y)*a,z+.14,.048,.048,.72)
        level(0)

    # A common frame for the sash, transom and shop glazing. Keep glass and
    # the light reveal in the resident mesh so the rows read from Elliott Bay.
    def sash(x,y,z,side,width=.91,height=1.88,lit=False,blind=False):
        dx,dy={"W":(0,-1),"E":(0,1),"S":(1,0),"N":(-1,0)}[side]
        def p(u,v,h):
            return x+dx*u+dy*v,y+dy*u-dx*v,z+h
        def strip(m,a,b,l,r,v,uv=False):
            face(m,p(a,v,l),p(b,v,l),p(b,v,r),p(a,v,r),uv=uv)
        a,h=width/2,height/2
        strip(shadow,-a-.15,a+.15,-h-.15,h+.19,.027)
        strip(trim,-a-.11,a+.11,-h-.11,h+.13,.055)
        strip(9 if lit else 6,-a,a,-h,h,.08,True)
        if blind:
            strip(24,-a,a,-h,.22,.092)
        level(1)
        for u in (-a-.055,a+.055):
            box(trim,*p(u,.079,-h-.09),.104,.104,height+.19)
        for b in (-h-.1,h+.09):
            box(trim,*p(0,.11,b),width+.38 if dx else .21,width+.38 if dy else .21,.093)
        if height>1:strip(trim,-a,a,-.035,.035,.11)
        level(2)
        for u in (-a/3,a/3):
            strip(28,u-.015,u+.015,-h,h,.106)
        for v in ((-h/2,h/2) if height>1 else ()):
            strip(28,-a,a,v-.017,v+.017,.108)
        level(0)

    level(0)
    t.footprints.append(lot)
    t.block(*lot[:4])
    # The low timber storey disappears behind the raised street, but is
    # exposed on the bay. Keep it distinct from the upper clapboards.
    bottom = eave-drop-pitch*2-1.57
    rect(22,W,S,E,N,floor-.29,bottom-floor+.29)
    rect(siding,W,S,E,N,bottom,eave-bottom)
    rect(wood,W-.055,S-.055,E+.055,N+.055,bottom-.18,.19)
    for x in (W,E):
        for y in (S,N):
            box(trim,x,y,bottom,.17,.17,eave-bottom)
        face(1,(x,S,eave),(x,N,eave),(x,mid,eave+rise))
    # Clapboard west end with projecting gallery, as seen above the piles in F.
    rect(1,W-.019,S,W,N,floor,eave-floor)
    for direction,y in ((1,N),(-1,S)):
        edge=y+direction*.24
        a,b=(W-.22,edge,eave-.045),(E,edge,eave-.045)
        r=(W-.22,mid,eave+rise+.10)
        face(15,a,b,(E,mid,eave+rise+.10),r)
        face(wood,a,b,(E,edge,eave-.225),(W-.22,edge,eave-.225))
        pole(trim,a,r,.103,N=4)
        box(shadow,(E+W)/2,y,eave-.29,depth,.28,.19)
    box(16,(W+E)/2,mid,eave+rise+.048,depth+.54,.21,.135)
    x,y,z=marks["Chimney"]
    pole(5,(x,y,eave+.12),(x,y,z),.145)
    pole(5,(x,y,z-.16),(x,y,z),.205)
    box(16,x,y,eave+.62,.62,.56,.14)
    for j in range(3):
        for i in range(4):
            x,_,z=marks[f"Bay {i+1}.{j+1}"]
            sash(x,S,z,"S",lit=(i,j) in ((0,0),(1,0),(3,2)),blind=j==1)
            sash(x,N,z,"N",lit=(i,j) in ((1,0),(3,1)))
    for i in (1,2):
        x,y,z=marks[f"West sash {i}"]
        sash(W,y,z,"W",.78,1.83,lit=i==2)
        sash(W,y,z-pitch,"W",.78,1.83)
        sash(W,y,z-2*pitch,"W",.78,1.83)
    for y in (S+.3,mid,N-.3):
        box(wood,W-1.44,y,-55.25,.19,.19,gallery+55.25)
        pole(wood,(W-1.44,y,gallery-1.3),(W-.4,y,gallery-.18),.074,N=4)
    rect(16,W-1.59,S,W,N,gallery-.24,.24)
    balustrade(W-1.46,S,W-1.46,N,gallery,48)
    for y in (S,N):
        balustrade(W-1.46,y,W,y,gallery,8)
    # The second, lower west platform lines up with Front in F. Keep
    # its beam ends, bracing and the two stacked galleries legible at sea.
    apron=t.land(E,mid)+.04
    rect(43,W-1.83,S,W,N,apron-.22,.22)
    for y in (S+.13,mid,N-.13):
        box(wood,W-1.51,y,apron-.40,1.05,.21,.21)
        pole(16,(W-1.46,y,apron-1.63),(W-.1,y,apron-.21),.094,N=4)
    for i in range(6):
        box(16,W-1.69,S+i*span/5,apron,.11,.11,.98)
    for z in (.49,.95):
        box(16,W-1.69,mid,apron+z,.11,span,.09)
    for y in (mid+.4,N-1.24):
        sash(W,y,floor+1.55,"W",.75,1.73)
    # A narrow loading door and the sawn planks below the row of sashes.
    level(1)
    for i in range(49):
        box(16,W+depth*(i+.5)/49,S-.02,floor,.029,.036,bottom-floor-.16)
    box(5,W-.053,S+1.88,floor,.087,2.31,2.83)
    for j in (-1,1):
        box(12,W-.11,S+1.88+.515*j,floor+.03,.09,.992,2.64)
    level(0)

    # The light eastern false front rises above the roof in G and AC.
    top=eave+rise+.30
    box(1,E,mid,eave-.28,.26,span,top-eave+.28)
    for z,h,d in ((top-.28,.18,.44),(top-.1,.1,.64),(top-.57,.09,.32)):
        box(trim,E,mid,z,d,span+.26,h)
    for y in (S+.14,N-.14):
        box(trim,E+.105,y,eave-.21,.17,.21,top-eave+.1)
    # Storefront details behind the gallery are interpretive. Door panels
    # and lights sit on the present walk's Front Street datum.
    threshold=t.land(E+.1,mid)+.12
    rect(16,E,S,X+.05,N,threshold-.115,.08)
    rect(trim,E,mid-1.125,E+.36,mid+1.125,threshold-.055,.055)
    for z in (threshold,gallery):
        box(5,E+.065,mid,z,.14,2.2,2.77)
        for j in (-1,1):
            y=mid+j*.46
            box(12,E+.15,y,z,.11,.89,2.34)
            for k in (.19,.88):
                box(13,E+.213,y,z+k,.045,.66,.52)
            box(14,E+.25,mid+j*.105,z+1.08,.1,.086,.105)
            sash(E+.21,y,z+1.87,"E",.62,.79,lit=z==threshold)
            box(trim,E+.11,mid+j*1.055,z,.21,.148,2.79)
            sash(E,mid+j*2.78,z+1.68,"E",1.28 if z==gallery else 1.95,2.09,lit=j==1 or z==gallery)
        sash(E+.17,mid,z+2.55,"E",1.82,.29,lit=True)
    rect(16,E,S,X+.1,N,gallery-.235,.235)
    rect(15,E,S-.20,X+.24,N+.20,H-.54,.145)
    rect(1,E,S-.22,X+.26,N+.22,H-.73,.20)
    rect(trim,E,S-.25,X+.28,N+.25,H-.545,.12)
    # Turned finial, collar, square bases and close-set painted balusters in A.
    for y in (S,mid,N):
        z=t.land(X,y)
        t.block(X,y,.173,.173)
        box(2,X,y,z-.2,.18,.18,H-z-.50)
        box(4,X,y,z-.07,.265,.265,.62)
        box(trim,X,y,gallery-.22,.25,.25,1.14)
        pole(16,(X,y,gallery-1.32),(X-1.12,y,gallery-.21),.079,N=4)
        for profile in (((-.94,.107),(-.82,.18),(-.69,.215)),
                        ((-.45,.135),(-.32,.079),(-.20,.155),(-.10,.051),(-.05,.071),(0,.009))):
            for (h,a),(end,b) in zip(profile,profile[1:]):
                pole(trim,(X,y,H+h),(X,y,H+end),a,b,N=8)
    balustrade(X,S,X,N,gallery,54)
    for y in (S,N):
        balustrade(E,y,X,y,gallery,21)
        box(trim,(E+X)/2,y,gallery-.24,X-E+.23,.17,.24)
    box(trim,X,mid,gallery-.25,.215,span+.15,.25)
    # A hanging board shows in G. Its painted wording is a reconstruction.
    box(1,(E+X)/2,S,gallery-1.07,X-E+.22,.12,.91)
    t.bins[t.tile][2].append([sign,(E+X)/2,S-.084,gallery-.655,"S",X-E+.08,.68,0])

def landing(t):
    """Exterior stair and tidal landing, independent of building edits."""
    box,pole=t.box,t.pole
    t.chunk()
    y=-248.0
    street=-325
    h=t.land(street,y)
    count,run=36,.272
    bottom=street-count*run
    lo,hi=y-.93,y+.93
    # Physical deck extents and their walking surfaces are identical.
    deck=[]
    def platform(x1,y1,x2,y2):
        t.owners.note('docks')
        t.docks.append([x1,y1,x2,y2])
        deck.append([x1,y1,x2,y2,floor])
        box(43,(x1+x2)/2,(y1+y2)/2,floor-.26,x2-x1,y2-y1,.26)
    platform(W-1.87,lo,bottom,S)
    platform(bottom,hi,street,S)
    platform(W-1.87,S,W,N)
    t.owners.note('docks')
    t.docks.append([bottom,lo,street,hi])
    for i in range(count):
        x=street-run*i
        z=h+(floor-h)*(i+1)/count
        deck.append([x-run,lo,x,hi,z])
        box(43,x-run/2,y,z-.16,run,hi-lo,.16)
        for j in (lo+.07,hi-.07):
            if i%4==0:
                box(16,x-.05,j,-55.3,.13,.13,z+56.29)
    for j in (lo+.07,hi-.07):
        pole(16,(bottom,j,floor+.97),(street,j,h+.97),.081,N=4)
        pole(16,(bottom,j,floor-.28),(street,j,h-.29),.15,N=4)
        box(16,bottom,j,-55.3,.14,.14,floor+56.29)
        t.block((bottom+street)/2,j,street-bottom,.12)
    # Close the short edge from the north newel back to the building.
    pole(22,(street,hi-.07,h+1.0),(street,S,h+1.0),.073,N=4)
    for j in (hi+2,S-.2):
        box(22,street,j,h,.14,.14,1.05)
    for i in range(5):
        for j in (lo+.1,S-.17):
            box(22,W-1.73+i*2.76,j,-55.3,.23,.23,floor+55.15)
        box(22,W-1.73,S+i*span/4,-55.3,.23,.23,floor+55.15)
    # The north side is out of every view. It stands on posts like the south.
    for i in range(5):
        box(22,W+.2+i*(E-W-.4)/4,N-.14,-55.3,.23,.23,floor+55.15)
    for i in range(3):
        pole(39,(W-1.87,lo,floor-.46-i*.41),(bottom,lo,floor-.46-i*.41),.17)
        pole(39,(W-1.9,lo,floor-.46-i*.41),(W-1.9,N,floor-.46-i*.41),.17)
    return deck
