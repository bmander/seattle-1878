"""First Hill, site S005. Offsets in the Third Avenue grid from chimney 249."""
from fit_house5 import fit, floor, overhang, rake, glass, features, fit_wing, wing_features, wing_floor, porch_y, lean_y

dims = fit()
wing = fit_wing(dims)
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
    def box(m,x,y,z,w,d,h,ao=25):
        t.box(m,X+x,Y+y,Z+z,w,d,h,ao=ao)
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
    x = half
    face(15,(0,-south,ridge),(0,north,ridge),(x,north,eave),(x,-south,eave),ao=31)
    box(dark,x-.15,cy,eave-.12,.33,north+south,.13)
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

    # One-storey cross wing, broad end toward the wharf. Use the same
    # coordinates for the mesh, editor handles, collision and walk surface.
    pts = wing_features(dims,wing)
    west,mid,peak,radius,drop,_ = wing
    front, left = west+rake,-span
    sy,ny = mid-radius+overhang,mid+radius-overhang
    top = wing_floor
    shoulder_n = pts['Wing N'][2]+(peak-pts['Wing N'][2])*overhang/radius
    cx, width, height = (front+left)/2, left-front, ny-sy
    wing_lot = [X+cx,Y+mid,width,height,0]
    t.block(*wing_lot[:4])
    box(22,cx,mid,top-2.6,width-.08,height-.08,2.6)
    box(wood,cx,mid,top-.2,width+.08,height+.08,.2)
    # The porch and north shed shade the two long walls.
    t.face(wall,(X+front,Y+sy,Z+top,0,0,12),(X+left,Y+sy,Z+top,0,0,8),
           (X+left,Y+sy,Z+shoulder_n,0,0,1),(X+front,Y+sy,Z+shoulder_n,0,0,3))
    face(wall,(front,sy,top),(front,ny,top),(front,ny,shoulder_n),(front,sy,shoulder_n))
    face(wall,(front,ny,top),(left,ny,top),(left,ny,shoulder_n),(front,ny,shoulder_n),ao=13)
    box(wall,cx,sy+.05,shoulder_n,width,.10,peak-drop+drop*overhang/radius-shoulder_n,ao=2)

    # The break in the north slope reads as an open shed in AB. Retain
    # the fitted eave, with three inferred supports over the existing yard.
    back, end = lean_y-.22,-4.45
    shed_z = pts['Lean-to'][2]
    start_y, start_z = pts['Wing N'][1:]
    face(15,pts['Wing N'],pts['Lean-to'],(end,lean_y,shed_z),(end,start_y,start_z))
    box(trim,(end+west)/2,lean_y,shed_z-.16,end-west,.1,.18)
    face(trim,(end,start_y,start_z),(end,lean_y,shed_z),
         (end,lean_y,shed_z-.16),(end,start_y,start_z-.16))
    beam = shed_z-.24
    box(wood,(end+front)/2,back,beam,end-front+.17,.16,.18)
    box(wood,(end+front)/2,ny+.065,start_z-.21,end-front,.13,.19)
    for x in (front,(front+end)/2,end-.09):
        ground = t.land(X+x,Y+back)-Z
        box(wood,x,back,ground-.22,.14,.14,beam-ground+.22)
        box(wood,x,back,beam-.105,.205,.18,.11)
        t.block(X+x,Y+back,.14,.14)
    level(1)
    # Rafter tails over the outer plate, visible from the open ends.
    for j in range(11):
        x = front+(end-.09-front)*j/10
        a,b = x-.038,x+.038
        for u in [a,b]:
            face(wood,(u,ny,start_z),(u,lean_y,shed_z),
                 (u,lean_y,shed_z-.135),(u,ny,start_z-.135))
        face(wood,(a,ny,start_z-.135),(b,ny,start_z-.135),
             (b,lean_y,shed_z-.135),(a,lean_y,shed_z-.135))
    level(0)

    # Cut valleys into the tall west roof. Split the low roof at the
    # original eave so there is no floating fascia across the junction.
    joint = pts["Valley"]
    splits = []
    for key,sign in [('Wing S',-1),('Wing N',1)]:
        _,edge,z = pts[key]
        v = mid+(edge-mid)*(peak-eave)/(peak-z)
        splits.append(v)
        corner = (-half,v,eave)
        face(15,pts["West peak"],joint,corner,(west,v,eave),ao=31)
        face(15,(west,v,eave),corner,(left,edge,z),pts[key],ao=31)
        # Fill the strip between the eave line and the outer wall.
        face(15,corner,(left,v,eave),(left,edge,z),ao=31)
        face(15,joint,corner,(-half,(-south if sign<0 else north),eave),
             (joint[0],(-south if sign<0 else north),peak),ao=31)
        face(trim,pts["West peak"],pts[key],(west,edge,z-.17),(west,mid,peak-.17))
        face(dark,(west,mid,peak-.17),(west,edge,z-.17),
             (front,edge,z-.17),(front,mid,peak-.17))
        y = edge-sign*overhang
        high = z+(peak-z)*overhang/radius
        if sign>0:
            face(wall,(front,mid,shoulder_n),(front,y,high),(front,mid,peak))
        else:
            face(wall,(front,mid,shoulder_n),(front,y,shoulder_n),
                 (front,y,high),(front,mid,peak))
        if sign>0:
            box(trim,(left+end)/2,edge,z-.15,left-end,.1,.16)
        box(trim,front,y,top,.15,.15,high-top)
    face(15,(0,-south,ridge),(0,north,ridge),(joint[0],north,peak),(joint[0],-south,peak),ao=31)
    for a,b in [(-south,splits[0]),(splits[1],north)]:
        box(dark,-half+.15,(a+b)/2,eave-.12,.33,b-a,.13)
        box(trim,-half,(a+b)/2,eave-.15,.092,b-a,.17)
    box(wood,(joint[0]+west)/2,mid,peak-.06,joint[0]-west,.145,.09)
    face(trim,pts["Wing N"],pts["Lean-to"],(west,lean_y,shed_z-.16),
         (west,mid+radius,pts["Wing N"][2]-.16))

    def sash(x,y,z,a,b,pane,side=False):
        # Local offsets toward the camera-facing side of each wall.
        def frame(m,u,v,h,w,d,k):
            if side: box(m,x+u,y-v,z+h,w,d,k,ao=6)
            else: box(m,x-v,y+u,z+h,d,w,k)
        frame(dark,0,-.05,-b-.056,2*a+.14,.09,2*b+.11)
        def uv(u,h): return (x+u,y,z+h) if side else (x,y+u,z+h)
        face(pane,uv(-a,-b),uv(a,-b),uv(a,b),uv(-a,b),uv=True)
        level(1)
        for i in [-1,1]:
            frame(trim,i*(a+.05),0,-b-.05,.10,.09,2*b+.11)
        frame(trim,0,.012,b,2*a+.28,.13,.105)
        frame(trim,0,.028,-b-.085,2*a+.31,.19,.09)
        frame(trim,0,.02,-.027,2*a,.054,.055)
        level(2)
        for i in [-1,1]:
            frame(28,i*a/3,.023,-b,.025,.033,2*b)
            frame(28,0,.023,i*b/2,2*a,.033,.027)
        level(0)
    for i in range(4):
        sash(*pts['West '+str(i+1)],.34,.83,9 if i==2 else 6)
    sash(*pts['Loft'],.285,.35,6)
    for x,pane in [(-9.52,8),(-7.73,6),(-3.68,6)]:
        sash(x,sy-glass,top+1.42,.37,.8,pane,True)
    # A recessed door opens onto the gallery. Woodwork is interpretive.
    door = -5.49
    box(12,door,sy-.052,top,.98,.11,2.17)
    for i in (-1,1):
        box(trim,door+i*.56,sy-.085,top,.13,.15,2.29)
    box(trim,door,sy-.085,top+2.17,1.32,.16,.13)
    level(1)
    for i in (-1,1):
        for z,h in [(.19,.73),(1.07,.91)]:
            box(13,door+i*.215,sy-.12,top+z,.345,.037,h)
    box(14,door+.37,sy-.15,top+.97,.079,.079,.09)
    level(0)

    # Low projecting porch, turning into the downhill roof at its eave.
    # Keep the opening, deck and four treads present at every distance.
    lip = pts['Porch W'][2]
    face(15,pts['Wing S'],(left,mid-radius,peak-drop),pts['Porch E'],pts['Porch W'])
    face(trim,pts['Wing S'],pts['Porch W'],(west,porch_y,lip-.16),(west,mid-radius,peak-drop-.16))
    box(trim,(left+west)/2,porch_y,lip-.16,left-west,.115,.173)
    edge = porch_y+.155
    w = left-front
    box(wood,(left+front)/2,(sy+edge)/2,top-.22,w,sy-edge,.22,ao=10)
    box(dark,(left+front)/2,(sy+edge)/2,lip-.16,w,sy-edge,.08)
    box(wood,(left+front)/2,edge+.10,top-.39,w,.18,.18)
    box(dark,(left+front)/2,edge+.105,lip-.28,w,.16,.16)
    posts = [front+.085,-8.47,door-.995,door+.995,left-.115]
    for x in posts:
        box(22,x,edge+.105,top-2.3,.19,.19,2.14)
        box(trim,x,edge+.105,top,.127,.127,lip-top-.18)
        level(1)
        for z in [top+.09,lip-.42]:
            box(trim,x,edge+.105,z,.177,.177,.15)
        level(0)
    # Axis points uphill along the stairs (+Y). The transverse coordinate
    # runs west, including the offset of the landing from the stair centre.
    treads = [[0,sy-edge,door-(left+front)/2,Z+top,w/2]]
    for j in range(4):
        z = top-.178*(j+1)
        box(wood,door,edge-.30*j-.15,z-.175,1.87,.31,.175)
        treads.append([-.30*(j+1),-.30*j,0,Z+z,.935])
    level(1)
    for x in [door-.84,door+.84]:
        face(wood,(x,edge-1.2,top-.72),(x,edge,top-.02),
             (x,edge,top-.32),(x,edge-1.2,top-1.02))
    for a,b in zip(posts,posts[1:]):
        if a < door < b: continue
        box(wood,(a+b)/2,edge+.105,top+.86,b-a,.095,.085)
        box(wood,(a+b)/2,edge+.105,top+.12,b-a,.075,.06)
        n = round((b-a)/.17)
        for j in range(1,n):
            box(trim,a+j*(b-a)/n,edge+.105,top+.18,.041,.046,.68)
    level(2)
    for j in range(19):
        box(24,span,cy,floor+.209*(j+1),.018,depth-.3,.018)
    for j in range(1,8):
        box(24,(front+left)/2,edge+(sy-edge)*j/8,top+.003,w,.012,.008)
    level(0)
    return dict(origin=[X+door,Y+edge],axis=[0,1],width=.935,treads=treads,wingLot=wing_lot)

def yard(t):
    # In AB the crown is centred near column 1173 and overlaps the
    # western eave. Assume the tree stands just inside the paling fence.
    # These features stay on the lot when adjusting the house in the editor.
    from middle_distance import tree
    x,y,_ = t.CP[249]
    tree(t,x-3.25,y+5.2,6.94,2,.395)
    t.block(x-3.25,y+5.2,.23,.23)
    t.street.panel(x-11.8,y+6.0,x+5.6,y+6.0,22,'picket',1.37)
