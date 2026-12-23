"""S143, probable livery on the Occidental triangle. Metres from peak 276.
Local x runs across the west gable towards Mill, y along the ridge.
"""
from math import radians, pi, sin, cos
from seattle.builders.pioneer_place import angle

# Roof outside edges, rounded from fit_hotel_stable.py. The crossed
# rectangle on the later map sets the approximate depth of the walls.
YAW, SPAN, LENGTH, DROP = 30.5, 9.78, 13.5, 4.92
SPIN=radians(YAW)-pi/2
WIDTH,DEPTH=8.94,13.0
FLOOR=-47.52
NAME='Probable livery behind the Occidental'

def footprint(pt):
    r=angle+SPIN
    return [round(n,5) for n in (pt[0]-sin(r)*LENGTH/2,pt[1]+cos(r)*LENGTH/2,WIDTH,DEPTH,r)]

def build(t,frame,register,barrier,peak):
    u,v,ridge=peak
    x,y=frame(u,v,SPIN)
    B,F=t.box,t.face
    half=WIDTH/2
    front=y+(LENGTH-DEPTH)/2
    back=front+DEPTH
    mid=(front+back)/2
    def top(offset):
        return ridge-abs(offset)*DROP/(SPAN/2)
    eave=top(half)
    register(x,mid,WIDTH,DEPTH,NAME)
    # Pale enclosed undercroft in J. In AG the earlier supports are open.
    B(24,x,mid,-51.4,WIDTH,DEPTH,FLOOR+51.4)
    B(16,x,mid,FLOOR-.14,WIDTH+.14,DEPTH+.14,.17)
    # Vertical boards run right up to the verge. Use the plain brown
    # finish so horizontal clapboard seams do not show between battens.
    for end in (front,back):
        for j in range(40):
            a,b=(j-20)*WIDTH/40,(j-19)*WIDTH/40
            F(14,(x+a,end,FLOOR),(x+b,end,FLOOR),(x+b,end,top(b)),
              (x+a,end,top(a)),ao=19+(j*37%11))
    for X in (x-half,x+half):
        for j in range(56):
            a,b=front+j*DEPTH/56,front+(j+1)*DEPTH/56
            F(14,(X,a,FLOOR),(X,b,FLOOR),(X,b,eave),(X,a,eave),ao=18+(j*37%11))
    for sign in (-1,1):
        X=x+sign*SPAN/2
        F(15,(x,y,ridge),(x,y+LENGTH,ridge),(X,y+LENGTH,ridge-DROP),(X,y,ridge-DROP))
        B(16,X,mid,ridge-DROP-.115,.105,LENGTH,.125)
        for end in (y,y+LENGTH):
            t.pole(16,(x,end,ridge-.06),(X,end,ridge-DROP-.06),.084,None,4)
    # The main silhouette, west door and single small sash must survive
    # at the distances of J and the two early panoramas.
    door=x-.43
    B(5,door,front-.055,FLOOR,1.07,.12,2.18)
    B(13,door,front-.13,FLOOR+.04,.95,.05,2.10)
    for a in (-.55,.55):B(24,door+a,front-.14,FLOOR,.105,.12,2.26)
    B(24,door,front-.15,FLOOR+2.18,1.27,.13,.11)
    win=x+3.06
    sill=FLOOR+1.33
    B(2,win,front-.095,sill-.075,.97,.18,1.09)
    F(6,(win-.4,front-.20,sill),(win+.4,front-.20,sill),
      (win+.4,front-.20,sill+.94),(win-.4,front-.20,sill+.94),uv=True)
    B(24,win,front-.21,sill-.085,1.05,.2,.09)
    for dx in [-.133,.133]:B(4,win+dx,front-.22,sill,.034,.04,.94)
    B(4,win,front-.22,sill+.45,.8,.055,.05)
    # A short stair descends to the left in AG. Return the landing on
    # posts to keep the gate and the yard below clear.
    deck=front-.73
    B(22,door,deck,FLOOR-.13,1.49,1.46,.13)
    for dx in [-.62,.62]:B(16,door+dx,front-1.34,-50.25,.14,.14,FLOOR+50.25)
    for j in range(12):
        B(22,door-.89-j*.293,deck,FLOOR-.17*(j+1)-.09,.315,1.24,.092)
    for dy in [-.50,.50]:
        t.pole(16,(door-.72,deck+dy,FLOOR-.16),(door-4.29,deck+dy,FLOOR-2.24),.112,None,4)
    barrier(door-1.76,deck,4.98,1.46)
    # Vertical board joints and narrow cover strips. J shows roughly
    # twenty strips between the door and the southeast verge.
    for i in range(-19,20):
        dx=i*WIDTH/40
        z=FLOOR
        if abs(x+dx-door)<.6:z+=2.29
        if abs(x+dx-win)<.51:
            B(22,x+dx,front-.029,z,.039,.065,sill-z-.10)
            z=sill+1.02
        B(22,x+dx,front-.029,z,.039,.065,top(dx)-z-.04)
    t.chunk(x,y,1)
    for i in range(-19,20):
        dx=i*WIDTH/40
        if abs(dx)>1.62:B(16,x+dx,back+.03,FLOOR,.045,.065,top(dx)-FLOOR-.04)
    for sign in (-1,1):
        for j in range(1,56):
            B(16,x+sign*(half+.028),front+j*DEPTH/56,FLOOR,.067,.044,eave-FLOOR)
        for end in (front,back):B(22,x+sign*half,end,-51,.145,.15,eave+51)
    # Broad doors at the uphill end are inferred from the stable use.
    for sign in [-1,1]:
        X=x+sign*.8
        B(22,X,back+.04,FLOOR-.22,1.57,.12,3.12)
        for z in [FLOOR+.03,FLOOR+2.57]:B(16,X,back+.125,z,1.57,.08,.12)
        t.pole(16,(X-sign*.73,back+.13,FLOOR+.09),(X+sign*.73,back+.13,FLOOR+2.58),.076,None,4)
    B(16,x,back+.1,FLOOR+2.9,3.56,.22,.19)
    for dx in (-1.68,1.68):B(16,x+dx,back+.08,FLOOR-.3,.16,.21,3.27)
    # Lighter lower boards below the loft, including a boarded opening in J.
    for dx in (-3.5,-1.3,1.25,3.38):
        B(24,x+dx,front-.032,-50.6,.107,.09,3)
    B(20,x+2.3,front-.077,-50.25,1.9,.075,2.35)
    for z in [-49.85,-48.22]:B(22,x+2.3,front-.144,z,1.9,.069,.09)
    t.chunk()
