"""Our Lady of Good Help before the 1882 enlargement, site S306.

Local metres east along Mill and north along the church frontage. Point 306 fixes the
cross. The two early views constrain proportions, not absolute elevations.
"""
from math import sin, cos, pi, hypot, atan2, ceil
from random import Random
from seattle.builders.pioneer_place import world, local, angle
from seattle.builders.mill_hill import smooth
from seattle import trees
from seattle.grades import TIDE, ZERO, grades, plane

WIDTH, LENGTH = 30*.3048, 60*.3048
SETBACK = 1.57  # centre of the bell frame behind the west gable
FLOOR = -39.52
levels = grades["washington_street"]
SECTIONS = levels["spot_heights_feet"]
FOOT = .3048
creek = grades["creek"]
CROSSING = creek["crossing"]["v"]
MOUTH = creek["mouth"]
HEAD = -37.


def lots(point):
    u,v = local(*point[:2])
    return [[*world(u-SETBACK+LENGTH/2,v),LENGTH,WIDTH,angle],
            [*world(u-SETBACK-.92,v),1.84,2.94,angle]]

def water(v):
    # Keep a slight fall
    # even on the last gravel bar. Continue below tide to avoid a dry lip.
    crossing = ZERO+creek["crossing"]["height"]
    if v >= CROSSING:
        return crossing + creek["upstream_per_metre"]*(v-CROSSING)
    t=(v-CROSSING)/(MOUTH-CROSSING)
    return TIDE+(crossing-TIDE)*(1-t+.044*sin(2*pi*t))

def hollow(v):
    return water(v)+creek["bank_above_water"]

def course(v):
    # Behind the parish on Glover's 1878 view, then south-west across
    # Main into Gas Cove. The trees hide the individual bends.
    down=max(0,-v-98)
    bend=.51*(down-9) if down>=18 else .51*down**2/36
    return (341-bend + 1.27*sin(.161*(v+89)) + .44*sin(.38*(v+89))
            + smooth(down/21)*2.45*sin(.087*down))

def estuary(x,y,u,v,h):
    # Between Washington and Main, carry the open draw down to the flats.
    # Broaden it into a beach at the tidal margin. Use the same southern
    # edge as farfield.py and the Beacon Hill mesh at y=-944.
    weight=smooth((-v-96)/28)*smooth((u-150)/67)*smooth((419-u)/61)
    if weight:
        d=u-course(v)
        rise=max(0,abs(d)-3)
        z=hollow(v)+rise*(.087 if d>0 else .044)
        z+=.21*sin(.39*u+.12*v)*sin(.22*v)*smooth(rise/9)
        h+=(z-h)*weight
    if y < -870 and x < -100:
        # The old ridge on the west side of the draw would wall off
        # the cove. Taper it into the beach west of the mouth.
        edge=x+325+(y+870)
        if y< -910: edge=x+285+1.29*(y+910)
        w=smooth((-870-y)/18)*smooth((-x-211)/44)
        h+=w*(min(h,TIDE+.18*edge)-h)
        seam=TIDE+min(20,.22*(x+241.16))
        h+=smooth((-y-928)/16)*smooth((-x-126)/67)*(seam-h)
    return h

# Washington goes over the creek on a fill of sawdust with a culvert in it: west, east, south,
# north and top. Glover draws no gap in this street, though he draws bridges elsewhere.
FILL = (336.4, 345.6, CROSSING-3.4, CROSSING+3.4, hollow(CROSSING)+.3)
CULVERT = .55  # half as wide as the box of planks under it

def street_surface(u,v):
    # Ease the western end of Washington down to the existing low ground
    # behind the Mill shops. Do not extend the surveyed slope to the shore.
    a,b = SECTIONS[:2] if u<SECTIONS[1][0] else SECTIONS[1:]
    t=(u-a[0])/(b[0]-a[0])
    mill=a[1]+(b[1]-a[1])*t
    washington=a[2]+(b[2]-a[2])*t
    if u<a[0]:
        end=levels["west_end_feet"]
        washington=a[2]+(end["height"]-a[2])*(a[0]-u)/(a[0]-end["at"])
    return ZERO+FOOT*(mill+(washington-mill)*v/CROSSING)

