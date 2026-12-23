"""Both sides of Columbia in Peterson S. Run before town.py to update the register.

One local pick per visible silhouette, in original scan pixels. X is a
depth hypothesis in the street grid. Never write these picks to the solve.
"""
import json
from seattle.paths import DATA
from seattle.builders import stacy, south_columbia
from math import ceil, cos, pi, sin
from seattle.grades import bench
from seattle.builders.middle_distance import tree
from seattle.builders.peterson import survey, ray as wharf
from seattle.viewfinder import photos, sight


def ray(u,v,x):
    return sight('S',u,v,x)

# Pick, west rake X (centre for cross ridges), length, width, drop,
# wall finish, short name, evidence. Local positive Y goes towards Marion.
rows = {
 70:(584,571,None,10,5.58,3.05,1,'Porch cottage on Front',
     'The narrow attic sash sits above a shallow full-width porch. G looks along the side of the roof and separates its ridge from the cottage next door. The peak is Viewfinder point 326.'),
 71:(700,580,None,9.7,5.25,2.82,1,'Two windows and a side entry',
     'Both wharf views show two tall windows facing Front, with the entrance set back to the right. G separates the chimneys and the receding roofs. Point 325 locates the gable. S and F show the second part as its own gable, with the ridge running south, a porch in the corner and a chimney. G gives the distance of its ridge from the street, and the valley of the two roofs agrees. The rear is not seen.'),
 11:(789,440,None,5.02,5.5,2.85,1,'White house below Second',
     'Follow the small dark attic window above the trees in F and S. Point 248 links this gable to the white house in AZ and the long views along Commercial. The main roof is distinct from the steeper peaks to its right. F shows no chimney and a dark porch or hedge under the gable. The junction at the rear is uncertain.'),
 477:(870,583,-302.72,9.4,8.72,2.32,20,'Low gable at Front and Columbia',
      'The shallow rake, light trim and open south gallery in AZ make a good match for the corner house in F and S. The window pattern differs. This model follows the later openings and leaves the gallery open along the side.'),
 484:(1108,501,-261.4,4.64,3.6,1.85,1,'White cottage by the uphill walk',
      'Look for the two windows at different distances from the peak and the long low roof on the left. A small dwelling with a south porch occupies this part of block 37 in 1884. The similar plan helps place the cottage, though it cannot date it. S sets the narrow gable and the lean-to to its north. The depth of 4.6 m follows the plan.'),
 485:(1175,431,stacy.TIP,stacy.DEPTH,stacy.SPAN,stacy.DROP,2,'Veranda house at Second and Columbia',
      'The narrow attic opening faces Second. AD shows a broader gable facing Columbia above the same veranda, suggesting the house was here before 1878. An inscription on Peiser’s 1886 parade photograph names M. V. B. Stacy and credits J. T. Jordan as builder. The 1884–85 directory confirms the northeast corner. Stacy was listed at the Occidental Hotel in 1879. The model borrows the paired posts, railing above the veranda, pointed fence and retaining boards from the two 1886 prints. Peterson shows the plank walk climbing across Second beside the pickets. The yard follows Columbia uphill beneath a level veranda. The slope, gate, back fence and kitchen wing are estimates. The 1878 occupant and the date of the trim remain unknown.'),
}
rows.update(south_columbia.rows())
# Preserve the independent F pick for the roof first traced there.
front = {477:(1539,455)}
controls = {11:248,70:326,71:325}
over = .32
# Floors at the level of the plank walk on Front. G shows its height and S the
# bases of the walls. The lots behind stay lower.
floors = {70:-47.55,71:-47.75,477:-47.85}
# The gable of 70 covers its porch, so the wall stands back from the point.
porch = {70:1.69}

def anchor(n):
    if n in controls:
        return next(m['xyz'] for m in photos['S']['marks'] if m['i']==controls[n])
    u,v,x = rows[n][:3]
    if n in front:return wharf(*front[n],x)
    return ray(u,v,x)

