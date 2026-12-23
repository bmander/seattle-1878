"""Yesler's mill. Local u runs east along the surveyed ridge, v faces the bay's north shore."""
import json
from math import atan2, ceil, cos, sin, pi, hypot
from random import Random
from seattle.paths import DATA
from seattle.builders import foreshore
from seattle.grades import TIDE

DECK = -51.65
SEA = TIDE
# The inside of the mill, which the page reads too: src/mill/millPlan.js.
PLAN = json.loads((DATA/'mill_plan.json').read_text())
RISE = -PLAN['deck']
STAIRS = (2,7,12)
NORTH = 7*4.4292+2.2 # the middle of the one on the north side

def without(box,holes):
    """The parts of a floor [west, east, south, north] around its holes."""
    parts=[box]
    for a,b,c,d in holes:
        rest=[]
        for w,e,s,n in parts:
            if a>=e or b<=w or c>=n or d<=s:
                rest.append((w,e,s,n))
                continue
            l,r=max(a,w),min(b,e)
            rest+=[p for p in ((w,l,s,n),(r,e,s,n),(l,r,s,c),(l,r,d,n)) if p[1]-p[0]>.001 and p[3]-p[2]>.001]
        parts=rest
    return parts

class Yard:
    def __init__(self,t):
        self.t=t
        self.r=Random(187803)
        self.x,self.y,self.peak=t.CP[321]
        ax,ay,_=t.CP[103]
        self.length=hypot(ax-self.x,ay-self.y)
        self.a=atan2(ay-self.y,ax-self.x)
        self.decks=[]
        t.rotate(self.x,self.y,self.a)

    def xy(self,u,v):
        return self.t.transform(self.x+u,self.y+v)

    def mark(self,i):
        x,y,z=self.t.CP[i]
        x-=self.x; y-=self.y
        c,s=cos(self.a),sin(self.a)
        return x*c+y*s,y*c-x*s,z

    def box(self,m,u,v,z,w,d,h,ao=25):
        self.t.box(m,self.x+u,self.y+v,z,w,d,h,ao)

    def pt(self,p):
        return self.x+p[0],self.y+p[1],p[2]

    def face(self,m,*pts,ao=25):
        self.t.face(m,*map(self.pt,pts),ao=ao,uv=True)

    def rod(self,m,a,b,r,R=None,n=6):
        self.t.pole(m,self.pt(a),self.pt(b),r,R,n)

    def tile(self,u=0,v=0,k=0):
        self.t.chunk(self.x+u,self.y+v,k)

    def solid(self,u,v,w,d,building=False):
        # Use oriented collision boxes so the long diagonal quay stays smooth.
        self.solids.append([*self.xy(u,v),w,d,self.a])
        if building:self.t.footprints.append(self.solids[-1])

    def cable(self,a,b,sag=.18,r=.022,m=5,n=8):
        last=a
        for j in range(1,n+1):
            f=j/n
            p=[x+(y-x)*f for x,y in zip(a,b)]
            p[2]-=4*sag*f*(1-f)
            self.rod(m,last,p,r,n=4)
            last=p

    def wharf(self):
        # Breaks in the 1884 Sanborn sheet, in mill metres. Simplify the
        # landward end for the earlier sawmill. Each convex panel feeds
        # rendering, collision detection and the map outline together.
        west=(-191,-7.3); fork=(-149,-7.3); branch=(-112,12.55)
        foot=(-190,-54.6); step=(-149,-53.37); corner=(-149,-46)
        self.decks=[
            [foot,step,fork,west],
            [corner,(-85,-43.35),(-85,16),branch,fork],
            [fork,branch,(-179.5,71),(-195.4,61.5)],
            [(-85,-39.5),(-45,-39.5),(-45,22),(-85,16)],
            [(-45,-54.5),(-7,-53.4),(-7,15),(-21,25.4),(-45,22)],
            [(-7,-64.3),(44,-63.5),(44,14.1),(-7,15)],
            [(44,-34),(81,-34),(81,17),(44,14.1)],
            # Lumber wharf north of the 1884 line. W puts its water edge here,
            # and the Peterson view of 1878 has two schooners along it. F was
            # taken over this wharf. It has open water and logs down to the lower
            # border, where the edge just shows from (-103,51) to (-112,57).
            [(-112,12.55),(-85,16),(-45,22),(-21,25.4),(-62,41),(-85,38.8)],
            [(-112,12.55),(-85,38.8),(-110.5,56.3),(-118,57)],
            [(-112,12.55),(-118,57),(-150,45.5)]]
        for poly in self.decks:
            self.tile()
            for b,c in zip(poly[1:],poly[2:]):
                self.face(50,*[(x,y,DECK) for x,y in (poly[0],b,c)])
            for x in range(-188,81,5):
                for y in range(-62,70,6):
                    if all((u-a)*(y-b)>=(v-b)*(x-a) for (a,b),(u,v) in zip(poly,poly[1:]+poly[:1])):
                        self.tile(x,y,1)
                        self.rod(39,(x,y,SEA-.6),(x,y,DECK),.24,.19)
        outline=[(44,14.1),(-7,15),(-21,25.4),(-62,41),(-85,38.8),(-110.5,56.3),(-118,57),(-150,45.5),(-179.5,71),(-195.4,61.5),
                 fork,west,foot,step,corner,(-85,-43.35),(-85,-39.5),(-45,-39.5),
                 (-45,-54.5),(-7,-53.4),(-7,-64.3),(44,-63.5),(44,-34),(58,-34)]
        for (u,v),(a,b) in zip(outline,outline[1:]):
            du,dv=a-u,b-v
            count=ceil(hypot(du,dv)/3.9)
            self.tile()
            self.face(22,(u,v,DECK),(a,b,DECK),(a,b,DECK-.77),(u,v,DECK-.77))
            self.rod(23,(u,v,DECK+.06),(a,b,DECK+.06),.137,n=4)
            for j in range(count+1):
                x,y=u+du*j/count,v+dv*j/count
                self.tile(x,y,1)
                high=j%3==1
                top=DECK+(.63 if high else .04)
                self.rod(39,(x,y,SEA-.9),(x,y,top),.27,.215,9)
                if high:
                    self.solid(x,y,.43,.43)
                    self.rod(16,(x,y,top-.11),(x,y,top-.04),.23,n=9)
                    self.rod(23,(x,y,top),(x,y,top+.022),.21,n=9)
                if j<count:
                    self.rod(22,(x,y,SEA+.13),(x+du/count,y+dv/count,DECK-.46),.118,n=4)


    def lumber(self,u,v,z,rows,width=1.52,length=5.6):
        self.tile(u,v,1)
        box=self.box
        if z==DECK:self.solid(u,v,length+.18,width)
        for end in [-1,1]:box(22,u+end*length*.37,v,z,.17,width,.15)
        z+=.15
        for j in range(rows):
            if j and j%5==0:
                for end in [-1,1]:box(22,u+end*length*.36,v,z,.11,width,.065)
                z+=.065
            x=u+self.r.uniform(-.18,.18)
            box(self.r.choice([20,22,23,24,18]),x,v,z,length,width,.095)
            z+=.108
        self.tile(u,v,2)
        for j in range(7):
            box(self.r.choice([22,23,20]),u+self.r.uniform(-.13,.13),v+width*(j-3)/7,z,length,width*.137,.06)

    def skip(self,rows):
        # Draw what a pile would have drawn, so that all others stay as they are.
        for j in range(rows):self.r.uniform(-.18,.18);self.r.choice([20,22,23,24,18])
        for j in range(7):self.r.choice([22,23,20]);self.r.uniform(-.13,.13)

    def window(self,u,v,z,w,h,lit=False,end=False):
        # Sashes in the long walls and in the east end.
        def p(a,b):return (u,v+a,z+b) if end else (u+a,v,z+b)
        def rail(a,b,d,e):
            self.box(24,*p(a,b),.11 if end else d,d if end else .11,e)
        self.face(9 if lit else 7,p(-w/2,0),p(w/2,0),p(w/2,h),p(-w/2,h))
        for a in [-w/2,0,w/2]:rail(a,0,.085 if a else .039,h)
        for b in [0,h/3,h*.66,h]:rail(0,b,w+.13,.082 if b in (0,h) else .043)

    def hall(self):
        """What one walks on in the mill, the first that fits, and what stands in the way."""
        bay=self.length/14
        half,level=PLAN['half'],lambda z:round(DECK+RISE+z,3)
        floors=[]
        # The stile over the rolls, up from the middle aisle and down to the north one.
        q=PLAN['bridge']
        a,b=q['s']; c,d=q['platform']; rise=q['top']/q['steps']
        floors.append([a,b,c,d,level(q['top'])])
        for i in range(1,q['steps']):
            for v in (c-i*q['tread'],d+(i-1)*q['tread']):
                floors.append([a,b,round(v,3),round(v+q['tread'],3),level(q['top']-i*rise)])
        # Three stairs from the wharf up to the gallery.
        for j in STAIRS:
            x=j*bay+1.3
            for i in range(10):
                floors.append([round(x-.965,3),round(x+.965,3),round(-11.295+.3*i,3),round(-10.995+.3*i,3),round(DECK+.174*(i+1),3)])
        # One on the north side, for whoever works at the log slip. Our addition.
        for i in range(10):
            floors.append([round(NORTH-.965,3),round(NORTH+.965,3),round(9.17-.3*i,3),round(9.47-.3*i,3),round(DECK+.174*(i+1),3)])
        floors+=[[*f['box'],level(f['z'])] for f in PLAN['floors']]
        # Closed bays, the posts between them, and the gables with their wide doors.
        for j in range(15):
            for side,name in ((-1,'south'),(1,'north')):
                if j<14 and j not in PLAN['open'][name]:self.solid((j+.5)*bay,side*half,bay,.18)
                if [j,side] not in PLAN['open']['noPost']:self.solid(j*bay,side*half,.32,.31)
        for u in (0,self.length):
            for side in (-1,1):self.solid(u,side*4.17,.2,4.61)
            self.solid(u,0,.2,3.8)
        for q in PLAN['solids']+[t for t in PLAN['traps'] if t.get('solid')]:
            w,e,s,n=q['box']
            self.solid((w+e)/2,(s+n)/2,e-w,n-s)
        return dict(box=[0,round(self.length,3),-12,9.5],floors=floors)

    def sawmill(self):
        F=DECK+RISE
        L=self.length
        half=PLAN['half']
        peak=self.peak
        eave=peak-2.82
        box,rod,face=self.box,self.rod,self.face
        self.tile()
        # The whole mill on the maps. On foot only its walls and machines stand in the way.
        self.t.footprints.append([*self.xy(L/2,0),L,half*2,self.a])
        # The floor stays an inch below the planks of src/mill/millHouse.js, and has the same holes.
        holes=[(w-.03,e+.03,s-.03,n+.03) for w,e,s,n in (h['box'] for h in PLAN['holes']+PLAN['traps'])]
        def floor(w,e,s,n,m,z,h):
            for w,e,s,n in without((w,e,s,n),holes):box(m,(w+e)/2,(s+n)/2,F+z,e-w,n-s,h)
        floor(0,L,-half,half,5,-.34,.24)
        floor(0,L,-half,half,22,-.1,.07)
        for side in [-1,1]:
            y=side*half
            face(15,(0,0,peak),(L,0,peak),(L+.39,y*1.08,eave-.23),(-.37,y*1.08,eave-.23))
            box(22,L/2,y*1.08,eave-.45,L+.76,.17,.23)
            box(22,L/2,y,eave-.49,L,.27,.47)
            # The sill is let down where the logs come in.
            for a,b in [(0,L)] if side<0 else [(0,2*L/14),(4*L/14,L)]:box(23,(a+b)/2,y,F-.37,b-a,.29,.37)
        box(16,L/2,0,peak-.052,L+.26,.23,.13)
        for u,sign in [(0,-1),(L,1)]:
            self.tile()
            face(51,(u,-half,eave),(u,half,eave),(u,0,peak))
            for s in [-1,1]:
                rod(23,(u+sign*.04,0,peak),(u+sign*.04,s*half*1.08,eave-.24),.16,n=4)
                if u and s>0:
                    # A hatch in the north half of the east end, for the lumber. Our addition.
                    (a,b),(low,high)=PLAN['hatch']['l'],PLAN['hatch']['z']
                    for c,d,e,g in without((1.865,6.475,0,eave-F),[(a,b,low,high)]):box(51,u,(c+d)/2,F+e,.18,d-c,g-e)
                    for v in (a-.07,b+.07):box(23,u+.1,v,F+low-.14,.14,.14,high-low+.28)
                    for z in (low-.14,high):box(23,u+.1,(a+b)/2,F+z,.14,b-a,.14)
                    # Its two leaves stand open.
                    for v in (a-.04,b+.04):
                        box(51,u+.79,v,F+low,1.2,.05,high-low)
                        for z in (low+.2,high-.3):box(22,u+.79,v+(.045 if v>a else -.045),F+z,1.14,.04,.13)
                    continue
                box(51,u,s*4.17,F,.18,4.61,eave-F)
            box(51,u,0,F+3.1,.18,3.8,eave-F-3.1)
            # The floor ends here, above the wharf or the shed.
            for z in (.5,.98):box(22,u,0,F+z,.09,3.7,.13)
            self.tile(u,0,1)
            for s in [-1,1]:
                box(23,u+.12*sign,1.88*s,F,.19,.22,3.14)
                if sign>0 and s<0:self.window(u+.178,s*3.42,F+1.17,1.3,1.8,s<0,True)
            box(20,u+.14*sign,0,F+3.07,.17,4.66,.17)
            for j in range(5):box(5,u+.025*sign,0,eave+.26+j*.17,.14,1.76,.082)
        bay=L/14
        for j in range(15):
            u=j*bay
            for side in [-1,1]:
                y=half*side
                self.tile(u,y,1)
                for v in (y,1.9 if side>0 and j in (5,6) else side*2.22): # clear of the belt to the saw
                    rod(39,(u,v,DECK-.2),(u,v,F-.21),.24,.21)
                    rod(22,(u,v,DECK+.34),(u+(1 if j<14 else -1)*1.3,v,F-.26),.11,n=4)
                joined=[j,side] in PLAN['open']['noPost']
                if not joined:box(23,u,y,F,.32,.31,eave-F)
                rod(22,(u,0,peak-.08),(u,y*1.08,eave-.34),.137,n=4)
                if joined:
                    # Two bays without a post between them, for the logs. A header under
                    # the plate carries the roof over to the posts on either side.
                    box(23,u,y,F+3.26,2*bay,.3,eave-F-3.7)
                    box(23,u,y,F-.62,2*bay,.29,.28)
                    for sign in [-1,1]:rod(23,(u+sign*(bay-.12),y,F+2.3),(u+sign*(bay-1.2),y,F+3.34),.115,n=4)
                if j==14:continue
                x=u+bay/2
                if j in PLAN['open']['south' if side<0 else 'north']:
                    if side<0 and j in [0,5,10]:self.skip(7)
                    if side<0 or j not in (2,3):
                        for sign in [-1,1]:
                            rod(23,(x+sign*(bay/2-.12),y,F+2.18),(x+sign*.78,y,eave-.4),.115,n=4)
                    continue
                self.tile()
                box(51,x,y,F,bay,.18,eave-F,19)
                self.tile(x,y,1)
                if j%3!=0:self.window(x,y+side*.14,F+1.39,1.76,1.58,j in (2,8,12) and side<0)
                self.tile(x,y,2)
                for off in [-1.8,-1.32,1.32,1.8]:box(22,x+off,y+side*.11,F,.063,.071,3.96)
        self.tile(NORTH,8,1)
        for i in range(10):box(23,NORTH,9.32-.3*i,DECK+i*.174,1.93,.31,.174)
        # Lean-to, borne on forked posts as seen in the Mill Street view.
        self.tile()
        face(15,(-.5,-6.4,-46.04),(L+.59,-6.4,-46.04),(L+.59,-13.23,-47.91),(-.5,-13.23,-47.91))
        box(23,L/2,-13.2,-48.12,L+1.1,.17,.23)
        box(22,L/2,-12.51,-48.19,L,.24,.36)
        # The gallery is cut out for its stairs and narrow beside the boiler.
        (a,b),inner=PLAN['gallery']['narrow']['s'],PLAN['gallery']['narrow']['l']
        wells=[(j*bay+.32,j*bay+2.28,-9.71,-8.3) for j in STAIRS]
        for w,e,s,n in without((0,L,-9.7,-6.42),[*wells,(a,b,-9.71,inner)]):box(22,(w+e)/2,(s+n)/2,F-.32,e-w,n-s,.32)
        box(23,a-.14,-9.43,DECK,.28,.29,1.69)
        for j in range(15):
            x=j*bay
            self.tile(x,-10,1)
            box(23,x,inner-.15 if a<x<b else -9.43,DECK,.28,.29,1.69)
            rod(22,(x,-6.2,-46.12),(x,-13.2,-48),.157,n=4)
            if j==9:continue
            box(22,x,-12.48,DECK,.275,.275,3.74)
            self.solid(x,-12.48,.275,.275)
            for sign in [-1,1]:
                if 0<=j+sign<=14:rod(23,(x,-12.48,-49.48),(x+sign*1.32,-12.48,-48.08),.12,n=4)
            if j in [2,7,12]:
                for i in range(10):box(23,x+1.3,-11.14+.3*i,DECK+i*.174,1.93,.31,.174)
        u,v,h=self.mark(104)
        self.tile()
        box(17,u,v,DECK,1.81,1.79,4.89)
        self.solid(u,v,1.8,1.8)
        rod(5,(u,v,-47),(u,v,h),.61,.41,18)
        for j in range(8):
            z=h-.22-j*1.35
            rod(16,(u,v,z-.11),(u,v,z),.46+j*.024,n=18)
        for x,y,z in [(27,-12.5,-47.74),(57,-12.5,-47.74),(39,0,peak)]:
            self.cable((u,v,h-1.17),(x,y,z),.095,.023)
        # Skids over the exposed west loading sill, with a diagonal brace below.
        for x in [22.98,23.72,24.46]:
            rod(23,(x,-9.34,F),(x,-16.39,DECK+.08),.124,n=4)
            rod(22,(x,-9.44,DECK+.16),(x,-12.47,F-.86),.087,n=4)
        self.solid(23.72,-13.05,1.74,6.73)
        # West shed steps down and shifts north from the upper ridge.
        u,v,h=self.mark(320)
        self.solid(u/2,v,-u,11.4,True)
        box(51,u/2,v,DECK+.86,-u,11.4,h-DECK-3.1)
        # Like the mill, on a raised floor and thick short posts, open below. D
        # shows them under the south side of the mill. No view shows them here.
        box(22,u/2,v,DECK+.6,-u+.1,11.5,.27)
        for k in range(6):
            for w in (-5.55,-1.85,1.85,5.55):
                x=u+.3+(-u-.6)*k/5
                rod(39,(x,v+w,DECK-.2),(x,v+w,DECK+.62),.24,.21)
        for side in (-1,1):
            y=v+side*6.05
            face(15,(u,v,h),(0,v,h),(0,y,h-2.36),(u-.33,y,h-2.36))
            box(22,u/2,y,h-2.56,-u+.68,.15,.23)
            for i in range(5):
                x=u*(i+.5)/5
                self.window(x,v+side*5.85,DECK+2.08,1.38,1.39)
                for k in (-1,1):box(22,x+k*1.25,v+side*5.53,DECK,.24,.24,1.4)
        face(51,(u,v-5.74,h-2.25),(u,v+5.74,h-2.25),(u,v,h))

    def freight(self,idx,w,d,rise,white=False):
        # Only one end of each ridge is fixed. Extend south, keeping the cargo lane clear.
        u,v,h=self.mark(idx)
        e=h-rise
        self.tile()
        self.solid(u,v-d/2,w,d,True)
        self.box(51,u,v-d/2,DECK,w,d,e-DECK)
        for s in [-1,1]:
            x=u+s*(w/2+.37)
            self.face(15,(u,v,h),(u,v-d,h),(x,v-d-.39,e-.19),(x,v+.39,e-.19))
            self.box(23,x,v-d/2,e-.42,.19,d+.8,.26)
            for j in range(int(d/4)):
                y=v-2-j*4
                self.tile(x,y,1)
                if j%3:self.window(x-s*.22,y,e-1.78,1.02,1.21,j==1 and idx==111)
                else:self.box(13,x-s*.21,y,DECK,.22,2.9,3.32)
            self.tile()
            y=v if s>0 else v-d
            self.face(51,(u-w/2,y,e),(u+w/2,y,e),(u,y,h))
            if white:
                self.box(1,u,y+s*.04,DECK,w,.05,e-DECK)
                self.face(1,(u-w/2,y+s*.066,e),(u+w/2,y+s*.066,e),(u,y+s*.066,h-.02))
            self.box(5,u,y+s*.03,DECK,3.85,.2,min(3.82,e-DECK-.16))
            self.tile(u,y,1)
            for i in [-1,1]:
                self.box(23,u+2.62*i,y+s*.18,DECK,1.84,.13,min(3.8,e-DECK-.14))
                self.rod(22,(u+1.76*i,y+s*.28,DECK+.22),(u+3.49*i,y+s*.28,min(e-.25,DECK+3.52)),.11,n=4)
            if w>10:self.window(u,y+s*.19,e+.24,1.49,1.26,idx==331)

    def cargo(self):
        # Iron-banded casks, rough crates and mooring bitts. These are
        # grouped off the through lane and stream independently of the pier.
        box,rod=self.box,self.rod
        for u,v in [(61,-14.5),(10,-15),(-19,-17),(-38,-32),(-55,-26),(-75,-36),
                    (-89,-21),(-117,-38),(-134,-24),(-144,-40),(-159,-32),
                    (-183,-41),(-183,-20),(-119,3),(-150,12),(-32,13),(38,11)]:
            self.tile(u,v,1)
            self.solid(u,v,3.75,1.92)
            for j in range(3):
                x,y=u-1.19+.82*j,v-.55+.21*(j%2)
                z=DECK
                h=self.r.uniform(.87,1.27)
                box(23,x,y,z,.83,1.02,h)
                for s in [-1,1]:
                    for f in [.04,h-.12]:box(20,x,y+s*.525,z+f,.85,.076,.09)
                    rod(22,(x-.39,y+s*.53,z+.1),(x+.39,y+s*.53,z+h-.1),.062,n=4)
            for j in range(4):
                x=u-.77+j*.729
                y=v+.53
                h=self.r.uniform(.81,1.15)
                for m,a,b,r,R in [(22,0,.46,.294,.357),(18,.46,1,.357,.294),
                                   (5,.05,.104,.308,.322),(5,.42,.479,.366,.366),
                                   (5,.855,.91,.32,.315),(23,.998,1.015,.275,.275)]:
                    rod(m,(x,y,DECK+h*a),(x,y,DECK+h*b),r,R,10)
        for u,v in [(-48,-37.8),(-81,-37.8),(-188,-25),(-172,-52),(-160,-11.9),
                    (-130,-42),(-41,-51),(-6,13),(-140,29)]:
            self.tile(u,v,1)
            self.solid(u,v,1.52,.64)
            box(22,u,v,DECK,1.72,.62,.24)
            for x in [u-.48,u+.48]:
                box(23,x,v,DECK,.27,.27,.95)
                box(5,x,v,DECK+.81,.3,.3,.08)
            rod(16,(u-.87,v,DECK+.65),(u+.87,v,DECK+.65),.083)
            self.tile(u,v,2)
            for i in range(56):
                def loop(j):
                    t=pi*j/7
                    r=.23+.005*j
                    return (u+r*cos(t),v+1.04+r*sin(t),DECK+.047)
                rod(20,loop(i),loop(i+1),.039,n=4)

    def berth(self,u,v,turn):
        # The same yard with its origin and axis at a mooring.
        b=Yard(self.t)
        b.x,b.y=self.xy(u,v)
        b.a=self.a+turn
        b.solids=self.solids
        self.t.rotate(b.x,b.y,b.a)
        return b

    def logs(self):
        # Peterson 1878 and W: saw logs fill the cove between the wharf,
        # the bank and the end branch. Bundles lie at mixed angles.
        cove=[(-396,-446),(-376,-410),(-378,-352),(-402,-318),(-450,-306),(-520,-304),
              (-544,-338),(-530,-384),(-486,-388),(-440,-424)]
        def inside(x,y):
            n=False
            for (a,b),(c,d) in zip(cove,cove[1:]+cove[:1]):
                if (b>y)!=(d>y) and x<(c-a)*(y-b)/(d-b)+a:n=not n
            return n
        self.t.rotate()
        r=self.r
        y=-446.
        while y<-304:
            x=-544+r.uniform(0,6)
            turn=r.gauss(1.35,.16)
            while x<-374:
                if r.random()<.12:turn=r.gauss(1.35,.4)
                length=r.uniform(7,15)
                a,b=cos(turn)*length/2,sin(turn)*length/2
                clear=not any(hypot(x-u,y-v)<k for u,v,k in self.keep)
                if clear and inside(x+a,y+b) and inside(x-a,y-b) and r.random()<.86:
                    self.t.chunk()
                    size=r.uniform(.24,.46)
                    wood=r.choice([39,39,22,23,20])
                    # F and AY show where the logs end and open water begins.
                    if all(foreshore.inside(x+k*a,y+k*b,foreshore.COVE) for k in (-1,1)):
                        self.t.pole(wood,(x-a,y-b,SEA+.06),(x+a,y+b,SEA+.09),size,size*.8,5)
                x+=r.uniform(.8,1.9)
            y+=r.uniform(8,11)
        self.t.rotate(self.x,self.y,self.a)

    def lantern_store(self):
        # A long low store under a steep roof. Point 100 is its louvred lantern.
        # Ridge from the ruins of July 1879 and AC: level at -46 for 18 m.
        w,d,top,eave=8.4,18.4,-46.,-49.3
        x,y,_=self.t.CP[100]
        b=Yard(self.t)
        b.x,b.y=x+.53*1.3,y+.848*1.3
        b.a=self.a
        b.solids=self.solids
        self.t.rotate(b.x,b.y,b.a)
        b.tile()
        b.solid(0,0,w,d,True)
        b.box(16,0,0,DECK,w,d,eave-DECK)
        for s in (-1,1):
            o=s*(w/2+.35)
            b.face(15,(0,-d/2-.35,top),(0,d/2+.35,top),(o,d/2+.35,eave-.2),(o,-d/2-.35,eave-.2))
            b.face(1 if s<0 else 16,(-w/2,s*d/2,eave),(w/2,s*d/2,eave),(0,s*d/2,top))
            for v in (-5,0,5):b.window(s*(w/2+.02),v,DECK+.95,1,1.05,end=True)
        b.box(1,0,-d/2-.04,DECK,w,.06,eave-DECK)
        b.box(5,0,-d/2-.1,DECK,1.9,.1,2.1)
        for u in (-2.6,2.6):b.window(u,-d/2-.13,DECK+.8,1.5,1.2)
        # Awning on brackets over the front.
        b.face(22,(-w/2,-d/2-.05,eave+.15),(w/2,-d/2-.05,eave+.15),(w/2,-d/2-2.1,eave-.3),(-w/2,-d/2-2.1,eave-.3))
        for u in (-w/2+.2,0,w/2-.2):b.rod(1,(u,-d/2-.05,eave-1.1),(u,-d/2-1.8,eave-.28),.05,n=4)
        b.box(22,0,-1.2,top-.35,1.35,1.5,1.35)
        for z in (.1,.32,.54,.76):b.box(5,0,-1.2,top+z,1.4,1.55,.07)
        for s in (-1,1):b.face(15,(0,-2.15,top+1.5),(0,-.25,top+1.5),(s*.95,-.25,top+.95),(s*.95,-2.15,top+.95))
        self.t.rotate(self.x,self.y,self.a)

    def schooner(self,X=-65,Y=-45.3):
        # A representative vessel, moored starboard side in. Loft stations
        # are distance to midships, half breadth and sheer above the water.
        stations=[(-19,.02,3.77),(-17,1.54,3.45),(-14,3.04,3.14),(-10,3.93,2.91),
                  (-5,4.31,2.73),(1,4.43,2.68),(7,4.19,2.82),(12,3.69,3.06),
                  (15,3.1,3.3),(16.8,2.44,3.59)]
        def p(x,y,z):return X+x,Y+y,SEA+z
        def beam(m,a,b,r,R=None,n=6):self.rod(m,p(*a),p(*b),r,R,n)
        def box(m,x,y,z,*dims):self.box(m,*p(x,y,z),*dims)
        def rope(a,b,sag=.1,r=.019):self.cable(p(*a),p(*b),sag,r)
        self.tile()
        for s in [-1,1]:
            prev=None
            for x,b,h in stations:
                sec=[p(x,b*s,h+.07),p(x,b*s,h-.18),p(x,b*s,h-.34),p(x,b*s,h-.63),
                     p(x*.978,b*s*.986,h-1.01),p(x*.945,b*s*.93,.45),
                     p(x*.937,b*s*.9,.22),p(x*.91,b*s*.85,-.75)]
                if prev:
                    for k,m in enumerate([16,2,5,13,5,18,13]):
                        self.face(m,prev[k],sec[k],sec[k+1],prev[k+1])
                    self.face(22,prev[0],sec[0],p(x,0,h-.33),p(x0,0,h0-.33))
                    beam(24,(x0,s*b0,h0+.085),(x,s*b,h+.085),.083)
                    self.tile(X+x,Y,1)
                    if x<-10 or x>7:
                        for a in [0,.5]:
                            u,v,z=x*a+x0*(1-a),s*(b*a+b0*(1-a)),h*a+h0*(1-a)
                            beam(23,(u,v,z),(u,v,z+.56),.052)
                        beam(20,(x0,s*b0,h0+.56),(x,s*b,h+.56),.062)
                    self.tile()
                x0,b0,h0,prev=x,b,h,sec
            for x,b,h,i in [(-19,.02,3.77,-1),(16.8,2.44,3.59,1)]:
                self.face(5,p(x,0,h),p(x,b*s,h),p(x*.91,.85*b*s,-.74),p(x*.91,0,-.74))
        box(1,11,0,2.72,5.62,4.49,1.87)
        box(22,11,0,4.59,6.16,4.9,.21)
        for s in [-1,1]:
            for i in range(4):
                u=9.1+i*1.28
                self.window(X+u,Y+s*2.31,SEA+3.52,.79,.72,i!=1)
        for x in [-3,5]:
            box(22,x,0,2.43,4.21,4.19,.57)
            box(16,x,0,3,4.39,4.32,.18)
        beam(23,(-16,0,3.08),(-26.7,0,5.94),.26,.086)
        rope((-26.5,0,5.87),(-17.9,0,.93),.14,.037)
        for x,h,boom in [(-8,22.2,9.05),(2.75,25.4,14.12)]:
            top=(x+.74,0,h)
            beam(23,(x,0,2.51),(x+.45,0,h*.7),.269,.16,11)
            beam(24,(x+.45,0,h*.66),top,.159,.061)
            for z in [4.12,h*.64,h*.69,h-.43]:
                u=x+.74*z/h
                beam(5,(u,0,z),(u,0,z+.19),.12 if z>h*.7 else .258,n=9)
            beam(22,(x,0,5.51),(x+boom,0,6.05),.151,.093,8)
            beam(23,(x+.38,0,h*.618),(x+boom*.65,0,h*.797),.107,.062)
            rope((x+.45,0,h*.7),(x+boom,0,6.05),.24,.028)
            rope(top,(x+boom*.65,0,h*.797))
            # Bundled canvas, with gaskets over the folds.
            for i in range(11):
                def fold(j):
                    return (x+.28+(boom-.77)*j/11,0,5.76+.54*j/11+.036*cos(j*1.85))
                a,b=fold(i),fold(i+1)
                beam(1 if i%3 else 24,a,b,.173+.05*sin(i),.185+.038*cos(i),8)
                beam(22,a,tuple(v+.079*(w-v) for v,w in zip(a,b)),.227)
            for s in [-1,1]:
                head=(x+.45,0,h*.666)
                for i in range(4):
                    a=(x-1.03+i*.85,s*4,2.79)
                    beam(5,a,head,.034,n=4)
                    beam(22,a,(a[0],a[1]*.95,3.49),.082)
                self.tile(X+x,Y,1)
                for j in range(25):
                    t=.055+j*.031
                    u=x-1.03+t*1.48
                    y=s*4*(1-t);z=2.79+(head[2]-2.79)*t
                    beam(5,(u,y,z),(u+2.55*(1-t),y,z),.018,n=4)
                self.tile()
                rope((x+3.2,s*4,2.73),top,.17)
        for a,b in [((-26.6,0,5.93),(-7.26,0,22.2)),((-22,0,4.67),(-7.57,0,15.59)),
                    ((-7.23,0,22.15),(3.49,0,25.4)),((3.49,0,25.4),(15,0,3.39))]:
            rope(a,b,.19,.029)
        for a,b in [((-14,3.04,3.3),(-16.364,5.8,3.39)),((13,3.46,3.28),(16.364,5.8,3.39))]:
            rope(a,b,.79,.06)

