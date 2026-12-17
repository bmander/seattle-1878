"""S064 at Madison and Front. Local image measurements, fixed Viewfinder cameras.

The finial is control 319. Other picks come from the shipped scans (pixels).
The south wall carries the eave, with the west gable toward the bay. AC is
reserved as an independent check on the massing, C and H on the gallery.
"""
from fit_school import photos
from fit_landmarks import sizes, Cage
from scipy.optimize import least_squares
import numpy as np
import math

X, S, H = next(m["xyz"] for m in photos["F"]["marks"] if m["i"] == 319)
prior = [-323.5, 11.9, 9, -39.45, 3.10, -43.25, -52.9, 1.6, 3.36, 2.56]
sigma = [.65, 1.6, 1.6, .45, .6, .29, .5, .36, .21, .29]
checks = "AC C H"
picks = {
    "F": {"SW eave":(101,457), "SE eave":(177,457), "West ridge":(69,428),
          "East ridge":(146,429), "SW sill":(102,582), "SE sill":(180,581),
          "Chimney":(136,438), "Gallery deck":(199,490), "False front":(177,426),
          "West sash 1":(50,472), "West sash 2":(67,472)},
    "G": {"False front":(43,420), "SE eave":(42,476),
          "Canopy":(100,480), "Gallery deck":(100,532),
          "Gallery return":(42,529), "Sign base":(100,548), "Bay 4.1":(15,500)},
    "A": {"Canopy":(1466,317), "Gallery deck":(1447,590),
          "Gallery rail":(1452,526), "Post collar":(1463,348)},
    "H": {"SE eave":(1195,819), "Gallery deck":(1245,859), "Bay 4.1":(1169,836)},
    "C": {"SE eave":(245,323), "Gallery deck":(260,336), "Bay 4.1":(236,328)},
    "AC":{"SW eave":(1383,477), "SE eave":(1429,477), "West ridge":(1376,463),
          "East ridge":(1420,463), "SW sill":(1382,530), "SE sill":(1428,530)},
}
for row,v in enumerate([471.5,503,533]):
    for col,u in enumerate([114.5,130,146,164]):
        picks["F"][f"Bay {col+1}.{row+1}"]=(u,v)

def features(d):
    east,width,length,eave,rise,deck,base,drop,story,spacing=d
    west, north = east-width, S+length
    mid, peak = S+length/2, eave+rise
    pts = {
        "Finial":(X,S,H), "Canopy":(X,S,H-.40), "Post collar":(X,S,H-.81),
        "Gallery deck":(X,S,deck), "Gallery return":(east,S,deck),
        "Gallery rail":(X,S,deck+.93), "Sign base":(X,S,deck-1.07),
        "East ridge":(east,mid,peak), "West ridge":(west,mid,peak),
        "False front":(east,S,peak+.30), "False front return":(east,north,peak+.30),
        "Chimney":(west+width*.545,S+.8,eave+2.08),
    }
    for label,x,y in (("NW",west,north),("SW",west,S),("NE",east,north),("SE",east,S)):
        pts[label+" eave"]=(x,y,eave)
        pts[label+" sill"]=(x,y,base)
    for j in range(2):
        pts[f"West sash {j+1}"]=(west-.08,north-(j+1)*length*.25,eave-drop)
    for row in range(3):
        for col in range(4):
            pts[f"Bay {col+1}.{row+1}"]=(west+width*.5+spacing*(col-1.5),S-.08,eave-drop-row*story)
    return pts

def residuals(d,k):
    q=photos[k]
    w,h=sizes[k]
    f=features(d)
    x,y,z=np.array(q["axes"])@(np.array([f[key] for key in picks[k]])-q["cam"]).T
    uv=np.array([w,h])/2+np.stack([x,-y],axis=1)*w/(2*z[:,None]*math.tan(math.radians(q["fov"]/2)))
    return uv-np.array(list(picks[k].values()))

def fit():
    def error(d):
        return np.r_[residuals(d,"F").ravel()/1.85,residuals(d,"G").ravel()/2.4,
                     residuals(d,"A").ravel()/5,(d-prior)/sigma]
    return least_squares(error,prior,loss="soft_l1").x.round(2).tolist()

if __name__=="__main__":
    d=fit()
    print(d)
    for k in picks:
        errors=residuals(d,k)
        print(k, np.sqrt(np.mean(np.sum(errors**2,axis=1))))
        for key,delta in zip(picks[k],errors):print(key,delta.round(2))

def cage(run, d):
    import pioneer_place as district
    east,width,length,eave,rise,deck,base,*_ = d
    # Scale about street level so the basement stair stays with its landing.
    z = -46.29
    center = (east-width/2,S+length/2)
    g = Cage(run,"S. Baxter & Co. · Front and Madison","baxter",
             (*district.local(*center),z),-district.angle,(0,0,0),
             [width,length,eave-z,rise],"Finial","F A G AC H C",checks)
    for name,(x,y,h) in features(d).items():
        g.add(name,x-center[0],y-center[1],h-z)
    for edge in ("sill","eave"):
        g.line(*(corner+" "+edge for corner in ("NW","SW","SE","NE","NW")))
    for corner in ("NW","SW","SE","NE"):
        g.line(corner+" sill",corner+" eave")
    g.line("NW eave","West ridge","SW eave")
    g.line("West ridge","East ridge","SE eave","False front","False front return","NE eave")
    g.line("SE eave","Canopy","Finial","Post collar","Gallery rail","Gallery deck","Sign base")
    g.line("Gallery deck","Gallery return")
    for i in range(1,5):
        g.line(*(f"Bay {i}.{j}" for j in range(1,4)))
    for letter,marks in picks.items():
        for name,xy in marks.items():
            g.pick(letter,name,*xy)
    g.survey({319:"Finial"},"A G F H C AC")
    return g.spec
