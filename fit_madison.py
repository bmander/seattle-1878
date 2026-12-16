"""S441. Fit the cross-shaped dwelling above Second in F and AL.

The prior is read to roughly a metre on the 1884 Second/Madison sheet.
Pixel coordinates refer to the bundled scans at their native resolutions.
The marks are local to this study. Point 245 is on a nearer gable.
"""
import math
import numpy as np
from scipy.optimize import least_squares
from fit_school import photos

# West face X, its middle Y, sill elevation, main width, return depth,
# return setback from the west, return width, eave height and hip rise.
prior = [-184.0,-201.9,-24,7.85,5.3,2.55,9.2,8.3,1.55]
sigma = [1.5,1.35,1.25,.48,.65,.53,.7,.54,.4]
picks = {
    "F": {"West hip": (551,314), "South hip": (581,313),
          "West corner": (524,325), "Porch corner": (560,323),
          "Return corner": (593,323), "East corner": (615,324),
          "West north sash": (535,336), "West south sash": (553,336),
          "Return sash": (585,335), "Madison sash": (604,336),
          "North bay": (534,350), "South bay": (552,349),
          "Madison bay": (604,349), "West sill": (524,375),
          "Porch sill": (560,374), "Return sill": (593,373)},
    "AL": {"West corner": (130,453), "Porch corner": (150,453),
           "Return corner": (170,453), "East corner": (190,454),
           "West sill": (130,486), "Porch sill": (150,485),
           "Return sill": (170,485), "West hip": (152,446)}
}
def features(d):
    x,y,z,w,l,a,b,h,r = d
    n,s = y+w/2,y-w/2
    u,v = x+a,s-l
    e = z+h
    f = {"West hip": (x+.39*w,y,e+r), "South hip": (u+b/2,v+b*.55,e+r),
         "Ridge": (u+b/2,y,e+r), "Valley": (u-.48,s-.48,e)}
    for label,i,j in [('West',x,n),('Porch',x,s),('Return',u,v),('East',u+b,v)]:
        f[label+" corner"] = (i,j,e-.25)
        f[label+" sill"] = (i,j,z)
    for label,k,direction in [('north', 'North',1),('south','South',-1)]:
        j=y-.22+direction*w*.242
        f["West "+label+" sash"] = (x-.09,j,z+.742*h)
        f[k+" bay"] = (x-.65,j,z+.49*h)
    f["Return sash"] = (u-.09,v+1.3,z+.742*h)
    f["Madison sash"] = (u+b/2,v-.09,z+.742*h)
    f["Madison bay"] = (u+b*.39,v-1.12,z+.49*h)
    return f

def residuals(d,k):
    from fit_landmarks import sizes
    q=photos[k]
    w,h=sizes[k]
    f=features(d)
    x,y,z=np.array(q['axes'])@(np.array([f[key] for key in picks[k]])-q['cam']).T
    uv=np.array([w,h])/2+np.stack([x,-y],axis=1)*w/(2*z[:,None]*math.tan(math.radians(q['fov']/2)))
    return uv-np.array(list(picks[k].values()))

def fit():
    def error(d):
        return np.r_[residuals(d,'F').ravel()/1.85,residuals(d,"AL").ravel()/2.7,(d-prior)/sigma]
    return least_squares(error,prior).x.round(2)

if __name__=='__main__':
    d=fit()
    print(d)
    for k in picks:
        errors=residuals(d,k)
        print(k, np.sqrt(np.mean(np.sum(errors**2,axis=1))))
        for key,delta in zip(picks[k],errors):print(key,delta.round(2))


def cage(run,d):
    import pioneer_place as district
    from fit_landmarks import Cage
    x,y,z,w,l,a,b,h,r = d
    g=Cage(run,"Madison Street · bay-window house","madison",
           (*district.local(x,y),z),-district.angle,((a+b+1.55)/2,-l/2,0),
           [a+b+1.55,w+l,h,r],"West hip","F AL","AL")
    for name,(i,j,k) in features(d).items():
        g.add(name,i-x,j-y,k-z)
    g.line("West corner","West hip","Ridge","South hip","East corner")
    g.line("West hip","Porch corner","Valley","Return corner","South hip")
    g.line("West corner","Porch corner","Porch sill","West sill","West corner")
    g.line("Return sill","Return corner","East corner","East sill")
    g.line("West north sash","North bay")
    g.line("West south sash","South bay")
    g.line("Madison sash","Madison bay")
    for letter,marks in picks.items():
        for name,xy in marks.items():
            g.pick(letter,name,*xy)
    return g.spec
