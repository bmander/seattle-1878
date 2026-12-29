"""S450, Seattle Gas Light works. Metres east and north from Mill & Commercial.
Glover 1878, no. 17 for the plan, AS for the silhouette. No surveyed corners.
"""
from math import sin, cos, pi, ceil, hypot
from random import Random
from seattle.builders.pioneer_place import world, local, angle
from seattle import trees
from seattle.builders.mill_hill import smooth
from seattle.builders import king_street_1880 as king

# Replace this part of the Beacon Hill relief with walkable shore.
L,R,B,T=-270,78,-1168,-944
DECK=-52.60
# Holder house, then the sheds of king_street_1880.py: a low one on the piles before it,
# the furnace house, the long shed and its lean-to.
def lots():
    # The sheds ask for the ground of the bake, which is not there before town.py has worked it out.
    return [[*world(433,-300),14.4,14.4,angle],*[list(q) for b in king.gas_houses() for q in b.footprints()]]

# The connecting planks run down the beach. A cargo berth projects south.
decks=[(420,475,-312,-286),(445,475,-328,-312),(431,475,-336,-328),
       (409,420,-291,-286),(409,414,-286,-264)]

def grade(x,y):
    from seattle.builders.cove import surface
    return surface(*local(x,y))

def shore(t):
    xs=list(range(L,R+1,2))
    ys=list(range(B,T+1,2))
    grid=[]
    for y in ys:
        row=[]
        for x in xs:
            h=grade(x,y)
            if y>T-18:h+=smooth((y-T+18)/18)*(t.land(x,T)-h)
            row.append(round(h,3))
        grid.append(row)
    t.rotate()
    t.chunk()
    verts,faces,_=t.bins[t.tile]
    for j,y in enumerate(ys):
        for i,x in enumerate(xs):
            k=len(verts)
            verts.append((x,y,grid[j][i],41,0,0,26))
            if i and j:
                a=k-len(xs)
                faces.extend([a-1,a,k,a-1,k,k-1])
    t.place['gasworks']=dict(xs=xs,ys=ys,grid=grid,decks=[[*q,DECK] for q in decks])

