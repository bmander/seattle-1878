"""Site studies. Local metres, positive depth into a facade.
Use immutable Viewfinder points. All unmeasured surfaces remain conjectural.
"""
from math import atan2, cos, hypot, sin
from residences import Front, shell, E, W, N, S
import pioneer_place as place

def baseline(t, left, right):
    a,b=t.CP[left],t.CP[right]
    x,y,z=(a+b)/2
    u,v,_=b-a
    return Front(t,x,y,atan2(v,u)),hypot(u,v),z

def flue(f,u,v,top,h=3):
    f.start()
    f.b(17,u,v,top-h,.47,.58,h-.21)
    f.b(17,u,v,top-.24,.61,.71,.16)
    f.b(5,u,v,top-.08,.48,.55,.08)
    f.face(5,(u,v,top),(u-.22,v-.26,top),(u+.22,v-.26,top))

def yesler(t):
    # AE. The ends are the parapet corners. The landing, south window and
    # gallery fascia were back-projected onto planes at 0 and -1.7 metres.
    a,w,h=baseline(t,298,299)
    z=h-4.98
    depth=10.6
    # Low gable concealed by the tall board front. Lateral roof fall in AE.
    b,c,d,e=shell(a,w,depth,z,z+3.04,h-.37,1,4,falsefront=True)
    a.start()
    a.b(1,0,.04,z+2.54,w,.19,h-z-2.54)
    a.b(4,0,-.045,h-.091,w+.09,.21,.091)
    a.start(1)
    for k in range(13):
        a.b(2,0,-.06,h-.168-.155*k,w,.027,.018,17)
    # Broad sash on either side, with the narrower central opening.
    for x,lit in [(-2.49,False),(.06,False),(2.47,True)]:
        a.window(x,h-4,.73,1.15,lit,4,16,2,4,False)
    a.door(-1.28,z,4)
    a.gallery(0,z,w-.47,1.77,h-z-2.63,4,4)
    a.steps(-1.28,-1.77,z,1.65)
    for i,x in enumerate([-3.88,-1.2,.32,3.33]):
        c.window(x,z+.8,.81,1.41,i==1,4,16,2,4,False)
    for x in [-3,0,3]: e.window(x,z+.75,.75,1.46)
    for x in [-2,1]:d.window(x,z+.75,.78,1.48)
    flue(a,.55,5.53,h+.54)
    # A small stovepipe and the second stack break the silhouette in AE.
    a.start()
    a.line(5,(-.33,3.52,h-1.21),(-.33,3.52,h+.67),.095)
    flue(a,.72,8.81,h+.32)

def pioneer(t):
    # AF and AG show three open bays. The controls are on the posts,
    # not on the wall. The gallery posts sit 12 cm behind the outer edge.
    posts,w,h=baseline(t,286,300)
    f=posts.offset(0,1.77)
    z=h-2.97
    a,b,c,d=shell(f,w+2.98,7.35,z,h+.85,h+2.89,2,4,True)
    a.gallery(0,z,w,1.89,h-z,3)
    a.door(0,z)
    for s in [-1,1]:
        a.window(s*2.37,z+.76,.92,1.6,s<0,4,16,2,4,False)
        c.window(s*2.39,z+1.01,.87,1.45)
    a.steps(0,-1.89,z,1.52)
    for side in (b,d):
        for x in [-1.8,1.64]:side.window(x,z+.9,.86,1.61)
    flue(a,-2,3.85,h+3.52)