def grade(x,y,h):
    if y > -615 or x > 106: return h
    u,v=local(x,y)
    # Fade into the existing Mill approach, courthouse hill, and upper
    # First Hill. Do not extrapolate a closed depression under the creek.
    west=smooth((-v-33)/40)
    blend=(smooth((u-169+34*west)/(29-22*west))*smooth((517-u)/112)*
           smooth((34-v)/30)*smooth((v+180)/67))
    if not blend:return estuary(x,y,u,v,h)
    ground=street_surface(u,max(-119,v))
    # A shoulder under the nave. Preserve the short early entry, leaving
    # more sill exposed on the south, and let the yard break down to the
    # road on two sides. There was no full-width 1882 terrace here yet.
    shoulder=sin(.34*v+1.5)+.52*sin(.57*v)
    bench=(smooth((u-290+shoulder)/16)*smooth((v+86+.75*sin(u*.34))/20)*
           smooth((-v-19)/27)*smooth((345-u)/11))
    pad=plane(levels["church_yard"],u,v,FLOOR)
    ground+=(pad-ground)*bench
    # Keep some rough ground on the verges and a worn path up to the gate.
    slope=smooth((u-294)/4)*smooth((332-u)/7)*smooth((v+86)/6)*smooth((-v-31)/8)
    gate=smooth((307-u)/5)*smooth((2.8-abs(v+61.53))/1.6)
    ground+=slope*(.099*sin(.75*u+.28*v)*sin(.58*v)-.10*gate)
    # The creek runs behind the kitchen beds. Flatten the last few
    # metres at the abutments so the water stays inside the incised banks.
    ravine=(smooth((u-327)/10)*smooth((376-u)/30)*
            smooth((-v-9)/35)*smooth((v+146)/33))
    ground+=(hollow(v)-ground)*ravine
    return estuary(x,y,u,v,h+(ground-h)*blend)

def width(v):
    return .8+.14*sin(v*.56)+.09*sin(v*1.3)+1.25*smooth((-v-204)/22)

def bed(u,v,h):
    # Make the waterline independent of triangulation on the 4 m hill
    # grid. Feather the cross section back to it outside the wetted bed.
    d=abs(u-course(v))-width(v)
    cut=.75*smooth((1.18-d)/1.6)
    blend=smooth((2.8-d)/1.6)*smooth((HEAD-v)/10)*smooth((v-MOUTH+10)/8)
    return h+(hollow(v)-cut-h)*blend

def near_channel(x,y):
    u,v=local(x,y)
    return MOUTH-16<v<HEAD+8 and abs(u-course(v))<12

def channel(t,i,j):
    """Refine only cells along the cut. Boundary samples match the coarse
    town triangles. Save the fine grid for the walking height query too."""
    x,y=t.xs[i],t.ys[j]
    dx,dy=t.xs[i+1]-x,t.ys[j+1]-y
    n=8
    verts,indices,_=t.bins['base']
    h=[]
    for b in range(n+1):
        for a in range(n+1):
            X,Y=x+dx*a/n,y+dy*b/n
            z=round(bed(*local(X,Y),t.land(X,Y)),3)
            h.append(z)
            k=len(verts)
            verts.append((X,Y,z,41,0,0,26))
            if a and b:indices.extend([k-n-2,k-n-1,k,k-n-2,k,k-1])
    return [x,y,h]

