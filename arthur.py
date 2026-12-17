"""S260, Front between University and Union. Local east, north, floor in metres."""
from math import pi, sin, cos, sqrt, hypot
from fit_arthur import west,fit

dims=fit()
L,w,r,h,stack,flue,sash,tail,low,stack2,left,right,stackTop=dims
X,Y,peak=map(float,west)
Z=peak-h
s=w/2
e=h-r
# The cross wing, bays and porch follow the two portraits and the 1884/88 plans.
south=-8.68
wing=2.52
center=5.12
door=-3.67
wall=-5.13
parts=[(.32,L-.32,-s,s),(wing,2*center-wing,south,-s),
       (L-.32,tail-.25,-2.6,s-.35),(2*center-wing,14.74,-7.68,-2.6),
       (-.53,.32,-1.17,1.17),(center-1.17,center+1.17,south-.85,south)]
lots=[[X+(a+b)/2,Y+(c+d)/2,b-a,d-c,0] for a,b,c,d in parts]

def planting_lots(all_lots):
    # Retired ridge envelope for reproducible random tree sampling only.
    return [p for p in all_lots if p not in lots]+[(-288.61702,152.82217,11.5,10.44469,-1.23308)]

def grade(x,y,z):
    if not -303<x<-266 or not 129<y<166:return z
    a,b=x-X,y-Y
    # The street stays below the garden. The visible bank and stair bridge
    # the space between the sidewalk and this gently raised house platform.
    f=min(1,(a+3.9)/3.5,(24-a)/6,(b+20)/8,(13-b)/7)
    f=max(0,f)
    return z+(Z-.69-z)*f*f*(3-2*f)

