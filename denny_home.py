"""The low west gable at point 179. The Denny attribution is provisional."""
from fit_denny_home import fit, landmarks, peak, over

dims=fit()
length,width,drop,height,stack,flue,first,last=dims
x,Y,Z=peak
W=x+over
E=W+length
X=(W+E)/2
S,N=Y-width/2,Y+width/2
floor=Z-height
eave=Z-drop
lot=[X,Y,length,width,0]
marks=landmarks(dims)

def build(t):
    box,face,pole=t.box,t.face,t.pole
    paint,trim,shadow,wood=1,2,5,16
    def level(l):
        t.chunk(X,Y,l)
    level(0)
    t.footprints.append(lot)
    t.block(*lot[:4])
    box(shadow,X,Y,floor-1.25,length-.09,width-.09,1.25)
    box(wood,X,Y,floor-.18,length+.08,width+.08,.20)
    box(paint,X,Y,floor,length,width,eave-floor)
    for u in (W,E):
        face(paint,(u,S,eave),(u,N,eave),(u,Y,Z-.065))
        for y in (S,N):
            box(trim,u,y,floor,.126,.145,eave-floor)
    a,b=peak,marks['East ridge']
    def under(p):
        return (*p[:2],p[2]-.103)
    for side,sign in [('S',-1),('N',1)]:
        p,q=marks[side+'W rake'],marks[side+'E rake']
        face(15,a,b,q,p)
        face(wood,under(a),under(b),under(q),under(p))
        face(trim,p,q,under(q),under(p))
        box(shadow,X,p[1]-sign*.105,eave-.145,length+.24,.22,.091)
        for c,d in [(p,a),(q,b)]:
            pole(trim,c,d,.092,N=4)
    # Small single flue at mid-ridge in AZ and F.
    u,_,top=marks['Chimney']
    box(17,u,Y,Z-.27,.47,.47,flue+.25)
    box(17,u,Y,top-.19,.588,.583,.16)
    box(shadow,u,Y,top-.033,.36,.35,.033)
    # BA: a pale north bay with a horizontal lintel, then two dark sashes.
    # F masks the middle of the wall. Its silhouette is unlocated.
    D=Y+1.78
    windows=(Y+.12,Y-1.54)
    box(shadow,W-.05,D,floor,.113,.96,2.15)
    box(24,W-.109,D,floor+.035,.049,.89,2.06)
    for sign in (-1,1):
        box(trim,W-.096,D+sign*.52,floor,.156,.105,2.17)
    box(trim,W-.107,D,floor+2.135,.19,1.17,.13)
    box(wood,W-.11,D,floor-.035,.29,1.15,.07)
    for y in windows:
        box(shadow,W-.038,y,floor+.70,.106,.94,1.52)
        face(6,(W-.10,y+.37,floor+.79),(W-.10,y-.37,floor+.79),
             (W-.10,y-.37,floor+2.12),(W-.10,y+.37,floor+2.12),uv=True)
    for key,glass in [('South sash 1',8),('South sash 2',6)]:
        u,v,z=marks[key]
        box(shadow,u,S-.034,z-.78,.948,.106,1.56)
        face(glass,(u-.394,v,z-.69),(u+.394,v,z-.69),
             (u+.394,v,z+.69),(u-.394,v,z+.69),uv=True)
    level(1)
    for u in (x+first,x+last):
        for s in (-1,1):
            box(trim,u+s*.448,S-.115,floor+.698,.097,.09,1.57)
        for h in (.705,2.175):
            box(trim,u,S-.115,floor+h,1.014,.145,.094)
        box(28,u,S-.124,floor+.78,.039,.045,1.40)
        for j in range(1,6):
            box(28,u,S-.124,floor+.79+j*.23,.79,.049,.055 if j==3 else .025)
    for y in windows:
        for sign in (-1,1):
            box(trim,W-.108,y+sign*.414,floor+.71,.115,.094,1.49)
        box(trim,W-.117,y,floor+.687,.208,1.04,.095)
        box(trim,W-.109,y,floor+2.137,.18,1.02,.126)
        box(trim,W-.121,y,floor+.776,.046,.034,1.36)
        for j in range(1,6):
            box(trim,W-.124,y,floor+.79+j*.22,.048,.754,.052 if j==3 else .021)
    # Provisional single panelled door, with a plain head at sash height.
    for dy in (-.392,0,.392):
        box(paint,W-.137,D+dy,floor+.042,.033,.09,2.04)
    for h in (.05,.89,1.97):
        box(paint,W-.137,D,floor+h,.033,.89,.116)
    box(trim,W-.107,D,floor+2.26,.22,1.2,.038)
    box(14,W-.174,D-.39,floor+.94,.059,.053,.093)
    level(2)
    for j in range(1,int(height/.16)):
        h=.16*j
        span=width*min(1,(height-h)/drop)
        for u in (W-.009,E+.009):
            box(wood,u,Y,floor+h,.02,span,.011,14)
        if h<eave-floor:
            for v in (S-.009,N+.009):
                box(wood,X,v,floor+h,length,.02,.011,14)
    for j in range(5):
        box(17,x+stack,Y,Z+.07+j*.211,.488,.488,.038)
    # Inferred timber descent to a threshold below the 1878 boardwalk.
    # Keep the earlier lot and the street elevations independent.
    level(0)
    start=-306.96
    end=W-.85
    high=t.land(-307,D)+.048
    low=floor-.045
    half=.68
    steps=[]
    def tread(a,b,z):
        box(43,(a+b)/2,D,z-.135,b-a,2*half,.135)
        steps.append([a-W,b-W,0,z])
    tread(-308.18,start,high)
    for i in range(9):
        run=(end-start)/9
        tread(start+run*i,start+run*(i+1),high+(low-high)*(i+1)/9)
    tread(end,W,low)
    for y in (D-half+.06,D+half-.06):
        for a,z in [(start,high),(end,low)]:
            box(16,a,y,min(z-.23,t.land(a,y)-.1),.095,.095,z+.87-min(z-.23,t.land(a,y)-.1))
        pole(16,(start,y,high+.83),(end,y,low+.83),.071,N=4)
        pole(16,(start,y,high-.23),(end,y,low-.19),.128,N=4)
        t.block((start+end)/2,y,end-start,.09)
    level(0)
    return dict(origin=[W,D],axis=[1,0],width=half,treads=steps)
