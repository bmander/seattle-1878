"""The camera of BC, solved together with the two houses on Twelfth that it shows.

    python3 -m seattle.fits.fit_beacon_railway      a few seconds

The map of 1893 draws 822 and 826 South Twelfth in the shapes of the photograph. Eleven corners read from the scan, the sides
of the map with an error of their own, the old railway over the flats and the far shore give the camera and both houses.
It prints the pose for data/later/captions.json, every residual, and the corners. docs/research/beacon-railway.md tells the rest.
"""
import json

import numpy as np
from scipy.interpolate import CubicSpline
from scipy.optimize import least_squares

from seattle.paths import DATA

A = np.radians(-32.5)
SE, NE = np.array([np.cos(A), np.sin(A)]), np.array([-np.sin(A), np.cos(A)])
WIDE, HIGH, SCALE = 1300, 1295, 1400/1300
# Picks on the scan drawn 1400 px wide: corner, its height, x, y or None, weight.
PICKS = [('E', 'eave', 650, 838, 1), ('N', 'eave', 1052, 832, 1), ('S', 'eave', 447, 733, 1), ('R', 'eave', 1318, 752, 1),
         ('E', 'base', 650, 1132, 1), ('N', 'base', 1050, 1112, 1), ('bE', 'low', 285, 655, 1), ('mE', 'main', 250, 586, .5),
         ('rE', 'ridge', 225, 493, .7), ('rW', 'ridge', 607, 490, .7), ('bN', 'low', 540, None, .4)]
HEIGHTS = ['eave', 'base', 'low', 'main', 'ridge']
RAILWAY, SHORE = [(1065, 571), (1180, 580), (1295, 592)], 461     # in pixels of the scan itself
# Sides and corners on the map of 1893: width and length of the near wing, recess, reach of the body, its east corner,
# the low part's east corner and length, then width, length and set-back of the rear house. And how far to trust each, m.
MAP = np.array([4.9, 11.9, 7, 5.5, 178.7, -1795.6, 165.2, -1825.2, 8.5, 5.9, 11.8, 2.6])
TRUST = np.array([1, 1.5, 1.5, 1.5, 1, 1, 1, 1, 1, 1, 1, 1])/2

GROUND = 1.55   # The picture alone takes any floor from 1 to 4.5. The ground at the house, after the heights of 1893, decides.


def corners(q):
    w, l, r, m, ex, ey, bx, by, bl, mw, ml, mo = q
    E, b = np.array([ex, ey]), np.array([bx, by])
    N, inner, e = E-w*SE, E-w*SE-r*NE, b-mo*NE
    south, north = e-mw*NE, e-ml*SE
    return dict(E=E, N=N, S=E-l*NE, I=inner, R=inner-m*SE, bE=b, bN=b-bl*SE, mE=e, rE=(e+south)/2, rW=(north+south-ml*SE)/2)


def project(p, q):
    x, y, z, az, tilt, roll, f = p[:7]
    F = np.array([np.sin(az)*np.cos(tilt), np.cos(az)*np.cos(tilt), np.sin(tilt)])
    R = np.array([np.cos(az), -np.sin(az), 0])
    U = np.cross(R, F)
    R, U = R*np.cos(roll)+U*np.sin(roll), U*np.cos(roll)-R*np.sin(roll)
    d = np.asarray(q)-[x, y, z]
    w = d@F
    return np.stack([WIDE/2+f*(d@R)/w, HIGH/2-f*(d@U)/w], -1)


def railway():
    points = np.array(json.load(open(DATA/'grades.json'))['beacon_hill']['first_trestle']['points'])
    line = points@np.array([SE, NE])+[-361.81, -586.67]
    at = np.r_[0, np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))]
    return CubicSpline(at, line)(np.linspace(0, at[-1], 400))


def misses(p, line, plain=False):
    at, high = corners(p[14:]), dict(zip(HEIGHTS, p[7:12]))
    out = []
    for name, z, u, v, w in PICKS:
        q = project(p, [*at[name], high[z]])*SCALE
        out += [(q[0]-u)*(1 if plain else w)] + ([(q[1]-v)*(1 if plain else w)] if v is not None else [])
    floor, far = p[12:14]
    ahead = line[(line-p[:2])@[np.sin(p[3]), np.cos(p[3])] > 50] if np.isfinite(p).all() else line
    seen = project(p, np.c_[ahead, np.full(len(ahead), -51.2-floor)])
    for u, v in RAILWAY:
        out.append((seen[np.argsort(np.abs(seen[:, 0]-u))[:2], 1].mean()-v)*(1 if plain else .5))
    way = p[3]+.166
    out.append((project(p, [*(p[:2]+far*np.array([np.sin(way), np.cos(way)])), -55-floor])[1]-SHORE)*(1 if plain else .5))
    if plain:
        return out
    return out+[p[8]/.05, p[5]/.02, (p[7]-3.3)/.3, (floor-GROUND)/.3, (far-3200)/300]+list((p[14:]-MAP)/TRUST)


def solve():
    line, best = railway(), None
    for f in (1700, 2300, 2800, 3600):
        start = [*(MAP[4:6]+[f/1937*16.1, f/1937*17]), 9, 3.95, -.07, 0, f, 3.4, 0, 3.4, 5, 7.7, 1.5, 3200, *MAP]
        s = least_squares(misses, start, args=(line,), loss='soft_l1', f_scale=4, max_nfev=1000,
                          x_scale=[10, 10, 3, .1, .1, .05, 500, 1, 1, 1, 1, 1, 2, 300]+[1]*12)
        if best is None or s.cost < best.cost:
            best = s
    return best.x, misses(best.x, line, plain=True)


if __name__ == '__main__':
    p, left = solve()
    print('pose', dict(cam=[round(float(v), 3) for v in (p[0], p[1], p[2]+p[12])], az=round(float(2*np.pi-p[3]-A), 6), tilt=round(float(p[4]), 6),
                       roll=round(float(p[5]), 6), fov=round(float(2*np.degrees(np.arctan(WIDE/2/p[6]))), 4)))
    print('residuals, px', [round(float(v), 1) for v in left])
    print(f'median {np.median(np.abs(left)):.1f}, rms {np.sqrt(np.mean(np.square(left))):.1f}, worst {np.abs(left).max():.1f}')
    print('floor', round(float(p[12]), 2), 'heights over it', {k: round(float(v), 2) for k, v in zip(HEIGHTS, p[7:12])})
    print({k: v.round(2).tolist() for k, v in corners(p[14:]).items()})
