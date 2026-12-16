"""House 5 on First Hill. Measurements in the bundled scans, from top left.

The chimney cap is Viewfinder 249 in AB and F. Use the higher resolution
cupola view to size the house and keep the wharf view as a check on the
opposite gable. Size the lower wing separately from F and compare it
with the far roof in AB. No camera or control adjustment.
"""
import numpy as np
from scipy.optimize import least_squares
from math import radians, tan
from fit_school import photos, cp

picks = {
    "AB": {"North peak": (1117,579), "NE eave": (1077,620),
           "NW eave": (1154,611), "SE eave": (1011,608),
           "NE upper": (1098,620), "NW upper": (1127,618),
           "NE lower": (1098,659), "NW lower": (1127,657)},
    "F": {"South peak": (727,303), "SW upper": (722,319),
          "SE upper": (730,319), "SW lower": (722,333), "SE lower": (730,333)}
}
overhang, rake, glass = .31, .26, .086
floor = -7.72  # Sill obscured by fence. Leave room below the first sash.


def features(params):
    cap, north, south, half, rise, spacing, upper, lower = params
    points = {"Chimney cap": (0,0,0)}
    for name, sign, depth in [("North",1,north), ("South",-1,south)]:
        points[name+" peak"] = (0,sign*depth,-cap)
        for side, i in [("E",1), ("W",-1)]:
            k = name[0]+side
            points[k+" eave"] = (i*half,sign*depth,-cap-rise)
            for row, drop in [("upper",upper), ("lower",lower)]:
                points[k+" "+row] = (i*spacing,sign*(depth-rake+glass),-drop)
    return points


def residuals(points, marks, letter):
    from fit_landmarks import sizes
    q = photos[letter]
    w,h = sizes[letter]
    def pixel(p):
        x,y,z = np.array(q["axes"]) @ (cp[249]+p-q["cam"])
        return np.array([w,h])/2 + np.array([x,-y])*w/(2*z*tan(radians(q["fov"]/2)))
    return np.array([pixel(points[k])-xy for k,xy in marks.items()])


def errors(params, letter):
    return residuals(features(params),picks[letter],letter)


def fit():
    # The near and far east eaves set the ridge length. The two pairs of
    # window centres share a spacing. Assume the Third Avenue street grid.
    start = [1.2,3.7,3.8,2.9,2.25,1.1,3.65,6.1]
    result = least_squares(lambda p: errors(p,"AB").ravel(), start)
    return tuple(float(v) for v in result.x.round(2))


# The cross wing runs toward the wharf. Its west face is visible in F.
# The south side is recessed to leave the open porch against the tall gable.
wing_picks = {
    "West peak": (677,309), "Wing N": (660,324), "Wing S": (692,319),
    "Loft": (677,318), "Porch W": (695,319), "Porch E": (719,319),
    "West 1": (668,332), "West 2": (674,332), "West 3": (681,332), "West 4": (687,332),
}
wing_checks = {"West peak": (1225,582), "Wing N": (1254,630), "Lean-to": (1272,642)}
lean_y, porch_y, wing_floor = 5.32, -3.83, floor-.21


def wing_features(dims, wing):
    x,y,z,w,r,step = wing
    left = overhang-dims[3]
    # The lower north eave and the pitch breaks on either side are
    # interpreted from both silhouettes, not additional control points.
    points = {"West peak": (x,y,z), "Wing N": (x,y+w,z-r-.52), "Wing S": (x,y-w,z-r),
              "Lean-to": (x,lean_y,z-r-1.12), "Loft": (x+rake-glass,y,-4.04),
              "Porch W": (x,porch_y,z-r-.08), "Porch E": (left,porch_y,z-r-.08),
              "Valley": ((z+dims[0])*dims[3]/dims[4],y,z)}
    for i in range(4):
        points["West "+str(i+1)] = (x+rake-glass,y+(1.5-i)*step,wing_floor+1.42)
    return points


def fit_wing(dims):
    # F alone does not separate distance and transverse position. Use
    # broad priors from the later footprint, including the width of the recess.
    start = np.array([-10.6,.68,-2.45,3.08,2.04,1.27])
    scale = np.array([.72,.38,.4,.22,.25,.13])
    def objective(v):
        p = wing_features(dims,v)
        return np.r_[residuals(p,wing_picks,"F").ravel()/1.8,(v-start)/scale]
    return tuple(float(v) for v in least_squares(objective,start).x.round(2))


def cage(run, anchor, dims):
    from fit_landmarks import Cage
    import pioneer_place as district
    x,y,z = anchor
    cap, n, s, half, rise, *_ = dims
    size = [2*(half-overhang),n+s-2*rake,-cap-rise-floor,rise]
    g = Cage(run,"House 5 · Third near Madison","house5",(*district.local(x,y),z),
             -district.angle,(0,(n-s)/2,floor),size,"Chimney cap","AB F","F")
    for name, pt in features(dims).items():
        g.add(name,*pt)
    for name, pt in wing_features(dims,fit_wing(dims)).items():
        g.add(name,*pt)
    g.line("Lean-to","Wing N","West peak","Wing S","Porch W","Porch E")
    g.line("Valley","West peak","Loft")
    for name, xy in wing_picks.items():
        g.pick("F",name,*xy)
    g.add("Stack base",0,0,-cap)
    g.line("North peak","Stack base","South peak")
    g.line("Stack base","Chimney cap")
    g.line("NE eave","SE eave","South peak","SW eave","NW eave","North peak","NE eave")
    for k in ("NE","NW","SE","SW"):
        g.line(k+" upper",k+" lower")
    for letter, marks in picks.items():
        for name, xy in marks.items():
            g.pick(letter,name,*xy)
    g.survey({249:"Chimney cap"}, "AB F")
    return g.spec


if __name__ == "__main__":
    dims = fit()
    print("Cap, north, south, half span, rise, half spacing, upper and lower drops", dims)
    for letter in picks:
        delta = errors(dims,letter)
        print(letter, "RMS pixels, excluding anchor", np.mean(np.sum(delta**2,axis=1))**.5)
        print(delta.round(2))

    wing = fit_wing(dims)
    print("West rake, centre, peak, half span, rise, sash pitch",wing)
    for letter,marks in [("F",wing_picks), ("AB",wing_checks)]:
        delta = residuals(wing_features(dims,wing),marks,letter)
        print("Wing",letter,"RMS pixels",np.mean(np.sum(delta**2,axis=1))**.5)
        print(delta.round(2))