def build(t):
    t.rotate()
    def level(l=0):t.chunk(X,Y,l)
    def P(x,y,z):return X+x,Y+y,Z+z
    def B(m,x,y,z,a,b,c):t.box(m,*P(x,y,z),a,b,c)
    def F(m,*p,uv=False):t.face(m,*(P(*q) for q in p),uv=uv)
    def rod(m,a,b,d,n=6):t.pole(m,P(*a),P(*b),d,N=n)
    def block(x,y,a,b):t.block(X+x,Y+y,a,b)
    paint,trim,shade,wood,roof=1,2,5,16,15
    level()
    for x,y,a,b,_ in lots:
        t.footprints.append([x,y,a,b,0])
        t.block(x,y,a,b)
    def mass(bounds,top):
        a,b,c,d=bounds
        x,y=(a+b)/2,(c+d)/2
        B(17,x,y,-2,b-a-.04,d-c-.04,2)
        B(paint,x,y,0,b-a,d-c,top)
        B(trim,x,y,.025,b-a+.115,d-c+.115,.143)
        for i in (a,b):
            for j in (c,d):B(trim,i,j,.07,.113,.113,top-.07)
    for i in range(4):mass(parts[i], e+.31 if i<2 else h-low+.10)

    # Main shingled roof and two valleys where the south gable joins it.
    R=s+.31
    for k in (1,-1):
        F(roof,(0,0,h),(L,0,h),(L,k*R,e),(0,k*R,e))
        B(shade,L/2,k*(R-.14),e-.13,L,.33,.13)
        B(trim,L/2,k*R,e-.15,L+.06,.088,.16)
    sh=h-.30
    nose=south-.33
    for k in (-1,1):
        x=center+k*2.91
        F(roof,(center,nose,sh),(center,0,sh),(x,0,e),(x,nose,e))
        B(shade,x-.13*k,(nose-s)/2,e-.12,.31,-nose-s,.12)
        B(trim,x,(nose-s)/2,e-.14,.083,-nose-s,.16)
    for x in (.32,L-.32):
        F(paint,(x,-s,e+.31),(x,0,h),(x,s,e+.31))
    F(paint,(wing,south,e+.31),(center,south,sh),(center+2.60,south,e+.31))
    # Low rear rooms. The valley views show a hipped return with two sashes.
    def hip(x1,x2,y1,y2,a,b):
        y=(y1+y2)/2
        ends=[(x1+1.47,y,b),(x2-1.47,y,b)]
        for j in (y1,y2):
            F(roof,(x1,j,a),*ends,(x2,j,a))
            B(trim,(x1+x2)/2,j,a-.113,x2-x1,.115,.14)
        for i,c in zip((x1,x2),ends):
            F(roof,(i,y1,a),c,(i,y2,a))
            B(trim,i,y,a-.113,.112,y2-y1,.14)
    hip(L-.33,tail,-2.82,s-.12,h-low,h-low+1.2)
    hip(center+2.57,14.98,-7.98,-2.45,h-low,h-low+1.24)
    def stackwork(x,y,z,scale=1):
        a=.59*scale
        B(17,x,y,z-3.02,a,a*1.14,2.99)
        for i in range(4):
            b=a+.045*(i+1)
            B(17,x,y,z-.37+i*.09,b,b*1.1,.092)
        B(shade,x,y,z-.015,a*.78,a*.88,.016)
    stackwork(stack,0,h+flue)
    stackwork(center,-5.35,sh+1.41)
    stackwork(stack2,.45,h-stackTop,.78)

    # Coordinates below run right across a facade and out toward the viewer.
    def facade(x,y,nx,ny):
        def pos(u,d,z):return x-ny*u+nx*d,y+nx*u+ny*d,z
        def box(m,u,d,z,a,b,c):
            B(m,*pos(u,d,z),*((b,a) if nx else (a,b)),c)
        def line(m,p,q,r):rod(m,pos(*p),pos(*q),r)
        def poly(m,*points,uv=False):F(m,*(pos(*p) for p in points),uv=uv)
        def window(u,z,width,height,glass=6,d=0,arch=False):
            a=width/2
            top=z+height
            box(shade,u,d+.043,z-.059,width+.116,.095,height+.12)
            poly(glass,(u-a,d+.099,z),(u+a,d+.099,z),(u+a,d+.099,top),(u-a,d+.099,top),uv=True)
            level(1)
            for side in (-1,1):
                box(trim,u+side*(a+.049),d+.112,z-.05,.098,.135,height+.113)
            for v in (z-.091,top):box(trim,u,d+.13,v,width+.29,.194,.088)
            box(trim,u,d+.129,z+.49*height,width,.048,.058)
            if arch:
                for j in range(14):
                    def arc(i,r):
                        ang=i*pi/14
                        return u+r*cos(ang),d+.122,top+r*sin(ang)
                    poly(glass,(u,d+.122,top-.01),arc(j,a),arc(j+1,a))
                    poly(trim,arc(j,a),arc(j+1,a),arc(j+1,a+.102),arc(j,a+.102))
                box(shade,u,d+.17,top-.025,width,.06,.096)
            level()
        return pos,box,line,poly,window

    # Bowed hoods, pierced vergeboards and pendant finials, repeated on
    # both street-visible gables. Silhouettes survive in the base mesh.
    def gable(x,y,nx,ny,top,radius):
        pos,box,line,poly,win=facade(x,y,nx,ny)
        box(17,0,.43,-1.24,2.33,.86,1.25)
        box(paint,0,.43,0,2.34,.86,3.42)
        for z,width,depth in [(.10,2.52,.95),(3.19,2.45,.95),(3.39,2.66,1.035)]:
            box(trim,0,depth/2,z,width,depth,.106)
        box(roof,0,.524,3.50,2.71,1.05,.055)
        for side in (-1,1):
            win(.537*side,.47,.92,2.43,8 if side<0 else 9,.86)
            win(.409*side,3.79,.675,1.47,6,.016,True)
            sx,sy,_=pos(1.17*side,.44,0)
            facade(sx,sy,-ny*side,nx*side)[-1](0,.47,.57,2.44,6)
            box(trim,side*1.12,.92,.17,.14,.16,3.15)
            line(trim,(0,.34,top),(side*radius,.34,e-.035),.102)
            level(1)
            box(trim,.55*side,1.02,3.30,1.34,.073,.06)
            for col in (0,1.04*side):
                box(trim,col,1,2.99,.144,.19,.35)
                box(trim,col,1.031,3.13,.212,.155,.1)
            # Curved cuts below the rakes, with a small drop at every cusp.
            step=radius/10
            for i in range(10):
                def pt(q,d):
                    return (side*(i+q)*step,.33,top-(top-e)*(i+q)/10-d)
                for j in range(6):
                    a,b=j/6,(j+1)/6
                    def cut(q):return pt(q,.43-.265*sqrt(max(0,1-(2*q-1)**2)))
                    poly(trim,pt(a,.018),pt(b,.018),cut(b),cut(a))
                line(trim,pt(1,.30),pt(1,.53),.028)
                line(trim,pt(1,.42),pt(1,.47),.067)
            level()
        line(trim,(0,.34,top-.96),(0,.34,top+.47),.061)
        for q in (-.89,-.71,.12,.29):line(trim,(0,.34,top+q),(0,.34,top+q+.084),.107)
        # Projecting segmental hood with a pierced fringe.
        level(1)
        def hood(j,d,dz=0):
            a=pi*j/20
            return (1.13*cos(a),d,5.71+.55*sin(a)+dz)
        for j in range(20):
            poly(roof,hood(j,.05),hood(j,.42),hood(j+1,.42),hood(j+1,.05))
            poly(trim,hood(j,.42),hood(j+1,.42),hood(j+1,.42,-.084),hood(j,.42,-.084))
            if j%2:line(trim,hood(j,.41,-.05),hood(j,.41,-.23),.029)
        for side in (-1,1):box(trim,side*.936,.18,3.58,.104,.196,2.15)
        level()
    gable(.32,0,-1,0,h,R)
    gable(center,south,0,-1,sh,2.91)
    facade(0,s,0,1)[-1](-sash,1.69-.82,.85,1.64)
    back=facade(0,s-.35,0,1)[-1]
    for x in (left,right):back(-x,.69,.74,1.58)
    for x in (9.38,12.98):facade(0,-7.68,0,-1)[-1](x,.69,.84,1.61)
    for y in (-1.32,.89):facade(tail-.25,0,1,0)[-1](y,.69,.73,1.55)

    # Recessed porch. Leave the northern bay open for the entrance.
    pos,box,line,poly,win=facade(wing,0,-1,0)
    for y in (5.76,7.75):win(y,.59,.99,2.19,8)
    bay=-door
    box(shade,bay,.055,0,1.56,.126,2.98)
    box(12,bay,.132,.043,1.05,.065,2.45)
    for sign in (-1,1):
        for z in (.24,1.19):box(13,bay+sign*.236,.183,z,.387,.048,.74 if z<1 else 1.11)
        box(9,bay+sign*.65,.146,.61,.174,.05,1.86)
        box(trim,bay+sign*.805,.12,.01,.125,.21,2.99)
    box(9,bay,.15,2.56,1.44,.06,.32)
    for z in (2.49,2.9):box(trim,bay,.15,z,1.74,.175,.105)
    box(14,bay+.435,.208,1.08,.062,.087,.127)
    deck=.44
    B(wood,1.48,-5.65,-.62,2.11,6.08,.562)
    B(trim,1.48,-5.65,-.24,2.18,6.18,.11)
    B(trim,deck,-5.65,3.24,.18,6.36,.22)
    B(trim,1.5,-8.75,3.24,2.28,.18,.22)
    F(roof,(2.53,-2.55,4.02),(1.99,-7.49,4.02),(2.53,-8.94,3.54))
    # Front and end planes of the shallow hipped veranda roof.
    F(roof,(.265,-2.55,3.54),(.265,-8.94,3.54),(1.99,-7.49,4.02),(2.53,-2.55,4.02))
    F(roof,(.265,-8.94,3.54),(2.53,-8.94,3.54),(1.99,-7.49,4.02))
    posts=[-2.74,-4.68,-6.61,-8.57]
    for i,y in enumerate(posts):
        B(trim,deck,y,-.06,.149,.149,3.34)
        level(1)
        for z,a in [(0,.231),(.6,.188),(2.84,.182),(3.04,.234),(3.15,.284)]:
            B(trim,deck,y,z,a,a,.12)
        for sign in (-1,1):
            if 0<=i+sign<len(posts):
                for j in range(8):
                    def bend(k):
                        a=k*pi/16
                        return deck,y+sign*(.61-.55*cos(a)),2.72+.53*sin(a)
                    rod(trim,bend(j),bend(j+1),.045)
                for j in range(10):
                    a=j*2*pi/9
                    rod(trim,(deck,y+sign*(.245+.109*cos(a)),3.079+.10*sin(a)),
                        (deck,y+sign*(.245+.109*cos(a+2*pi/9)),3.079+.10*sin(a+2*pi/9)),.021,4)
        level()
    def rail(x,y,a,b):
        n=round(hypot(a-x,b-y)/.16)
        for z in (.137,.84):B(trim,(x+a)/2,(y+b)/2,z,abs(a-x)+.105,abs(b-y)+.105,.094)
        level(1)
        for j in range(n):
            u=x+(a-x)*(j+.5)/n;v=y+(b-y)*(j+.5)/n
            B(trim,u,v,.2,.058,.058,.64)
            B(trim,u,v,.39,.109,.109,.25)
            B(trim,u,v,.69,.09,.09,.071)
        level()
        block((x+a)/2,(y+b)/2,abs(a-x)+.11,abs(b-y)+.11)
    rail(deck,posts[1],deck,posts[-1])
    rail(deck,posts[-1],wing,posts[-1])
    block(deck,posts[0],.16,.16)
    level(2)
    for j in range(19):B(16,1.46,-2.76-j*.321,-.105,2.04,.315,.06)
    for j in range(1,int(h/.142)):
        z=j*.142
        for x,y,nx,ny,top in [(.32,0,-1,0,h),(center,south,0,-1,sh)]:
            half=s*min(1,(top-z)/(top-e))
            if half>.08:facade(x,y,nx,ny)[1](wood,0,.008,z,2*half,.022,.009)
    level()
    return grounds(t,block,B,F,rod,level)

