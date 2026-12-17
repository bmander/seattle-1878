"""Occidental Brotherhood Building, S063. Native scan pixels, fixed cameras."""
import math
import numpy as np
from scipy.optimize import least_squares
from fit_landmarks import Cage, sizes
from fit_school import photos

controls = {329:"West ridge",330:"East ridge",253:"SW sill",254:"SW eave"}
views = "A F AC C G H"
checks = "AC C G H"
picks = {
    "A": {"SE eave":(789,385),"NE eave":(871,401),"NW eave":(1209,418),
          "South rake":(766,383),"North rake":(857,399),"Vent":(818,366),
          "E1":(804,430),"E2":(825,435),"E3":(847,440),
          "ES":(797,565),"EN":(841,580),"Lintel":(821,527),"Threshold":(817,620)},
    "F": {"NW eave":(435,477),"SE eave":(582,478),"SE sill":(584,597),
          "Upper side door":(547,497),"Lower side door":(550,578),
          "Landing":(550,512),
          "W1":(453,493),"W2":(475,493),"W3":(497,492),
          "WN":(453,540),"Bay door":(476,547),"WS":(497,540),
          "Lower north":(455,575),"Lower door":(477,582),"Lower south":(499,575)},
    "AC":{"East ridge":(1507,475),"NW eave":(1453,492),"SE eave":(1517,491),
          "SW sill":(1470,537),"Upper side door":(1491,499)},
    "C": {"SE eave":(229,331),"Upper side door":(201,339),"Landing":(202,345)},
}
def features(d):
    x,y,length,width,eave,peak,base,over,bay,top,street,foot,side,landing,lower,west_over,offset=d
    w,e=x-length/2,x+length/2
    s,n=y-width/2,y+width/2
    pts={"East ridge":(e+over,y+offset,peak),"West ridge":(w-west_over,y+offset,peak),
         "Vent":(e+.08,y-1.20,eave+.87),"Threshold":(e+.12,y,foot),"Lintel":(e+.12,y,foot+3.1),
         "Upper side door":(side,s-.08,landing+1.35),"Lower side door":(side,s-.08,base+1.55),
         "Landing":(side,s-.52,landing),
         "Bay door":(w-.08,y,street-.64),"Lower door":(w-.08,y,base+1.37)}
    for a,u in (("E",e),("W",w)):
        for b,v in (("S",s),("N",n)):
            pts[b+a+" eave"]=(u,v,eave)
            pts[b+a+" sill"]=(u,v,base)
        for i in range(3):
            pts[a+str(i+1)]=(u+(.08 if a=="E" else -.08),y+(i-1)*bay*(1 if a=="E" else -1),top)
    for b,v,sign in (("South",y-bay,-1),("North",y+bay,1)):
        pts[b+" rake"]=(e+over,y+sign*(width/2+.32),eave-.08)
        pts["E"+b[0]]=(e+.08,v,street)
        pts["W"+b[0]]=(w-.08,v,street)
        pts["Lower "+b.lower()]=(w-.08,v,lower)
    return pts

def observations(k):
    d=picks.get(k,{}).copy()
    for m in photos[k]["marks"]:
        if m["i"] in controls:
            d[controls[m["i"]]]=np.array(sizes[k])*m["obs"]
    return d

def residuals(d,k):
    q=photos[k]
    w,h=sizes[k]
    f=features(d)
    obs=observations(k)
    x,y,z=np.array(q["axes"])@(np.array([f[key] for key in obs])-q["cam"]).T
    uv=np.array([w,h])/2+np.stack([x,-y],axis=1)*w/(2*z[:,None]*math.tan(math.radians(q["fov"]/2)))
    return uv-np.array(list(obs.values()))

def fit():
    # A and F show opposite faces. The wall orientation follows Front.
    prior=[-332,-292,13,9.2,-42.4,-38.64,-53.9,.53,2.45,-44,-48.5,-50,-332,-45.9,-51.9,.20,.35]
    sigma=[.9,1.6,1,.7,.6,.5,.6,.24,.28,.6,.7,.5,.75,.56,.5,.15,.42]
    # Keep the three-dimensional Viewfinder anchors as well as the
    # individual rays. The two views of the SW corner alone admit a
    # large shift along the line of sight. Allow a slightly off-centre
    # ridge and distinct roof projections at the two gable ends.
    # 10 cm is a modelling tie weight, not a survey precision estimate.
    targets={controls[m["i"]]:np.array(m["xyz"]) for m in photos["F"]["marks"] if m["i"] in controls}
    def error(d):
        f=features(d)
        control=np.array([f[key]-target for key,target in targets.items()])
        return np.r_[residuals(d,"F").ravel()/1.9,residuals(d,"A").ravel()/3,(d-prior)/sigma,control.ravel()/.10]
    return least_squares(error,prior,bounds=([-np.inf]*15+[.06,-np.inf],np.inf)).x.round(3).tolist()

if __name__=="__main__":
    d=fit()
    print(d)
    for k in views.split():
        errors=residuals(d,k)
        print(k, np.sqrt(np.mean(np.sum(errors**2,axis=1))))
        for key,delta in zip(observations(k),errors):print(key,delta.round(2))

def cage(run,d):
    import pioneer_place as district
    x,y,length,width,eave,peak,_,_,_,_,_,foot,*_=d
    g=Cage(run,"Occidental Brotherhood Building","brotherhood",
           (*district.local(x,y),foot),-district.angle,(0,0,0),
           [length,width,eave-foot,peak-eave],"East ridge",views,checks)
    for name,(u,v,z) in features(d).items():
        g.add(name,u-x,v-y,z-foot)
    for edge in ("sill","eave"):
        g.line(*(corner+" "+edge for corner in ("NW","SW","SE","NE","NW")))
    for corner in ("NW","SW","SE","NE"):
        g.line(corner+" sill",corner+" eave")
    g.line("NW eave","West ridge","SW eave")
    g.line("South rake","East ridge","North rake")
    g.line("West ridge","East ridge")
    g.line("W1","W2","W3")
    g.line("WN","Bay door","WS")
    g.line("Lower north","Lower door","Lower south")
    g.line("E1","E2","E3")
    g.line("Lintel","Threshold")
    g.line("Upper side door","Landing")
    for letter,marks in picks.items():
        for name,xy in marks.items():
            g.pick(letter,name,*xy)
    g.survey(controls,views)
    return g.spec
