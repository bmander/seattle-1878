"""Five site studies. Local metres, positive depth into a facade.
Use immutable Viewfinder points. All unmeasured surfaces remain conjectural.
"""
from math import atan2, hypot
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

def sixth(t):
    # F shows a tall white front under a low hipped roof, with one stack in
    # the middle. Point 186 is that stack. S, T and AL set the front near
    # x 140. The low south wing and the porch are in F too.
    x,y,h=t.CP[186]
    z,eave=9.45,15.95
    f=Front(t,140.,-244.85,W)
    a,b,c,d=shell(f,9.1,6.8,z,eave,17.6,1,4,True)
    for u in (-3.1,-.6,2.3):
        a.window(u,z+4,.85,1.6,u<-3)
        if u<2:a.window(u,z+.75,.85,1.75)
    for side in (b,d):
        for k in range(2):
            for u in (-1.8,1.8):
                if side is d or k:side.window(u,z+.75+k*3.25,.83,1.65)
    for k in range(2):
        for u in (-2.9,0,2.9):c.window(u,z+.75+k*3.25,.83,1.65)
    a.door(2.3,z)
    a.gallery(2.3,z,3.1,1.5,3.45,2)
    flue(f,0,x-140,19.2)
    wing=Front(t,140.3,-251.3,W)
    e,g,k,_=shell(wing,3.8,5,z-.6,11.95,13.6,1,4,True)
    e.window(0,z,.85,1.5)
    g.window(0,z,.85,1.5);k.window(0,z,.83,1.45)

def fourth(t):
    # F and Y show a long roof with a north gable, a hipped south end and a
    # covered way on the west. The 1884 plan gives the walls. It lies on a
    # steep lot, so the lower floor stands high above the west side.
    Y0,Y1=-200.95,-211.8
    depth,w=Y0-Y1,7.3
    z,eave,h=-6.4,-2.1,1.72
    f=Front(t,-47.75,Y0,N)
    f.start();f.block(0,depth/2,w,depth,True)
    a,b=f,f.offset(w/2,depth/2,E)
    c,d=f.offset(0,depth,N),f.offset(-w/2,depth/2,W)
    for q,l in ((a,w),(b,depth),(c,w),(d,depth)):
        q.wall(l,z,eave,1,4)
        if q is not a:
            q.start()
            q.b(4,0,-.2,eave-.2,l+.7,.42,.16)
    a.gable(w,eave,h-eave,4,1)
    f.start()
    X,back,end=w/2+.342,depth+.34,depth-2.7
    for s in (-1,1):
        f.face(15,(0,-.265,h),(0,end,h),(s*X,back,eave-.05),(s*X,-.265,eave-.122))
    f.face(15,(-X,back,eave-.05),(X,back,eave-.05),(0,end,h))
    f.line(21,(0,-.291,h),(0,end,h),.061,None,5)
    a.window(0,-1.6,.75,1.3,False,4,16,2,2)
    for u in (-2,2):a.window(u,z+.8,.85,1.7,u>0)
    for u in (-4,-1.5,1.5,4):b.window(u,z+.75,.85,1.7,u==-4)
    b.door(0,z)
    b.gallery(.3,z,8.6,1.45,3.5,4)
    for u in (-2,2):c.window(u,z+.75,.85,1.7)
    for u in (-3.6,-.8,1.6):d.window(u,z+.75,.85,1.7)
    flue(f,0,2.45,2.9);flue(f,0,8.35,3.05)
    # The low east wing is known from the plan alone.
    wing=Front(t,-40.1,-210.35,E)
    e,g,_,k=shell(wing,6.1,4,-6.4,-3.3,-1.9,1,4)
    e.window(0,-5.6,.85,1.6);k.window(0,-5.6,.83,1.6);g.window(0,-5.6,.83,1.6)

