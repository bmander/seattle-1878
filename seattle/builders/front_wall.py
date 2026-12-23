"""Front Street between the Marion approach and the stair at Baxter's.

The timber face follows an existing terrain grid line, inside the mapped
right of way. See fit_front_wall.py for the image observations.
"""
from math import ceil
from seattle.grades import grades

WEST = -325
FACE = -317.74
SOUTH, NORTH = -310.96, -249.159
lot = grades["front_street"]["front_wall"]
CREST = lot["crest"]
RAIL = .93
cut = [WEST,SOUTH,FACE,NORTH]

def grade(x,y,h,interp,blend):
    # The street climbs to the wall from Columbia. A, G and S agree on it.
    street=grades["front_street"]["to_columbia"]["profile"]
    if street[0][0]<y<street[-1][0] and x < -303:
        w=min(1,(-303-x)/2.6)
        h=blend(h,max(h,interp(y,street)-.011*min(9,abs(x+314))),w*w*(3-2*w))
    # Columbia climbs from the raised street without a dip at the corner.
    if -430<y<-394 and -307 < x < -270:
        w=min(1,(y+430)/8,(-394-y)/5)
        h=blend(h,max(h,interp(y,street)-.077+.022*(x+307)),w)
    if not (-366 < y < -249 and x < -303.38):
        return h
    # Keep the lower lot under Denny's measured gable. The east boardwalk
    # sits on the fill. Blend onto the old surface behind that walk.
    w=min(1,(y+366)/55,(-249-y)/16)
    # Tighten the bank beside the Denny stoop (179) to leave the two
    # grid columns bracketing its frontage at their previous elevations.
    bank=interp(y,[(-305,-303.38),(-294,-305.72),(-277,-305.72),(-265,-303.38)])
    shoulder=max(0,min(1,(bank-x)/(bank+307)))
    z=CREST+interp(x,[(FACE,0),*lot["behind"]])
    return blend(h,z,shoulder*w*w*(3-2*w))

def build(t,lo,hi):
    """Cap all three cut edges. Leave a gate for the sloping bridge."""
    assert FACE in t.xs and SOUTH in t.ys and NORTH in t.ys
    t.chunk()
    def cap(x,y,u,v):
        z=t.land(x,y)
        h=t.land(u,v)
        t.face(22,(x,y,z),(u,v,h),(u,v,-55),(x,y,-55))
        t.box(16,(x+u)/2,(y+v)/2,min(h,z)-.24,
              abs(x-u)+.2,abs(y-v)+.2,.20)
    for y,v in zip(t.ys,t.ys[1:]):
        if SOUTH<=y<NORTH:
            cap(FACE,y,FACE,v)
    for y in (SOUTH,NORTH):
        for x,u in zip(t.xs,t.xs[1:]):
            if x<FACE:
                cap(x,y,u,y)

    def rail(x,y,u,v,spacing=2.35):
        count=ceil((abs(u-x)+abs(v-y))/spacing)
        for j in range(count+1):
            a=x+(u-x)*j/count
            b=y+(v-y)*j/count
            z=t.land(a,b)
            t.box(22,a,b,z-.25,.124,.124,RAIL+.29)
            p=(a,b,z+RAIL)
            if j:
                t.pole(22,prev,p,.065,N=4)
            prev=p
        t.block((x+u)/2,(y+v)/2,abs(u-x)+.08,abs(v-y)+.08)
    rail(FACE,SOUTH,FACE,lo)
    rail(FACE,hi,FACE,NORTH)
    rail(WEST,SOUTH,FACE,SOUTH)
    rail(WEST,NORTH,FACE,NORTH)
    # Keep a continuous cap at panorama distance. Add individual timber
    # courses and tie ends as the walker approaches the face.
    def course(x,y,u,v):
        t.chunk(x,y,1)
        def point(a,b,k):
            return a,b,t.blend(-54.58,t.land(a,b)-.33,k/19)
        for k in range(20):
            t.pole(39,point(x,y,k),point(u,v,k),.214,.211,N=7)
    for y,sign in ((SOUTH,1),(NORTH,-1)):
        course(WEST,y+sign*.08,FACE,y+sign*.08)
    for y,v in ((SOUTH,-296),(-296,-281),(-281,-266),(-266,NORTH)):
        course(FACE-.064,y,FACE-.064,v)
        for j in range(3):
            b=y+1.2+j*5
            t.pole(22,(FACE-.31,b,-55),(FACE-.31,b,t.land(FACE,b)-.14),.14)
            for k in range(4):
                t.box(16,FACE-.26,b+.36,-53.7+k*1.98,.54,.24,.22)
    t.chunk()
