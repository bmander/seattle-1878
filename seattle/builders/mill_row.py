"""Mill Street, looking across Pioneer Place. Distances in metres.
Front.x increases to the viewer's right (west). Exterior depth is negative.
I and DF are the near photographs. fit_gallery.py measures the grocery and the
row east of it from them and writes gallery.json. E shows both low gables and
the stair of the grocery, a year or so before 1878.
"""
import json
from math import cos,pi,sin
from seattle.builders.residences import Front, shell
from seattle.builders import pioneer_place as place
from seattle.fits.fit_mill_row import solve, western_picks
from seattle.paths import DATA

G=json.loads((DATA/'gallery.json').read_text())

def plans():
    fit=solve()
    a,b=[(G['west'+k]+G['east'+k])/2 for k in ('20','21')]
    w,r=[G['east'+k]-G['west'+k] for k in ('20','21')]
    top,h=G['top20'],G['top21']
    u,v,span,eave,ridge=fit['S389']
    east,_=western_picks()
    # (front centre u,v, wall width, assumed depth, floor, cornice or eave, ridge)
    return {
        # Depths of lots 20 and 21 on the map of 1884.
        'S387':(a,G['v20'],w,12.9,-51.4,top,top-.59),
        'S388':(b,G['v21'],r,10.6,-51.25,h,h-1.02),
        'S389':(u,v-.265,span-.684,12.2,-51.32,eave+.122,ridge),
        'S390a':east,
        'S390b':(31.54,-10.92,6.20,8.48,-51.32,-47.16,-47.79)
    }

def footprint(plan):
    u,v,w,d,*_=plan
    return [round(float(q),5) for q in (*place.world(u,v-d/2),w,d,place.angle+pi)]

def cornice(f,w,z,trim):
    f.start()
    f.b(trim,0,-.082,z-.211,w+.115,.237,.151)
    f.b(trim,0,-.118,z-.066,w+.208,.331,.066)
    f.start(1)
    f.b(16,0,-.117,z-.253,w+.067,.175,.046)
    f.b(trim,0,-.194,z-.163,w+.129,.083,.059)

def panel(f,x,z,w,h,trim=4):
    f.start(1)
    f.b(trim,x,-.128,z,w,.13,h)
    f.b(16,x,-.206,z+.063,w-.105,.04,h-.126)
    f.b(trim,x,-.233,z+.083,w-.151,.026,h-.167,20)

def entry(f,x,z,w,h,paired=False,trim=4):
    # Full-height surrounds and glazed, paneled leaves below a transom.
    f.start()
    f.b(5,x,-.047,z,w+.18,.15,h)
    t=h-.61
    f.b(46,x,-.134,z+t,w,.043,.53)
    for s in (-1,1):f.b(trim,x+s*(w+.128)/2,-.11,z,.144,.203,h)
    f.start(1)
    for y in (t-.045,h-.09):f.b(trim,x,-.169,z+y,w+.1,.091,.091)
    for s in (-1,1):f.b(16,x+s*w/6,-.179,z+t,.038,.06,.55)
    n=2 if paired else 1
    for j in range(n):
        c=x+w*((j+.5)/n-.5)
        d=w/n-.024
        f.b(12,c,-.13,z,d,.084,t-.053)
        panel(f,c,z+.14,d-.108,.713,13)
        f.b(46,c,-.185,z+1.03,d-.193,.052,t-1.214)
        f.b(14,c+(1 if j==0 else -1)*(d/2-.052),-.236,z+.934,.069,.062,.087)
    f.b(20,x,-.18,z,w+.19,.345,.052)

def display(f,x,z,w,h,cols,lit):
    f.window(x,z+.48,w,h-.66,lit,4,16,cols,3,False)
    for j in range(cols):panel(f,x+w*((j+.5)/cols-.5),z+.055,w/cols-.036,.344)