def professor(t):
    # F shows a narrow west gable of two storeys and an attic. Point 260 is
    # its peak, and the ridge runs east. The 1884 plan has the north wing.
    x,y,h=t.CP[260]
    z,eave=-.93,5.6
    f=Front(t,x+.27,y,W)
    a,b,c,d=shell(f,5.3,8.1,z,eave,h,1,4)
    for level in (0,1):
        for u in ([-1.25,1.25] if level else [1.25]):
            a.window(u,z+.72+level*3.15,.87,1.67,not level,4,16,2,4)
        for i,side in enumerate([b,d]):
            for j,u in enumerate([-2.71,0,2.71]):
                side.window(u,z+.74+level*3.15,.83,1.62,level==1 and j==1 and i==0)
        for u in [-1.35,1.35]: c.window(u,z+.75+level*3.15,.81,1.62)
    a.door(-1.15,z)
    a.steps(-1.15,0,z,1.49)
    flue(f,0,2.2,h+.95);flue(f,0,6.4,h+.95)
    for end in [a,c]:end.window(0,h-2.7,.62,1.1,False,4,16,2,2,False)

def row(t):
    # F shows the second house as a narrow west gable with a long roof behind.
    # Point 259 is the cap of its chimney. The low part follows the 1884 plan.
    x,y,h=t.CP[259]
    z=.62
    f=Front(t,-3.6,y,W)
    a,b,c,d=shell(f,3.5,11.6,z,4,6.5,1,4)
    a.window(0,z+.8,.87,1.7,True,4,16,2,4)
    a.window(0,4.35,.6,.95,False,4,16,2,2,False)
    for u in (-3.9,-1.3,1.3,3.9):d.window(u,z+.8,.83,1.65)
    for u in (-4.4,4.4):b.window(u,z+.8,.83,1.65)
    c.window(0,z+.8,.83,1.65)
    flue(f,0,x+3.6,h)
    low=Front(t,2.6,y-6.95,S)
    e,g,_,k=shell(low,8.4,5.2,z-.3,3,4.3,1,4)
    for u in (-2.6,2.6):e.window(u,z+.4,.83,1.6)
    e.door(0,z-.3);e.steps(0,0,z-.3,1.4)
    for side in (g,k):side.window(0,z+.4,.83,1.6)

def tall(t):
    # Three floors of paired sash under the west gable in F, with a gallery
    # at the upper floor on the south. Point 245 is the peak.
    x,y,h=t.CP[245]
    z,eave=-37.6,-30.5
    f=Front(t,x+.27,y,W)
    a,b,c,d=shell(f,6.4,9.1,z,eave,h,1,4)
    for k in range(3):
        for u in (-1.45,1.45):a.window(u,z+[.5,3.35,7.05][k],.8,[1.45,1.7,1.35][k],k==1 and u>0,4,16,2,4 if k<2 else 2,k<2)
    for k in range(2):
        for u in (-2.7,0,2.7):
            if u or not k:d.window(u,z+.6+3*k,.8,1.6)
        for u in (-1.5,1.5):c.window(u,z+[1.9,4.2][k],.8,1.5)
    b.door(-.4,z+2.95,4)
    for u in (-2.9,2.4):b.window(u,z+3.6,.8,1.65,u>0)
    b.gallery(.2,z+2.95,8.5,2.05,2.75,4)
    flue(f,0,6.6,h+.9)

