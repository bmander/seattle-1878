"""Site studies. Local metres, positive depth into a facade.
Use immutable Viewfinder points. All unmeasured surfaces remain conjectural.
"""
from math import atan2, cos, hypot, pi, sin
from seattle.kit import kinds
from seattle.builders.residences import Front, shell, E, W, N, S
from seattle.builders import pioneer_place as place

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
    # AF, AG and AV, all before 1872. A long front under one roof, with three
    # open bays let into the middle and a gable at each end. The controls are
    # on the posts. AF gives the ends of the front, AV and AG eave and ridge.
    posts,w,h=baseline(t,286,300)
    wide,deep,recess=13.1,8.6,1.77
    z,eave,ridge=h-2.97,h+1.2,h+3.3
    front=posts.offset(-.05,0)
    f=posts.offset(-.05,recess)
    room=(wide-w-.3)/2
    front.start()
    front.block(0,deep/2,wide,deep,True)
    south=front.offset(wide/2,deep/2,E)
    back=front.offset(0,deep,N)
    north=front.offset(-wide/2,deep/2,W)
    for side in (south,north):
        side.wall(deep,z,eave,2,4)
        side.gable(deep,eave,ridge-eave,4,2)
        for x in (-2.2,1.9):side.window(x,z+.9,.86,1.61)
    back.wall(wide,z,eave,2,4)
    f.wall(w+.3,z,eave,2,4)
    for s in (-1,1):
        end=front.offset(s*(wide-room)/2,0)
        end.wall(room,z,eave,2,4)
        end.window(0,z+.8,.9,1.6,s<0,4,16,2,4,False)
        front.offset(s*(wide/2-room),recess/2,-s*E).wall(recess,z,eave,2,4)
        f.window(s*2.37,z+.76,.92,1.6,s<0,4,16,2,4,False)
        back.window(s*3.4,z+1.01,.87,1.45)
    # The band of wall over the open bays.
    front.start()
    front.b(2,0,.06,h-.08,w+.3,.16,eave-h+.08)
    front.start()
    u=wide/2+.27
    for v,y in ((-.34,deep/2),(deep+.34,deep/2)):
        front.face(15,(-u,v,eave-.12),(u,v,eave-.12),(u,y,ridge),(-u,y,ridge))
        front.face(16,(-u,v,eave-.15),(u,v,eave-.15),(u,y,ridge-.12),(-u,y,ridge-.12),ao=15)
        front.line(4,(-u,v,eave-.17),(u,v,eave-.17),.06,n=4)
        for x in (-u,u):front.line(4,(x,v,eave-.17),(x,y,ridge-.06),.06,n=4)
    f.start()
    f.b(22,0,-recess/2,z-.218,w+.3,recess,.213)
    f.start(1)
    for j in range(4):
        front.start(1)
        front.b(4,w*(j/3-.5)+.05,0,z,.15,.15,h-z)
        front.b(4,w*(j/3-.5)+.05,0,h-.2,.24,.24,.12)
    f.door(0,z)
    front.steps(0,0,z,1.52)
    flue(front,-2,deep/2,h+3.95)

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
    # Its floor is a guess, and stands clear of the lawn, which is at 1.3 here.
    low=Front(t,2.6,y-6.95,S)
    base=1.36
    e,g,_,k=shell(low,8.4,5.2,base,3.9,4.95,1,4)
    for u in (-2.6,2.6):e.window(u,base+.6,.83,1.5)
    e.door(0,base)
    for side in (g,k):side.window(0,base+.6,.83,1.5)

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

def fittings(f,*pieces):
    """Draw pieces of kit.py on a front, or on another wall at "on"."""
    for p in pieces:
        x,y,turn=p.get('on',(0,0,0))
        kinds[p['kind']].draw(f.offset(x,y,turn*pi/180),p)

def crossgable(f,u,wide,eave,peak,deep,paint=1):
    # A gable flush with the wall under it. Its ridge meets the slope behind.
    fittings(f,dict(kind='gable',on=[u,0,0],x=[-wide/2,wide/2],y=[-.03,deep],eave=eave,ridge=peak,
                    lap=.2,ends=0,over=.22,gable=paint))