def tall_store(t):
    """S098, lot 22 of 1884. Peak, eaves, both chimneys, the three upper sashes and
    the three transomed bays stand where I puts them. The depth is that of the map.
    """
    z=-51.08
    l,r=G['west22'],G['east22']
    w,e,ridge=r-l,G['eave22'],G['ridge22']
    a=Front(t,*place.world((l+r)/2,G['v22']),place.angle+pi)
    a,b,c,d=shell(a,w,18.2,z,e,ridge,2,4)
    for j,x in enumerate((-2.42,.41,3.13)):
        entry(a,x,z,1.42 if j==1 else 1.55,3.3,j!=1)
    for j,x in enumerate((-2.47,.18,2.74)):
        a.window(x,-46.92,.97,2.1,j==1,4,16,2,3,False)
        c.window(x,z+4.33,.94,1.93)
    a.start()
    a.b(4,0,-.113,z+3.35,w+.04,.231,.238)
    a.b(16,0,-.169,z+3.57,w+.09,.258,.069)
    c.door(-2.16,z)
    for k in (1,2):c.b(16,-2.16,-.02-.16*(3-k),z-.65,1.5,.32*(3-k),.65-.16*k)
    # I shows the west wall blank as far as the ridge of the grocery.
    for f in (b,d):
        for k in [-5.6,0,5.6]:
            if f is d or k>0:f.window(k,z+4.25,.94,1.91)
    a.start()
    for x,y,top in ((-G['chimney22_u'],G['chimney22_v'],G['chimney22_top']),(0,17.06,-39.58)):
        a.b(17,x,y,ridge-1.2,.58,.58,top-ridge+1.2)
        a.b(17,x,y,top-.17,.7,.7,.17)
    t.rotate()
    t.chunk()

def false_front(f,w,d,z,h,r,paint):
    # The low roof is hidden behind the full-height street parapet.
    a,b,c,e=shell(f,w,d,z,r-.72,r,paint,4,falsefront=True)
    a.start()
    a.b(paint,0,.023,r-.77,w,.135,h-r+.72)
    cornice(a,w,h,4)
    c.door(-w*.21,z)
    c.window(w*.23,z+.84,.91,1.55)
    return a,b,c,e

def upstairs(f,w,d,z,h,r):
    # I, x=323..410. Two upper windows, a narrow east entrance, a
    # glazed display and a wider pair of leaves on the grocery side.
    a,b,c,e=false_front(f,w,d,z,h,r,1)
    k=w/5.99
    a.start()
    a.b(4,0,-.132,z+3.16,w+.09,.289,.156)
    a.b(16,0,-.204,z+3.32,w+.11,.208,.068)
    entry(a,-2.19*k,z,1.018*k,3.16)
    display(a,-.43*k,z,1.74*k,3.16,3,True)
    entry(a,1.694*k,z,1.918*k,3.16,True)
    for x in (-1.18,.97):a.window(x,-47.89,.77,1.46,x<0,4,16,2,3,False)
    for x in (-1.96,1.96):c.window(x,z+3.71,.82,1.41)
    a.start(1)
    a.b(16,0,-.069,z+3.62,w,.112,.067)
    a.b(4,0,-.16,z+3.55,w+.034,.117,.08)

def office(f,w,d,z,h,r):
    # I, x=244..318. A tall blank front conceals a single-storey shop.
    a,b,c,e=false_front(f,w,d,z,h,r,24)
    k=w/6.157
    entry(a,-1.614*k,z,1.63*k,3.0,True)
    display(a,1.184*k,z,2.548*k,3.0,3,False)
    a.start()
    a.b(4,0,-.128,z+2.98,w+.048,.265,.189)
    a.b(16,0,-.21,z+3.14,w+.112,.294,.086)
    # Retain the readable trade, without guessing a proprietor.
    a.b(4,-.35,-.133,z+3.31,3.9,.217,.44)
    a.t.bins[a.t.tile][2].append(['REAL ESTATE',*a.xy(-.35,-.255),z+3.53,'S',3.78,.4,a.a])
    a.start(1)
    for s in (-1,1):a.b(4,s*(w/2-.064),-.08,z+3.2,.155,.134,h-z-3.37)

