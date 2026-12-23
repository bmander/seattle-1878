"""Second at Marion, S009/S010. West ridge tip at Viewfinder 246.
Dimensions are metres. The 1884 Sanborn plan supplies the hidden returns.
"""
SPAN, DEPTH, RETURN, WING = 6.60, 8.05, 5.0, 3.70
RISE, HEIGHT = 3.04, 8.26

def parts(tip, sign):
    x,y,_=tip
    front=x+.33
    mid=y-SPAN/2
    # The one-storey cross shed at the back is split at the party line.
    return [[round(a,5),round(b,5),w,d,0] for a,b,w,d in [
        (front+DEPTH/2,mid+sign*SPAN/2,DEPTH,SPAN),
        (front+DEPTH+RETURN/2,mid+sign*(SPAN-WING/2),RETURN,WING),
        (front+DEPTH+RETURN+1.30,mid+sign*2,2.60,4)]]

def build(t, index):
    t.rotate()
    peak,north,z=map(float,t.CP[246])
    mid=north-SPAN/2
    front=peak+.33
    back=front+DEPTH
    end=back+RETURN
    floor=z-HEIGHT
    eave=z-RISE
    edge=front-1.42
    center=(front+back)/2
    B,F,L=t.box,t.face,t.pole
    def near():
        t.chunk(center,mid,2)
    def sash(x,y,h,lit,side=0,w=.84,d=1.72):
        # Double hung, two lights per sash. Side 0 faces Second.
        def point(u,v,q):
            return (x+u,y+side*q,h+v) if side else (x-q,y+u,h+v)
        def bar(m,u,v,q,a,b,c):
            B(m,*point(u,v,q),*((a,b) if side else (b,a)),c)
        t.chunk()
        # Keep the opening clear. At wharf distance the quantized base
        # mesh cannot resolve a second solid plane just behind the glass.
        for j in (-1,1):bar(5,j*(w/2+.022),-.05,.04,.064,.095,d+.10)
        for bottom in (-.06,d):bar(5,0,bottom,.04,w,.095,.06)
        F(lit,*(point(u,v,.136) for u,v in [(-w/2,0),(w/2,0),(w/2,d),(-w/2,d)]),uv=True)
        t.chunk(center,mid,1)
        for s in (-1,1):bar(1,s*(w/2+.075),-.08,.082,.087,.15,d+.17)
        bar(1,0,d+.035,.09,w+.3,.18,.105)
        bar(1,0,-.13,.098,w+.32,.205,.112)
        bar(1,0,0,.202,.041,.044,d)
        bar(1,0,d/2,.21,w,.052,.073)

    for i,s in enumerate((1,-1)):
        y=mid+s*SPAN/2
        outer=mid+s*SPAN
        row=parts((peak,north,z),s)
        t.footprints[index+i]=row[0]
        t.footprints.extend(row[1:])
        for a,b,w,d,_ in row:t.block(a,b,w,d)
        t.chunk()
        B(5,center,y,floor-4,DEPTH,SPAN,4)
        B(2,center,y,floor,DEPTH,SPAN,3.56,5)
        B(2,center,y,floor+3.56,DEPTH,SPAN,eave-floor-3.56)
        # Sunless recess under the veranda. Keep the outer wall light.
        B(2,center,outer,floor,DEPTH,.063,3.56)
        for x in (front,back):
            F(2,(x,mid,eave),(x,outer,eave),(x,y,z))
        for j in (-1,1):
            # End both slopes exactly on the common valley.
            v=outer+s*.28 if j==s else mid
            h=z-abs(v-y)*RISE/(SPAN/2)
            F(15,(peak,y,z),(back+.28,y,z),(back+.28,v,h),(peak,v,h))
            for x in (peak,back+.28):
                F(1,(x,y,z),(x,v,h),(x,v,h-.18),(x,y,z-.18))
                F(4,(x,y,z-.18),(x,v,h-.18),(x,v,h-.245),(x,y,z-.245))
        B(1,center,outer+s*.252,eave-.41,DEPTH+.61,.085,.16)
        for x in (front,back): B(1,x,outer,floor,.168,.168,eave-floor)
        B(17,back-2.0,y,z-.46,.47,.48,1.24)
        B(17,back-2.0,y,z+.70,.59,.6,.155)
        # Peiser shows an unbroken south wall, then the low service roof.
        _,wy,_,_,_=row[1]
        t.chunk()
        B(16,back+RETURN/2,wy,floor-3,RETURN,WING,3)
        B(2,back+RETURN/2,wy,floor,RETURN,WING,2.88)
        for v in (outer,outer-s*WING):
            F(2,(back,v,floor+2.88),(back,v,floor+3.97),(end,v,floor+2.88))
        for v in (outer+s*.2,outer-s*(WING+.2)):
            F(1,(back,v,floor+3.97),(end+.18,v,floor+2.84),
              (end+.18,v,floor+2.71),(back,v,floor+3.84))
        F(15,(back,wy-2.05,floor+3.97),(back,wy+2.05,floor+3.97),
          (end+.18,wy+2.05,floor+2.84),(end+.18,wy-2.05,floor+2.84))
        for dx in (1.24,3.62):sash(back+dx,outer,floor+.68,6,s,.75,1.5)
        for j in (-1,1):
            sash(front,y+j*.803,floor+4.29,8 if j==s else 6)
        for j in (0,1):
            sash(front,y+j*s*2.14,floor+.80,9 if i==0 and j else 6,0,.89,1.86)
        door=mid+s*1.10
        t.chunk()
        B(5,front-.046,door,floor,.11,1.19,2.84)
        B(12,front-.11,door,floor,.074,1.01,2.34)
        near()
        for j in (1,-1):
            B(1,front-.09,door+j*.62,floor,.18,.115,2.91)
            for h in (.19,1.17):B(13,front-.154,door+.236*j,floor+h,.036,.371,.82)
        B(1,front-.1,door,floor+2.81,.21,1.42,.14)
        B(14,front-.208,door-s*.391,floor+.94,.096,.09,.09)
        B(8,front-.115,door,floor+2.42,.054,.96,.31)
        # Exposed courses and the verge returns only stream at walking range.
        for j in range(1,41):
            h=j*.196
            w=min(SPAN,(HEIGHT-h)*SPAN/RISE)
            B(2,front-.009,y,floor+h,.025,w,.016,2 if h<3.56 else 15)
            if h<eave-floor:B(2,center,outer+s*.009,floor+h,DEPTH,.028,.016,15)
    t.chunk()
    B(18,end+1.3,mid,floor-2,2.60,8,4.49)
    F(15,(end-.1,mid-4.15,floor+2.92),(end-.1,mid+4.15,floor+2.92),
      (end+2.8,mid+4.15,floor+2.48),(end+2.8,mid-4.15,floor+2.48))
    for s in (-1,1):
        y=mid+s*4
        F(18,(end,y,floor+2.47),(end,y,floor+2.91),(end+2.6,y,floor+2.49))
    # Six equal spans under a single flat porch. Thin pierced detail is
    # local LOD. The scallops, posts and rails remain in distant views.
    soffit=floor+3.23
    top=soffit+.36
    B(16,front-.71,mid,floor-2.96,1.42,SPAN*2,2.96)
    B(1,front-.76,mid,floor-.23,1.54,SPAN*2+.07,.22)
    B(2,front-.79,mid,soffit,1.59,SPAN*2+.26,.36)
    B(1,front-.82,mid,top-.095,1.67,SPAN*2+.35,.109)
    B(1,edge,mid,top+.53,.153,SPAN*2+.14,.095)
    bay=(SPAN-.09)/3
    for i in range(-3,4):
        y=mid+i*bay
        t.chunk()
        B(1,edge,y,floor,.17,.17,3.24,31)
        B(1,edge,y,soffit-.14,.24,.24,.155)
        B(1,edge,y,top,.147,.147,.54)
        for s in (-1,1):
            if abs(i+s)>3:continue
            # Paired pierced brackets with a cutout between the curves.
            for a,b,c,d in ((.06,.19,.47,.276),(.19,.34,.276,.14),(.34,.6,.14,.025)):
                for x in (edge-.057,edge+.057):
                    F(1,(x,y+s*a,soffit-c),(x,y+s*b,soffit-d),
                      (x,y+s*b,soffit-d+.085),(x,y+s*a,soffit-c+.085))
        t.chunk(center,mid,1)
        B(1,edge,y,floor,.194,.194,.67)
        B(1,edge,y,floor+.63,.242,.242,.073)
        B(1,edge,y,top+.49,.19,.19,.135)
        if i==3:break
        for j in range(11):
            v=y+bay*(j+1)/12
            for a,b,c,d in ((0,.21,.069,.026),(.21,.33,.026,.055),(.33,.55,.055,.028)):
                L(1,(edge,v,top+a),(edge,v,top+b),c,d,5)
    for s in (1,-1):
        t.chunk()
        y=mid+s*3*bay
        B(1,front-.71,y,top+.53,1.42,.15,.095)
        for j in range(1,8):B(1,edge+j*.174,y,top,.074,.074,.54)
    return walk(t,edge,front,mid,floor)

