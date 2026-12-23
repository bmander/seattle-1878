"""Mill Street, looking across Pioneer Place. Distances in metres.
Front.x increases to the viewer's right (west). Exterior depth is negative.
Photo I is undated. E shows both low gables in January 1878.
"""
from math import cos,sin,pi,atan2
from seattle.builders.residences import Front, shell
from seattle.builders import pioneer_place as place
from seattle.fits.fit_mill_row import solve, western_picks

def plans():
    fit=solve()
    a,w,top=fit['S387']
    b,r,h=fit['S388']
    u,v,span,eave,ridge=fit['S389']
    east,_=western_picks()
    # (front centre u,v, wall width, assumed depth, floor, cornice or eave, ridge)
    return {
        'S387':(a,-10.60,w,10.6,-51.31,top,top-.59),
        'S388':(b,-10.60,r,8.4,-51.19,h,h-1.02),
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

def tall_store(t,theta):
    """S098. Retain the measured peak, stack and existing rotated footprint.
    Three tall transomed bays and three sash are visible at left in I.
    """
    x,y,ridge=t.CP[227]
    z=-51.08
    a=Front(t,x+.35*sin(theta),y-.35*cos(theta),theta+pi)
    a,b,c,d=shell(a,9.15,14.4,z,ridge-3.12,ridge,2,4)
    # Keep the same undirected plan rotation as the original register.
    t.footprints[-1][4]=theta
    for j in (-1,0,1):
        entry(a,j*2.81,z,1.68 if j else 1.42,3.58,j!=0)
        a.window(j*2.81,z+4.51,1.19,2.24,j==1,4,16,2,3,False)
        c.window(j*2.75,z+4.33,.94,1.93)
    a.start()
    a.b(4,0,-.113,z+3.55,9.19,.231,.238)
    a.b(16,0,-.169,z+3.77,9.24,.258,.069)
    c.door(-2.16,z)
    for k in (1,2):c.b(16,-2.16,-.02-.16*(3-k),z-.65,1.5,.32*(3-k),.65-.16*k)
    for f in (b,d):
        for k in [-4.2,0,4.2]:f.window(k,z+4.45,.94,1.91)
    # The rear chimney shows above the ridge in I. Its depth is approximate.
    a.start()
    a.b(17,0,12.38,ridge-.48,.451,.553,1.08)
    a.b(17,0,12.38,ridge+.55,.594,.657,.173)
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
    a.start()
    a.b(4,0,-.132,z+3.16,w+.09,.289,.156)
    a.b(16,0,-.204,z+3.32,w+.11,.208,.068)
    entry(a,-2.19,z,1.018,3.16)
    display(a,-.43,z,1.74,3.16,3,True)
    entry(a,1.694,z,1.918,3.16,True)
    for x in (-1.29,1.16):a.window(x,z+3.78,.97,1.83,x<0,4,16,2,3,False)
    for x in (-1.96,1.96):c.window(x,z+3.71,.82,1.41)
    a.start(1)
    a.b(16,0,-.069,z+3.62,w,.112,.067)
    a.b(4,0,-.16,z+3.55,w+.034,.117,.08)

def office(f,w,d,z,h,r):
    # I, x=244..318. A tall blank front conceals a single-storey shop.
    a,b,c,e=false_front(f,w,d,z,h,r,24)
    entry(a,-1.614,z,1.63,3.33,True)
    display(a,1.184,z,2.548,3.33,3,False)
    a.start()
    a.b(4,0,-.128,z+3.317,w+.048,.265,.189)
    a.b(16,0,-.21,z+3.476,w+.112,.294,.086)
    # Retain the readable trade, without guessing a proprietor.
    a.b(4,-.45,-.133,z+3.721,4.32,.217,.541)
    a.t.bins[a.t.tile][2].append(['REAL ESTATE',*a.xy(-.45,-.255),z+3.992,'S',4.19,.485,a.a])
    a.start(1)
    for s in (-1,1):
        a.b(4,s*(w/2-.064),-.08,z+3.5,.155,.134,h-z-3.67)
        a.b(16,s*1.46-.45,-.071,z+3.526,.085,.089,.906)
    a.b(4,-.45,-.135,z+4.248,2.03,.13,.162)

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
    # Slightly pitched cover above the street walk, supported at the
    # ends. Outermost band and posts are visible against the grocery.
    X=w/2+.083
    a.face(15,(-X,-2.11,z+3.37),(X,-2.11,z+3.37),(X,0,z+3.69),(-X,0,z+3.69))
    a.b(4,0,-2.04,z+3.09,w+.19,.153,.28)
    for x in [-2.93,-1.13,1.05,2.93]:
        a.b(4,x,-1.965,z,.123,.143,3.18)
        a.t.place['boxes'].append([*a.xy(x,-1.965),.156,.156,a.a])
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
        t.place['boxes'].append([*a.xy(x,-2.33),.167,.167,a.a])
        a.start(1)
        for bottom,height,width in [(0,.355,.186),(.34,.06,.205),(2.95,.185,.204)]:
            a.b(4,x,-2.33,z+bottom,width,width,height)
        a.line(4,(x,-2.33,z+2.7),(x,-1.765,z+3.279),.046,None,4)
    a.start(1)
    for i in range(21):
        x=.066+i*(w-.132)/20
        a.line(16,(x,-2.45,z+3.292),(x,0,z+3.49),.052,None,4)
    a.b(4,w/2,-2.56,z+3.325,w,.073,.081)
    boards(t,27.84,40.96,-10.93,-8.31,z)

def build(t):
    # The existing grocery platform follows the skew of the measured rail.
    l,r=t.CP[279],t.CP[280]
    direction=atan2(r[1]-l[1],r[0]-l[0])
    mid=(l+r)/2
    t.place['groceryDeck']=[mid[0]+.32*sin(direction),mid[1]-.32*cos(direction),direction,-51.32]
    for j in range(5):t.place['boxes'].append([*(l+(r-l)*j/4)[:2],.125,.125,direction])
    t.place['millWalks']=[]
    plans_cache=plans()
    for key,fn in [('S387',upstairs),('S388',office),('S389',west_gable)]:
        u,v,w,d,z,h,r=plans_cache[key]
        fn(Front(t,*place.world(u,v),place.angle+pi),w,d,z,h,r)
    west_pair(t,plans_cache)
    boards(t,63.19,69.81,-10.64,-7.98,-51.31)
    boards(t,69.81,77.14,-10.64,-7.98,-51.19)
    boards(t,77.14,86.54,-10.48,-7.98,-51.08)
    boards(t,40.96,47.96,-10.69,-8.31,-51.32)
    t.rotate()
    t.chunk()

def grocery(t,x,y,theta,z,porch,w):
    """S095. I resolves an uneven upper sash, a balcony door and a glazed
    shop below. The two corner and two chimney controls stay in town.py."""
    a=Front(t,x,y,theta+pi)
    entry(a,-4.37,z,1.09,3.21)
    display(a,-2.45,z,2.16,3.21,3,True)
    entry(a,.07,z,1.99,3.21,True)
    display(a,2.17,z,1.49,3.21,2,False)
    display(a,4.02,z,1.49,3.21,2,True)
    # Three unequal openings on the balcony, two sashes and the dark door.
    a.window(-3.21,porch+.32,1.15,1.57,False,4,16,1,2,False)
    a.window(.43,porch+.32,2.07,1.57,True,4,16,3,2,False)
    a.start()
    a.b(5,3.61,-.041,porch,1.03,.12,2.014)
    a.b(12,3.61,-.103,porch,.94,.057,1.97,15)
    a.start(1)
    a.b(4,0,-.099,porch+1.995,w+.76,.21,.147)
    for s in [-1,1]:
        a.b(4,3.61+s*.536,-.121,porch,.087,.136,1.996)
        a.b(4,s*(w/2+.252),-.072,z,.149,.14,porch+2.18-z)
    side=a.offset(w/2+.325,0,pi/2)
    for k in [3.61,6.74,9.79]:
        side.window(k,porch+.33,.92,1.55,False,4,16,2,2,False)
        if k>4:side.window(k,z+.68,1.03,1.83,False,4,16,2,3,False)
    # Side board in I. Omit the owner's name and keep the trade.
    side.start(1)
    side.b(13,1.39,-.107,z+1.61,2.39,.117,.659)
    for label,h in [('CARPENTER',2.085),('& JOBBING SHOP',1.778)]:
        t.bins[t.tile][2].append([label,*side.xy(1.39,-.182),z+h,'S',2.33,.292,side.a])
    a.start()
    for s in (-1,1):
        for h in [.08,.843]:
            a.b(4,s*w/2,-.722,porch+h,.068,1.45,.082)
        a.line(4,(s*w/2,-1.446,porch+.095),(s*w/2,0,porch+.857),.041)
        a.line(4,(s*w/2,-1.446,porch+.857),(s*w/2,0,porch+.095),.041)
    t.rotate()
    t.chunk()