def west_gable(f,w,d,z,h,r):
    # K and E. The light-painted triangular face rises above a lean-to
    # canopy. Lettering here is too indistinct for a secure reading.
    a,b,c,e=shell(f,w,d,z,h,r,1,4)
    entry(a,-.20,z,1.36,3.08,True)
    display(a,-1.981,z,1.42,3.08,2,False)
    display(a,1.724,z,1.853,3.08,3,True)
    for side in (b,e):
        for x in (-3.92,1.6,4.26):side.window(x,z+.83,.91,1.76)
    c.door(.46,z)
    a.start()
    a.b(4,0,-.11,h-.14,w+.31,.27,.161)

def west_cover(a,w,z):
    a.start()
    # Slightly pitched cover above the street walk, supported at the
    # ends. Outermost band and posts are visible against the grocery.
    X=w/2+.083
    a.face(15,(-X,-2.11,z+3.37),(X,-2.11,z+3.37),(X,0,z+3.69),(-X,0,z+3.69))
    a.b(4,0,-2.04,z+3.09,w+.19,.153,.28)
    for x in [-2.93,-1.13,1.05,2.93]:
        a.b(4,x,-1.965,z,.123,.143,3.18)
        a.t.post(*a.xy(x,-1.965),.156,a.a)
        a.start(1)
        a.b(16,x,-1.965,z,.173,.186,.38)
        a.b(4,x,-1.965,z+2.86,.189,.201,.264)
        a.line(4,(x,-1.96,z+2.71),(x,-1.37,z+3.36),.046)
        a.start()
    a.start(1)
    a.b(4,0,-2.116,z+3.342,w+.293,.095,.089)
    for j in range(11):
        a.line(16,(w*(j/10-.5),-.03,z+3.625),(w*(j/10-.5),-2.021,z+3.286),.053,None,4)

def boards(t,start,end,wall,outer,h):
    # Resident deck carries the walker even if detailed planks stream out.
    t.place['millWalks'].append([start,end,wall,outer,h])
    a=Front(t,*place.world(start,wall),place.angle)
    w=end-start
    dep=outer-wall
    a.b(22,w/2,dep/2,h-.218,w,dep,.21)
    a.b(16,w/2,dep-.042,h-.29,w,.082,.269)
    a.start(1)
    n=round(w/.216)
    for j in range(n):
        a.b(22,(j+.5)*w/n,dep/2,h-.036,w/n-.008,dep,.036,19+(j*13)%8)
    for j in range(int(w/2)+1):a.b(16,.113+(w-.226)*j/int(w/2),dep-.19,h-.84,.18,.174,.67)

def west_pair(t,plans_cache):
    """S390. A small second gable in E, two glazed fronts in K.
    The join and rear walls are provisional. Keep a single survey record."""
    _,axes=western_picks()
    for j,key in enumerate(('S390a','S390b')):
        u,v,w,d,z,h,r=plans_cache[key]
        a=Front(t,*place.world(u,v),place.angle+pi)
        if not j:
            a,b,c,e=shell(a,w,d,z,h,r,2,4)
            a.start()
            a.b(4,0,-.072,h-.118,w+.105,.193,.124)
            a.start(1)
            # Light rake moulding on the short triangle above the canopy.
            for s in (-1,1):
                a.line(4,(0,-.274,r-.118),(s*(w/2+.32),-.274,h-.24),.051,None,4)
        else:
            # A low, receding roof behind the fascia, mostly hidden in K.
            a.start()
            a.block(0,d/2,w,d,True)
            a.b(22,0,d/2,z-2,w,d,2)
            a.b(1,0,d/2,z,w,d,r-z)
            for s in (-1,1):
                X=s*w/2
                a.face(1,(X,0,r),(X,0,h),(X,d,r))
                a.b(4,X-s*.062,-.041,z,.142,.179,h-z)
            a.b(1,0,.023,r,w,.092,h-r)
            X=w/2+.074
            a.face(15,(-X,0,h),(X,0,h),(X,d+.17,r),(-X,d+.17,r))
            cornice(a,w,h,4)
        # The door on the gable side is offset toward Commercial.
        x=u-axes[j]
        dw=1.18 if not j else 1.29
        entry(a,x,z,dw,2.87 if not j else 3.02,True,4)
        for side,lo,hi in [(-1,-w/2+.245,x-dw/2-.33),(1,x+dw/2+.33,w/2-.245)]:
            span=hi-lo
            display(a,(lo+hi)/2,z,span,2.87 if not j else 3.02,
                    max(1,round(span/.602)),side<0 and not j)
        a.start()
        a.b(4,0,-.121,z+3.026,w,.28,.146)
        a.start(1)
        for end in (-1,1):
            X=end*(w/2-.074)
            a.b(4,X,-.144,z,.158,.228,3.045)
            a.b(4,X,-.168,z,.204,.244,.394)
            a.b(4,X,-.172,z+2.875,.214,.243,.169)
        a.b(16,0,-.249,z+3.154,w,.093,.052)
    boards(t,27.84,40.96,-10.93,-8.31,-51.32)