def hotel(t):
    # The AH gable ends on Commercial. Its chimney is close to the rake.
    # AB is a distant check on the stack, not a surveyed second wall.
    x,y,h=t.CP[181]
    u,v=place.local(x,y)
    # AH: raised plank walk around -49.0, balcony fascia around -45.4.
    # The owner identifies two storeys. Retain the cap and plan centre.
    z=-49.04  # AH-era gallery estimate, independent of the ground mesh
    wall,center=u+1.3,v-5.34
    f=Front(t,*place.world(wall,center),place.angle+E)
    eave=h-4.40
    a,b,c,d=shell(f,11.1,16.2,z,eave,h-1.66,18,4,False,True)
    flue(a,5.34,1.3,h,5.04)
    rise=3.67
    for k in range(2):
        level=z+rise*k
        for j,x in enumerate([-3.78,-1.87,0,1.87,3.78]):
            if x==0:a.door(0,level,4,True)
            else:a.window(x,level+.49,.94,2.02,(j+3*k)%6==1)
        for j,x in enumerate([-6.42,-3.21,0,3.21,6.42]):
            for side in [b,d]:side.window(x,level+.55,.97,1.96,j==2 and k==1)
        for x in [-3,0,3]:c.window(x,level+.61,.91,1.87)
    # A single dark opening in the gable above the upper cornice.
    a.start()
    a.b(4,0,-.102,eave-.17,11.57,.27,.18)
    a.b(4,0,-.064,eave+.12,1.02,.153,1.85)
    a.b(5,0,-.16,eave+.21,.78,.081,1.65)
    a.start(1)
    for j in range(13):a.b(16,0,-.217,eave+.27+j*.122,.79,.065,.046)
    width,depth=10.8,1.55
    a.gallery(0,z,width,depth,rise,5,4,balcony=True,walkable=True)
    # Keep the walk open between posts and the front wall.
    t.place['hotelWalk']=[wall,wall+depth,center-width/2,center+width/2,z]
    a.start(1)
    for j in range(54):
        a.b(22,(j-26.5)*.2,-depth/2,z-.019,.193,depth,.019,20+j%6)

def clock(t):
    # G shows the hanging clock. C, H and S give a covered plank walk,
    # an upper row of sash and a box cornice. No business name assumed.
    x,y,h=t.CP[316]
    z=t.land(x+3.18,y)+.31
    a,b,c,d=shell(Front(t,x+3.18,y+.36,W),10.4,12.7,z,z+7.64,z+8.36,24,4,True)
    a.start()
    a.b(2,0,0,z+7.24,10.47,.2,1.47)
    for k in range(3):a.b(4,0,-.09,z+8.43+.145*k,10.59+.08*k,.28+.13*k,.127)
    a.door(.06,z,4,True)
    for u in [-3.87,-1.86,1.86,3.87]:
        a.window(u,z+.36,1.65,2.42,abs(u)<2,4,16,3,2,False)
        a.window(u,z+4.64,1.03,2.04)
    for side in (b,d):
        for k in range(2):
            for u in (-4.76,-1.79,1.79,4.76):side.window(u,z+.68+3.86*k,.98,1.87)
    a.gallery(0,z,10.3,2.59,3.25,4)
    a.start()
    a.line(5,(.36,-.04,h+2.39),(.36,-3.18,h+2.39),.053)
    a.line(5,(.36,-.04,h+3.23),(.36,-2.94,h+2.39),.032)

# North of Spring. The houses below were refitted to V, W, X and Y, with the
# lots of 1884. These footprints of the earlier versions, and the envelopes
# they had, still steer the seeded planting, so no other tree moves.
RETIRED=[(-232.73048,137.77062,8.8,11.4,3.14159),(-236.77471,-9.94116,13.8,17.55,3.14159),
         (-97.22696,105.86489,7.35,12.4,3.14159),(-125.92748,109.23963,7.1,9.3,3.14159),
         (-131.92781,72.07405,8.3,8.61,0),
         (-190.60977,298.91235,5.11097,6.94417,-1.61791),(-185.27061,298.66061,4.75097,3.72,-1.61791),
         (-91.80915,162.49522,7.244,13.01,-1.5708),(-95.92315,154.35122,6.518,12.842,-1.5708),
         (-94.44215,158.24172,1.285,7.654,-1.5708),(-262.1177,335.56703,6.46335,10.56,3.14159)]

def planting(t,lots):
    """The footprints that steer the seeded planting."""
    return [r for r in lots if r not in t.refitted]+RETIRED

def covered(t,x,y,pad=.4):
    """Whether a plant would stand in a refitted house."""
    for a,b,w,d,r in t.refitted:
        u,v=(x-a)*cos(r)+(y-b)*sin(r),(y-b)*cos(r)-(x-a)*sin(r)
        if abs(u)<w/2+pad and abs(v)<d/2+pad:return True
    return False