def presbyterian(t):
    # F gives the gable and the plain square tower at its northwest corner.
    # Point 334 is the peak and 335 the tower. The 1884 plan has the shape
    # and the small east end. S shows a wide round arch in the middle of the
    # front and a narrower one beside it. The doors and side windows are guesses.
    x,y,_=t.CP[334]
    z=t.land(x,y)+.32
    eave,h=-9.95,-4.12
    f=Front(t,-101.85,-247.25,W)
    a,b,c,d=shell(f,12.6,18.6,z,eave,h,2,4)
    a.door(0,z,4)
    a.steps(0,0,z,2.1)
    for u,w,top in ((-1.95,1.1,-9.95),(0,1.7,-9.2),(1.95,1.1,-9.95)):
        a.window(u,-12.1,w,top+12.1,False,4,16,2,4,False,'round')
    for side in (b,d):
        for u in (-5.6,-1.9,1.9,5.6):
            if side is b or u<5:side.window(u,z+1.2,1.05,2.7,False,4,16,2,4,False,'round')
    east=Front(t,-81.95,-247.25,E)
    e,g,_,k=shell(east,4.5,1.3,z,eave-.9,eave+.6,2,4)
    e.window(0,z+1.3,1,2.2,False,4,16,2,4,False,'round')
    # Four plain walls, a parapet and a sunken roof.
    top=-1.15
    tower=Front(t,-101.95,-239.25,W)
    w,l=3.5,3.55
    tower.start();tower.block(0,l/2,w,l,True)
    for q,span in ((tower,w),(tower.offset(w/2,l/2,E),l),(tower.offset(0,l,N),w),(tower.offset(-w/2,l/2,W),l)):
        q.wall(span,z,top,2,4)
        q.start();q.b(4,0,.04,top-.02,span+.16,.24,.1)
    tower.start()
    p=[(u*(w/2-.1),l/2+v*(l/2-.1),-2.1) for u,v in ((-1,-1),(1,-1),(1,1),(-1,1))]
    for q,r in zip(p,p[1:]+p[:1]):tower.face(15,q,r,(-.3,1.95,-2.04))
    tower.line(5,(w/2-.1,.1,top),(w/2-.1,.1,-.65),.1,.05)
    tower.window(0,z+1.1,.8,1.7,False,4,16,2,4,False)

def boards(t):
    # F looks across Front at a long shingle roof over old boards, with
    # three pale window frames. Point 242 is the southwest corner of the eave.
    x,y,_=t.CP[242]
    z,eave,h=-46.4,-43.78,-40.42
    w,l=8.24,12.2
    f=Front(t,x+.342+w/2,y-.02+.265,S)
    a,b,c,d=shell(f,w,l,z,eave,h,24,22)
    # The west side has upright boards, darker and lighter by turns.
    d.start(1)
    n=52
    for k in range(n):
        d.b([24,24,22,2,24][(k*7+k//5)%5],l*((k+.5)/n-.5),-.03,z,l/n-.03,.05,eave-z-.3,20+k%5)
    for u in (-2.2,.9,4.1):
        # The frames show across the bay, so they belong to the far mesh.
        d.start()
        d.b(2,u,-.05,z+.12,1.08,.12,2.2)
        d.window(u,z+.35,.68,1.75,False,2,2,2,4,False)
    for u in (-2,2):
        a.window(u,z+.6,.75,1.5,False,2,16,2,4,False)
        c.window(u,z+.6,.75,1.5,False,2,16,2,4,False)
    b.door(0,z,22)
    for u in (-3.5,3.5):b.window(u,z+.6,.75,1.5,False,2,16,2,4,False)
    a.start()
    a.b(5,0,-.06,eave+.9,.7,.08,.8)

def shoudy(t):
    # F shows a small white gable above the roofs of Second, with a slit
    # near the top. Point 255 is its peak. The lower walls are hidden there.
    x,y,_=t.CP[255]
    h=-33.27
    z=t.land(x+4,y)+.32
    f=Front(t,x+.265,y-.1,W)
    a,b,c,d=shell(f,5.3,9,z,-34.95,h,1,4)
    a.start()
    a.b(5,0,-.05,h-.95,.55,.08,.2)
    for k in range(2):
        for u in (-1.35,1.35):
            if k or u>0:a.window(u,z+.75+k*2.95,.82,1.6)
        for side in (b,d):
            for u in (-2.8,0,2.8):side.window(u,z+.75+k*2.95,.82,1.6,u>0 and k==0)
        for u in (-1.35,1.35):c.window(u,z+.75+k*2.95,.82,1.6)
    a.door(-1.2,z)
    a.steps(-1.2,0,z,1.4)

def build(t):
    for name,fn in [('professor',professor),('row',row),('tall',tall),('yesler',yesler),('pioneer',pioneer),('hotel',hotel),('clock',clock),
                    ('sixth',sixth),('fourth',fourth),('presbyterian',presbyterian),('boards',boards),('shoudy',shoudy)]:
        fn(t)
        t.rotate()
        t.chunk()