def clock(t):
    # S looks straight at the front: 6.5 m under a box cornice with a small
    # pediment, two tall sash and a narrow door between them. The clock of G,
    # C and H hangs at the south corner. No business name assumed.
    x,y,h=t.CP[316]
    z,top=t.land(x+3.18,y)+.31,-38.95
    mid=-437.15
    f=Front(t,x+3.18,mid,W)
    a,b,c,d=shell(f,6.5,12.7,z,top-1.1,top-.5,1,4,True)
    a.start()
    a.b(1,0,.03,top-1.3,6.5,.2,1.2)
    fittings(a,dict(kind='cornice',x=[-3.25,3.25],top=top,out=.42,high=.34,brackets=4,drop=.45,end=.12))
    a.start()
    a.face(4,(-.95,-.3,top),(.95,-.3,top),(0,-.3,top+.72))
    a.face(15,(-1.02,-.36,top),(0,-.36,top+.8),(0,.3,top+.8),(-1.02,.3,top))
    a.face(15,(1.02,-.36,top),(0,-.36,top+.8),(0,.3,top+.8),(1.02,.3,top))
    for u in (-2.16,2.06):a.window(u,-43.12,.72,2.05,False,4,16,2,4)
    # The door to the balcony has a light above it and two narrow panes.
    a.start()
    a.b(5,.05,-.05,-43.7,.86,.1,2.66)
    a.b(12,.05,-.1,-43.68,.74,.06,1.98)
    a.start(1)
    for u in (-.45,.55):a.b(4,u,-.1,-43.7,.12,.16,2.7)
    a.b(4,.05,-.12,-41,1.3,.24,.14);a.b(4,.05,-.1,-41.72,.9,.14,.12)
    for u in (-.1,.2):a.b(46,u,-.15,-43.05,.13,.02,1.2)
    a.door(.06,z,4,True)
    for u in (-2.02,2.02):a.window(u,z+.45,1.75,2.3,u<0,4,16,3,2,False)
    for side in (b,d):
        for k in range(2):
            for u in (-4.76,-1.79,1.79,4.76):side.window(u,z+.68+4.4*k,.98,1.87)
    # The walk is covered by a flat deck. Crossed rails close its north part.
    deck=-43.95
    fittings(a,dict(kind='awning',x=[-3.3,3.3],top=deck,out=2.59,rise=.06,foot=z-.05,posts=2,paint=16))
    a.start()
    a.block(0,-1.3,6.5,2.59)
    a.b(22,0,-1.3,z-.23,6.5,2.59,.21)
    for u in (-3.2,-1.15):a.b(4,u,-2.5,deck,.1,.1,.8)
    for v in (.06,.7):a.b(4,-2.18,-2.5,deck+v,2.1,.09,.09)
    for p,q in ((.12,.68),(.68,.12)):
        for k in range(2):a.line(4,(-3.15+k,-2.5,deck+p),(-2.15+k,-2.5,deck+q),.035)
    # A pale cloth or board hangs from the edge.
    a.b(2,.35,-2.66,deck-1.45,2.75,.05,1.4)
    u=mid-y
    a.line(5,(u,-.04,h+1.22),(u,-3.18,h+1.22),.053)
    a.line(5,(u,-.04,h+1.95),(u,-2.94,h+1.22),.032)

def columbia(t):
    # S213. S and T agree on a long roof from north to south, a steep gable in
    # its middle and a veranda recessed under the eave. They put the south end
    # of the ridge 1.2 m from point 97. The rear is not seen.
    p,z,e,band=-2.6,-10.75,-6.2,-7.4
    f=Front(t,4.1,-452.75,W)
    half,deep,back=5.4,6.2,1.75
    f.block(0,deep/2,2*half,deep,True)
    fittings(f,dict(kind='walls',x=[-half,half],y=[back,deep],z=[z,e],paint=1),
        dict(kind='walls',x=[-half,half],y=[0,back],z=[band,e],paint=1,footing=False),
        dict(kind='walls',x=[-half,-half+.95],y=[0,.12],z=[z,band],paint=1,footing=False),
        dict(kind='gable',on=[-half,deep/2,-90],x=[-deep/2,deep/2],y=[0,2*half],eave=e-.1,ridge=p,lap=.25,over=.3))
    crossgable(f,.3,4.4,e,p-.12,3.05)
    f.start()
    f.b(16,0,back/2,z-.2,2*half,back,.2);f.b(22,0,.06,z-3.4,2*half,.1,3.2)
    f.line(4,(.3,-.2,p-.2),(.3,-.2,p+.75),.05)
    for u in (-2.2,.3,2.8,half-.1):f.b(4,u,.1,z,.15,.15,band-z)
    f.window(.3,e+.35,.85,1.5,False,4,16,2,2,False)
    wall=f.offset(0,back)
    for u in (-3.3,-1.2,2,4.2):wall.window(u,z+.6,.85,1.75,u==2)
    wall.door(.4,z)
    f.steps(.4,0,z,1.5)
    for side in (E,W):
        end=f.offset(half if side==E else -half,deep/2,side)
        end.window(0,z+.8,.85,1.7);end.window(0,e+.5,.75,1.2,False,4,16,2,2,False)
    rear=f.offset(0,deep,N)
    for u in (-3.4,0,3.4):rear.window(u,z+.8,.85,1.7)