def parts(n):
    x,y,z = anchor(n)
    d,w = rows[n][3:5]
    d -= porch.get(n,0)
    X = x+over+porch.get(n,0)+d/2
    lots = [[X,y,d,w,0]]
    if n in south_columbia.houses:lots.append(south_columbia.wing(n,lots[0]))
    if n==485:lots.append(stacy.kitchen(lots[0]))
    if n==497:lots.append(south_columbia.north(lots[0]))
    if n==71:lots.append([x+7.64,y-w/2-1.645,5.6,3.29,0])
    if n==484:lots.append([X+.21,y+w/2+1.65,d-.54,3.3,0])
    return [[round(k,5) for k in p] for p in lots]

def register():
    path=DATA/'register.json'
    sites=json.loads(path.read_text())
    for n,row in rows.items():
        key=f'S{n:03d}'
        old=next((s for s in sites if s['id']==key),None)
        if old is None:
            old=dict(id=key,stage='estimate',controls=[],mesh='town')
            sites.append(old)
        views={477:['F','AZ']}
        note=row[-1]
        if n in south_columbia.picks:
            old["ridgePicks"]=south_columbia.picks[n]
            peak,gap=south_columbia.fit(n)
            old["ridgePoint"]=peak.round(5).tolist()
            old["rayGap"]=round(float(gap),2)
            views[n]=[k for k in old["ridgePicks"] if k!="S"]
        elif n==485:
            # Other roof glimpses are local references only. No shared controls.
            plates=json.loads((survey/'stacy/views.json').read_text())
            views[n]=[k for k,v in plates.items() if 'image' not in v and k!='S']
        elif n>=484 and 'F' not in views.get(n,[]):
            note+=' Peterson’s S is of the summer of 1878.'
        old.update(name=row[-2],district='Columbia Street',parts=parts(n),notes=note,
                   views=[] if n in controls else ['S',*views.get(n,[])],detailS=row[:2])
        if n in front:old['detailF']=front[n]
    path.write_text(json.dumps(sites,indent=1,ensure_ascii=False)+'\n')

def grade(x,y,h):
    h=bench("columbia_sheds",x,y,h)
    return south_columbia.grade(x,y,stacy.grade(x,y,h))

