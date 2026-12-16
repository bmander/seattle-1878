"""First Hill, site S005. Offsets in the Third Avenue grid from chimney 249."""
from fit_house5 import fit, floor, overhang, rake, glass, features

dims = fit()
cap, north, south, half, rise, spacing, upper, lower = dims
span = half-overhang
cy = (north-south)/2
depth = north+south-2*rake
ridge, eave = -cap, -cap-rise


def grade(x,y,h,anchor):
    # Estimated yard. Meet Third on the uphill side without changing the
    # carriageway. Leave more of the timber skirt exposed toward the water.
    u,v = x-anchor[0],y-anchor[1]
    t = min(1,(u+24)/16,(13-u)/8,(19-abs(v))/11)
    if t <= 0:
        return h
    bench = anchor[2]+floor-.55+.064*u+.016*v
    return h + max(0,bench-h)*t*t*(3-2*t)


def build(t):
    X,Y,Z = t.CP[249]
    wall, trim, wood, dark = 1,4,16,5
    def box(m,x,y,z,w,d,h):
        t.box(m,X+x,Y+y,Z+z,w,d,h)
    def face(m,*pts,**opts):
        t.face(m,*[(X+x,Y+y,Z+z) for x,y,z in pts],**opts)
    def level(n):
        t.chunk(X,Y,n)

    level(0)
    t.footprints.append([X,Y+cy,2*span,depth,0])
    t.block(X,Y+cy,2*span,depth)
    box(22,0,cy,floor-2.8,2*span-.12,depth-.12,2.8)
    box(wood,0,cy,floor-.22,2*span+.08,depth+.08,.22)
    shoulder = eave + rise*overhang/half
    box(wall,0,cy,floor,2*span,depth,shoulder-floor)
    for sign in (-1,1):
        x = sign*half
        face(15,(0,-south,ridge),(0,north,ridge),(x,north,eave),(x,-south,eave),ao=31)
        box(dark,x-sign*.15,cy,eave-.12,.33,north+south,.13)
        box(trim,x,cy,eave-.15,.092,north+south+.08,.17)
    box(wood,0,cy,ridge-.055,.14,north+south+.05,.08)
    # Brick shaft and two corbelled courses. Keep a vertex at the measured cap.
    box(17,0,0,ridge-.42,.49,.54,cap+.29)
    box(17,0,0,-.21,.57,.61,.08)
    box(17,0,0,-.13,.65,.68,.13)
    flue = [(-.15,-.17),(.15,-.17),(.15,.17),(-.15,.17)]
    for i,(x,y) in enumerate(flue):
        face(dark,(0,0,0),(*flue[i-1],.009),(x,y,.009))

    # Both gables carry a pair of sashes at each level. The upper pair
    # crosses the eave line. Keep the east clapboard return plain as in AB.
    pts = features(dims)
    for k,sign,end in [('N',1,north),('S',-1,-south)]:
        y = end-sign*rake
        face(wall,(-span,y,shoulder),(span,y,shoulder),(0,y,ridge))
        for key,i in [('E',1),('W',-1)]:
            x = i*half
            face(trim,(0,end,ridge+.025),(x,end,eave+.025),
                 (x,end,eave-.16),(0,end,ridge-.16))
            face(dark,(0,end,ridge-.16),(x,end,eave-.16),
                 (x,y,eave-.16),(0,y,ridge-.16))
            box(trim,i*(span-.06),y-sign*.05,floor,.16,.16,shoulder-floor)
            for row in ('upper','lower'):
                x,v,z = pts[k+key+' '+row]
                h = .65 if row=='upper' else .75
                a = .365
                box(dark,x,y+sign*.03,z-h-.05,2*a+.13,.086,2*h+.1)
                pane = 9 if (k,key,row) in [('N','W','lower'),('S','E','upper')] else 6
                face(pane,(x-a,v,z-h),(x+a,v,z-h),(x+a,v,z+h),(x-a,v,z+h),uv=True)
                level(1)
                for side in [-1,1]:
                    box(trim,x+side*(a+.05),v,z-h-.03,.094,.104,2*h+.09)
                box(trim,x,v,z+h,2*a+.28,.16,.095)
                box(trim,x,v,z-h-.084,2*a+.32,.21,.084)
                box(trim,x,v+sign*.024,z-.027,2*a,.055,.054)
                level(2)
                for side in [-1,1]:
                    box(28,x+side*a/3,v+sign*.019,z-h,.028,.035,2*h)
                    box(28,x,v+sign*.019,z+side*h/2,2*a,.035,.028)
                box(24,x,v+sign*.02,z+h+.095,2*a+.34,.18,.034)
                level(0)

    # The shaded side in F is partly hidden. A short west stoop with
    # a light shed roof is conjectural, as are the panel mouldings.
    left = -span
    box(12,left-.053,0,floor,.115,1.04,2.19)
    for i in (-1,1):
        box(trim,left-.085,i*.575,floor,.14,.113,2.3)
    box(trim,left-.1,0,floor+2.19,.17,1.36,.135)
    face(15,(left,-1.74,floor+3.13),(left,1.74,floor+3.13),
         (left-1.83,1.74,floor+2.59),(left-1.83,-1.74,floor+2.59))
    box(trim,left-1.8,0,floor+2.44,.14,3.51,.17)
    box(wood,left-.8,0,floor-.21,1.6,3.16,.21)
    for i in (-1,1):
        box(trim,left-1.5,i*1.47,floor,.112,.112,2.7)
        box(22,left-1.5,i*1.47,floor-2,.16,.16,1.8)
    treads = [[-1.6,0,0,Z+floor,1.58]]
    for j in range(4):
        u,z = -1.6-j*.3,floor-(j+1)*.18
        box(wood,left+u-.15,0,z-.15,.31,1.61,.15)
        treads.append([u-.3,u,0,Z+z,.805])
    level(1)
    for i in (-1,1):
        for z,h in [(.19,.73),(1.07,.91)]:
            box(13,left-.119,i*.215,floor+z,.037,.345,h)
        box(trim,left-.82,i*1.47,floor+.86,1.44,.105,.085)
        for j in range(8):
            box(trim,left-.16-j*.167,i*1.47,floor,.048,.048,.86)
        box(wood,left-2.2,i*.716,floor-1.05,1.17,.095,.29)
    box(14,left-.145,.37,floor+.97,.109,.079,.079)
    level(2)
    for j in range(19):
        box(24,span,cy,floor+.209*(j+1),.018,depth-.3,.018)
    level(0)
    return dict(origin=[X+left,Y],axis=[1,0],width=.805,treads=treads)

def yard(t):
    # In AB the crown is centred near column 1173 and overlaps the
    # western eave. Assume the tree stands just inside the paling fence.
    # These features stay on the lot when adjusting the house in the editor.
    from middle_distance import tree
    x,y,_ = t.CP[249]
    tree(t,x-3.25,y+5.2,6.94,2,.395)
    t.block(x-3.25,y+5.2,.23,.23)
    t.street.panel(x-11.8,y+6.0,x+5.6,y+6.0,22,'picket',1.37)