def base(f,x,w,d,z,foot):
    # A closed foundation down to ground that may lie well below the floor.
    f.start()
    f.b(22,x,d/2,foot,w,d,z-foot,16)

def prism(f,line,d,z,foot,paint=1,trim=4,body=None,over=.3,record=True):
    """A house drawn from its gable. line holds the roof as (x,height), left to
    right on the front f. body narrows the walls where the roof runs on over a
    porch. Returns the front, right, back and left elevations."""
    a,b=body or (line[0][0],line[-1][0])
    def roof(x):
        for (p,h),(q,k) in zip(line,line[1:]):
            if x<=q:return h+(k-h)*(x-p)/(q-p)
        return line[-1][1]
    m,w=(a+b)/2,b-a
    base(f,m,w,d,z,foot)
    f.block(m,d/2,w,d,record)
    top=[(a,roof(a))]+[(x,h) for x,h in line if a<x<b]+[(b,roof(b))]
    for (p,h),(q,k) in zip(top,top[1:]):
        for y in (0,d):f.face(paint,(p,y,z),(q,y,z),(q,y,k),(p,y,h),ao=24)
    for x,h in (top[0],top[-1]):f.face(paint,(x,0,z),(x,d,z),(x,d,h),(x,0,h),ao=22)
    # The slopes run on past the walls, with boards along rakes and eaves.
    edge=list(line)
    for i,j in ((0,1),(-1,-2)):
        (p,h),(q,k)=line[i],line[j]
        s=over/hypot(q-p,k-h)
        edge[i]=(p-(q-p)*s,h-(k-h)*s)
    for (p,h),(q,k) in zip(edge,edge[1:]):
        f.face(15,(p,-.265,h+.05),(q,-.265,k+.05),(q,d+.265,k+.05),(p,d+.265,h+.05))
        f.face(16,(p,-.265,h-.1),(q,-.265,k-.1),(q,d+.265,k-.1),(p,d+.265,h-.1),ao=14)
        for y in (-.27,d+.27):f.face(trim,(p,y,h-.12),(q,y,k-.12),(q,y,k+.06),(p,y,h+.06))
    for x,h in (edge[0],edge[-1]):f.b(trim,x,d/2,h-.12,.09,d+.54,.18)
    f.start(1)
    for x,h in (top[0],top[-1]):
        for y in (0,d):f.b(trim,x,y,z,.15,.15,h-z-.05)
    f.b(trim,m,0,z-.1,w+.1,.1,.17)
    return [f.offset(m,0),f.offset(b,d/2,E),f.offset(m,d,N),f.offset(a,d/2,W)]

def second(t):
    # S261. W has the west gable at point 48, V the north side. The south
    # and east sides are not seen.
    x,y,h=t.CP[48]
    z=-26.8
    f=Front(t,x+.27,y-.17,W)
    west,south,east,north=shell(f,7.4,9.76,z,-22.1,h-.2,18,4)
    north.window(.13,-25.7,.72,1.5,0,4,16,2,4,False)
    east.door(0,z);east.steps(0,0,z,1.3)
    for u in (-2.6,2.6):south.window(u,z+1.1,.75,1.5)
    # The low shed behind it, with two dark openings to the north, is in W and Z.
    shed=Front(t,-236.3,130.1,W)
    a,b,c,d=prism(shed,[(-1.9,-24.35),(.1,-21.95),(1.9,-24.35)],4.7,-27.1,-28.4,1,22)
    d.start()
    for u in (.6,-2):d.b(5,u,-.03,-27.1,.6,.1,2.5)

