"""The low west gable at point 179. The Denny attribution is provisional."""
from math import pi, sin, cos
from fit_denny_home import fit, landmarks, peak, over

dims=fit()
length,width,drop,height,stack,flue,first,last,offset,radius,crown=dims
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
    # F shows a dark round head in front of pale siding. Interpret as
    # a boarded pair and fanlight. The exact joinery is conjectural.
    D=Y+offset
    spring=Z-crown-radius
    box(shadow,W-.055,D,floor,.13,2*radius,spring-floor)
    for s in [-1,1]:
        box(trim,W-.09,D+s*(radius+.065),floor,.16,.13,spring-floor)
    for j in range(16):
        def curve(k,r):
            a=k*pi/16
            return (W-.135,D+r*cos(a),spring+r*sin(a))
        face(shadow,(W-.135,D,spring),curve(j,radius),curve(j+1,radius))
        face(trim,curve(j,radius),curve(j,radius+.128),
             curve(j+1,radius+.128),curve(j+1,radius))
    # Two earlier sash positions, pale and indistinct after grading.
    for y in (Y+1.47,Y-1.78):
        box(trim,W-.055,y,floor+.71,.126,.94,1.54)
        box(24,W-.12,y,floor+.79,.04,.79,1.38)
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
    for y in (Y+1.47,Y-1.78):
        box(trim,W-.117,y,floor+.67,.208,1.04,.079)
        box(trim,W-.109,y,floor+2.23,.18,1.02,.094)
        box(2,W-.145,y,floor+.79,.03,.035,1.38)
    for j in range(10):
        box(22,W-.125,D+radius*((j+.5)/5-1),floor+.025,.045,radius/5-.01,spring-floor-.098)
    box(16,W-.154,D,spring-.082,.068,2*radius,.095)
    for j in range(1,6):
        a=j*pi/6
        pole(16,(W-.152,D,spring),(W-.152,D+radius*cos(a),spring+radius*sin(a)),.018,N=4)
    for s in (-1,1):
        box(14,W-.165,D+s*.117,floor+.98,.078,.054,.147)
        for z in (.3,1.9):
            box(14,W-.154,D+s*(radius-.18),floor+z,.036,.31,.046)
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
    steps=[]
    def tread(a,b,z):
        box(43,(a+b)/2,D,z-.135,b-a,1.94,.135)
        steps.append([a-W,b-W,0,z])
    tread(-308.18,start,high)
    for i in range(9):
        run=(end-start)/9
        tread(start+run*i,start+run*(i+1),high+(low-high)*(i+1)/9)
    tread(end,W,low)
    for y in (D-.91,D+.91):
        for a,z in [(start,high),(end,low)]:
            box(16,a,y,min(z-.23,t.land(a,y)-.1),.095,.095,z+.87-min(z-.23,t.land(a,y)-.1))
        pole(16,(start,y,high+.83),(end,y,low+.83),.071,N=4)
        pole(16,(start,y,high-.23),(end,y,low-.19),.128,N=4)
        t.block((start+end)/2,y,end-start,.09)
    level(0)
    return dict(origin=[W,D],axis=[1,0],width=.97,treads=steps)