def burnett(t):
    # S214. S, T and AL show the west gable over a dark veranda, and a wing
    # running north with its own porch. Point 12, solved mostly from earlier
    # views, is 5 m to the west and 16 px off in S.
    x,y=.3,-388.7
    p,z,e=-5.8,-11.8,-8.2
    f=Front(t,x,y,W)
    a,b,c,d=shell(f,5.8,9.5,z,e,p,1,4)
    a.window(0,e+.25,.8,1.25,False,4,16,2,2,False)
    a.door(.1,z)
    for u in (-2,2):a.window(u,z+.6,.85,1.75,u>0)
    fittings(a,dict(kind='awning',x=[-2.9,2.9],top=-9.15,out=1.9,rise=.4,foot=z,posts=4))
    a.start();a.b(22,0,-.95,z-.22,5.8,1.9,.2);a.b(22,0,-1.8,z-3,5.8,.1,2.8);a.block(0,-.95,5.8,1.9)
    a.steps(.1,-1.9,z,1.5)
    for side in (b,d):
        for u in (-2.9,0,2.9):
            if side is b or u>-2:side.window(u,z+.8,.85,1.7)
    c.window(0,z+.8,.85,1.7)
    flue(f,0,6.6,p+1)
    wing=Front(t,x+4.4,y+7.71,N)
    g,h,_,k=shell(wing,5,4.8,z,-8.6,-6.9,1,4)
    g.window(0,z+.8,.85,1.7)
    h.window(0,z+.8,.85,1.7,True)
    fittings(h,dict(kind='awning',x=[-2.2,2.2],top=-9.5,out=1.6,rise=.35,foot=z,posts=3))
    h.start();h.b(22,0,-.8,z-.22,4.4,1.6,.2);h.block(0,-.8,4.4,1.6)

def upper(t):
    # S215. S shows the west gable with one attic sash, a stack behind the peak
    # and a long low range to the south. T and AL add the small north gable.
    x,y,p=t.CP[214]
    z,e=-18.6,-14.2
    f=Front(t,x+.25,y,W)
    a,b,c,d=shell(f,5.8,10.5,z,e,p,1,4)
    a.window(0,e+.45,.9,1.8,False,4,16,2,4)
    for u in (-1.6,1.9):a.window(u,z+1.2,.85,1.8,u<0)
    a.door(.3,z);a.steps(.3,0,z,1.4)
    for u in (-3.6,-.9):b.window(u,z+1.2,.85,1.8)
    for u in (-3,3):d.window(u,z+1.2,.85,1.8)
    c.window(0,z+1.2,.85,1.8)
    crossgable(f.offset(-3.35,5.6,W),0,5.6,e,p-.15,3.3)
    fittings(f,dict(kind='walls',on=[-3.35,5.6,-90],x=[-2.8,2.8],y=[0,.44],z=[z,e],paint=1))
    flue(f,0,2.1,p+1.9)
    low=Front(t,x+6.75,y-2.9,S).offset(0,-10.7)
    g,h,_,k=shell(low,6,10.69,z-.6,-16.2,-12.9,1,4)
    g.window(0,z,.85,1.4)
    for u in (-3.4,0,3.4):k.window(u,z,.85,1.35,u==0)
    h.window(-2,z,.85,1.35);h.door(2,z-.6)

