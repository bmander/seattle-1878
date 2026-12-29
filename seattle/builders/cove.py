"""Lower Main and Gas Cove in the local Mill / Commercial street frame."""
from math import cos, sin, pi
from random import Random
from seattle.builders.pioneer_place import world, local, origin, angle
from seattle.builders.mill_hill import smooth
from seattle.builders.good_help import course, hollow
from seattle.grades import FLAT, ZERO, grades, plane

levels=grades["main_street"]
U,SECTIONS=levels["u"],levels["sections"]
# Main continues at a steady climb from the lower town to the edge of the grid.
rise=grades["lower_town"]["main_street"]
MAIN=(297.,308.,-191.45,-186.55,-52.04)
# Estimated travelled lines, inside the 66 ft street reserves. The last
# spur turns towards the wharf rather than continuing into open water.
LANES=[[(98,-189),(563,-189)],[(295,-89),(295,-189)],
       [(354,-89),(390,-89)],[(390,-89),(390,-250),(411.5,-264)]]

def main(u):
    return FLAT+rise["per_metre"]*(u-rise["from"])

def surface(u,v):
    i=next((i for i in range(1,len(U)) if U[i]>=u),len(U)-1)
    j=next((j for j in range(1,len(SECTIONS)) if SECTIONS[j][0]<=v),len(SECTIONS)-1)
    (c,a),(d,b)=SECTIONS[j-1:j+1]
    s=max(0,min(1,(u-U[i-1])/(U[i]-U[i-1])))
    t=max(0,min(1,(v-c)/(d-c)))
    def row(r):return r[i-1]+s*(r[i]-r[i-1])
    z=ZERO+row(a)*(1-t)+row(b)*t
    verge=smooth((min(abs(v+189),abs(u-390),abs(u-295))-3)/6)
    z+=verge*(.105*sin(.33*u+.07*v)*sin(.23*v)+.07*cos(.8*v))
    # Tie the tidal beach back to the original channel on both banks.
    if -243<v<-94:
        d=abs(u-course(v))
        w=smooth((16-d)/12)*smooth((-94-v)/12)*smooth((v+243)/16)
        if w:z+=w*(hollow(v)+max(0,d-3)*.066-z)
    # Abutments and approach to the plank road.
    z+=smooth((12-abs(u-302))/6)*smooth((10-abs(v+189))/6)*(levels["bridge_approach"]-z)
    if u<190:z+=smooth((190-u)/18)*smooth((24-abs(v+189))/10)*(main(u)-z)
    # Gentle benches under the photographed roofs, including point 50.
    for x,y,w,d,h in levels["roof_benches"]["pads"]:
        z+=smooth((w+7-abs(u-x))/7)*smooth((d+6-abs(v-y))/6)*(h+ZERO+.025*(v-y)+.025*(u-x)-z)
    # A tongue of sand at the head of the large pile platform and a
    # shallow shelf beneath the fence and sheds visible in King Street.
    z+=smooth((11-abs(u-322))/6)*smooth((16-abs(v+235))/11)*(plane(levels["sand_tongue"],u,v)-z)
    z+=smooth((12-abs(u-377))/8)*smooth((9-abs(v+269))/6)*(plane(levels["fence_shelf"],u,v)-z)
    # The cartway drops to deck level before it runs out on the piles.
    if u>373 and v<-233:
        t=max(0,min(1,(-v-250)/14))
        pad=smooth((14-abs(u-390-21.5*t))/9)*smooth((-233-v)/17)*smooth((v+282)/14)
        z+=pad*(plane(levels["cartway"],u,v)+levels["cartway"]["head_rise"]*(1-t)-z)
        a,b=levels["cove_beach"]["inland"]
        z-=smooth((u-401)/22)*smooth((b-u)/(b-a))*smooth((-v-273)/16)*max(0,z-plane(levels["cove_beach"],u,v))
    return z

