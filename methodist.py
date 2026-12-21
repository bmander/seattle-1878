"""First Methodist Episcopal, S218. Metres in the city grid, west front on Second.

The 1878 interpretation uses the central spire (332). The earlier view
uses only the north-west pinnacle (262). Their solved positions are not
concentric. The two readings must never be drawn on top of one another.
"""
from math import pi, cos, sin, ceil
from middle_distance import tree

WIDTH, LENGTH = 7.68, 18.28
FLOOR, EAVE, RIDGE = -37.62, -33.45, -31.08
FRONT_OFFSET = 1.87

def grade(x,y,z):
    # Leave Second and both neighbouring lots alone. A modest cut at
    # the rear prevents the uphill bank from rising through the sills.
    if -202<x<-178 and -451<y<-438:
        blend=min(1.,(x+202)/5,(-178-x)/4,(y+451)/2,(-438-y)/3)
        z-=blend*max(0,z-(FLOOR-.43))
    return z

def build(t):
    t.rotate()
    t.chunk()
    B,F,L=t.box,t.face,t.pole
    verts,indices,_=t.bins["base"]
    tx,cy,tip=t.CP[332]
    front=tx-FRONT_OFFSET
    t.footprints.append([front+LENGTH/2,cy,WIDTH,LENGTH,-pi/2])
    t.block(front+LENGTH/2,cy,LENGTH,WIDTH)
    treads=[]

    def course(x,y,z,w,d,h,mat=4):
        B(mat,x,y,z,w,d,h)

    def hall(x,y,w,d,z,e,r,early=False):
        # Local X along the facade, local Y uphill. Positive X faces south.
        t.rotate(x,y,-pi/2)
        a=w/2
        B(16,x,y+d/2,z-3.85,w-.09,d-.09,3.85)
        B(4,x,y+d/2,z,w,d,e-z)
        course(x,y+d/2,z-.13,w+.11,d+.12,.19,2)
        course(x,y+d/2,e-.22,w+.14,d+.18,.22,3)
        for Y in (y,y+d):
            F(4,(x-a,Y,e),(x+a,Y,e),(x,Y,r))
        for sign in (-1,1):
            u=x+sign*(a+.32)
            for v in (y,y+d):
                B(3,x+sign*(a-.09),v,z,.25,.18,e-z)
            F(15,(x,y-.38,r),(x,y+d+.38,r),(u,y+d+.38,e-.17),(u,y-.38,e-.17))
            B(2,u,y+d/2,e-.33,.14,d+.79,.19)
            for Y in (y-.38,y+d+.38):
                for drop,width,mat in [(0,.108,16),(.14,.097,3)]:
                    L(mat,(x,Y,r-drop),(u,Y,e-.17-drop),width,N=4)
        B(19,x,y+d/2,r-.022,.18,d+.79,.066)
        if not early:
            # Narrow lap siding and the raised skirt over the open foundation.
            for j in range(1,ceil((r-z)/.17)):
                h=z+j*.17
                span=w*min(1,(r-h)/(r-e))
                B(2,x,y-.01,h,span,.033,.019,18)
                if h<e:
                    for sign in (-1,1):
                        B(2,x+sign*a,y+d/2,h,.04,d,.019,18)
            for j in range(7):
                for sign in (-1,1):
                    B(22,x+sign*(a-.2),y+.24+j*(d-.48)/6,z-3.5,.38,.37,3.5)
        def sash(u,v,base,width,height,glass):
            # Paired columns of four lights in the Curtis copy.
            B(16,u,v-.047,base-.075,width+.26,.135,height+.15)
            B(2,u,v-.124,base-.043,width+.115,.059,height+.1)
            left,right=u-width/2,u+width/2
            F(glass,(left,v-.163,base),(right,v-.163,base),
              (right,v-.163,base+height),(left,v-.163,base+height),uv=True,ao=51)
            B(4,u,v-.185,base,.05,.058,height)
            for j in range(1,4):
                B(4,u,v-.184,base+j*height/4,width,.06,.067 if j==2 else .04)
            B(2,u,v-.108,base-.134,width+.35,.29,.092)
            B(4,u,v-.114,base+height+.075,width+.37,.27,.102)
            B(19,u,v-.116,base+height+.178,width+.42,.30,.034)
        for sign in (-1,1):
            sash(x+sign*1.97,y,z+.84,1.01,2.39,6 if early else 8)
        # Light double doors, narrow dark trim and a shallow pediment.
        B(16,x,y-.093,z,2.03,.216,3.46)
        B(3,x,y-.203,z,1.74,.085,3.31)
        for side in (-1,1):
            u=x+side*.42
            B(2,u,y-.252,z,.821,.069,2.76)
            B(1,u,y-.304,z+.105,.64,.057,.81)
            B(4,u,y-.337,z+.173,.53,.034,.67)
            B(1,u,y-.304,z+1.04,.64,.057,1.56)
            B(4,u,y-.337,z+1.11,.53,.034,1.42)
            B(14,x+side*.11,y-.36,z+.945,.075,.09,.1)
            B(2,x+side*1.018,y-.14,z,.176,.327,3.41)
            B(3,x+side*1.018,y-.14,z+3.26,.24,.367,.146)
        B(1,x,y-.25,z+2.78,1.66,.071,.072)
        B(16,x,y-.14,z+3.42,2.46,.48,.12)
        F(3,(x-1.18,y-.31,z+3.54),(x+1.18,y-.31,z+3.54),(x,y-.31,z+3.94))
        for side in (-1,1):
            L(16,(x,y-.36,z+3.96),(x+side*1.26,y-.36,z+3.54),.097,N=4)
        for side in (-1,1):
            # Opposite walls face north and south.
            v=y+side*a
            t.rotate(x,v,pi if side==1 else 0)
            for j in range(3 if early else 4):
                u=x-side*(j+.86)*d/(3.67 if early else 4.67)
                sash(u,v,z+.84,1.29,2.39,6 if early or j%3==2 else 8)
        t.rotate()

    def tower(x,y,base,cap,half,early=False):
        w=2*half
        B(4,x,y,base,w,w,cap-base)
        course(x,y,cap-2.83,w+.11,w+.11,.127,2)
        for side in (-1,1):
            for end in (-1,1):
                B(16,x+side*half,y+end*half,base,.118,.118,cap-base)
        for side in range(4):
            t.rotate(x,y,side*pi/2)
            v=y-half
            B(16,x,v-.062,cap-2.39,.98,.156,1.76)
            B(5,x,v-.144,cap-2.31,.81,.049,1.61)
            for j in range(11):
                B(22,x,v-.182,cap-2.25+j*.14,.79,.109,.057)
            for u in (-.5,.5):
                B(2,x+u,v-.11,cap-2.44,.064,.18,1.88)
            B(2,x,v-.104,cap-2.46,1.18,.23,.093)
        t.rotate()
        for pad,dz,h,mat in [(.22,-.29,.17,16),(.39,-.13,.095,2),(.69,-.04,.105,15)]:
            course(x,y,cap+dz,w+pad,w+pad,h,mat)
        if early:
            for a in (-half,half):
                for b in (-half,half):
                    X,Y=x+a,y+b
                    B(4,X,Y,cap,.37,.37,.37)
                    L(4,(X,Y,cap+.37),(X,Y,cap+1.29),.261,.014,4)
            return
        # Pale tapered faces divided by the dark ribs visible in SPL 2216.
        radius=1.235
        crown=tip-.8
        def spoke(i,rad,z):
            u=pi/8+i*pi/4
            return x+rad*cos(u),y+rad*sin(u),z
        for j in range(8):
            low=spoke(j,radius,cap+.1)
            high=spoke(j,.055,crown)
            F(21,spoke(j,half*1.26,cap+.067),spoke(j+1,half*1.26,cap+.067),
              spoke(j+1,radius,cap+.1),low)
            F(4,low,spoke(j+1,radius,cap+.1),spoke(j+1,.055,crown),high)
            L(16,low,high,.046,.021,5)
        L(14,(x,y,crown-.15),(x,y,tip),.078,.018)
        L(14,(x,y,crown),(x,y,crown+.2),.08,.149,8)
        L(14,(x,y,crown+.2),(x,y,crown+.36),.149,.041,8)

    # Each state occupies one contiguous span. The viewer switches the
    # active faces for sightline tests, picking and drawing together.
    start,n=len(verts),len(indices)
    hall(front,cy,WIDTH,LENGTH,FLOOR,EAVE,RIDGE)
    tower(tx,cy,RIDGE-1.34,-27.91,1.48)
    # Roof ladder and a small stove flue visible behind the parsonage.
    u=tx+4.24
    for sign in (-1,1):
        X=u+sign*.39
        L(20,(X,cy+.08,RIDGE+.095),(X,cy+3.98,EAVE+.05),.048,N=4)
    for j in range(10):
        k=(j+.5)/10
        L(20,(u-.39,cy+.08+k*3.9,RIDGE+.11+(EAVE-RIDGE)*k),
          (u+.39,cy+.08+k*3.9,RIDGE+.11+(EAVE-RIDGE)*k),.039,N=4)
    B(17,u+3.18,cy+.56,RIDGE-.74,.45,.5,1.66)
    B(17,u+3.18,cy+.56,RIDGE+.87,.56,.6,.16)
    # The threshold stands well above the descending footway on Second.
    def tread(west,east,h,w):
        treads.append([west-front,east-front,0,h,w/2])
        B(22,(east+west)/2,cy,h-.18,east-west,w,.18)
        B(2,west,cy,h-.082,.068,w+.035,.084)
    run=front-1.51
    tread(run,front,FLOOR,3.73)
    count=11
    foot=run-count*.303
    rise=(FLOOR-t.land(foot,cy)-.11)/(count+1)
    assert .11<rise<.204
    for j in range(count):
        tread(run-.303*(j+1),run-.303*j,FLOOR-rise*(j+1),3.73)
    for side in (-1,1):
        Y=cy+side*1.70
        for X in (run,front-.29):
            B(22,X,Y,t.land(X,Y)-.4,.2,.2,FLOOR-t.land(X,Y)+.36)
        L(16,(foot,Y,FLOOR-rise*count-.21),(run,Y,FLOOR-.21),.111,N=4)
    spire=[start,len(indices)-n]
    start,n=len(verts),len(indices)
    # The older corner point is about three metres off the later tower
    # axis in both directions. Reconstruct this silhouette separately.
    X,Y,Z=t.CP[262]
    half=1.46
    hall(X-.58,Y-half,7.36,13.5,-37.62,-32.97,-30.66,True)
    tower(X+half,Y-half,-32.21,Z-1.29,half,True)
    pinnacles=[start,len(indices)-n]
    return dict(origin=[front,cy],axis=[1,0],treads=treads,spire=spire,pinnacles=pinnacles)

