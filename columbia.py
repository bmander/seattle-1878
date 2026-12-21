"""Both sides of Columbia in Peterson S. Run before town.py to update the register.

One local pick per visible silhouette, in original scan pixels. X is a
depth hypothesis in the street grid. Never write these picks to the solve.
"""
import json
import stacy, south_columbia
from math import radians, tan, ceil, cos, pi, sin
from pathlib import Path
from middle_distance import tree
from peterson import survey, ray as wharf

scan = next(p for p in json.loads((survey/'controls.json').read_text())['photos'] if p['letter']=='S')
W,H = json.loads((survey/'thumb/sizes.json').read_text())['S']
f = W/(2*tan(radians(scan['fov']/2)))

def ray(u,v,x):
    a,b,c = scan['cam']
    dx,dy,dz = [i*(u-W/2)+j*(H/2-v)+k*f for i,j,k in zip(*scan['axes'])]
    return x,b+(x-a)*dy/dx,c+(x-a)*dz/dx

# Pick, west rake X (centre for cross ridges), length, width, drop,
# wall finish, short name, evidence. Local positive Y goes towards Marion.
rows = {
 70:(584,571,None,10,5.58,3.05,1,'Porch cottage on Front',
     'The narrow attic sash sits above a shallow full-width porch. G looks along the side of the roof and separates its ridge from the cottage next door. The peak is Viewfinder point 326.'),
 71:(700,580,None,9.7,5.25,2.82,1,'Two windows and a side entry',
     'Both wharf views show two tall windows facing Front, with the entrance set back to the right. G separates the chimneys and the receding roofs. Point 325 locates the gable. The depth of the side room is estimated.'),
 11:(789,440,None,5.02,6.6,3.65,1,'White house below Second',
     'Follow the small dark attic window above the trees in F and S. Point 248 links this gable to the white house in AZ and the long views along Commercial. The main roof is distinct from the steeper peaks to its right. The junction at the rear is uncertain.'),
 475:(861,417,-237.75,6.6,7.65,3.88,2,'Steep cross gable below Second',
      'Two steep points rise together in F and S. The oblique view T suggests a short cross roof beside the white house. The later L-shaped dwelling in block 37 allows a connected rear range here. Whether the two roofs belonged to one household is unknown.'),
 476:(712,490,-266.8,7.4,6.2,3.38,18,'Weathered gables below the terrace',
      'The high boarded end and a lower overlapping rake show up below the twin houses in both wharf photographs. The smaller roof is modeled separately as S488. The location along the alley is approximate.'),
 477:(870,583,-303.4,9.4,8.72,2.32,20,'Low gable at Front and Columbia',
      'The shallow rake, light trim and open south gallery in AZ make a good match for the corner house in F and S. The window pattern differs. This model follows the later openings and leaves the gallery open along the side.'),
 484:(1108,501,-261.4,7.24,5.28,2.71,1,'White cottage by the uphill walk',
      'Look for the two windows at different distances from the peak and the long low roof on the left. A small dwelling with a south porch occupies this part of block 37 in 1884. The similar plan helps place the cottage, though it cannot date it.'),
 485:(1175,431,stacy.TIP,stacy.DEPTH,stacy.SPAN,stacy.DROP,2,'Veranda house at Second and Columbia',
      'The narrow attic opening faces Second. AD shows a broader gable facing Columbia above the same veranda, suggesting the house was here before 1878. An inscription on Peiser’s 1886 parade photograph names M. V. B. Stacy and credits J. T. Jordan as builder. The 1884–85 directory confirms the northeast corner. Stacy was listed at the Occidental Hotel in 1879. The model borrows the paired posts, railing above the veranda, pointed fence and retaining boards from the two 1886 prints. Peterson shows the plank walk climbing across Second beside the pickets. The yard follows Columbia uphill beneath a level veranda. The slope, gate, back fence and kitchen wing are estimates. The 1878 occupant and the date of the trim remain unknown.'),
 486:(1066,477,-245.65,6.95,10.1,2.16,24,'Long roof behind the white cottage',
      'Only the long dark roof and a strip of wall are legible through the foliage. The one-storey dwelling running back from Columbia in block 37 on the 1884 plan suggests this ridge direction.'),
 487:(1238,397,-179,8.8,5.05,2.55,1,'Chimney house on upper Columbia',
      'A pale gable, a long eave and a tall end chimney appear beyond the veranda in S. The 1884 plan places a dwelling and a small outbuilding uphill of the corner house in block 36.'),
 488:(714,517,-273.1,5.5,4.22,2.46,18,'Lower boarded gable',
      'The lower rake cuts across the boarded end in both Peterson views. Its separation from the larger structure is uncertain. The model leaves a small gap between their walls.'),
 489:(901,495,-261.25,5.14,7.76,2.08,18,'Long shed on the garden bank',
      'Horizontal boards and a shallow roof stand out below the pale roof in S. The left end is also visible at the edge of F. The uphill wall disappears behind the bank.'),
 490:(1008,509,-262.15,4.26,3.44,1.43,22,'Narrow shed beside the garden',
      'A dark opening and a short sloping roof break the line of the terrace beside the white cottage. The model treats this as a separate shed. Its use is unknown.'),
 491:(921,465,-248.75,6.33,9.35,2.35,1,'Pale range below the steep pair',
      'The pale eave and chimney appear just below the steep peaks in F and S. The ridge follows the contour. Trees hide most of the lower wall and any connection with the house above.'),
 492:(1006,355,-145.6,10.6,8.23,3.33,2,'Arched gable above the trees',
      'A tall round-headed opening and a shaded porch distinguish this house in S. A light gable and a broader hipped roof also rise above the trees in T. The depth and the separation of these roofs are tentative.'),
 493:(966,330,-105,9.8,10.5,2.6,1,'Hipped roof beyond Third',
      'A broad, nearly symmetrical hipped roof rises behind the arched gable. The cropped ridge is visible over trees in S. Its position beyond Third is inferred from height.'),
 494:(1051,323,-74,8.8,9.7,1.14,2,'Square upper house',
      'The pale upper wall has a shallow cap and two dark openings. S gives little evidence for the hidden lower storey.'),
 495:(1214,345,-145,9.5,5.96,3.46,1,'High narrow gable near Third',
      'A narrow white gable is visible over the chimney house. The position is consistent with a long dwelling in the upper half of block 36 in 1884.'),
 496:(1270,319,-105,8.75,6.25,2.63,24,'Gable at the head of the view',
      'The small light triangle above the dark trees has a second ridge behind it. Only the nearer roof has a distinct enough outline to place.'),
}
rows.update(south_columbia.rows())
# Preserve independent F picks for the three roofs first traced there.
front = {475:(1535,344),476:(1431,392),477:(1539,455)}
controls = {11:248,70:326,71:325}
across = {475,485,486,489,491}
hips = {493,494}
over = .32

