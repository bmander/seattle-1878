"""The timber Occidental, S141. The roof and openings use the same
photogrammetric model as the fitting tool. All local axes start at mark 263.
"""
from math import cos, sin, radians, pi
import fit_occidental as hotel


def yard(x,y,h,peak,axes):
    # Leave the Mill carriageway alone. Cut a small bench at the gallery
    # and let the bank rise to the upper storey at the back of the hotel.
    dx,dy=x-peak[0],y-peak[1]
    u=dx*axes[0,0]+dy*axes[0,1]
    v=dx*axes[1,0]+dy*axes[1,1]
    weight=min(1,(u+13)/5,(19-u)/5,(v+10)/5,(37-v)/5)
    if weight<=0:return h
    grade=hotel.FLOOR-.8+min(.52,max(0,v+1)*.044)+max(0,v-11)*.175
    return h+weight*min(0,grade-h)


def build(t,frame,register,barrier,lettering,entry,cp):
    data=t.occidental_fit
    pts=data['points']
    u,v,z=cp(263)
    rot=radians(data['rotation'])
    def at(i=0,j=0,bearing=0):
        return frame(u+i*cos(rot)-j*sin(rot),v+i*sin(rot)+j*cos(rot),rot+bearing)
    B,L,F=t.box,t.pole,t.face
    floor,front=hotel.FLOOR,hotel.FRONT
    span,_,e=pts['Valley eave']
    end,r,h=pts['South peak']
    length=pts['Rear peak'][1]
    a=span-hotel.VERGE
    back=length-hotel.VERGE
    b=end-hotel.SIDE
    left,run,rail=pts['James rail']
    post,offset,_=pts['Right rail']
    reach=2*r-front
    deck=rail-.85
    sashes=[]
    t.fittings.begin('S141')
    x,y=at()
    def block(lo,hi,far,top,label):
        X,Y=x+(hi+lo)/2,y+(far+front)/2
        register(X,Y,hi-lo,far-front,label)
        B(16,X,Y,floor-2,hi-lo-.08,far-front-.08,2.02)
        B(2,X,Y,floor,hi-lo,far-front,top-floor)
    # Continue the wall above the gutter up to the actual roof plane.
    main_top=z-(z-e)*a/span
    wing_top=h-(h-e)*(r-front)/r
    block(-a,a,back,main_top,'Occidental Hotel')
    block(a,b,reach,wing_top,'Occidental south wing')
    for j in (front,back):
        F(2,(x-a,y+j,main_top),(x+a,y+j,main_top),(x,y+j,z))
    for sign in (-1,1):
        X=x+sign*span
        F(15,(x,y,z),(x,y+length,z),(X,y+length,e),(X,y,e))
        for j in (0,length):
            L(4,(x,y+j,z-.07),(X,y+j,e-.07),.127,None,4)
        start=0 if sign<0 else 2*r
        B(4,X,y+(length+start)/2,e-.18,.15,length-start,.2)
        B(4,x+sign*a,y+(length+start)/2,e-.32,.24,length-start,.18)
    valley=(x+pts['Valley'][0],y+r,h)
    F(2,(x+b,y+front,wing_top),(x+b,y+reach,wing_top),(x+b,y+r,h))
    for j in (0,2*r):
        F(15,valley,(x+end,y+r,h),(x+end,y+j,e),(x+span,y+j,e))
        L(4,(x+end,y+r,h-.06),(x+end,y+j,e-.06),.126,None,4)
        B(4,x+(span+end)/2,y+j,e-.175,end-span,.17,.19)
        B(4,x+(span+b)/2,y+j,e-.046,end-span,.22,.065)
    # The fascia returns a short distance at the foot of each rake.
    for dx in [-span,span]:
        B(4,x+dx*.89,y,e-.18,1.06,.22,.18)
    for j in [0,2*r]:
        B(4,x+end,y+j*.82+r*.18,e-.18,.22,1.29,.19)
    for dx,j in [(-a,front),(b,front),(b,reach),(a,back),(-a,back)]:
        B(4,x+dx,y+j,floor,.19,.19,e-floor)
    # Flagstaff bolted to the face above the sign, as seen in J.
    L(2,(x,y+.18,e+.24),(x,y+.18,z+7.1),.074,.04)
    for top in (z-.33,e+.48):
        B(5,x,y+.24,top,.2,.43,.065)
    def stack(i,j,top,base,w):
        B(17,x+i,y+j,base,w,w*.88,top-base-.15)
        for dz,extra,ht in [(-.36,.09,.09),(-.2,.14,.20)]:
            B(17,x+i,y+j,top+dz,w+extra,w*.88+extra,ht)
    stack(*pts['West stack'],e,.57)
    stack(*pts['Wing stack'],e,.46)
    stack(-2.77,14.8,z-.36,e,.46)
    stack(2.86,22.85,z-.54,e,.48)
    # Three skylights recede along the long roof in P. J shows the other
    # slope, including the slightly propped-up lights near the stack.
    for sign,centers in [(1,[15.3,19.9,24.7]),(-1,[5.28,10.4,16.4,21.7,26.6])]:
        for j in centers:
            def pane(d,q,up):
                return x+sign*d,y+j+q,z-(z-e)*d/span+up
            for mat,lo,hi,w,lift in [(4,1.96,2.9,.68,.048),(6,2.05,2.8,.60,.082)]:
                F(mat,pane(lo,-w,lift),pane(lo,w,lift),pane(hi,w,lift),pane(hi,-w,lift),uv=True)

    # Six-over-six sash. Keep each full frame in its fitting band.
    def sash(X,Y,center,lit=6,w=.77,height=1.50,band=None):
        lo=center-height/2
        start=len(t.bins['base'][0])
        B(4,X,Y-.065,lo-.085,w+.2,.15,height+.17)
        B(5,X,Y-.129,lo-.038,w+.06,.055,height+.07)
        F(lit,(X-w/2,Y-.18,lo),(X+w/2,Y-.18,lo),
          (X+w/2,Y-.18,lo+height),(X-w/2,Y-.18,lo+height),uv=True)
        for i in (-1,1):B(4,X+i*w/6,Y-.196,lo,.025,.033,height)
        for i in range(1,6):B(4,X,Y-.195,lo+i*height/6-.017,w,.04,.06 if i==3 else .025)
        for dz,W,H in [(-.13,.33,.08),(height+.06,.29,.075),(height+.135,.43,.065)]:
            B(4,X,Y-.09,lo+dz,w+W,.27,H)
        if band is not None:sashes.append([start,len(t.bins['base'][0]),band])
    for i in (1,2):
        dx,_,center=pts['Attic '+str(i)]
        sash(x+dx,y+front,center,height=1.43,band=9)
    # The dark, rounded tablet in J sits below the attic pair.
    sign=pts['Sign'][2]
    B(13,x,y+front-.154,sign-.222,4.55,.16,.444)
    for side in [-1,1]:
        L(13,(x+side*2.27,y+front-.23,sign),(x+side*2.27,y+front-.07,sign),.222,None,12)
    lettering('OCCIDENTAL',x,y+front-.28,sign,4.52,.432)
    for i in range(1,7):
        dx,_,center=pts['Front '+str(i)]
        X=x+dx
        if i==2:entry(X,y+front-.06,deck,2.64)
        else:sash(X,y+front,center,8 if i in (1,5) else 6,band=8)
        if i in (2,5):entry(X,y+front-.06,floor,2.76)
        else:sash(X,y+front,floor+1.66,8 if i in (3,4) else 6,height=1.82)

    # Two decks turn both corners. A shallow boxed fascia conceals the
    # joist ends. The upper deck has no roof or tall column above the rail.
    for i,j,w,d in [(left,offset,post-left,front-offset),
                    (left,front,-a-left,run-front),(b,front,post-b,reach-front)]:
        for level in [floor,deck]:
            B(22,x+i+w/2,y+j+d/2,level-.19,w,d,.19)
        barrier(x+i+w/2,y+j+d/2,w,d)
    # The broad flight is visible below the hotel in P.
    lo,hi=-3.35,post-.3
    for i in range(5):
        B(22,x+(lo+hi)/2,y+offset-.155-i*.31,floor-1.42,hi-lo,.32,1.42-.15*(i+1))
        B(4,x+(lo+hi)/2,y+offset-.3-i*.31,floor-.15*(i+1)-.04,hi-lo,.06,.04)
    barrier(x+(lo+hi)/2,y+offset-.775,hi-lo,1.55)
    def gallery(i,j,spin,bays):
        X,Y=at(i,j,spin)
        w=bays[-1]
        for level in (floor,deck):
            B(4,X+w/2,Y,level-.245,w+.15,.21,.225)
            B(4,X+w/2,Y,level-.084,w+.19,.255,.065)
        for level,thick in [(rail-.045,.09),(deck+.14,.083),(deck+.47,.035)]:
            B(4,X+w/2,Y,level,w+.05,.12,thick)
        for a1,a2 in zip(bays,bays[1:]):
            A=X+a1
            B(2,A,Y,floor-1.5,.175,.175,rail-floor+1.62)
            B(4,A,Y,rail+.09,.246,.246,.089)
            for c,d in [(.32,.11),(.23,.155)]:B(4,A,Y,deck-c-.23,c,c,d)
            for side in (-1,1):
                L(4,(A,Y,deck-.61),(A+.31*side,Y,deck-.25),.06,None,4)
            mid=A+(a2-a1)/2
            for dz in (.155,.78):
                L(4,(A,Y-.01,deck+dz),(X+a2,Y-.01,deck+.935-dz),.028,None,4)
            B(4,mid,Y,deck+.14,.042,.075,.64)
            # The repeated diamond is particularly legible in J and L.
            for side in [-1,1]:
                F(4,(mid,Y+.061*side,deck+.35),(mid-.32,Y+.061*side,deck+.47),
                  (mid,Y+.061*side,deck+.59),(mid+.32,Y+.061*side,deck+.47))
        B(2,X+w,Y,floor-1.5,.175,.175,rail-floor+1.62)
        B(4,X+w,Y,rail+.09,.246,.246,.089)
    gallery(left,offset,0,[(post-left)*k/6 for k in range(7)])
    gallery(left,run,-pi/2,[(run-offset)*k/5 for k in range(6)])
    gallery(post,offset,pi/2,[0,front-offset,r-offset,reach-offset])
    # Return wall in L and P. The two ground-floor lights straddle
    # the middle post and do not repeat the three upstairs openings.
    x,y=at(b,r,pi/2)
    sash(x,y,pts['South attic'][2],height=1.47)
    for i in range(1,4):
        _,dy,center=pts['Return '+str(i)]
        sash(x+dy-r,y,center,8 if i==2 else 6,band=8)
    for dx in (-1.62,1.62):sash(x+dx,y,floor+1.66,8,height=1.82)
    # Beyond the return the openings and much of the lower storey are
    # uncertain. Omit buried windows where the hillside meets the walls.
    upper=pts['Front 1'][2]
    for i,j,spin,width,count in [(-a,back,-pi/2,back-front,13),
            (a,reach,pi/2,back-reach,10),(b,reach,pi,b-a,4),(a,back,pi,2*a,3)]:
        x,y=at(i,j,spin)
        for k in range(count):
            X=x+(k+.5)*width/count
            sash(X,y,upper,8 if k%5==2 else 6)
            if t.land(*t.transform(X,y))<floor+.55:sash(X,y,floor+1.59)
    t.fittings.end()
    t.fittings.runs['S141']['windows']=sashes
    t.fittings.hotel=(u,v,data)