def build(t):
    shore(t)
    ours=lots()
    t.footprints.extend(ours)
    t.place['boxes'].extend(ours[1:])
    # Follow the facets of the holder instead of blocking its square lot.
    for i in range(4):
        t.place['boxes'].append([*world(433,-300),13.35,5.55,angle+i*pi/4])
    rng=Random(1878)
    def frame(u,v,a=0):
        nonlocal X,Y
        X,Y=world(u,v)
        t.rotate(X,Y,angle+a)
        tile()
    def tile(n=0):t.chunk(X,Y,n)
    def xyz(x,y,z):return X+x,Y+y,DECK+z
    def box(m,x,y,z,w,d,h):t.box(m,*xyz(x,y,z),w,d,h)
    def rod(m,p,q,r,n=4):t.pole(m,xyz(*p),xyz(*q),r,N=n)
    def face(m,*ps,uv=False,ao=26):t.face(m,*[xyz(*p) for p in ps],uv=uv,ao=ao)
    X=Y=0
    # Open piles, joists and rubbed edge timbers. Keep the deck in the
    # resident mesh so the distant profile and the walk agree at all LODs.
    for l,r,s,n in decks:
        frame((l+r)/2,(s+n)/2)
        a,b=(r-l)/2,(n-s)/2
        box(22,0,0,-.28,2*a,2*b,.25)
        face(63,(-a,-b,0),(a,-b,0),(a,b,0),(-a,b,0),ao=0 if a>b else 128)
        nx,ny=ceil(2*a/3.7),ceil(2*b/3.6)
        for i in range(nx+1):
            x=(2*i/nx-1)*(a-.25)
            box(16,x,0,-.53,.26,2*b,.26)
            for j in range(ny+1):
                y=(2*j/ny-1)*(b-.25)
                rod(22,(x,y,-3.5),(x,y,-.47),.19,7)
                if j in (0,ny) and i<nx:
                    rod(16,(x,y,-1.96),(x+(2*a-.5)/nx,y,-.5),.112)
        tile(1)
        for side in (-1,1):
            box(16,0,b*side,-.32,2*a,.14,.31)
            for i in range(nx):
                box(13,(2*(i+.5)/nx-1)*a,b*side,-.19,.1,.18,.1)
    for x,y in [(432,-335),(446,-335),(460,-335),(474,-335),(421,-311),(440,-311),(421,-297)]:
        frame(x,y)
        rod(22,(0,0,-2.6),(0,0,.88),.21,10)
        for z in (.18,.69):rod(13,(0,0,z),(0,0,z+.09),.226,10)
        t.place['boxes'].append([X,Y,.45,.45,angle])

    # Openings on a facade with outward normal (a,b).
    def window(x,y,z,w,h,a,b,light=6):
        def p(i,j,k):return (x-b*i+a*k,y+a*i+b*k,z+j)
        face(light,p(-w/2,0,.052),p(w/2,0,.052),p(w/2,h,.052),p(-w/2,h,.052),uv=True)
        for i in [-w/2,0,w/2]:rod(24,p(i,0,.08),p(i,h,.08),.026 if not i else .065)
        for j in [0,h*.25,h*.5,h*.75,h]:
            rod(24,p(-w/2-.07,j,.085),p(w/2+.07,j,.085),.065 if j in (0,h) else .028)
    def door(x,y,a,b,w=2.5,h=2.9):
        def p(i,j,k):return (x-b*i+a*k,y+a*i+b*k,j)
        face(5,p(-w/2,0,.032),p(w/2,0,.032),p(w/2,h,.032),p(-w/2,h,.032))
        for side in (-1,1):
            l,r=sorted([side*.04,side*w/2])
            face(23,p(l,0,.055),p(r,0,.055),p(r,h,.055),p(l,h,.055))
            rod(24,p(side*w/2,0,.1),p(side*w/2,h,.1),.086)
            rod(16,p(side*w/2,.24,.09),p(0,h-.24,.09),.09)
            for j in (.25,h-.25):rod(16,p(l,j,.096),p(r,j,.096),.09)
            for j in (.4,h-.4):rod(13,p(side*w/2,j,.13),p(side*w*.27,j,.13),.041)
        rod(24,p(-w/2-.14,h,.1),p(w/2+.14,h,.1),.116)

    # The polygon on Glover is interpreted as a boarded enclosure. The
    # moving bell and its guides cannot be resolved in the photographs.
    # The height of the roof is from AS.
    frame(433,-300)
    N=8
    def rim(i,r,z):
        a=(i-.5)*2*pi/N
        return r*cos(a),r*sin(a),z
    for i in range(N):
        face(24,rim(i,7.2,0),rim(i+1,7.2,0),rim(i+1,7.2,4.35),rim(i,7.2,4.35))
        king.boards(t,xyz(*rim(i,7.23,0))[:2],xyz(*rim(i+1,7.23,0))[:2],DECK,DECK+4.35,DECK+4.35,[8,16],i,.4)
        face(15,rim(i,7.66,4.32),rim(i+1,7.66,4.32),(0,0,8.95))
        def slope(k,q):return tuple(c*(1-q)+e*q for c,e in zip(rim(k,7.66,4.34),(0,0,8.97)))
        for q0,q1,ink in ((0,.34,18),(.34,.67,21),(.67,1,17)):
            t.face(48,*[(*xyz(*slope(k,q)),round(40+60*q),0 if k==i else 200,ink) for k,q in ((i,q0),(i+1,q0),(i+1,q1),(i,q1))])
        rod(16,rim(i,7.66,4.32),rim(i+1,7.66,4.32),.14)
        rod(16,rim(i,7.66,4.33),(0,0,8.98),.062)
        rod(16,rim(i,7.23,0),rim(i,7.23,4.36),.116)
        tile(1)
        for z in [.18,3.94]:rod(16,rim(i,7.29,z),rim(i+1,7.29,z),.10)
        a,b=cos(i*pi/4),sin(i*pi/4)
        if i==1:door(6.66*a,6.66*b,a,b,1.47,2.36)
        tile()
    rod(13,(0,0,8.84),(0,0,9.19),.29,8)

    for b in king.gas_houses():b.draw(t)
    # Low bins of coal on the landing, behind the sheds in AS.
    for u,v,w,d in [(470.6,-314,4.3,6.3),(469,-325,4,3.34)]:
        frame(u,v)
        t.place['boxes'].append([X,Y,w,d,angle])
        for s in (-1,1):
            box(22,s*w/2,0,0,.15,d,1.08)
            box(22,0,s*d/2,0,w,.15,1.08)
        box(5,0,0,.2,w-.1,d-.1,.8)
        tile(1)
        for i in range(115):
            x,y=rng.uniform(-.43,.43)*w,rng.uniform(-.42,.42)*d
            z=1.43-.62*hypot(x/w,y/d)
            rod(5,(x,y,.91),(x+.16,y+.09,z+rng.uniform(-.13,.23)),rng.uniform(.17,.39),5)
    for u,v in [(442,-307),(442,-308),(463.6,-307.3),(458,-299),(448,-325.4)]:
        frame(u,v)
        tile(1)
        rod(22,(0,0,0),(0,0,1),.37,12)
        for z in (.1,.32,.84):rod(13,(0,0,z),(0,0,z+.043),.39,12)
        t.place['boxes'].append([X,Y,.76,.76,angle])
    # The clump above the works was being cut in April 1878. Keep the
    # shore open as in AS, with stumps below the surviving tree line.
    for i in range(175):
        u=rng.uniform(343,511)
        v=rng.uniform(-225,-173)-.34*(u-343)
        x,y=world(u,v)
        if not (L+5<x<R-4 and B+6<y<T-15) or v< -278:continue
        if abs(v+189)<11 or abs(u-390)<10 or (u<423 and v< -240):continue
        z=grade(x,y)-DECK-.27
        frame(u,v)
        # The sheds S453 stand here in AS. The draws stay in step.
        clear=not (435<u<445 and -266<v<-245)
        tall=h=rng.uniform(7,17) if i%4==0 and v> -210-.3*(u-343) else 0
        if h:
            h=trees.clear(x,y,h,h*.18)
            if clear and h:
                rod(39,(0,0,z),(0,0,z+.75*h),.165,6)
                t.place['boxes'].append([X,Y,.33,.33,angle])
        else:
            tile(1)
            if i%3==0:
                top=z+rng.uniform(.6,1.39)
                if clear:rod(22,(0,0,z),(0,0,top),.29,7)
            h=rng.uniform(.68,2.6)
        if not tall:h=trees.clear(x,y,h,h*.58)
        clear=clear and h>0
        for j in range(3):
            a=i+j*pi/3
            r=h*(.18 if tall else .58)
            shade=rng.randrange(8)
            if clear:face(52 if tall else 53,*[(b*r*cos(a),b*r*sin(a),z+d*h)
                 for b,d in [(-1,0),(1,0),(1,1),(-1,1)]],uv=True,ao=shade if tall else trees.look(shade,"brush",x,y))
    for i in range(65):
        u=rng.uniform(322,401)
        v=-231-.43*(u-295)+rng.uniform(-3,4)
        x,y=world(u,v)
        if y>T-12:continue
        frame(u,v)
        tile(1)
        z=grade(x,y)-DECK
        if i%6==0:
            rod(22,(0,0,z+.06),(2,-.75,z+.08),.127,7)
        else:
            rod(0,(0,0,z-.11),(.1,0,z+.07),rng.uniform(.11,.36),6)
    t.rotate()
    t.chunk()