def seneca(t):
    # S262. G looks at the south front, W at the back. The plan of 1884 has
    # two storeys, a low wing to the west and a porch to the east.
    z,e=-31.15,-24.75
    f=Front(t,-238.5,-24.1,W)
    west,south,east,north=shell(f,7.8,9.3,z,e,-22.75,1,4,True,True,ridge=4.4)
    for i,x in enumerate((-237.4,-235.2,-232.85,-230.5)):
        for k,(sill,high) in enumerate(((-30.45,1.85),(-27.2,1.65))):
            south.window(x+233.85,sill,.72,high,(i,k)==(2,0),4,16,2,4)
    north.window(1.65,-27.1,.75,1.75)
    for u in (-2.2,2.2):east.window(u,-27.2,.75,1.65)
    east.door(0,z,4,True)
    east.gallery(0,z,7.5,1.8,2.95,3)
    f.flue(0,4.5,-21.15)
    # Its low hip meets the main wall below the upper windows.
    wing=Front(t,-238.4,-24.4,W)
    base(wing,0,5.7,-4.1,z,-34.8)
    wing.block(0,-2.05,5.7,4.1,True)
    wing.b(1,0,-2.05,z,5.7,4.1,-28-z)
    lip,back=(-3.15,3.15),-4.4
    wing.face(15,(lip[0],back,-28),(lip[1],back,-28),(1.1,0,-25.95),(-1.1,0,-25.95))
    for s,u in ((-1,lip[0]),(1,lip[1])):wing.face(15,(u,back,-28),(u,0,-28),(s*1.1,0,-25.95))
    wing.b(4,0,-2.2,-28.2,6.3,4.4,.2)

def studio(t):
    # S263. V and U show two storeys of white boards under a low roof, with
    # the west gable at point 2 and the east end hipped. X, an earlier view,
    # shows the lot open.
    x,y,h=t.CP[2]
    z,e,p=-15.5,-9.95,h+.06
    ridge=y+.2
    west,east,north,south=-97.2,-89.3,116.2,109.5
    f=Front(t,west,ridge,W)
    n,s,d=ridge-north,ridge-south,east-west
    base(f,(n+s)/2,s-n,d,z,-19)
    f.block((n+s)/2,d/2,s-n,d,True)
    f.b(1,(n+s)/2,d/2,z,s-n,d,e-z)
    f.face(1,(n,0,e),(s,0,e),(0,0,p-.05),ao=24)
    k,m=n-.3,s+.3
    f.face(15,(k,-.26,e-.05),(0,-.26,p),(0,d-3.1,p),(k,d+.3,e-.05))
    f.face(15,(m,-.26,e-.05),(0,-.26,p),(0,d-3.1,p),(m,d+.3,e-.05))
    f.face(15,(k,d+.3,e-.05),(m,d+.3,e-.05),(0,d-3.1,p))
    for u in (k,m):
        f.face(4,(u,-.28,e-.2),(0,-.28,p-.16),(0,-.28,p),(u,-.28,e-.03))
        f.b(4,u,d/2,e-.2,.1,d+.56,.17)
    f.b(4,(k+m)/2,d+.3,e-.2,m-k,.1,.17)
    # The small gable over the north front.
    g=Front(t,-93.1,north,N)
    g.start()
    g.face(1,(-1.55,-.02,e),(1.55,-.02,e),(0,-.02,-8.72))
    for u in (-1.8,1.8):
        g.face(15,(u,-.28,e-.1),(0,-.28,-8.66),(0,3.6,-8.66),(u*.9,.5,e+.06))
        g.face(4,(u,-.3,e-.25),(0,-.3,-8.82),(0,-.3,-8.64),(u,-.3,e-.08))
    g=Front(t,(west+east)/2,north,N)
    g.window(-.37,-12,.75,1.65);g.window(-.2,-14.85,.75,1.85)
    f=f.offset((n+s)/2,0)
    f.window(-1.9,-12.05,.75,1.6)
    f.door(0,z,4)
    f.window(1.9,-14.85,.75,1.75)
    f.gallery(0,z,s-n,1.7,2.85,3,4)
    back=Front(t,east,(north+south)/2,E)
    for u in (-1.7,1.7):back.window(u,-14.85,.75,1.75);back.window(u,-12.05,.75,1.6)

