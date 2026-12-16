"""House 5 on First Hill. Measurements in the bundled scans, from top left.

The chimney cap is Viewfinder 249 in AB and F. Use the higher resolution
cupola view to size the house and keep the wharf view as a check on the
opposite gable. No camera or control adjustment.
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


def errors(params, letter):
    from fit_landmarks import sizes
    q = photos[letter]
    w,h = sizes[letter]
    points = features(params)
    def pixel(p):
        x,y,z = np.array(q["axes"]) @ (cp[249]+p-q["cam"])
        return np.array([w,h])/2 + np.array([x,-y])*w/(2*z*tan(radians(q["fov"]/2)))
    return np.array([pixel(points[k])-xy for k,xy in picks[letter].items()])


def fit():
    # The near and far east eaves set the ridge length. The two pairs of
    # window centres share a spacing. Assume the Third Avenue street grid.
    start = [1.2,3.7,3.8,2.9,2.25,1.1,3.65,6.1]
    result = least_squares(lambda p: errors(p,"AB").ravel(), start)
    return tuple(float(v) for v in result.x.round(2))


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