def walk(t,edge,front,mid,floor):
    """An inferred timber walk over the slope. Export the actual stair treads."""
    t.chunk()
    B=t.box
    left=edge-2.67
    deck=floor-.68
    half=SPAN+.54
    surfaces=[]
    def level(x0,x1,a,b,h,m):
        surfaces.append([x0,a,x1,b,h])
        B(m,(x0+x1)/2,(a+b)/2,h-.19,x1-x0,b-a,.19)
    level(edge-.04,front,mid-SPAN,mid+SPAN,floor,22)
    for s in (1,-1):
        y=mid+s*1.1
        for i in range(3):
            level(edge-(i+1)*.29,edge-i*.29,y-.86,y+.86,floor-.17*(i+1),22)
    level(left,edge,mid-half,mid+half,deck,22)
    for i in range(13):
        y=mid+half*(i/6-1)
        B(1,left+.056,y,deck,.124,.124,1.00)
        B(1,left+.056,y,deck+.96,.16,.16,.075)
        B(16,left+.09,y,deck-3.57,.19,.19,3.4)
        if i<12:
            for j in range(1,7):
                B(2,left+.056,y+half*j/42,deck+.114,.048,.072,.79)
    for h in (.12,.87):B(1,left+.056,mid,deck+h,.1,half*2,.093)
    B(16,left+.10,mid,deck-.44,.20,2*half,.26)
    t.block(left+.05,mid,.09,half*2)
    t.block(edge-.01,mid,.142,.163)
    for i in (-3,-2,-1,1,2,3):t.block(edge,mid+i*(SPAN-.09)/3,.16,.16)
    # Narrow access flights turn along Second, leaving its centre clear.
    for s in (1,-1):
        y=mid+s*half
        x=left+1.03
        n=13
        step=.265
        base=t.land(x,y+s*step*n)
        for i in range(n):
            a=y+s*i*step
            b=a+s*step
            h=deck+(base-deck)*(i+1)/(n+1)
            level(x-.92,x+.92,min(a,b),max(a,b),h,22)
            if i%4==0:
                B(16,x-.86,(a+b)/2,h-3,.12,.12,3.92)
        t.pole(1,(x-.86,y,deck+.94),(x-.86,b,base+.94),.055)
    t.chunk()
    return surfaces