def east_cover(t):
    # Continuous light fascia and a dark underside in K. Locate the
    # supports on the outer edge, leaving the inner run clear.
    a=Front(t,*place.world(40.96,-10.92),place.angle+pi)
    w=40.96-28.10
    z=-51.32
    a.face(15,(0,-2.51,z+3.36),(w,-2.51,z+3.36),(w,0,z+3.55),(0,0,z+3.55))
    a.b(4,w/2,-2.47,z+3.13,w,.155,.23)
    a.b(16,w/2,-2.384,z+3.055,w,.151,.128)
    for x in [.29,3.54,6.24,9.47,12.46]:
        a.start()
        a.b(4,x,-2.33,z,.128,.139,3.17)
        t.post(*a.xy(x,-2.33),.167,a.a)
        a.start(1)
        for bottom,height,width in [(0,.355,.186),(.34,.06,.205),(2.95,.185,.204)]:
            a.b(4,x,-2.33,z+bottom,width,width,height)
        a.line(4,(x,-2.33,z+2.7),(x,-1.765,z+3.279),.046,None,4)
    a.start(1)
    for i in range(21):
        x=.066+i*(w-.132)/20
        a.line(16,(x,-2.45,z+3.292),(x,0,z+3.49),.052,None,4)
    a.b(4,w/2,-2.56,z+3.325,w,.073,.081)

def corner_awning(t):
    """S144. The lean cover over the walk in I, on posts at its edge."""
    l,r=G['west22']+8.95,G['east23']
    a=Front(t,*place.world((l+r)/2,-10.3),place.angle+pi)
    w=r-l
    a.face(15,(-w/2-.1,-2.36,-48.15),(w/2+.1,-2.36,-48.15),(w/2+.1,0,-47.62),(-w/2-.1,0,-47.62))
    a.face(16,(w/2+.1,-2.36,-48.17),(-w/2-.1,-2.36,-48.17),(-w/2-.1,0,-47.64),(w/2+.1,0,-47.64))
    a.b(4,0,-2.33,-48.36,w+.2,.1,.2)
    for x in (-w/2+.1,0,w/2-.1):
        a.b(4,x,-2.26,-51.9,.13,.13,3.6)
        t.place['boxes'].append([*a.xy(x,-2.26),.16,.16,a.a])

DECK=-51.48        # of the grocery, see the note in grocery()
BALCONY=-48.6

def grocery_front(t):
    turn=G['turn']+place.angle
    c,s=cos(G['turn']),sin(G['turn'])
    w=G['wide']/2
    return Front(t,*place.world(G['u']+w*c,G['v']+w*s),turn+pi)