def posts(t):
    # S216. P, AG, AD and AM show one white house before 1878: a long roof, a
    # small gable over a veranda and the wide south gable. Their lines do not
    # meet well. This is the middle of them. The photographs put the roof 1.5 m
    # higher over this ground, which would leave the house on tall posts.
    f=Front(t,-160.6,-477.6,W)
    z=t.land(-159,-477.6)+2.4
    e,p=z+3.6,z+6.4
    half,deep=4.7,5.6
    f.block(0,deep/2,2*half,deep,True)
    fittings(f,dict(kind='walls',x=[-half,half],y=[0,deep],z=[z,e],paint=1),
        dict(kind='gable',on=[-half,deep/2,-90],x=[-deep/2,deep/2],y=[0,2*half],eave=e-.1,ridge=p,lap=.25,over=.3))
    crossgable(f,-.6,3,e,p-.1,2.75)
    f.window(-.6,e+.3,.6,1.2,False,4,16,2,2,False)
    f.door(-.6,z)
    for u in (-3.2,2.4):f.window(u,z+.6,.85,1.75)
    fittings(f,dict(kind='awning',x=[-half,half-2.2],top=z+2.5,out=1.8,rise=.35,foot=z,posts=4))
    f.start();f.b(22,-1.1,-.9,z-.22,2*half-2.2,1.8,.2);f.b(22,-1.1,-1.72,z-3,2*half-2.2,.1,2.8)
    f.block(-1.1,-.9,2*half-2.2,1.8)
    f.steps(-.6,-1.8,z,1.4)
    south=f.offset(half,deep/2,E)
    south.window(0,e+.35,.95,1.15,False,4,16,2,2,False)
    for u in (-.9,1.2):south.window(u,z+.7,.75,1.65)
    rear=f.offset(0,deep,N)
    for u in (-2.4,2.4):rear.window(u,z+.7,.85,1.7)

def belowthird(t):
    # S429. The white gable of S and T, with a low dark roof in front. Point 99
    # was solved from views of 1865 to 1877 that show boards and a barn door,
    # 3.5 m to the east. The rear and the openings under the roof are guesses.
    f=Front(t,-141.7,-456.5,W)
    z,e,p=-33.2,-30.3,-26.35
    a,b,c,d=shell(f,6.6,8,z,e,p,1,4)
    a.window(0,e+1.1,.6,.9,False,4,16,2,2,False)
    fittings(f,dict(kind='lean',x=[-4.55,3],y=[-1.9,-.02],front=-31.3,back=-30.55,base=z-.4,gable=16))
    f.block(-.78,-.95,7.55,1.88)
    porch=f.offset(0,-1.9)
    porch.door(.3,z)
    porch.window(-2.4,z+.7,.7,.9,False,4,16,2,2,False)
    for side in (b,d):
        for u in (-2,1.8):side.window(u,z+.8,.8,1.5)

def elephant(t):
    # S082. S shows five narrow sash in a row, a pale band under them and the
    # sign at the upper left. The shops below are behind the deck of the walk.
    x,y,top=t.CP[172]
    mid,wide=-427.35,12.75
    # A and G put the wall 0.4 m farther back and give the cornice its depth.
    f=Front(t,x+.8,mid,W)
    z=t.land(x+.8,mid)+.43
    fittings(f,dict(kind='walls',x=[-wide/2,wide/2],y=[0,9],z=[z,top-.75],paint=1))
    f.block(0,4.5,wide,9,True)
    f.start()
    f.face(15,(-wide/2,0,top-.2),(wide/2,0,top-.2),(wide/2,9.2,top-.75),(-wide/2,9.2,top-.75))
    f.b(1,0,.05,top-.8,wide,.3,.8)
    for u in (-wide/2+.05,wide/2-.05):
        f.face(1,(u,0,top-.75),(u,9,top-.75),(u,0,top-.2))
    # The surveyed corner is the north end of the crown.
    fittings(f,dict(kind='cornice',x=[-(y-mid),wide/2],top=top,out=.8,high=.4,brackets=7,drop=.55))
    # G reads the board over the two south windows.
    f.start()
    f.b(1,3.9,-.06,-40.9,4.5,.08,.5)
    t.bins[t.tile][2].append(['GROCERIES',*f.xy(3.9,-.12),-40.65,'S',4.1,.4,f.a])
    f.b(4,0,-.06,-44.3,wide,.12,.55)
    for v in (-423.55,-425.65,-427.73,-429.82,-431.91):f.window(mid-v,-42.95,.72,1.6,v<-429,4,16,2,4,False)
    fittings(f,dict(kind='awning',x=[-wide/2,wide/2],top=-44.35,out=2.7,rise=.2,foot=z-.05,posts=5,paint=16))
    f.start()
    f.block(0,-1.3,wide,2.6);f.b(22,0,-1.3,z-.23,wide,2.6,.21)
    for u in (-4.6,-1.7,1.7,4.6):f.window(u,z+.5,2.1,2.2,u>0,4,16,3,2,False)
    f.door(0,z,4,True)
    rear=f.offset(0,9,N)
    for u in (-4,0,4):
        for v in (z+.8,-42.9):rear.window(u,v,.85,1.6)