def grounds(t,entry):
    s=t.street
    front,y=entry['origin']
    for a,b in [(-450.97,y-1.31),(y+1.31,-438)]:
        s.rail("Second",1,a,b,1,height=1.01)
    foot=front+entry['treads'][-1][0]
    s.boards(*s.edge('Second',1,y,9.23),foot,y,2.39)
    # The enclosure switches from pickets on Columbia to a higher
    # boarded stretch along Second in SPL 15012. Preserve the gate.
    for start,end in [(-438,-431.14),(-429.28,-422.94)]:
        count=ceil((end-start)/.19)
        for i in range(count):
            X,Y=s.edge("Second",1,start+(i+.5)*(end-start)/count)
            t.chunk(X,Y,1)
            t.box(2,X+.05,Y,t.land(X,Y)+.04,.047,(end-start)/count,1.13)
    # Keep the trunks clear of the gate and the two-metre boardwalk.
    # The close print shows pruned, compact crowns well above the fence.
    for j,(x,v,h) in enumerate([(-209.57,-451.41,4.53),(-209.3,-432.63,4.36),
                                 (-209.17,-427.2,5.23)]):
        z=t.land(x,v)
        tree(t,x,v,h-1.78,j+2,.32,ground=lambda a,b:z+1.78)
        t.pole(39,(x,v,z-.25),(x,v,z+2.94),.104,.065,7)
        t.block(x,v,.19,.19)
    t.chunk()