def cottage(t):
    # S264. The ridge runs west from point 113. The north side in V has one
    # small opening high in the wall. The other sides are guesses.
    x,y,h=t.CP[113]
    z=-17.7
    f=Front(t,x-.27,y,E)
    base(f,0,6,7.3,z,-21)
    east,north,west,south=shell(f,6,7.3,z,-13.75,h-.03,24,4)
    north.window(-.1,-15.25,.6,.75,0,4,16,2,2,False)
    east.door(-1.3,z);east.steps(-1.3,0,z,1.3)
    east.window(1.3,z+.8,.78,1.6)
    for q in (east,west):q.window(0,-13.3,.7,1.2,0,4,16,2,2,False)
    for u in (-2,2):south.window(u,z+.8,.78,1.6)

def swept(t):
    # S265. X has the north gable with its pair of arched windows, V and X the
    # west gable, whose north slope sweeps down over a porch.
    x,y,h=t.CP[250]
    z,foot=-17.6,-23.6
    f=Front(t,x,78.8,N)
    north,west,south,east=prism(f,[(x+129.6,-12.1),(0,h-.1),(x+135.3,-13.6)],78.8-y-.27,z,foot,2)
    for X in (-131.85,-132.9):
        f.window(x-X,-13.5,.46,.95,0,4,16,1,2,False,'round')
    for u in (-1.2,1.2):north.window(u,z+.8,.75,1.6)
    south.door(.9,z);south.steps(.9,0,z,1.3);south.window(-1.3,z+.8,.78,1.6)
    for u in (-2.8,0,2.8):east.window(u,z+.8,.78,1.7,u==0)
    w=Front(t,-140.4,78.2,W)
    a,b,c,d=prism(w,[(-6.8,-16.1),(-5.1,-15.4),(-3.4,-14.1),(-1.7,-12.45),(0,-10.7),(3.2,-13.4)],5.1,z,foot,2,body=(-3.3,3.2))
    d.door(-.9,z);b.window(0,z+.8,.75,1.6)
    w.start()
    w.b(22,-4.95,2,-23.4,3.2,4,5.3,14)
    w.b(16,-4.95,2,-18.1,3.3,4.2,.16)
    w.block(-4.95,2,3.2,4)
    for v in (.1,2,3.9):w.b(4,-6.5,v,-17.95,.13,.13,1.95)
    for v in (-17.2,-17.65):
        w.b(4,-6.5,2,v,.07,3.9,.08);w.b(4,-4.9,.1,v,3.2,.07,.08)

def northeast(t):
    # S372. X fixes the north-west corner, the eaves and the openings of the
    # north front. The depth is that of the west side in X. U, after 1884,
    # and the plan of 1884 show a longer house.
    z,e=.8,6.7
    f=Front(t,46.9,53,W)
    west,south,east,north=shell(f,7,9.2,z,e,9.8,1,4,True)
    for sill,high in ((2.5,1.4),(5.1,1.3)):
        for u in (-2.86,-.77,1.43,3.73):north.window(u,sill,.7,high)
        for u in (-2.6,-.2,1.95):west.window(u,sill,.7,high)
        for u in (-1.9,1.9):east.window(u,sill,.7,high)
        for u in (-2.8,0,2.8):
            if u or sill>4:south.window(u,sill,.7,high)
    south.door(0,z);south.steps(0,0,z,1.4)

def north(t):
    """The houses north of Spring. They draw no random numbers."""
    first=len(t.footprints)
    for fn in (second,seneca,studio,cottage,swept,northeast):
        fn(t)
        t.rotate();t.chunk()
    t.refitted=t.refitted+t.footprints[first:]

def build(t):
    for name,fn in [('professor',professor),('row',row),('tall',tall),('yesler',yesler),('pioneer',pioneer),('hotel',hotel),('clock',clock)]:
        fn(t)
        t.rotate()
        t.chunk()