def adjust(x,y,z):
    if y>-713:return z
    u,v=local(x,y)
    if v>-42 or u<135:return z
    w=max(smooth((-v-94)/42),smooth((u-390)/50)*smooth((-v-42)/38))
    w*=smooth((u-135)/24)*smooth((v+266)/36) if u<260 else 1
    if u<290 and v< -217:w*=smooth((v+245)/28)
    # Preserve the tidal outlet all the way to the join with the bay.
    if v< -223 and u<289:w*=smooth((u-278)/11)
    if not w:return z
    return z+w*(surface(u,v)-z)

# (centre, ridge length, gable width, azimuth relative to Main).
# All heights and wall assignments except the S050 peak are inferred.
def schedule(cp):
    u,v=local(*cp[:2])
    return {
        'S050':[(u+7.05,v,14.1,9.2,0)],
        'S451':[(531.5,-142.4,9,7.4,0)],
        'S452':[(502.5,-175,8.4,7,pi/2),(501.5,-168.7,4.8,4.2,0)],
        'S453':[(440,-253.6,3,4.5,pi/2),(440.5,-262.2,4,4.4,0)],
        'S454':[(320,-248,24.6,9.4,pi/2),(329.7,-245,18.6,9.3,pi/2)]}

def lot(part):
    u,v,l,w,r=part
    return [*world(u,v),l,w,angle+r]

def school_fences(yard,school):
    # Two lots, about .33 acre per Seattle Schools. AS shows successive
    # pale runs down the slope. Only the west gable is surveyed. Assume
    # a 120 ft square behind the south edge of Main's 66 ft reserve.
    u,_,length,_,_=school
    west,north=542.5,-199.15
    east,south=west+36.58,north-36.58
    rng=Random(50)
    posts=set()
    def run(x,y,X,Y):
        along=x!=X
        distance=abs(X-x)+abs(Y-y)
        yard.u,yard.v=(x+X)/2,(y+Y)/2
        yard.block(yard.u,yard.v,distance if along else .14,.14 if along else distance)
        def point(t):
            a,b=x+(X-x)*t,y+(Y-y)*t
            return a,b,yard.land(a,b)
        bays=max(1,round(distance/2.35))
        # Retain the white line from the railway yard even after the
        # close boards and inner rails have streamed out.
        yard.layer()
        for i in range(bays+1):
            a,b,z=point(i/bays)
            if (a,b) not in posts:
                posts.add((a,b))
                yard.box(4,a,b,z-.18,.145,.145,1.75)
                yard.box(4,a,b,z+1.57,.18,.18,.045)
            if i:
                c,d,h=point((i-1)/bays)
                yard.face(4,(c,d,h-.16),(a,b,z-.16),(a,b,z+1.33),(c,d,h+1.33),ao=19)
                yard.layer(1)
                # Runs follow the boundary clockwise from inside the yard.
                dx,dy=(b-d)*.069*bays/distance,(c-a)*.069*bays/distance
                for r in (.34,1.13):
                    yard.rod(24,(c+dx,d+dy,h+r),(a+dx,b+dy,z+r),.063,n=4)
                yard.layer()
        yard.layer(1)
        n=round(distance/.17)
        width=distance/n-.012
        for i in range(n):
            a,b,z=point((i+.5)/n)
            yard.box(4,a,b,z-.125,width if along else .044,.044 if along else width,
                     rng.uniform(1.51,1.59),rng.randint(22,28))
        yard.layer()

    # The school itself fronts Main. Leave an opening next to the
    # west wall so the steps and the path into the yard stay clear.
    run(west,north,553.8,north)
    run(555.95,north,u-length/2,north)
    run(u+length/2,north,east,north)
    run(east,north,east,south)
    run(east,south,west,south)
    run(west,south,west,north)
    # Interpret the lower pale line as a boundary one parcel downhill.
    run(504,north-34,504,north)