def build(t):
    a=grocery_front(t)
    w=G['wide']
    for s in CANOPY_POSTS:t.place['boxes'].append([*a.xy(w/2-s,-2.72),.16,.16,a.a])
    side=a.offset(w/2,0,pi/2)
    t.place['boxes'].append([*side.xy(3.4,-.53),6.2,1.06,side.a])
    t.place['millWalks']=[]
    plans_cache=plans()
    for key,fn in [('S387',upstairs),('S388',office),('S389',west_gable)]:
        u,v,w,d,z,h,r=plans_cache[key]
        with t.owners.of(key):fn(Front(t,*place.world(u,v),place.angle+pi),w,d,z,h,r)
    west_pair(t,plans_cache)
    # D, of about 1874, looks along this walk and has no posts on it. E and K have the cover.
    with t.owners.of('cover:mill'):
        u,v,w,_,z,*_=plans_cache['S389']
        west_cover(Front(t,*place.world(u,v),place.angle+pi),w,z)
        east_cover(t)
    boards(t,52.2,62.0,-10.86,-7.98,DECK)
    boards(t,62.0,67.7,-10.86,-7.98,-51.4)
    boards(t,67.7,74.1,-10.52,-7.98,-51.25)
    boards(t,74.1,90.0,-10.40,-7.98,-51.08)
    boards(t,40.96,47.96,-10.69,-8.31,-51.32)
    with t.owners.of('S144'):corner_awning(t)
    t.rotate()
    t.chunk()

# Metres east of the west corner.
CANOPY_POSTS=(.1,3.05,5.9,8.76)

