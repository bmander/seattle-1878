"""The north side of Stewart. The controls fix roof features, not floors."""
from math import hypot
from seattle.grades import grades
from seattle.fits.fit_stewart import (C,S,angle,base,footprint,lots,spacing,wing,depth,rise,
                         inset,double_floor,gallery_w,gallery_d,gallery_floor,storey)


lots_below = grades['stewart_lots']

def grade(x,y,z,cp):
    # Keep exposed downhill foundations. Shave only the uphill edges of
    # the two estimated lots and the narrow rear lean-to at the double.
    if 523<y<562 and -296<x<-215:
        for key,floor in [('S273',double_floor),*lots_below['floors'].items()]:
            # Survey position of 270 is supplied by the town generator.
            X,Y,_ = base(key,cp)
            u,v = (x-X)*C+(y-Y)*S,(y-Y)*C-(x-X)*S
            for a,b,w,d in lots[key]:
                gap = hypot(max(abs(u-a)-w/2,0),max(abs(v-b)-d/2,0))
                if gap<6:
                    f = min(1,(6-gap)/4)
                    z -= max(0,z-floor+lots_below['below_floor'])*f*f*(3-2*f)
    return z


class Lot:
    def __init__(self,t,key,paint):
        self.t,self.key,self.paint = t,key,paint
        self.X,self.Y,self.z = base(key,t.CP)
        t.rotate(self.X,self.Y,angle)
        self.tile(0)
        for row in footprint(key,t.CP):
            t.footprints.append(row)
            if key=='S274':
                # The gallery floor projects beyond the enclosed rooms.
                self.barrier(1.7,1.65,gallery_w-.3,gallery_d-.26)
            else:
                t.fittings.boxes.append(row)
        self.trim = 4

    def barrier(self,a,b,c,d):
        x,y = self.xy((a+c)/2,(b+d)/2)
        self.t.fittings.boxes.append([x,y,c-a,d-b,angle])

    def xy(self,u,v):
        return self.X+C*u-S*v,self.Y+S*u+C*v

    def tile(self,n):
        self.t.chunk(self.X,self.Y,n)

    def box(self,m,u,v,z,w,d,h):
        self.t.box(m,self.X+u,self.Y+v,z,w,d,h)

    def face(self,m,*points,**options):
        self.t.face(m,*[(self.X+u,self.Y+v,z) for u,v,z in points],**options)

    def rod(self,m,p,q,r):
        self.t.pole(m,(self.X+p[0],self.Y+p[1],p[2]),(self.X+q[0],self.Y+q[1],q[2]),r,N=5)

    def shell(self,u,v,w,d,floor,eave):
        self.tile(0)
        b = self.box
        b(22,u,v,floor-4.5,w-.09,d-.09,4.5)
        b(self.paint,u,v,floor,w,d,eave-floor)
        b(24,u,v,floor-.14,w+.12,d+.12,.19)
        for i in (-1,1):
            for j in (-1,1):
                b(self.trim,u+i*(w/2-.052),v+j*(d/2-.052),floor,.15,.15,eave-floor)
        self.tile(1)
        for i in range(1,10):
            b(16,u-w/2+.038,v,floor-.224*i,.033,d-.15,.026)
        self.tile(0)

    def opening(self,side,u,v,z,w=.84,h=1.68,light=6,door=False):
        # Work in elevation coordinates, positive depth out from wall.
        def p(a,b,c):
            if side=='W': return u-b,v+a,z+c
            if side=='E': return u+b,v-a,z+c
            if side=='N': return u-a,v+b,z+c
            return u+a,v-b,z+c
        def box(m,a,b,c,W,D,H):
            self.box(m,*p(a,b,c),*((D,W) if side in 'WE' else (W,D)),H)
        self.tile(0)
        box(5,0,.024,-.052,w+.18,.092,h+.13)
        if door:
            box(12,0,.082,0,w,.055,h-.34)
            self.face(light,p(-w/2,.088,h-.31),p(w/2,.088,h-.31),
                      p(w/2,.088,h),p(-w/2,.088,h),uv=True)
        else:
            self.face(light,p(-w/2,.08,0),p(w/2,.08,0),p(w/2,.08,h),p(-w/2,.08,h),uv=True)
        self.tile(1)
        for j in (-1,1):
            box(self.trim,j*(w/2+.048),.094,-.012,.102,.124,h+.058)
        box(self.trim,0,.129,-.092,w+.32,.228,.1)
        box(self.trim,0,.092,h,w+.28,.16,.106)
        box(24,0,.126,h+.106,w+.36,.218,.047)
        if door:
            box(self.trim,0,.112,h-.36,w,.098,.078)
            for i in (-1,1):
                for k,H in [(.17,.62),(.98,.88)]:
                    box(13,i*.236,.132,k,w*.36,.06,H)
            box(14,w*.39,.18,.91,.084,.076,.165)
        else:
            box(28,0,.101,h/2,w,.064,.056)
            self.tile(2)
            for i in (-1,1):
                box(28,i*w/6,.102,0,.024,.034,h)
                box(28,0,.103,h*(.5+.25*i),w,.036,.026)
        self.tile(0)

    def gable(self,v,length,width,floor,drop):
        z = self.z
        e = z-drop
        self.shell(length/2,v,length,width,floor,e)
        half = width/2+.23
        for x in (0,length):
            self.face(self.paint,(x,v-width/2,e),(x,v+width/2,e),(x,v,z))
        for j in [-1,1]:
            y = v+j*half
            self.face(15,(-.24,v,z),(length+.24,v,z),(length+.24,y,e),(-.24,y,e))
            self.box(self.trim,length/2,y,e-.182,length+.51,.11,.19)
            self.box(5,length/2,y-j*.125,e-.18,length+.4,.21,.125)
            for x,k in [(0,-1),(length,1)]:
                b = x+k*.24
                self.face(self.trim,(b,v,z),(b,y,e),(b,y,e-.2),(b,v,z-.2))
                self.face(5,(x,v,z-.2),(x,y,e-.2),(b,y,e-.2),(b,v,z-.2))
                # Fill the narrow wedge between the wall and overhanging rake.
                edge = v+j*width/2
                self.face(self.paint,(x,v,z),(x,edge,e),(x,edge,e+drop*.23/half))
        self.box(16,length/2,v,z-.038,length+.59,.126,.067)
        self.opening('W',0,v,e+.24,.73,1.17)
        self.opening('E',length,v,e+.39,.67,1.01)
        self.tile(1)
        for j in [-1,1]:
            self.rod(24,(-.246,v,z-.205),(-.246,v+j*half,e-.205),.041)
            self.box(4,-.125,v+j*(half-.28),e-.37,.33,.18,.21)
        self.tile(0)

    def lean(self,u,v,w,d,floor,top):
        h = top-1.04
        self.shell(u,v,w,d,floor,h)
        a,b = u-w/2,u+w/2
        for y in [v-d/2,v+d/2]:
            self.face(self.paint,(a,y,h),(b,y,h),(a,y,top))
        self.face(15,(a,v-d/2-.13,top),(b+.2,v-d/2-.13,h),
                  (b+.2,v+d/2+.13,h),(a,v+d/2+.13,top))
        self.box(24,b+.18,v,h-.15,.12,d+.32,.16)

    def flue(self,u,v,cap):
        self.box(17,u,v,cap-2.28,.48,.57,2.18)
        self.box(17,u,v,cap-.21,.6,.69,.16)
        self.box(5,u,v,cap-.05,.43,.51,.05)

    def stair(self,end,v,floor,width,landing):
        # Solve the bottom tread against the baked walking surface.
        step = .29
        count = 1
        while count < 30:
            start = end-count*step
            drop = floor-self.t.land(*self.xy(start,v))
            if drop/count<=.19: break
            count += 1
        h = drop/count
        treads = []
        for i in range(count):
            x = start+i*step
            top = floor-h*(count-i)
            self.box(22,x+step/2,v,top-.65,step,width,.64)
            self.box(20,x+step/2,v,top-.06,step+.024,width+.078,.06)
            treads.append([x,x+step,0,top])
        self.tile(1)
        for j in (-1,1):
            y = v+j*width/2
            for x,z in [(start,floor-drop),(end,floor)]:
                self.box(self.trim,x,y,z-.25,.135,.135,1.22)
                self.box(24,x,y,z+.97,.18,.18,.063)
            self.rod(self.trim,(start,y,floor-drop+.9),(end,y,floor+.9),.066)
            for i in range(1,count):
                self.box(self.trim,start+i*step,y,floor-(count-i)*h-.1,.05,.05,1.02)
        self.tile(0)
        return dict(origin=list(self.xy(0,v)),axis=[C,S],width=width/2,
                    treads=treads+[[end,end+landing,0,floor]])

    def double(self):
        f,e = double_floor,self.z-rise
        mid = spacing/2
        for i,v in enumerate([0,spacing]):
            self.gable(v,depth,wing,f,rise)
            for j in [-1,1]:
                self.opening('W',0,v+j*1.26,f+.73,.88,1.82,8 if j==1-i else 6)
            sign = 1 if i else -1
            # The long south wall in G reads almost solid white.
            for u in ([2.16,5.96] if i else [6.32]):
                self.opening('N' if i else 'S',u,v+sign*wing/2,f+.78,.78,1.48)
            self.opening('S' if i else 'N',1.21,v-sign*wing/2,f+.86,.66,1.41)
            self.flue(5.4,v-.36,self.z+.71)
        self.shell((depth+inset)/2,mid,depth-inset,spacing-wing,f,e)
        crest = (depth+inset)/2
        for x in [inset,depth]:
            self.face(15,(x,wing/2,e),(x,spacing-wing/2,e),
                      (crest,spacing-wing/2,e+1.88),(crest,wing/2,e+1.88))
        self.lean(*lots[self.key][-1],f,e-.075)
        for j in [-1,1]:
            self.opening('W',inset,mid+j*1.17,f,.98,2.34,9,True)
            self.opening('E',depth+2.52,mid+j*1.12,f,1,2.22,6,True)
            for v in [2.71,5.94]:
                self.opening('E',depth+2.52,mid+j*v,f+.8,.72,1.21)
        self.box(20,1.97,mid,f-.17,2.36,spacing-wing,.17)
        self.box(15,2,mid,f+2.61,2.46,spacing-wing,.13)
        for j in (-1,1):
            self.box(4,.9,mid+j*2.86,f,.14,.14,2.66)
        for i in range(13):
            self.tile(1)
            self.box(16,.887+.18*i,mid,f-.012,.013,spacing-wing,.014)
        self.tile(0)
        entry = self.stair(.79,mid,f,3.83,inset-.79)
        entry['treads'][-1].append((spacing-wing)/2)
        for j in (-1,1):
            y = mid+j*(spacing-wing)/2
            self.barrier(.79,min(y,mid+j*1.915),.89,max(y,mid+j*1.915))
            for h in [.12,.91]:
                self.box(4,.86,mid+j*2.46,f+h,.1,1.09,.085)
            for i in range(6):
                self.box(4,.86,mid+j*(2+i*.158),f+.2,.046,.046,.72)
        return entry

    def gallery(self):
        w,d,f = gallery_w,gallery_d,gallery_floor
        z = self.z
        self.shell((w+1.4)/2,(d+1.39)/2,w-2,d-1.91,f,z-.14)
        # A broad two-storey return under one shallow hipped roof.
        a,b = (w/2,5.1,z+1.52),(w/2,d-4.3,z+1.52)
        self.face(15,(0,0,z),(w,0,z),a)
        self.face(15,(0,d,z),(w,d,z),b)
        for u in [0,w]:
            self.face(15,(u,0,z),(u,d,z),b,a)
        self.box(16,w/2,(5.1+d-4.3)/2,z+1.46,.16,d-9.26,.1)
        self.flue(w*.41,4,z+2.07)
        self.flue(w*.64,8,z+2.27)
        for j in [0,1]:
            h = f if not j else z-storey
            for i in range(3):
                self.opening('S',2.86+2.2*i,1.65,h+.62,.9,1.91,8 if j+i==1 else 6)
            for i in range(5):
                v = 2.87+1.71*i
                door = i==4
                self.opening('W',1.7,v,h if door else h+.62,1.0 if door else .93,
                             2.44 if door else 1.92,9 if door else 6,door)
                self.opening('E',w-.3,v,h+.7,.85,1.65)
            for x in [3,5,7]: self.opening('N',x,d-.26,h+.76,.79,1.58)
        self.box(22,w/2,d/2,f-4,w-.25,d-.25,3.86)
        for h in (f,z-storey,z):
            self.box(20 if h!=z else 5,w/2,d/2,h-.18,w,d,.18)
            self.box(4,w/2,0,h-.22,w+.1,.14,.23)
            self.box(4,0,d/2,h-.22,.14,d+.1,.23)
            self.box(24,w/2,d,h-.2,w+.1,.12,.2)
            self.box(24,w,d/2,h-.2,.12,d+.1,.2)
        for side,length,n in [('S',w,4),('W',d,6)]:
            def pos(a): return (a,.11) if side=='S' else (.11,a)
            def part(m,a,h,breadth,thick,height):
                self.box(m,*pos(a),h,*((breadth,thick) if side=='S' else (thick,breadth)),height)
            for i in range(n+1):
                u = .11+(length-.22)*i/n
                if i or side=='S':
                    part(4,u,f,.133,.133,z-f)
                    part(16,u,f-3.94,.165,.165,3.92)
                    self.tile(1)
                    for h in [f,z-storey]:
                        part(4,u,h,.207,.207,.44)
                        part(4,u,h+2.71,.217,.217,.22)
                        part(24,u,h+2.92,.296,.296,.094)
                    self.tile(0)
                if not i:continue
                span = (length-.22)/n
                for h in [f,z-storey]:
                    if side=='W' and h==f and i==5:continue
                    part(4,u-span/2,h+.85,span,.098,.092)
                    self.tile(1)
                    part(24,u-span/2,h+.1,span,.076,.075)
                    for j in range(1,14):
                        part(4,u-j*span/14,h+.155,.038,.038,.7)
                    for k in [-1,1]:
                        at = u-span/2+k*span/2
                        self.rod(4,(*pos(at),h+2.32),(*pos(at-k*.55),h+2.92),.06)
                    self.tile(0)
        # Close the short exposed returns against the outside walls.
        for h in [f,z-storey]:
            for level in [.1,.85]:
                self.box(4,.86,d-.11,h+level,1.55,.09,.09)
                self.box(4,w-.11,.86,h+level,.09,1.55,.09)
            self.tile(1)
            for i in range(1,11):
                self.box(4,.11+i*.144,d-.11,h+.17,.038,.038,.7)
                self.box(4,w-.11,.11+i*.144,h+.17,.038,.038,.7)
            self.tile(0)
        v = .11+4.5*(d-.22)/6
        entry = self.stair(0,v,f,1.82,1.7)
        # Walk the full L-shaped lower gallery, staying inside the rails.
        entry['treads'][-1:] = [[0,1.7,d/2-v,f,d/2],[1.7,w,.825-v,f,.825]]
        self.barrier(0,0,.11,v-.99)
        self.barrier(0,v+.99,.11,d)
        self.barrier(0,0,w,.11)
        self.barrier(0,d-.11,w,d)
        self.barrier(w-.11,0,w,d)
        return entry

    def cottage(self,high):
        f = lots_below['floors'][self.key]
        (u,v,w,d),rear = lots[self.key]
        self.gable(v,w,d,f,2.9 if high else 3.27)
        self.lean(*rear,f,f+3.37)
        self.flue(w*.58,.34,self.z+.77)
        for j in range(2 if high else 1):
            h = f+2.79*j
            for i in [-1,0,1]:
                door = i==j==0
                self.opening('W',0,i*d*.31,h if door else h+.63,.97 if door else .78,
                             2.27 if door else 1.6,9 if door else 6,door)
            for i in range(3):
                x = w*(.18+.318*i)
                self.opening('N',x,d/2,h+.7,.75,1.54)
                if i!=1:self.opening('S',x,-d/2,h+.67,.8,1.65,8 if i+j==1 else 6)
        for i in [-1,1]:
            self.opening('E',rear[0]+rear[2]/2,rear[1]+i*1.06,f+.72,.7,1.27)
        return self.stair(-.77,0,f,1.62,.77)


def build(t):
    t.stewart = {}
    for key,paint in [('S273',1),('S274',2),('S439',18),('S440',1)]:
        if key in ('S273','S274'):t.fittings.begin(key)
        house = Lot(t,key,paint)
        if key=='S273': entry = house.double()
        elif key=='S274': entry = house.gallery()
        else:
            entry = house.cottage(key=='S440')
            house.box(20,-.39,0,entry['treads'][-1][3]-.16,.78,1.76,.16)
        t.stewart[key] = entry
        t.rotate()
        t.chunk()
        if key in ('S273','S274'):t.fittings.end()