class Parish:
    def __init__(self,t):
        self.t=t
        self.rng=Random(306)
        point=t.CP[306]
        u,self.v=local(*point[:2])
        self.u=u-SETBACK
        self.top=point[2]
        parts=lots(point)
        t.footprints.extend(parts)
        t.place['boxes'].extend(parts)
        t.rotate(*world(0,0),angle)
        self.ox,self.oy=world(0,0)

    def layer(self,n=0,u=None,v=None):
        self.t.chunk(self.ox+(self.u if u is None else u),self.oy+(self.v if v is None else v),n)

    def xyz(self,x,y,z):
        return self.ox+x,self.oy+y,z

    def box(self,m,x,y,z,w,d,h,ao=26):
        self.t.box(m,self.ox+x,self.oy+y,z,w,d,h,ao)

    def face(self,m,*pts,ao=26,uv=False):
        self.t.face(m,*[self.xyz(*p) for p in pts],ao=ao,uv=uv)

    def rod(self,m,a,b,r,R=None,n=5):
        self.t.pole(m,self.xyz(*a),self.xyz(*b),r,R,n)

    def block(self,u,v,w,d,r=0):
        self.t.place['boxes'].append([*world(u,v),w,d,angle+r])

    def land(self,u,v):
        return bed(u,v,self.t.land(*world(u,v)))

    def gable(self,x,y,w,d,z,h,r,over):
        # West-facing gable. Ivory water table, rake mouldings and boxed eaves.
        box,face,rod=self.box,self.face,self.rod
        box(2,x+d/2,y,z,d,w,h)
        peak=z+h+r
        half=w/2
        e=z+h-r*over/half
        for s in [-1,1]:
            a=x if s==-1 else x+d
            face(2,(a,y-half,z+h),(a,y+half,z+h),(a,y,peak))
            Y=y+s*(half+over)
            face(15,(x-over,Y,e),(x+d+over,Y,e),(x+d+over,y,peak),(x-over,y,peak))
            box(4,x+d/2,Y,e-.17,d+2*over,.14,.18)
            box(4,x+d/2,y+s*half,z+h-.43,d,.14,.22)
            for b in [x,x+d]:
                box(4,b,y+s*half,z,.15,.16,h-.35)
            for b in (x-over,x+d+over):
                rod(4,(b,Y,e-.08),(b,y,peak-.08),.116,n=6)
                rod(21,(b,Y,e+.02),(b,y,peak+.02),.042)
        box(16,x+d/2,y,peak-.035,d+2*over,.146,.105)
        box(4,x+d/2,y,z-.12,d+.15,w+.15,.20)

    def lancet(self,x,y,sill,width,h,direction,glass=6,bell=False):
        # Two curved segments above the spring line. The narrow
        # lights under each central mullion have their own pointed heads.
        a,b=direction
        def p(i,z,n):return x-b*i+a*n,y+a*i+b*n,sill+z
        def light(r,H,center,n,m):
            spring=H-r*1.55
            self.face(m,p(center-r,0,n),p(center+r,0,n),p(center+r,spring,n),p(center-r,spring,n))
            for s in [-1,1]:
                prev=p(center+s*r,spring,n)
                for j in range(1,6):
                    f=j/5
                    q=p(center+s*r*(1-f*f),spring+(H-spring)*f,n)
                    self.face(m,p(center,spring,n),prev,q)
                    prev=q
        w=width/2
        self.layer()
        light(w+.135,h+.19,0,.034,4)
        light(w+.04,h+.06,0,.061,5)
        light(w,h,0,.085,glass)
        self.layer(1)
        def bar(i,z,j,t,r=.025,m=4):
            self.rod(m,p(i,z,.119),p(j,t,.119),r,n=4)
        bar(-w-.18,-.035,w+.18,-.035,.092)
        if bell:
            for j in range(9):
                z=.1+.172*j
                r=w*min(1,max(.1,1-((max(0,z-h+1.55*w))/(w*1.55))**2))
                bar(-r,z,r,z,.048,21)
        else:
            bar(0,0,0,h,.044)
            spring=h-w*1.55
            for s in [-1,1]:
                bar(0,spring,s*w*.5,spring+.40*w)
                bar(s*w*.5,spring+.40*w,s*w,spring)
            self.layer(2)
            for j in range(1,6):
                bar(-w,j*spring/6,w,j*spring/6,.019,28)
            for i in [-.5,.5]:bar(w*i,0,w*i,spring,.017,28)
        self.layer()

    def church(self):
        x,y,z=self.u,self.v,FLOOR
        box,face,rod=self.box,self.face,self.rod
        self.layer()
        box(22,x+LENGTH/2,y,z-2.3,LENGTH-.09,WIDTH-.09,2.3)
        self.gable(x,y,WIDTH,LENGTH,z,5.72,4.51,.325)
        for s in [-1,1]:
            for j in range(4):
                self.lancet(x+3.07+4*j,y+s*WIDTH/2,z+1.32,1.12,3.68,(0,s),7)
        self.lancet(x,y,z+5.62,.97,2.59,(-1,0))
        self.lancet(x+LENGTH,y,z+2.5,1.14,3.16,(1,0))
        # Visible stovepipe and flashing on the north slope.
        box(19,x+12.7,y+.97,z+9.11,.61,.51,.23)
        rod(21,(x+12.7,y+.97,z+9.1),(x+12.7,y+.97,z+11.39),.139)
        rod(16,(x+12.7,y+.97,z+11.34),(x+12.7,y+.97,z+11.47),.18)
        # The little projecting vestibule has its own sharply pitched roof.
        self.gable(x-1.84,y,2.94,1.85,z,2.73,1.89,.2)
        box(22,x-.92,y,z-1.22,1.82,2.84,1.2)
        self.lancet(x-1.84,y,z,1.74,3.52,(-1,0),5)
        for s in [-1,1]:
            box(12,x-1.99,y+s*.413,z,.13,.798,2.18)
            self.layer(2)
            for k in [.23,.59]:
                for a,h in [(.16,.66),(1.,.98)]:
                    box(5,x-2.07,y+s*k,z+a,.05,.29,h)
                    box(13,x-2.1,y+s*k,z+a+.04,.04,.228,h-.08)
            box(14,x-2.13,y+s*.116,z+.96,.08,.076,.14)
            self.layer()
        # Seat the bottom riser in the baked slope at the west gate.
        rise=(z-self.land(x-3.10,y))/4
        for i in range(4):
            self.box(22,x-2.12-.327*i,y,z-rise*(i+1)-.06,.37,2.11,rise+.047)
        self.block(x-2.62,y,1.49,2.1)
        # Square belfry, open dark lancets, octagonal shingled spire and cross.
        u=x+SETBACK
        roof=z+13.51
        box(2,u,y,z+8.43,2.73,2.73,4.97)
        for h,w in [(9.96,2.87),(10.13,2.97),(13.13,2.92),(13.3,3.17)]:
            box(4,u,y,z+h,w,w,.168)
        for a,b in [(1,0),(0,1),(-1,0),(0,-1)]:
            self.lancet(u+a*1.365,y+b*1.365,z+10.48,1.05,2.15,(a,b),5,True)
            box(4,u+1.32*(a-b),y+1.32*(a+b),z+10.26,.146,.146,2.9)
        box(21,u,y,roof-.08,3.27,3.27,.12)
        tip=(u,y,self.top-2.37)
        for i in range(8):
            def base(j):
                r=(j+.5)*pi/4
                return (u+1.51*cos(r),y+1.51*sin(r),roof)
            face(15,base(i),base(i+1),tip)
            rod(19,base(i),tip,.048,.021)
        rod(19,tip,(u,y,self.top),.088,.056)
        rod(19,(u,y-.82,self.top-.79),(u,y+.82,self.top-.79),.066)
        rod(19,(u,y,self.top-2.52),(u,y,self.top-2.28),.175,.096)

    def fence(self,x,y,X,Y):
        dx,dy=X-x,Y-y
        length=hypot(dx,dy)
        along=abs(dx)>abs(dy)
        n=ceil(length/2.25)
        self.block((x+X)/2,(y+Y)/2,length,.105,atan2(dy,dx))
        prev=None
        self.layer()
        for i in range(n+1):
            a,b=x+dx*i/n,y+dy*i/n
            z=self.land(a,b)
            self.box(16,a,b,z-.09,.133,.133,1.61)
            if prev:
                for h in [.36,1.18]:
                    self.rod(22,(*prev[:2],prev[2]+h),(a,b,z+h),.061,n=4)
            prev=a,b,z
        self.layer(1)
        n=round(length/.175)
        for i in range(n):
            a,b=x+dx*(i+.5)/n,y+dy*(i+.5)/n
            self.box(self.rng.choice([20,22,23]),a,b,self.land(a,b)-.045,
                     .143 if along else .056,.056 if along else .143,
                     self.rng.uniform(1.31,1.49))
        self.layer()

    def stream(self):
        self.layer()
        # Each span continues under the banks, including under the fill and the bridge.
        for i in range(int(MOUTH)-4,int(HEAD)):
            def edge(v,s):return course(v)+s*(width(v)+.82),v,water(v)
            self.face(49,edge(i,-1),edge(i,1),edge(i+1,1),edge(i+1,-1),ao=100,uv=True)
            if not FILL[2]-1<i<FILL[3] and not -191<=i<=-188 and i<=-43:
                a,b=course(i),course(i+1)
                self.block((a+b)/2,i+.5,hypot(b-a,1),2*width(i+.5),atan2(1,b-a))
        self.culvert()

    def culvert(self):
        l,r,s,n,z=FILL
        self.face(41,(l,s,z),(r,s,z),(r,n,z),(l,n,z),ao=24)
        for u,a,b in ((l,n,s),(r,s,n)):
            self.face(41,(u,a,z-1.3),(u,b,z-1.3),(u,b,z),(u,a,z),ao=20)
        for v,out in ((s,-1),(n,1)):
            # Logs hold the fill on both sides of the mouth.
            m=course(v)
            for a,b in ((l,m-CULVERT),(m+CULVERT,r)):
                for i in range(3):
                    self.rod(16,(a,v+.05*out,z-.17-.31*i),(b,v+.05*out,z-.17-.31*i),.165,n=6)
                self.face(22,*[(a if e*out<0 else b,v,h) for e,h in ((1,z-1.3),(-1,z-1.3),(-1,z),(1,z))],ao=16)
            for side in (-1,1):
                self.box(22,m+side*(CULVERT-.04),v,z-1.3,.09,.5,1.16)
            self.box(22,m,v,z-.16,2*CULVERT+.5,.5,.1)
            self.face(19,*[(m+e*out*CULVERT,v-.24*out,h) for e,h in ((1,z-1.3),(-1,z-1.3),(-1,z-.15),(1,z-.15))],ao=2)
            self.rod(16,(l+.2,v-.1*out,z+.05),(r-.2,v-.1*out,z+.05),.1,n=6)
            self.block((l+r)/2,v,r-l,.2)

    def stone(self,x,y,r):
        z=self.land(x,y)
        R=self.rng
        base=R.random()*pi
        top=(x+r*.18,y-r*.13,z+R.uniform(.34,.64)*r)
        points=[]
        for i in range(6):
            a=base+pi*i/3
            points.append((x+r*cos(a)*.8,y+r*sin(a),z+r*R.uniform(.05,.34)))
        for a,b in zip(points,points[1:]+points[:1]):
            self.face(0,a,b,top,ao=R.randint(18,29))
            self.face(0,b,a,(a[0],a[1],z-r),(b[0],b[1],z-r),ao=17)

    def clear(self,x,y,h,wide):
        """The height that a plant may have beside the houses, see trees.py."""
        return trees.clear(*self.t.transform(*self.xyz(x,y,0)[:2]),h,wide)

    def tuft(self,x,y,z,r,flower=False):
        R=self.rng
        r=self.clear(x,y,r,r)
        for j in range(6):
            a=R.random()*pi*2
            dx,dy=cos(a)*r,sin(a)*r
            blade=(R.choice([37,38,40]),(x,y,z-.04),(x+dx*.55-dy*.25,y+dy*.55+dx*.25,z+r*.7),
                   (x+dx,y+dy,z+r*R.uniform(.24,1.04)),(x+dx*.55+dy*.25,y+dy*.55-dx*.25,z+r*.53))
            if r:self.face(*blade)
        if flower and r:
            self.rod(38,(x,y,z),(x,y,z+1.18*r),.009,n=3)
            for i in range(5):
                a=i*2*pi/5
                dx,dy=cos(a)*.058,sin(a)*.058
                self.face(49,(x,y,z+r*1.13),(x+dx+dy*.48,y+dy-dx*.48,z+r*1.22),
                          (x+dx-dy*.48,y+dy+dx*.48,z+r*1.22),ao=102)

    def laundry(self):
        # The early photograph shows washing just inside the north fence
        # and a ladder on the north eave. Hang the cloth slack in still air.
        self.layer(1)
        for x in (308.,322.):
            z=self.land(x,-51)
            self.rod(22,(x,-51,z-.06),(x,-51,FLOOR+1.94),.052)
            self.block(x,-51,.11,.11)
        def line(t):return FLOOR+1.82-.38*sin(pi*(t-308)/14)
        for i in range(14):
            x=308+i
            self.rod(16,(x,-51,line(x)),(x+1,-51,line(x+1)),.012,n=3)
        for i,(x,w,h) in enumerate([(308.5,.81,.88),(309.7,1.3,1.01),(311.6,.57,.74),
                                     (314.,1.86,1.29),(316.45,.87,.81),(319.,2.02,1.19)]):
            def cloth(j,k):
                u=x+j*w/12
                return (u+.046*k*sin(j),-51+.085*sin(j*1.63+i)*(.43+k*.57),
                        line(u)-k*(h+.058*sin(pi*j/12)+.025*sin(j*1.6)))
            for j in range(12):
                self.face(29,cloth(j,0),cloth(j+1,0),cloth(j+1,1),cloth(j,1),ao=22+j%4)
        for x in [321.91,322.39]:
            self.rod(16,(x,-54.8,self.land(x,-54.8)-.07),(x,-57.15,FLOOR+6.53),.043)
        for i in range(20):
            b,z=-54.9-i*.113,FLOOR-.27+.343*i
            self.rod(16,(321.91,b,z),(322.39,b,z),.029)
        self.block(322.15,-55.66,.53,1.73)
        self.layer()

    def grounds(self):
        R=self.rng
        for a,b in [(-78,-63.15),(-59.94,-44)]:
            self.fence(304.95,a,304.95,b)
        for a,b in [(304.95,327.8),(330.1,333.4)]:self.fence(a,-78,b,-78)
        self.fence(304.95,-44,330,-44)
        self.laundry()
        # Behind the nave, rows of kitchen greens follow the contour.
        for k,(u,v) in enumerate([(330.95,-62),(332.94,-62),(330.95,-55),(332.94,-55)]):
            self.layer()
            self.block(u,v,1.38,5.25)
            for i in range(7):
                b=v+(i-3)*.75
                # Bank up the sloping beds with a low eastern retaining board.
                self.box(49,u,b,self.land(u,b)-.28,1.35,.759,.433,ao=101)
            self.box(22,u+.681,v,self.land(u,v)-.21,.06,5.29,.344)
            self.layer(1)
            for i in range(11):
                for j in (-1,1):
                    a,b=u+.32*j+R.uniform(-.09,.09),v+(i-5)*.435+R.uniform(-.08,.08)
                    self.tuft(a,b,self.land(u,b)+.13,R.uniform(.15,.34),k==3 or i==0)
        for i in range(84):
            x,y=R.uniform(333.8,337.7),R.uniform(-72,-63)
            self.stone(x,y,R.uniform(.16,.68))
            if i%2:self.tuft(x+.24,y+.19,self.land(x+.24,y+.19),R.uniform(.22,.48),True)
        for i in range(380):
            y=R.uniform(-100,-47)
            if -93<y< -85:continue
            x=course(y)+R.choice([-1,1])*R.uniform(.7,2.45)
            if i%4==0:self.stone(x,y,R.uniform(.11,.48))
            else:self.tuft(x,y,self.land(x,y),R.uniform(.1,.41))
        for i in range(96):
            a,b=R.uniform(305.4,327),R.uniform(-77.6,-76.4)
            self.tuft(a,b,self.land(a,b),R.uniform(.18,.43),i%3==0)
        # Leave the cartway, gate path and Washington crossing bare. Tufts
        # follow the exposed shoulders, in small clumps rather than rows.
        self.layer(1)
        for i in range(92):
            a,b=(R.uniform(299,304.8),R.uniform(-78,-43)) if i<50 else (
                R.uniform(305,332),R.uniform(-84,-77))
            for _ in range(R.randrange(2,6)):
                u,v=a+R.uniform(-.64,.64),b+R.uniform(-.46,.46)
                if abs(v-self.v)<1.66 or abs(u-329)<1.42:continue
                self.tuft(u,v,self.land(u,v),R.uniform(.14,.39))
        # Small groves along the ravine. Keep the sight lines to the tower.
        for x,y,h in [(347,-83,15),(351,-73,23),(347,-56,17),(337,-43,13),
                      (350,-40,21),(365,-58,20),(350,-98,16),(327,-38,15),
                      (317,-32,18),(361,-68,18),(368,-77,21),(323,-103,14),
                      (363,-39,19),(370,-42,12),(377,-62,21),(365,-69,16),
                      (360,-44,10),(356,-42,12),(355,-62,17),(360,-59,13),
                      (349,-46,18),(368,-55,21),(354,-54,12),(375,-49,15),
                      (301,-107,16),(311,-112,19),(307,-111,11),(313,-108,12),
                      (318,-99,16),(331,-97,12),(355,-95,16)]:
            z=self.land(x,y)
            self.layer()
            h=self.clear(x,y,h,.183*h)
            if h:
                self.rod(39,(x,y,z-.38),(x,y,z+h),h*.015,.045,6)
                self.block(x,y,.48,.48)
            for i in range(3):
                a=i*pi/3+h
                dx,dy=h*.183*cos(a),h*.183*sin(a)
                shade=R.randrange(8)
                if h:self.t.face(52,*[self.xyz(x+s*dx,y+s*dy,z+d) for s,d in
                                 [(-1,0),(1,0),(1,h),(-1,h)]],uv=True,ao=shade)
        for i in range(73):
            y=R.uniform(-101,-39)
            if -94<y< -85:continue
            x=course(y)+R.uniform(2.,7.9)
            west=i%5==0
            if west:x=course(y)-R.uniform(1.7,3.1)
            z=self.land(x,y)-.13
            r=R.uniform(.56,2.37)
            if west and y< -56:r*=.26
            r=self.clear(x,y,r,r)
            self.layer(1,x,y)
            for j in range(3):
                a=i+j*pi/3
                shade=R.randrange(8)
                if r:self.t.face(53,*[self.xyz(x+s*r*cos(a),y+s*r*sin(a),z+d) for s,d in
                                 [(-1,0),(1,0),(1,1.74*r),(-1,1.74*r)]],uv=True,ao=trees.look(shade,'brush',x,y))

    def banks(self):
        # A wooded reach gives way to low vegetation on the tide flats.
        R=self.rng
        for i in range(510):
            v=R.uniform(-220,-101)
            u=course(v)+R.choice([-1,1])*(width(v)+R.uniform(.05,2.35))
            self.layer(1,u,v)
            if i%3==0:self.stone(u,v,R.uniform(.08,.42))
            else:self.tuft(u,v,self.land(u,v),R.uniform(.14,.5))
        for i in range(66):
            v=R.uniform(-182,-111)
            u=course(v)+R.choice([-1,1])*R.uniform(7.7,24)
            if abs(u-295)<6 or abs(v+189)<7:continue
            z=self.land(u,v)
            r=R.uniform(1.8,3.95)
            self.layer()
            r=self.clear(u,v,r,r)
            if r:
                self.rod(39,(u,v,z-.55),(u,v,z+3.6*r),.066*r,.042,6)
                self.block(u,v,.14*r,.14*r)
            for j in range(3):
                a=i+j*pi/3
                shade=R.randrange(8)
                if r:self.t.face(52,*[self.xyz(u+s*r*cos(a),v+s*r*sin(a),z+d) for s,d in
                                 [(-1,0),(1,0),(1,5.4*r),(-1,5.4*r)]],uv=True,ao=shade)

def build(t,indices):
    # Keep the original vertex numbers used by architectural fitting.
    # mill_hill.extend prepended rows to the survey grid, so offset the
    # original row indices to the old southern edge.
    offset=t.ys.index(-870)
    patches=[channel(t,i,j+offset) for i,j in indices]
    # mill_hill.extend supplied the samples here, but only built faces
    # east of x=-71. Complete the strip without moving earlier mesh IDs.
    t.rotate()
    t.chunk()
    for j in range(offset):
        for i,x in enumerate(t.xs[:-1]):
            if x>=-71:break
            if near_channel(x,t.ys[j]):
                patches.append(channel(t,i,j))
            else:
                t.face(41,*[(t.xs[a],t.ys[b],t.grid[b][a]) for a,b in
                           [(i,j),(i+1,j),(i+1,j+1),(i,j+1)]])
    t.place['creek']=dict(bridge=FILL,cells=patches,
        profile=[[course(v),v,water(v)] for v in range(-47,int(MOUTH)-3,-1)])
    site=Parish(t)
    site.church()
    site.stream()
    site.grounds()
    site.banks()
    t.rotate()
    t.chunk()