def house(t,n):
    if n==485:return stacy.build(t,parts(n),anchor(n))
    X,Y,d,w,_ = parts(n)[0]
    x,y,z=anchor(n)
    drop,paint=rows[n][5:7]
    B,F=t.box,t.face
    west,east,south,north=X-d/2,X+d/2,Y-w/2,Y+w/2
    trim=1
    e=z-drop
    two=n==11
    floor=min(e-(4.95 if two else 2.12),max(t.land(west,Y)+.36,e-(6.35 if two else 3.82)))
    if n in south_columbia.houses:
        floor={497:-35.76,498:-39.02}[n]
    # The lowest house fronts stand on the fill, with the sills just
    # above the timber edge. The rake picks fix the ridge independently.
    if n in floors:floor=floors[n]
    treads=[]
    def deck(x0,x1,y0,y1,h):
        B(22,(x0+x1)/2,(y0+y1)/2,h-.18,x1-x0,y1-y0,.18)
        treads.append([x0-X,x1-X,(y0+y1)/2-Y,h,(y1-y0)/2])
    def stairs(a,b,width=1.25):
        # Descend west from the edge of the porch. End at local grade.
        count=1
        while count<15 and floor-t.land(a-count*.28,b)>.193*(count+1):count+=1
        rise=.111 if n in south_columbia.houses else 0
        delta=(floor-t.land(a-count*.28,b)-rise)/(count+1)
        for j in range(count):
            h=floor-(j+1)*delta
            deck(a-(j+1)*.28,a-j*.28,b-width/2,b+width/2,h)
            if count>2:
                for sign in (-1,1):
                    B(16,a-(j+.5)*.28,b+sign*(width/2-.07),h-.47,.28,.098,.32)
        if count>3:
            v=b+width/2
            for u,h in [(a,floor),(a-.28*count,floor-delta*count)]:
                B(16,u,v,h-1.32,.11,.11,2.19)
            t.pole(trim,(a,v,floor+.85),(a-.28*count,v,floor-delta*count+.85),.056,N=4)
    def level(k=0):t.chunk(X,Y,k)
    def panel(m,p,q,h=.156):
        F(m,p,q,(*q[:2],q[2]-h),(*p[:2],p[2]-h))
    def wall(a,b,L,W,top):
        footing=min(floor-4,t.land(a+L/2,b)-.6)
        B(16,a,b,footing,L-.05,W-.05,floor-footing)
        B(paint,a,b,floor,L,W,top-floor)
        B(trim,a,b,floor-.115,L+.084,W+.084,.158)
        for i in [-1,1]:
            for j in [-1,1]:
                B(trim,a+i*(L/2-.04),b+j*(W/2-.04),floor,.17,.17,top-floor)
        level(2)
        for k in range(1,ceil((top-floor)/.188)):
            B(paint,a-L/2,b,floor+k*.188,.038,W,.017,14)
            B(paint,a,b-W/2,floor+k*.188,L,.038,.017,14)
        level()
    def opening(a,b,h,width=.85,height=1.6,side=False,door=False,lit=False,arch=False):
        def P(u,v,k):return (a+u,b-k,h+v) if side else (a-k,b+u,h+v)
        def bar(m,u,v,k,L,H,D):
            B(m,*P(u,v,k),*((L,D) if side else (D,L)),H)
        r=width/2
        mat=12 if door else 8 if lit else 6
        F(mat,P(-r,0,.095),P(r,0,.095),P(r,height,.095),P(-r,height,.095),uv=True)
        for j in (-1,1):bar(trim,j*(r+.048),-.07,.069,.099,height+.14,.158)
        if arch:
            for j in range(10):
                a1,a2=j*pi/10,(j+1)*pi/10
                p,q=[P(r*cos(m),height+r*sin(m),.095) for m in (a1,a2)]
                F(mat,P(0,height,.095),p,q)
                t.pole(trim,p,q,.065,N=4)
        else:bar(trim,0,height,.08,width+.31,.137,.21)
        bar(trim,0,-.093,.095,width+.29,.103,.23)
        level(1)
        if door:
            for j in (-1,1):
                for k in (.18,1.18):bar(13,j*.24,.01+k,.119,.36,.77,.05)
            bar(14,.36,.93,.17,.085,.075,.08)
        else:
            bar(4,0,height/2,.14,width,.069,.06)
            bar(4,0,0,.133,.048,height,.05)
            for k in (.25,.75):bar(4,0,height*k,.13,width,.031,.04)
        level()
    def gable(a,b,L,W,top,base,side=False):
        # Ridge and two verge boards, in west or south elevation.
        def P(u,v,h):return (a+v,b+u,h) if side else (a+u,b+v,h)
        R=W/2
        for k in (-1,1):
            u=k*L/2
            F(paint,P(u,-R,base),P(u,R,base),P(u,0,top-.064))
            L1=L/2+over
            A,D=P(-L1,0,top),P(L1,0,top)
            C,E=P(L1,k*(R+over),base-.16),P(-L1,k*(R+over),base-.16)
            F(15,A,D,C,E)
            panel(trim,A,E);panel(trim,D,C);panel(trim,E,C)
    def gallery(x0,x1,y0,y1,high,low,side=False,count=4):
        # High edge against wall. Posts, not infill, along the outer edge.
        def P(s,k,h):
            return (x0+s*(x1-x0),y0+k*(y1-y0),h) if side else (x0+k*(x1-x0),y0+s*(y1-y0),h)
        A,C,D,E=P(0,0,low),P(1,0,low),P(1,1,high),P(0,1,high)
        F(15,A,C,D,E)
        for p,q in [(A,C),(C,D),(A,E)]:panel(trim,p,q)
        deck(x0,x1,y0,y1,floor)
        for j in range(count):
            u=j/(count-1)
            bottom=min(floor-.25,t.land(*P(u,0,0)[:2])-.23)
            B(trim,*P(u,0,bottom),.14,.14,low-bottom)
            level(1)
            for k in (-1,1):
                if 0<=u+k*.065<=1:
                    t.pole(trim,P(u,0,low-.54),P(u+k*.065,0,low-.1),.053,N=4)
            level()
    level()
    wall(X,Y,d,w,e+.04)
    reach=porch.get(n,0)
    gable(X-reach/2,Y,d+reach,w,z,e)

    # Opening patterns belong to the particular elevation in the scans.
    if n in south_columbia.houses:
        # The south-side yards rise sharply behind the stair. The
        # uphill wing is separately registered against the map.
        a,b,L,D,_=parts(n)[1]
        high={497:e-.55,498:e-.96}[n]
        wall(a,b,L,D,high)
        gable(a,b,D,L,high+L*.39,high,True)
        opening(a,b-D/2,floor+.56,.73,1.25,True)
        if n==497:
            # A cross gable to the north, white and blank below its eave in S.
            a1,b1,L1,D1,_=parts(n)[2]
            wall(a1,b1,L1,D1,-32.9)
            gable(a1,b1,D1,L1,-29.9,-32.95,True)
            inner=a1-L1/2
        # Main porch and return along Columbia. The Peiser crop supplies
        # the bracket profile and broad stair, but no view into the door.
        front=west-(1.82 if n==497 else 1.49)
        end=north+(1.58 if n==497 else 0)
        top,edge=floor+2.96,floor+2.63
        outer=end
        deck(front,west,south,outer,floor)
        A,C=(front,south,edge),(front,outer,edge)
        D,E=(west,north,top),(west,south,top)
        F(15,A,C,D,E)
        panel(1,A,C,.17);panel(1,A,E)
        posts=[(front,v,False) for v in (south,Y-1.09,Y+1.09,outer)]
        if n==497:
            deck(west,inner,north,end,floor)
            F(15,C,(inner,end,edge),(inner,north,top),D)
            panel(1,C,(inner,end,edge),.17)
            panel(1,(inner,end,edge),(inner,north,top))
            posts.extend((front+(inner-front)*j/4,end,True) for j in range(1,5))
            for j in (1.44,4.69):
                # Mirror the south-facing lights to the street side.
                t.rotate(west+j,north,pi)
                opening(west+j,north,floor+.57,.88,1.66,True,lit=j==4.69)
                t.rotate()
        for u,v,along in posts:
            low=t.land(u,v)-.18
            B(16,u,v,low,.19,.19,floor-low)
            B(1,u,v,floor,.12,.12,edge-floor)
            B(4,u,v,floor,.22,.22,.23)
            B(4,u,v,edge-.32,.22,.22,.135)
            t.block(u,v,.13,.13)
            level(1)
            for sign in (-1,1):
                if along and u==inner and sign>0:continue
                if not along and (v==south and sign<0 or v==outer and sign>0):continue
                def point(k,h):
                    return (u+sign*k if along else u,v if along else v+sign*k,edge-h)
                for i,j in [((.05,.76),(.24,.39)),((.24,.39),(.54,.17)),
                            ((.07,.37),(.32,.19))]:
                    t.pole(4,point(*i),point(*j),.045,N=4)
            level()
        stairs(front,Y,1.82)
        opening(west,Y,floor+.035,.98,2.13,door=True)
        for sign in (-1,1):
            opening(west,Y+sign*w*.312,floor+.59,.89,1.48,lit=sign==1)
            opening(west,Y+sign*(1.08 if n==497 else 1.29),e+.055,.77,1.46)
        if n==497:
            # Tall stack immediately behind the dark verge in Peterson.
            B(17,west+1.84,Y+.03,z-1.03,.55,.57,2.15)
            B(17,west+1.84,Y+.03,z+1.02,.69,.71,.15)
        if n==498:
            B(17,east-.74,Y+.57,z-1.64,.48,.55,2.43)
    elif n==70:
        front=west-reach
        opening(front,Y,e+.13,.71,1.39)
        deck(front,west,south,north,floor)
        B(paint,front+.06,Y,e-.42,.14,w,.46)
        for k in range(4):
            v=south+.09+(w-.18)*k/3
            B(16,front+.07,v,t.land(front,v)-.2,.17,.17,floor-t.land(front,v)+.05)
            B(1,front+.07,v,floor,.14,.14,e-.42-floor)
        for k in (.45,.95):
            for a,b in ((south,Y-.9),(Y+.9,north)):t.pole(1,(front+.07,a,floor+k),(front+.07,b,floor+k),.045,N=4)
        # A level gangway crosses the low ground from the walk.
        deck(-304.4,front,Y-.7,Y+.7,floor)
        for k in [-1,0,1]:opening(west,Y+k*1.59,floor+(.7 if k else .04),.91,1.74 if k else 2.39,door=not k)
    elif n==71:
        # The south part has its own gable, which runs into the main roof.
        # Its porch fills the corner.
        a,b,L,D,_=parts(n)[1]
        wall(a,b,L,D,-43.96)
        gable(a,(Y+b-D/2)/2,Y-b+D/2,L,-41.25,-43.92,True)
        v=south-1
        B(17,a,v,-42.4,.51,.61,2.2)
        B(17,a,v,-40.35,.65,.77,.15)
        for k in [-1,1]:opening(west,Y+1.13*k,e-2.2,.72,1.5)
        gallery(a-L/2-1.7,a-L/2,b-D/2,south,-44.35,-44.75,False,3)
        opening(a-L/2,south-2.2,floor+.05,.8,2.8,door=True)
        opening(a-L/2,south-.62,-46.45,.6,1.25,lit=True)
    elif n==484:
        a,b,L,D,_=parts(n)[1]
        outer=b+D/2
        wall(a,b,L,D,e-.95)
        A,C=(a-L/2-.23,outer+.2,e-.93),(a+L/2+.23,outer+.2,e-.93)
        E,G=(a-L/2-.23,north,e+.02),(a+L/2+.23,north,e+.02)
        F(15,A,C,G,E);panel(1,A,C);panel(1,A,E)
        F(paint,(a-L/2,outer,e-.95),(a-L/2,north,e),(a-L/2,north,e-.95))
        opening(a-L/2,b+.1,e-2.55,.65,1.05)
        B(17,a+.4,b-.55,e-.8,.5,.55,1.6)
        opening(west,Y-.1,e-2.6,.7,1.3)
        gallery(west,west+d*.82,south-1.18,south,e+.15,e-.27,True)
        stairs(west,south-.59,1.18)
        opening(west+1.18,south,floor+.025,.92,2.13,True,True)
    elif n==477:
        for j in [-2.45,-.52,2.05]:opening(west,Y+j,floor+.84,.98,1.81,lit=j< -2)
        opening(west,Y+.83,floor+.04,.936,2.41,door=True)
        # The fence of S hides the foot of this wall. The door is a metre above
        # the strip behind the plank walk, so a flight of steps is assumed.
        stairs(west,Y+.83,1.2)
        gallery(west,east,south-1.92,south,e+.09,e-.69,True,5)
        stairs(west,south-.96,1.46)
        opening(west+1.61,south,floor+.03,.96,2.27,True,True)
    else:
        opening(west,Y,e+.05,.62,1.0)
        for k in range(2):
            for j in [-1,1]:
                opening(west,Y+j*w*.239,floor+.66+k*(e-floor)/2,.9,1.59)
        opening(west,Y,floor+.03,.925,2.14,door=True)
        # Trees hide the foot of this wall in F and S. The steps are a guess.
        if n==11:stairs(west,Y,1.2)
    for k in range(2 if two else 1):
        for j in (.39,.74):
            opening(west+d*j,south,floor+.69+k*(e-floor)/2,.84,1.5,True,lit=(j==.39 and n in (11,71)))
    if n not in south_columbia.houses and n not in (484,11):
        a,b=X+d*.17,Y+.66
        B(17,a,b,e-.21,.51,.61,drop+1.26)
        B(17,a,b,z+1.05,.65,.77,.16)
    level()
    return dict(origin=[X,Y],axis=[1,0],treads=treads)