def anchor(n):
    if n in controls:
        return next(m['xyz'] for m in scan['marks'] if m['i']==controls[n])
    u,v,x = rows[n][:3]
    if n in front:return wharf(*front[n],x)
    return ray(u,v,x)

def parts(n):
    x,y,z = anchor(n)
    d,w = rows[n][3:5]
    X = x if n in across-{475,485} or n in hips else x+over+d/2
    lots = [[X,y,d,w,0]]
    if n in south_columbia.houses:lots.append(south_columbia.wing(n,lots[0]))
    if n==485:lots.append(stacy.kitchen(lots[0]))
    if n==71:lots.append([X+.72,y-4.20,d-1.56,3.08,0])
    if n==484:lots.append([X+.21,y+3.97,d-.54,2.58,0])
    return [[round(k,5) for k in p] for p in lots]

def register():
    path=Path('register.json')
    sites=json.loads(path.read_text())
    for n,row in rows.items():
        key=f'S{n:03d}'
        old=next((s for s in sites if s['id']==key),None)
        if old is None:
            old=dict(id=key,stage='estimate',controls=[],mesh='town')
            sites.append(old)
        views={475:['F','T'],476:['F'],477:['F','AZ'],488:['F'],489:['F'],491:['F'],492:['T']}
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
            note+=' Its presence in May 1878 is provisional. Peterson’s S is dated 1880–81 in the project.'
        old.update(name=row[-2],district='Columbia Street',parts=parts(n),notes=note,
                   views=[] if n in controls else ['S',*views.get(n,[])],detailS=row[:2])
        if n in front:old['detailF']=front[n]
    path.write_text(json.dumps(sites,indent=1,ensure_ascii=False)+'\n')