def shed(t):
    # S065. The west gable faces the bay in S: a loft door with a small light
    # beside it, and a wide door between two windows. The walls stay in shed.py, next to this one.
    f=Front(t,-364.3,-436.17,W)
    fittings(f,dict(kind='opening',x=[-.67,.64],z=[-49.8,-47.47]),
        dict(kind='opening',x=[-.87,.8],z=[-53.37,-50.55]),
        dict(kind='windows',at=[-2.14],sill=-48.68,high=.62,wide=.66,panes=[2,2]),
        dict(kind='windows',at=[-2.1,2.02],sill=-52.36,high=1.8,wide=.9,panes=[4,4]))
    f.start()
    f.b(16,-.015,-.06,-49.76,1.24,.04,2.26);f.b(16,-.035,-.06,-53.33,1.58,.04,2.74)
    f.start(1)
    for z,h,w in ((-49.76,2.26,1.24),(-53.33,2.74,1.58)):
        f.b(5,-.02,-.085,z,.03,.02,h)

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
    # A looks along the west eave. It is 0.4 m lower than the first estimate
    # at its near end, and the wall goes down past the walk into the lot.
    z,eave,h=-46.9,-44.02,-40.6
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
    # The bank covers the sill, and the eave leaves the door this much room.
    b.door(0,z+.16,22)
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

# North of Spring. The houses below were refitted to V, W, X and Y, with the
# lots of 1884. These footprints of the earlier versions, and the envelopes
# they had, still steer the seeded planting, so no other tree moves.
RETIRED=[(-232.73048,137.77062,8.8,11.4,3.14159),(-236.77471,-9.94116,13.8,17.55,3.14159),
         (-97.22696,105.86489,7.35,12.4,3.14159),(-125.92748,109.23963,7.1,9.3,3.14159),
         (-131.92781,72.07405,8.3,8.61,0),
         (-190.60977,298.91235,5.11097,6.94417,-1.61791),(-185.27061,298.66061,4.75097,3.72,-1.61791),
         (-91.80915,162.49522,7.244,13.01,-1.5708),(-95.92315,154.35122,6.518,12.842,-1.5708),
         (-94.44215,158.24172,1.285,7.654,-1.5708),(-262.1177,335.56703,6.46335,10.56,3.14159),
         (-247.92667,425.93068,10.33,13.09,0)]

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
    # S262, the house of John Suffern. G looks at the south front, W at the
    # back. A photograph from the corner of Seneca, taken before 1880, has the
    # east front: two windows, the door with its side lights at the north end,
    # and a porch with four posts and fretwork over the whole width.
    z,e=-31.15,-24.75
    f=Front(t,-238.5,-24.1,W)
    west,south,east,north=shell(f,7.8,9.3,z,e,-22.75,1,4,True,True,ridge=4.4)
    for i,x in enumerate((-237.4,-235.2,-232.85,-230.5)):
        for k,(sill,high) in enumerate(((-30.45,1.85),(-27.2,1.65))):
            south.window(x+233.85,sill,.72,high,(i,k)==(2,0),4,16,2,4)
    north.window(1.65,-27.1,.75,1.75)
    for u in (-2.7,0,2.45):east.window(u,-27.2,.75,1.65,0,4,16,2,4)
    for u in (-2.7,0):east.window(u,z+.75,.78,1.95,0,4,16,2,4)
    east.door(2.45,z,4,True)
    for u in (1.58,3.32):east.window(u,z+.6,.28,1.85,0,4,16,1,3,False)
    east.gallery(0,z,7.5,1.8,2.95,3,stairs=2.45)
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
    for name,fn in [('professor',professor),('row',row),('tall',tall),('yesler',yesler),('pioneer',pioneer),('hotel',hotel),('clock',clock),
                    ('sixth',sixth),('fourth',fourth),('presbyterian',presbyterian),('boards',boards),('shoudy',shoudy),
                    ('columbia',columbia),('burnett',burnett),('upper',upper),('posts',posts),('belowthird',belowthird),
                    ('elephant',elephant),('shed',shed)]:
        fn(t)
        t.rotate()
        t.chunk()