def build(t,index):
    porches={}
    t.rotate()
    for n in rows:
        lots=parts(n)
        if n in controls:
            t.footprints[index[n]]=lots[0]
            t.footprints.extend(lots[1:])
        else:t.footprints.extend(lots)
        for x,y,d,w,_ in lots:t.block(x,y,d,w)
        entry=house(t,n)
        if entry['treads']:porches[f'S{n:03d}']=entry

    s=t.street
    stacy.street_corner(t)
    south_columbia.grounds(t,porches)
    for lo,hi in [(-306,-282),(-280,-265),(-263,-257),(-255,-233),(-196.6,-185),(-183,-166)]:
        s.rail('Columbia',1,lo,hi,paint=20 if -282<lo<-200 else 1,height=1.02)
    # Low retaining timbers and shrubs mark the break in the bank.
    for j in range(13):
        y=-397.75+j*1.78
        a,b=t.land(-268,y),t.land(-268,y+1.78)
        t.chunk()
        for k in range(3):
            lo=a-.14+.153*k
            hi=b-.14+.153*k
            t.face(22,(-268,y,lo),(-268,y+1.78,hi),(-268,y+1.78,hi+.15),(-268,y,lo+.15))
        t.box(16,-268.07,y,a-.14,.126,.136,.62)
        if j not in (1,4,7,11):
            tree(t,-267.45,y+.45,.76+.13*(j%4),j%8,.66)
    for a,b,c,d in [(-282,-400.9,-282,-386),(-282,-386,-270,-386),
                    (-274,-374,-274,-384),(-254,-388,-232,-388),
                    (-196.6,-390,-192,-390),(-190,-401,-190,-384)]:
        s.panel(a,b,c,d,20,'rail',1.0)
    # Use crowns to trace the breaks in the hillside canopy, keeping the
    # narrow gap at the paired peaks and the open walk beside the gardens.
    for j,(u,v,x) in enumerate(crowns):
        a,b,z=ray(u,v,x)
        assert all(abs(a-x)>d/2+.35 or abs(b-y)>w/2+.35
                   for n in rows for x,y,d,w,_ in parts(n)), ("tree in house",u,v)
        tree(t,a,b,z-t.land(a,b)+.18,j%8,.292+.016*(j%4))
    t.chunk()
    return porches

crowns=[
 # Dark masses backing the houses above Second in S. Only the apparent
 # crown positions are constrained. Leave the two controlled peaks clear.
 (1510,307,-138),(1539,322,-96),(1560,340,-138),(1590,320,-82),
 (1604,302,-55),(1625,317,-73),(1648,362,-140),(1684,370,-95),
 (1706,379,-84),(1730,360,-70),(1755,326,-59),(1793,333,-82),
 (1792,374,-106),(1820,366,-64),(1863,353,-96),(1896,330,-87),
 (1899,393,-149),
 (628,477,-275),(803,477,-269),
 (662,404,-247),(821,362,-212),(982,397,-237),(1036,418,-236),
 (1081,430,-234),(1150,467,-232),(1111,364,-193),
 (1195,368,-185),(1201,295,-151),(1284,371,-150),
 (1217,413,-187),(1302,343,-91),(1260,412,-167),
 (957,368,-138),(892,296,-103),(1097,305,-90),
 (1080,371,-172),(1058,385,-182),(946,405,-176),(1068,450,-252.5),
 (1254,366,-160),(1195,282,-88),(932,281,-70),(1144,300,-82)]

if __name__=='__main__':
    register()