def grade(x,y,h):
    # The lighter ground under the shed row forms a small shelf above
    # the sloping footway. Fade out before the walk and the avenue.
    if -282<x<-238 and -402<y<-368:
        a=min(1,(x+282)/15,(-238-x)/10,(y+402)/4,(-368-y)/9)
        h+=a*max(0,-41.35+.058*(x+260)-.61*min(1,max(0,(-y-389)/4))-h)
    return south_columbia.grade(x,y,stacy.grade(x,y,h))

def house(t,n):
    if n==485:return stacy.build(t,parts(n),anchor(n))
    X,Y,d,w,_ = parts(n)[0]
    x,y,z=anchor(n)
    drop,paint=rows[n][5:7]
    B,F=t.box,t.face
    west,east,south,north=X-d/2,X+d/2,Y-w/2,Y+w/2
    shed=n in (476,488,489,490)
    trim=16 if shed else 1
    e=z-drop
    two=n in (11,475,492,493,494,495,496)
    floor=min(e-(4.95 if two else 2.12),max(t.land(west,Y)+.36,e-(6.35 if two else 3.82)))
    if n in south_columbia.houses:
        floor={497:-35.76,498:-39.02,499:-30.46}[n]
    # The lowest house fronts stand on the fill, with the sills just
    # above the timber edge. The rake picks fix the ridge independently.
    if n in (70,71,477):floor=t.land(west,Y)+.34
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
        if shed:
            for k in range(1,ceil(W/.29)):
                B(16,a-L/2,b-W/2+k*.29,floor,.055,.043,top-floor)
        else:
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
            if shed and not side:
                level(1)
                for j in range(1,ceil(R/.29)):
                    B(16,a-L/2,b+k*j*.29,base,.056,.05,(top-base)*(1-j*.29/R))
                level()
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
    if n in hips:
        for k in (-1,1):
            p,q=(X-d/2-.32,Y+k*(w/2+.32),e),(X+d/2+.32,Y+k*(w/2+.32),e)
            r=(X,Y+k*w*.14,z)
            F(15,p,q,r);panel(1,p,q)
            a,b=(X+k*(d/2+.32),Y-w/2-.32,e),(X+k*(d/2+.32),Y+w/2+.32,e)
            mid=(a[0],Y,e)
            F(15,a,mid,(X,Y,z),(X,Y-w*.14,z))
            F(15,mid,b,(X,Y+w*.14,z),(X,Y,z))
            panel(1,a,b)
    elif n==475:
        # A transverse main ridge with a steep west-facing centre peak.
        gable(X+.45,Y,w,d-.9,z+.06,e,True)
        gable(west+d*.29,Y,d*.58,3.51,z,e)
        # Return the transverse eaves to the wall on each side of the peak.
        F(15,(west-.25,north+.32,e-.19),(west-.25,south-.32,e-.19),
          (west+.8,south-.32,e+.16),(west+.8,north+.32,e+.16))
        opening(west,Y,e+.05,.51,1.99,arch=True)
    else:
        side=n in across
        gable(X,Y,w if side else d,d if side else w,z,e,side)

    # Opening patterns belong to the particular elevation in the scans.
    if n in south_columbia.houses:
        # The south-side yards rise sharply behind the stair. The
        # uphill wing is separately registered against the map.
        a,b,L,D,_=parts(n)[1]
        high={497:e-.55,498:e-.96,499:e+.36}[n]
        wall(a,b,L,D,high)
        if n==499:
            # The long cross roof and its pointed centre window in S.
            crest=z+2.36
            gable(a,b,D,L,crest,high,True)
            length=L/2+.14
            gable(east+length/2,b,length,3.50,crest-.11,high+.04)
            opening(east,b,high+.19,.83,1.56)
            opening(a,b-D/2,high+.12,.76,1.36,True)
            for j in (-1,1):
                opening(a+j*1.43,b-D/2,floor+.67,.85,1.64,True)
            # Side lights toward the boardwalk on Columbia.
            for x0,y0 in ((west+1.21,north),(west+4.07,north),(a-1.48,b+D/2),(a+1.48,b+D/2)):
                t.rotate(x0,y0,pi)
                opening(x0,y0,floor+.54,.84,1.46,True,lit=x0>a)
                t.rotate()
            t.rotate(a,b+D/2,pi)
            opening(a,b+D/2,high+.22,.84,1.48,True)
            t.rotate()
            opening(east,b-2.54,floor+.64,.92,1.63)
            opening(east,b-5.55,floor+.64,.92,1.63,lit=True)
            B(17,a,b+.29,crest-.89,.48,.57,1.84)
            B(17,a,b+.29,crest+.89,.62,.67,.12)
        else:
            gable(a,b,D,L,high+L*.39,high,True)
            opening(a,b-D/2,floor+.56,.73,1.25,True)
        # Main porch and return along Columbia. The Peiser crop supplies
        # the bracket profile and broad stair, but no view into the door.
        front=west-(1.82 if n==497 else 1.49)
        end=north+(1.58 if n==497 else 0)
        top,edge=floor+2.96,floor+2.63
        if n==499:top,edge=floor+2.45,floor+2.26
        outer=end
        deck(front,west,south,outer,floor)
        A,C=(front,south,edge),(front,outer,edge)
        D,E=(west,north,top),(west,south,top)
        F(15,A,C,D,E)
        panel(1,A,C,.17);panel(1,A,E)
        posts=[(front,v,False) for v in (south,Y-1.09,Y+1.09,outer)]
        if n==497:
            deck(west,east,north,end,floor)
            F(15,C,(east,end,edge),(east,north,top),D)
            panel(1,C,(east,end,edge),.17)
            panel(1,(east,end,edge),(east,north,top))
            posts.extend((front+(east-front)*j/5,end,True) for j in range(1,6))
            for j in (1.44,4.69,7.81):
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
                if along and u==east and sign>0:continue
                if not along and (v==south and sign<0 or v==outer and sign>0):continue
                def point(k,h):
                    return (u+sign*k if along else u,v if along else v+sign*k,edge-h)
                for i,j in [((.05,.76),(.24,.39)),((.24,.39),(.54,.17)),
                            ((.07,.37),(.32,.19))]:
                    t.pole(4,point(*i),point(*j),.045,N=4)
            level()
        stairs(front,Y,1.82)
        opening(west,Y,floor+.035,.98,2.13 if n!=499 else 2.03,door=True)
        for sign in (-1,1):
            opening(west,Y+sign*w*.312,floor+.59,.89,1.48,lit=sign==1)
            if n!=499:
                opening(west,Y+sign*(1.08 if n==497 else 1.29),e+.055,.77,1.46)
        if n==497:
            # Tall stack immediately behind the dark verge in Peterson.
            B(17,west+1.84,Y+.03,z-1.03,.55,.57,2.15)
            B(17,west+1.84,Y+.03,z+1.02,.69,.71,.15)
        if n==498:
            B(17,east-.74,Y+.57,z-1.64,.48,.55,2.43)
    elif n==70:
        opening(west,Y,e+.13,.71,1.39)
        gallery(west-1.69,west,south,north,e-.05,e-.63)
        stairs(west-1.69,Y)
        for k in [-1,0,1]:opening(west,Y+k*1.59,floor+(.7 if k else .04),.91,1.74 if k else 2.39,door=not k)
    elif n in (71,484):
        a,b,L,D,_=parts(n)[1]
        wall(a,b,L,D,e-.49)
        outer=b+(D/2 if n==484 else -D/2)
        edge=north if n==484 else south
        A,C=(a-L/2-.23,outer,e-.51),(a+L/2+.23,outer,e-.51)
        E,G=(a-L/2-.23,edge,e+.1),(a+L/2+.23,edge,e+.1)
        F(15,A,C,G,E);panel(1,A,C);panel(1,A,E)
        F(paint,A,E,(E[0],E[1],A[2]))
        opening(a-L/2,b+.48,floor+(.88 if n==71 else .57),.81,1.49 if n==71 else 1.21,lit=n==71)
        if n==71:
            for k in [-1,1]:opening(west,Y+1.13*k,floor+.86,.82,1.77)
            gallery(west-.07,a-L/2,outer,south,e-.34,e-.61,False,2)
            opening(a-L/2,b-.72,floor+.05,.93,2.34,door=True)
        else:
            opening(west,Y-.43,floor+.69,.76,1.47)
            gallery(west,west+d*.82,south-1.18,south,e+.15,e-.27,True)
            stairs(west,south-.59,1.18)
            opening(west+1.18,south,floor+.025,.92,2.13,True,True)
    elif n==477:
        for j in [-2.45,-.52,2.05]:opening(west,Y+j,floor+.84,.98,1.81,lit=j< -2)
        opening(west,Y+.83,floor+.04,.936,2.41,door=True)
        gallery(west,east,south-1.92,south,e+.09,e-.69,True,5)
        stairs(west,south-.96,1.46)
        opening(west+1.61,south,floor+.03,.96,2.27,True,True)
    elif shed:
        if n in (476,488,490):
            h=min(3.04,e-floor-.12)
            B(5,west-.045,Y,floor,.115,2.28,h)
            for k in [-1,1]:
                B(paint,west-.13,Y+k*.559,floor,.094,1.067,h-.07)
                level(1)
                t.pole(16,(west-.19,Y+k*.08,floor+.12),(west-.19,Y+k*1.045,floor+h-.16),.062,N=4)
                level()
        else:
            for k in [-1,1]:opening(west,Y+k*1.54,floor+1.15,.72,1.13)
        if n==476:B(16,west-.074,Y,e+.21,.13,.82,1.09)
    else:
        if n in (11,487,492,495,496):opening(west,Y,e+.07,.85,1.38,arch=n==492)
        if n==492:
            gallery(west-1.64,west,south,north,floor+3.05,floor+2.74,False,5)
            stairs(west-1.64,Y)
        for k in range(2 if two else 1):
            for j in [-1,1]:
                opening(west,Y+j*w*.239,floor+.66+k*(e-floor)/2,.9,1.59,lit=(n%3==0 and j==-1 and k==0),arch=n==492)
        opening(west,Y,floor+.03,.925,2.14,door=True)
    if not shed:
        for k in range(2 if two else 1):
            for j in (.39,.74):
                opening(west+d*j,south,floor+.69+k*(e-floor)/2,.84,1.5,True,lit=(j==.39 and n in (11,71)))
        if n not in (475,496) and n not in south_columbia.houses:
            a,b=X+d*.17,Y+(.66 if n!=487 else -w*.31)
            if n==487:a=east-.51
            if n==484:a,b=X+.77,Y+.71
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
    # The pale Front enclosure is close-boarded, with a break at the door.
    for lo,hi in [(-400.2,-387.38),(-385.91,-381.4)]:
        s.rail('Front',1,lo,hi,paint=1,style='rail',height=1.51)
        N=ceil((hi-lo)/.186)
        for j in range(N):
            x,y=s.edge('Front',1,lo+(j+.5)*(hi-lo)/N)
            t.chunk()
            t.box(1,x,y,t.land(x,y)+.044,.052,(hi-lo)/N-.008,1.43)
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
