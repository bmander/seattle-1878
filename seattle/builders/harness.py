"""Mill south side. Rail 182 constrains the downhill end of the gallery.
All dimensions in metres. See fit_harness.py for image and plan checks.
"""
from math import pi,ceil
from seattle.builders.pioneer_place import world, angle, local

# Fit the corner near point 182 along the close L sightline. The longer
# baseline to K fixes its depth. Keep the actual survey mark immutable.
RAIL_OFFSET=(-.72,-.22,.012)
WIDTH=5.92
BAYS=4
DEPTH=13.8
REACH=2.07
RETURN=1.86
POST_INSET=.126
DECK_DROP=.765
FASCIA=.19
TOP=-37.54

def corner(point):
    u,v=local(*point[:2])
    a,b,c=RAIL_OFFSET
    return u+a,v+b,point[2]+c

def lots(point):
    u,v,_=corner(point)
    # The three-window front is across the alley to the west.
    return {'S148':(145.36,-10.09,7.94,16.55),
            'S149':(u+WIDTH,v-REACH,WIDTH,DEPTH)}

def footprint(part):
    x,y,w,d=part
    return [round(float(n),5) for n in (*world(x-w/2,y-d/2),w,d,angle+pi)]

def build(t,frame,register,barrier,glass,entry,lettering):
    u,v,rail=corner(t.CP[182])
    deck=rail-DECK_DROP
    B,F=t.box,t.face
    def beam(m,a,b,r):t.pole(m,a,b,r,None,4)
    # The gallery continues out of frame to the left in L. The dark
    # clapboard wall behind the signs belongs to the next front downhill.
    for key,(east,north,w,d) in lots(t.CP[182]).items():
        gallery=key=='S149'
        x,y=frame(east,north,pi)
        mid=x+w/2
        floor,top=(-46.55,TOP) if gallery else (-48.29,-41.48)
        register(mid,y+d/2,w,d,'Harness shop' if gallery else 'Mill Street · three-window front')
        B(22,mid,y+d/2,floor-2,w,d,2)
        B(22,mid,y+d/2,floor,w,d,top-floor-.67)
        B(2,mid,y-.05,floor,w,.12,top-floor)
        B(4,mid,y-.12,top-.22,w+.14,.27,.22)
        B(4,mid,y-.1,top-.58,w,.16,.086)
        # Low pitched roof behind the false front.
        for a in [x-.12,x+w+.12]:
            F(15,(a,y,top-.72),(a,y+d+.18,top-.72),(mid,y+d+.18,top-.08),(mid,y,top-.08))
        F(22,(x,y+d,top-.72),(x+w,y+d,top-.72),(mid,y+d,top-.08))
        for a in [x+.06,x+w-.06]: B(4,a,y-.131,floor,.13,.118,top-floor)
        sill=deck if gallery else -45.69
        B(4,mid,y-.15,sill-.14,w,.15,.15)
        for j in range(3):
            a=x+w*(j+.5)/3
            if j==1:
                entry(a,y-.135,floor,2.72 if gallery else 2.43)
                if gallery:
                    entry(a,y-.135,deck,2.48)
                    continue
            else:
                glass(a,y-.148,floor+.36,w/3-.51,2.22 if gallery else 1.96,6,4,True)
            glass(a,y-.145,sill+.65,.95 if gallery else .90,1.81 if gallery else 1.54,6)
        if not gallery:
            B(24,x-.035,y+d/2,floor+.66,.1,d,.057)
        else:
            for j in range(2):
                B(22,mid,y-.18-.295*j,floor-.16*(j+1),1.5,.31,.156)

    # Local x now increases uphill. Keep the outer crest and its X rails
    # resident, since K sees almost nothing except the short west return.
    x,y=frame(u,v)
    def board(a,b,h,depth,mat=4):
        ax,ay=a; bx,by=b
        B(mat,x+(ax+bx)/2,y+(ay+by)/2,h,abs(bx-ax)+.066,abs(by-ay)+.066,depth)
    def panel(a,b):
        ax,ay=a; bx,by=b
        board(a,b,rail-.042,.054)
        board(a,b,deck+.098,.06)
        for z,h in [(deck+.134,rail-.025),(rail-.025,deck+.134)]:
            beam(4,(x+ax,y+ay,z),(x+bx,y+by,h),.036)
    B(22,x+WIDTH/2,y-REACH/2,deck-FASCIA,WIDTH+.1,REACH,FASCIA)
    B(4,x+WIDTH/2,y+.01,deck-FASCIA,WIDTH+.145,.105,FASCIA)
    pitch=WIDTH/BAYS
    for i in range(BAYS+1):
        dx=i*pitch
        if i:panel((dx-pitch,0),(dx,0))
        # Slender supports are recessed a little behind the fascia.
        foot=walk_z(u+dx,u)
        B(24,x+dx,y-POST_INSET,foot-.16,.093,.095,deck-foot+.1)
        barrier(x+dx,y-POST_INSET,.10,.10)
        B(4,x+dx,y,deck,.076,.076,rail-deck+.065)
        B(4,x+dx,y,rail+.058,.118,.118,.048)
        B(16,x+dx,y-REACH/2,deck-.28,.092,REACH,.085)
    for dx in (0,WIDTH):
        panel((dx,0),(dx,-RETURN))
        B(4,x+dx,y-RETURN,deck,.082,.082,rail-deck+.06)
        for z in (deck+.098,rail-.04):board((dx,-RETURN),(dx,-REACH),z,.05)
        B(4,x+dx,y-REACH/2,deck-FASCIA,.104,REACH,FASCIA)
    # Both blades face the approaching camera. The dental board hangs
    # beyond the post. The pale, pointed harness board crosses below it.
    x,y=frame(u,v,pi/2)
    B(16,x+.625,y-.14,deck+.23,1.78,.056,.058)
    for a in [.43,1.35]:
        B(5,x+a,y-.14,deck+.04,.022,.028,.24)
    B(16,x-.075,y-.14,deck-.211,1.91,.075,.053)
    for label,mid,z,w,h,m in [('J. S. MAGGS · DENTIST',.903,deck-.098,1.116,.468,13),
                              ('SADDLERY & HARNESS',-.04,deck-.68,1.96,.246,4)]:
        B(m,x+mid,y-.14,z-h/2,w,.065,h)
        # Clear both sides of the quantized backing even at grazing angles.
        for side,rot in [(-1,'S'),(1,'N')]:
            lettering(label,x+mid,y-.14+side*.060,z,w,h,rot)
        if label=='SADDLERY & HARNESS':
            for a in [-.83,.72]:
                B(5,x+a,y-.14,z+.12,.02,.025,.335)
            for dy in [-.033,.033]:
                end=x+mid+w/2
                F(4,(end,y-.14+dy,z-h/2),(end+.14,y-.14+dy,z),(end,y-.14+dy,z+h/2))

    # Planks cross the alley. Ground, sign and collision data are all
    # switched out with the other Mill storefronts in the Lava Beds view.
    x,y=frame(u,v)
    lo,hi=145.36,u+WIDTH+.20
    back,front=-10.12,-7.02
    n=ceil((hi-lo)/.26)
    for j in range(n):
        a,b=lo+(hi-lo)*j/n,lo+(hi-lo)*(j+1)/n-.008
        p,q=x+a-u,x+b-u
        h,k=walk_z(a,u),walk_z(b,u)
        F(22,(p,y+back-v,h),(q,y+back-v,k),(q,y+front-v,k),(p,y+front-v,h))
        F(16,(p,y+front-v,h),(q,y+front-v,k),(q,y+front-v,k-.18),(p,y+front-v,h-.18))
    return [lo,hi,back,front,walk_z(lo,u),walk_z(hi,u)]

def walk_z(a,u):
    return -47.07+.077*(a-u)