def grounds(t,block,B,F,rod,level):
    # Peiser shows the street wall, pitched lawn and uninterrupted flight.
    # Work in floor-relative heights until exporting the walkable surfaces.
    base=t.land(X+wall-.27,Y+door)-Z+.108
    top=-.058
    end=.45
    steps=[]
    n=round((top-base)/.179)
    run=(end-wall)/n
    for i in range(n):
        a=wall+i*run
        z=base+(top-base)*(i+1)/n
        B(22,a+run/2,door,base-.28,run,1.66,z-base+.225)
        B(16,a+run/2-.012,door,z-.055,run+.024,1.66,.055)
        B(2,a-.018,door,z-.049,.038,1.66,.04)
        steps.append([a,a+run,door,z+Z,.83])
    steps.append([end,wing,-5.65,top+Z,3.04])
    for sign in (-1,1):
        y=door+sign*.895
        a,b=wall,end
        for i in range(n):
            u=a+run*i
            z=base+(top-base)*(i+1)/n
            B(22,u+run/2,y,base-.29,run,.138,z-base+.36)
        rod(2,(a,y,base+.19),(b,y,top+.14),.103,4)
        block((wall+end)/2,y,end-wall,.11)
        # Short handrails terminate above the wall.
        for x in (-1.81,.22):
            z=base+(x-wall)*(top-base)/(end-wall)
            B(14,x,y,z+.06,.053,.053,.79)
        rod(14,(-1.81,y,base+(-1.81-wall)*(top-base)/(end-wall)+.84),
            (.22,y,top+.72),.034)
    # The front line and block widths are from the 1884 map. The garden
    # is feathered back into the existing hillside on the two ends.
    y0,y1=-15.,9.
    def bank(a,b):
        i,j=a,b
        B(22,wall,(i+j)/2,-4.87,.31,j-i,3.34)
        B(2,wall,(i+j)/2,-1.56,.40,j-i,.114)
        block(wall,(i+j)/2,.31,j-i)
        level(1)
        for row in range(6):
            start=i
            while start<j-.01:
                d=min(j-start,.48+.31*(.5+.5*sin(start*3+row*13)))
                B(24,wall-.161-.018*sin(start*65),start+d/2,-1.83-row*.273,.074,d-.009,.262)
                start+=d
        level()
        F(41,(wall,a,-1.56),(.33,a,-.68),(.33,b,-.68),(wall,b,-1.56))
    bank(y0,door-.91)
    bank(door+.91,y1)
    for a in (y0,y1):
        F(22,(wall,a,-1.58),(.33,a,-.69),(.33,a,-4.45),(wall,a,-4.45))
        block((wall+.33)/2,a,.33-wall,.11)
    return dict(origin=[X,Y],axis=[1,0],treads=steps,width=.83,
                bank=[wall,.33,y0,y1,Z-1.56,Z-.68])