def grocery(t):
    """S095. The building of 1865 in DF, a hipped block with a gabled rear end, and the
    wing that E shows behind it, as deep as the lot of 1884. E also has the balcony, both
    chimneys on the block, a third on the wing and the open stair to the old studio door.
    I shows the balcony and the shopfront from near.

    The pictures put the foot of the walls at -52.0. The street of the walk lies
    at -51.6 here, so floor and deck stand on that, half a metre high."""
    f=grocery_front(t)
    w,e,p,z=G['wide'],G['eave'],G['ridge'],DECK
    d=18.36
    o=G['over']
    f.start()
    f.block(0,d/2,w,d,True)
    a,b,c,q=walls=[f,f.offset(w/2,d/2,pi/2),f.offset(0,d,pi),f.offset(-w/2,d/2,-pi/2)]
    for j,k in enumerate(walls):
        L=d if j%2 else w
        k.wall(L,z,e,1,4)
        k.eave=e
        if j==2:continue
        k.start()
        k.b(4,0,-o/2,e-.16,L+2*o,o,.16)
        k.start(1)
        k.b(4,0,-.05,e-.42,L+.1,.1,.1)
    c.gable(w,e,p-e,4,1)
    X,front=w/2+o,G['front']
    a.start()
    a.face(15,(-X,-o,e),(X,-o,e),(0,front,p))
    a.face(15,(X,-o,e),(X,d+o,e),(0,d+o,p),(0,front,p))
    a.face(15,(-X,d+o,e),(-X,-o,e),(0,front,p),(0,d+o,p))
    a.line(21,(0,front,p),(0,d+o,p),.05,None,5)
    for s in (-1,1):a.line(15,(s*X,-o,e),(0,front,p),.05,None,4)
    for s,y,wide,top in ((G['chimney_s'],G['chimney_t'],.45,G['chimney_top']),(G['second_s'],G['second_t'],.4,G['second_top']),(w/2,13.9,.42,-42.24)):
        a.b(17,w/2-s,y,p-1,wide,wide,top-p+1)
        a.b(17,w/2-s,y,top-.2,wide+.13,wide+.13,.2)
    def at(k):return w/2-(G[k+'0']+G[k+'1'])/2,abs(G[k+'0']-G[k+'1'])
    x,k=at('a');a.window(x,G['sash_sill'],k,G['sash']-G['sash_sill'],False,4,16,2,4,False)
    x,k=at('b');a.window(x,G['studio_sill'],k,G['studio']-G['studio_sill'],True,4,16,6,4,False)
    x,k=at('c')
    a.start()
    a.b(5,x,-.041,BALCONY,k+.1,.12,G['sash']-BALCONY)
    a.b(12,x,-.103,BALCONY,k,.057,G['sash']-BALCONY-.04,15)
    a.start(1)
    a.b(4,x,-.1,G['sash'],k+.32,.18,.13)
    for s in (-1,1):a.b(4,x+s*(k/2+.08),-.1,BALCONY,.12,.14,G['sash']-BALCONY)
    # The shops below, west to east as I shows them through the posts.
    for s,wide,cols,lit in ((.82,1.1,2,True),(3.3,.8,1,False),(4.5,1.24,2,True),(6.5,1.3,2,False)):
        display(a,w/2-s,z,wide,2.45,cols,lit)
    entry(a,w/2-2.08,z,1.3,2.5,True)
    entry(a,w/2-7.85,z,1.15,2.5,True)
    a.start()
    a.b(4,w/2-5.44,-.09,z,.55,.2,2.6)
    a.b(4,0,-.07,z+2.5,w,.14,.18)
    # The cover over the walk is the floor of the balcony.
    a.b(22,0,-1.4,BALCONY-.16,w+.1,2.8,.16)
    a.b(4,0,-2.78,BALCONY-.32,w+.16,.08,.26)
    for s in (-1,1):a.b(4,s*(w/2+.05),-1.4,BALCONY-.32,.08,2.8,.26)
    for s in CANOPY_POSTS:a.b(4,w/2-s,-2.72,z-.6,.14,.14,BALCONY-z+.45)
    y,top=-1.55,-47.92
    posts=[.05,1.62,3.05,3.62,6.05,7.7,w-.05]
    for s in posts:a.b(4,w/2-s,y,BALCONY,.11,.11,top-BALCONY)
    for h in (BALCONY+.08,top):a.b(4,0,y,h,w,.07,.08)
    for s in (-1,1):
        for h in (BALCONY+.08,top):a.b(4,s*(w/2-.05),y/2,h,.07,-y,.08)
        for h,k in ((BALCONY+.12,top),(top,BALCONY+.12)):a.line(4,(s*(w/2-.05),y,h),(s*(w/2-.05),0,k),.03,None,4)
    a.start(1)
    for l,r in zip(posts,posts[1:]):
        if l==3.62:continue
        for h,k in ((BALCONY+.12,top),(top,BALCONY+.12)):a.line(4,(w/2-l,y,h),(w/2-r,y,k),.03,None,4)
    a.start()
    a.b(13,w/2-4.83,y-.09,BALCONY+.08,2.5,.06,.64)
    t.bins[t.tile][2].append(['OCCIDENTAL GROCERY',*a.xy(w/2-4.83,y-.17),BALCONY+.4,'S',2.42,.58,a.a])
    # West wall, x south of the corner. The stair climbs from the street to the
    # door of the old studio. Its line is that of the boards in DF, less a rail.
    side=a.offset(w/2,0,pi/2)
    for k in 'ef':
        x=(G[k+'0']+G[k+'1'])/2
        side.window(x,G['side_sill'],G[k+'1']-G[k+'0'],G['side']-G['side_sill'],k=='f',4,16,2,2,False)
    x,k,land=(G['d0']+G['d1'])/2,G['d1']-G['d0'],-48.15
    side.start()
    side.b(5,x,-.041,land,k+.1,.12,G['door']-land)
    side.b(12,x,-.103,land,k,.057,G['door']-land-.04,15)
    side.b(4,x,-.1,G['door'],k+.3,.18,.12)
    for s in (-1,1):side.b(4,x+s*(k/2+.07),-.1,land,.11,.14,G['door']-land)
    side.b(22,5.53,-.53,land-.18,1.86,1.06,.18)
    foot,head=.35,4.6
    for y in (-.08,-1.):
        side.line(4,(foot,y,z-.1),(head,y,land-.12),.09,None,4)
    for x in (2.5,4.6,6.4):side.b(4,x,-1.,z-.9,.11,.11,(land if x>4 else -49.8)-z+.85)
    side.line(4,(foot+.1,-1.,z+.95),(head,-1.,land+.85),.04,None,4)
    side.line(4,(head,-1.,land+.85),(6.46,-1.,land+.85),.04,None,4)
    side.line(4,(6.46,-1.,land+.85),(6.46,-.05,land+.85),.04,None,4)
    side.start(1)
    n=17
    for j in range(n):side.b(22,foot+(head-foot)*(j+.5)/n,-.54,z+(land-z)*(j+1)/n-.05,.27,.94,.05)
    c.door(1.6,z)
    for x in (-2.2,2.2):c.window(x,z+3.8,.8,1.45,0,4,16,2,2,False)
    t.rotate()
    t.chunk()