def build(t):
    from seattle.builders.good_help import Parish
    ox,oy=origin
    # A missing wedge between the oblique South Second patch and the town
    # boundary at x=-325. Share its plane with the first few yards of Main.
    t.rotate(*origin,angle)
    t.chunk()
    def pt(u,v):
        return ox+u,oy+v,main(u)
    def end(v):return (-325-ox+v*sin(angle))/cos(angle)
    for v in range(-205,-157):
        t.face(41,pt(139,v),pt(end(v),v),pt(end(v+1),v+1),pt(139,v+1))
    t.place['creek'].update(main=MAIN,lanes=LANES)
    # Main crosses the brook on timber stringers, with low rubbed edges.
    l,r,s,n,z=MAIN
    def box(m,x,y,b,w,d,h):t.box(m,ox+x,oy+y,b,w,d,h)
    for v in [s+.23,-189,n-.23]:
        box(22,(l+r)/2,v,z-.45,r-l,.24,.31)
        for u in [l+.82,r-.82]:box(16,u,v,z-1.8,.22,.22,1.48)
    for i in range(44):box(22,l+.125+.25*i,-189,z-.14,.244,n-s,.14)
    for v in [s,n]:
        box(16,(l+r)/2,v,z,r-l,.136,.132)
        t.place['boxes'].append([*world((l+r)/2,v),r-l,.136,angle])

    # Rough in the two long wings on Glover's beach. Keep the piles open
    # at the foot of the bank and carry a gallery across the south ends.
    for u in range(314,337,3):
        for v in range(-263,-234,3):box(22,u,v,-57,.29,.29,4.32)
        box(16,u,-249.5,-53.04,.25,29,.33)
    box(22,325,-249.5,-52.75,22.5,29,.19)
    t.place['boxes'].append([*world(325,-249.5),22.5,29,angle])

    parts=schedule(t.CP[50])
    for group in parts.values():
        for spec in group:
            b=lot(spec)
            t.footprints.append(b)
            t.place['boxes'].append(b)

    # Each bay is specified in its own gable frame so a roof picked in
    # the print can move without changing the ground model.
    def wing(key,i,sill,rise,pitch,paint,bays,stories=1,small=False):
        u,v,length,width,a=parts[key][i]
        X,Y=world(u,v)
        t.rotate(X,Y,angle+a)
        def layer(n=0):t.chunk(X,Y,n)
        def pt(x,y,z):return X+x,Y+y,z
        def block(m,x,y,z,w,d,h):t.box(m,X+x,Y+y,z,w,d,h)
        def beam(m,p,q,r):t.pole(m,pt(*p),pt(*q),r,N=4)
        def face(m,*vs,uv=False):t.face(m,*[pt(*p) for p in vs],uv=uv)
        layer()
        l,w=length/2,width/2
        e=sill+rise
        peak=e+pitch
        over=.22 if small else .36
        bottom=e-pitch*over/w
        if key=='S453':
            for x in [-l+.21,0,l-.21]:
                for y in [-w+.19,w-.19]:block(22,x,y,sill-4.2,.19,.2,4.2)
        elif key!='S454':
            block(22,0,0,sill-3.1,length-.12,width-.12,3.1)
        block(16,0,0,sill-.22,length+.14,width+.14,.23)
        block(paint,0,0,sill,length,width,rise)
        for s in [-1,1]:
            x=s*l
            y=s*(w+over)
            face(paint,(x,-w,e),(x,w,e),(x,0,peak))
            face(15,(-l-over,y,bottom),(l+over,y,bottom),(l+over,0,peak),(-l-over,0,peak))
            block(24,0,y,bottom-.14,length+2*over,.12,.16)
            for a0 in [-1,1]:
                block(24,x,a0*w,sill,.145,.145,rise)
                p=a0*(l+over)
                beam(24,(p,y,bottom-.06),(p,0,peak-.06),.095)
        block(16,0,0,peak-.024,length+2*over,.16,.086)
        if not small and key in ('S451','S452'):
            # AS shows one short chimney on each, and none on the school.
            q=0 if key=='S452' else -.55*l
            block(17,q,.1,peak-1.2,.5,.5,2)
            block(17,q,.1,peak+.8,.6,.6,.16)

        def opening(x,y,a,b,height,door=False,lit=False):
            def p(i,z,k):return x-b*i+a*k,y+a*i+b*k,height+z
            W=.48 if not small else .36
            H=(2.25 if door else 1.74 if key=='S050' else 1.48) if not small else (1.94 if door else .8)
            layer()
            face(16 if door else 7 if lit else 6,p(-W,0,.048),p(W,0,.048),p(W,H,.048),p(-W,H,.048),uv=True)
            layer(1)
            for k in [-W,W]:beam(4,p(k,0,.074),p(k,H,.074),.068)
            for j in [0,H]:beam(4,p(-W-.11,j,.078),p(W+.11,j,.078),.084)
            if not door:
                beam(4,p(0,0,.08),p(0,H,.08),.024)
                for j in [.25,.5,.75]:beam(4,p(-W,H*j,.086),p(W,H*j,.086),.032)
            else:
                for j in [.37,1.48]:beam(22,p(-W,j,.074),p(W,j,.074),.062)
            layer()

        for s in [-1,1]:
            for k in range(stories):
                z=sill+k*rise/stories+.86
                # The hill hides the sides of the low wing of S452.
                for j in range(0 if small and key=='S452' else bays):
                    x=length*((j+.5)/bays-.5)
                    door=k==0 and j==0 and s==1 and key=='S050'
                    opening(x,s*w,0,s,sill if door else z,door,key in ('S451','S452') and j==1 and k==0)
                if small:
                    if s==-1:opening(-l,0,-1,0,sill,True)
                elif key=='S050' and s==-1:
                    # The near white gable in AS has no resolved openings.
                    continue
                else:
                    for j in [-1,1]:
                        door=s==-1 and k==0 and j==1 and key in ('S451','S452','S454')
                        opening(s*l,j*w*.49,s,0,sill if door else z,door)
        if key=='S050' or key=='S451':
            # Short flight to the higher sill, facing Main or the west yard.
            if key=='S050':
                for j in range(6):block(22,-l+length/(2*bays),w+.16+j*.31,sill-1.8,1.8,.315,1.64-.163*j)
            else:
                for j in range(6):block(22,-l-.16-j*.31,.49*w,sill-1.82,.315,1.52,1.66-.164*j)

        if key=='S452' and not small:
            # AS shows a low porch roof against the south end.
            x=-l-1.5
            block(22,-l-.75,0,sill-1.6,1.5,width-1,1.5)
            for y in (-w+.8,0,w-.8):block(24,x,y,sill-.1,.115,.115,2.4)
            face(15,(x-.2,w-.4,sill+2.3),(x-.2,-w+.4,sill+2.3),(-l,-w+.4,sill+2.95),(-l,w-.4,sill+2.95))

    wing('S050',0,t.CP[50][2]-7.86,4.62,3.24,2,5)
    wing('S451',0,-27.2,5.9,2.9,2,3,2)
    wing('S452',0,-35.6,5.6,2.4,1,3,2)
    wing('S452',1,-35.6,3.4,.6,2,1,small=True)
    wing('S453',0,-49.47,2.6,.7,20,1,small=True)
    wing('S453',1,-50.75,1.3,.7,20,1,small=True)
    wing('S454',0,-52.53,6.38,2.14,20,7,2)
    wing('S454',1,-52.53,5.99,2.06,2,5,2)
    t.rotate(*origin,angle)
    for u in range(315,326,2):box(22,u,-262.85,-52.57,.15,.15,6.23)
    for z in [-51.61,-49.47,-48.59,-46.48]:
        box(22,320,-262.85,z,10.32,.18,.16)
    box(22,320,-261.6,-49.48,10.36,2.64,.14)
    # Borrow the church's rough fencing and grass, sampling the new
    # southern grid rather than extrapolating the old mesh under the lots.
    class Yard(Parish):
        def __init__(self):
            self.t=t
            self.rng=Random(187805)
            self.ox,self.oy=origin
        def land(self,u,v):
            x,y=world(u,v)
            return t.land(x,y) if y>=-944 else surface(u,v)
        def layer(self,n=0):
            t.chunk(self.ox+self.u,self.oy+self.v,n)
    yard=Yard()
    for a,b,c,d in [(326,-228,349,-228),(349,-228,376,-241),(376,-241,376,-247),(376,-251,376,-255),
                    (402,-179,427,-179),(427,-179,427,-159),
                    (529,-182,529,-162),(525,-157,525,-147),(525,-143,525,-126),
                    (504.15,-199.15,542.35,-199.15)]:
        yard.u,yard.v=(a+c)/2,(b+d)/2
        yard.fence(a,b,c,d)
    school_fences(yard,parts["S050"][0])
    def beside(x,y):
        return any(abs(x-u)<8 and abs(y-v)<8 for key in ('S451','S452','S453') for u,v,*_ in parts[key])
    # Freeze the vegetation sequence independently of changes to fences.
    # The original cove used a colour and height draw for each of 1,529
    # boards before placing the shore and hillside vegetation.
    yard.rng=Random(187805)
    for _ in range(1529):
        yard.rng.choice((20,22,23))
        yard.rng.random()
    for a,b,c,d in [(324,-218,377,-199),(318,-177,380,-116),(401,-251,436,-207),
                    (402,-167,422,-100),(505,-167,562,-121),(220,-176,280,-136)]:
        for i in range(27):
            x=yard.u=yard.rng.uniform(a,c)
            y=yard.v=yard.rng.uniform(b,d)
            if abs(course(y)-x)<10:continue
            z=yard.land(x,y)
            yard.layer(1)
            for _ in range(5):
                u=x+yard.rng.uniform(-1,1)
                v=y+yard.rng.uniform(-1,1)
                yard.tuft(u,v,yard.land(u,v),yard.rng.uniform(.25,.61))
            if i%4==0:
                yard.layer()
                h=yard.rng.uniform(5,14)
                shade=[yard.rng.randrange(8) for _ in range(3)]
                h=0 if beside(x,y) else yard.clear(x,y,h,.21*h)
                if not h:continue
                yard.rod(39,(x,y,z-.35),(x,y,z+.67*h),.11,.042)
                yard.block(x,y,.22,.22)
                for j in range(3):
                    r=i+j*pi/3
                    t.face(52,*[yard.xyz(x+k*cos(r)*h*.21,y+k*sin(r)*h*.21,z+f*h)
                           for k,f in [(-1,0),(1,0),(1,1),(-1,1)]],uv=True,ao=shade[j])
    # The dark timber line above the school in AS. Stop short of the
    # Mill road, and break it into groves apart from the cleared lots.
    for i in range(146):
        x=yard.u=yard.rng.uniform(492,583)
        y=yard.v=yard.rng.uniform(-158,-52)
        if (x<535 and y<-109) or sin(x*.16)+cos(y*.12)<-.74:continue
        h=yard.rng.uniform(8,23)
        shade=[yard.rng.randrange(8) for _ in range(3)]
        h=0 if beside(x,y) else yard.clear(x,y,h,.16*h)
        if not h:continue
        z=yard.land(x,y)
        yard.layer()
        yard.rod(39,(x,y,z-.6),(x,y,z+.67*h),.2,.065)
        yard.block(x,y,.42,.42)
        for j in range(3):
            r=i+j*pi/3
            t.face(52,*[yard.xyz(x+k*cos(r)*h*.16,y+k*sin(r)*h*.16,z+f*h)
                        for k,f in [(-1,0),(1,0),(1,1),(-1,1)]],uv=True,ao=shade[j])
    t.rotate()
    t.chunk()