def build(t):
    yard=Yard(t)
    yard.solids=[]
    yard.wharf()
    hall=yard.hall()
    # Stack, stairs and lean-to too: the mill burned before its wharf went.
    with t.owners.of('S099'):
        yard.sawmill()
    yard.lantern_store()
    yard.freight(111,10.9,38.5,3.39)
    # Bearings and sizes of both warehouses come from W, AC and the view of
    # the ruins of 27 July 1879, solved together. See docs/research/yesler-mill-and-wharf.md.
    north=Yard(t)
    north.x,north.y,_=t.CP[331]
    north.a=.06
    t.rotate(north.x,north.y,north.a)
    north.solids=yard.solids
    north.freight(331,9,30.1,3.09,True)
    t.rotate(yard.x,yard.y,yard.a)
    for u,v,n in [(65,2,13),(68,5,10),(47,-14,8),(32,-14,13),(28.1,-16.2,8),
                  (4,-14,14),(-4,-12,11),(-12,-12,6),(-15,-8,17),(-24,5,12),(-21,8,8),
                  (32,12.4,18),(25.4,11,11),(43,10,14),(-7,-30,7),(-39,-16,14),(-48,-15,11),
                  (-64,-22,18),(-71,-22,10),(-75,-19,14),(-107,-16,14),(-115,-16,12),
                  (-137,2,9),(-146,2,13),(-159,-22,12),(-136,19,14),(-140,23,10),
                  (-154,32,14),(-158,36,8),(-25,-46,14),(-18,-46,17),(-20,-42,8),
                  (22,-52,13),(27,-49,18),(33,-52,12),(13,-49,14),(-63,8,9),(-77,5,11)]:
        yard.lumber(u,v,DECK,n)
    with t.owners.of('ship:lumber schooner'):
        yard.schooner()
    # Two two-masted schooners lie at the north edge in the view of 1878,
    # their bowsprits pointing apart. The left one points its stern at the other,
    # whose bowsprit ends at the shed on the end of the wharf. F has neither, so
    # they lie outside its frame, one on each side.
    yard.keep=[]
    for u,v,turn in [(-39.5,38.4,pi-.363),(-133,57.3,.345)]:
        ship=yard.berth(u,v,turn)
        with t.owners.of('ship:schooner at '+('the north edge' if u>-100 else 'the point')):
            ship.schooner(0,0)
        yard.keep+=[(*ship.xy(k,0),7) for k in (-24,-16,-8,0,8,16)]
    t.rotate(yard.x,yard.y,yard.a)
    with t.owners.of('raft:yesler'):
        yard.logs()
    for u,v,n in [(-55,30,16),(-68,33,14),(-77,33,18),(-91,32.5,15),(-106,37.5,17),(-101,31,12),(-88,27,16),(-73,24,13)]:
        yard.lumber(u,v,DECK,n)
    yard.cargo()
    route=[t.streets['path'][-1][:2]]+[yard.xy(u,v) for u,v in
        [(54,-19.6),(22,-19.8),(-3,-21),(-25,-23),(-42,-29),(-57,-32),(-71,-32),(-91,-33),
         (-116,-28),(-140,-31),(-156,-39),(-164,-48),(-178,-50),(-186,-47),(-187,-33)]]
    result=dict(origin=[yard.x,yard.y],angle=yard.a,decks=yard.decks,boxes=yard.solids,route=route,hall=hall)
    t.rotate()
    t.chunk()
    return result
