"""Solve the warehouses of Yesler's wharf from W, AC and a view of the ruins of July 1879.

The view was taken on 27 July 1879, looking west along the wharf from the
burned mill. It is not in our set. Its picks below are pixels of the 2000 x
1326 copy at pauldorpat.com/2016/05/28/seattle-now-then-seattles-first-big-fire.
The fit moves its camera and the place, size, bearing and heights of three
gabled buildings together. W and AC keep their cameras.
"""
from math import cos, sin

import numpy as np
from scipy.optimize import least_squares

from seattle.cameras import Camera

SIZE = 2000, 1326
FIELDS = 'x', 'y', 'width', 'depth', 'bearing', 'ridge', 'eave'
# Start and expected error. Bearing in radians, ridge along the depth.
START = {'S103': ([-568.25, -366.83, 11, 29.6, -.043, -43, -46.2], [3, 3, 2, 3, .15, .5, 1]),
         'S102': ([-609.07, -433.2, 14.9, 37.4, -.598, -43.2, -47], [4, 4, 3, 4, .1, .5, 1]),
         'S1882': ([-558, -432, 11, 18, -.3, -44, -47.5], [8, 8, 4, 8, .4, 1.5, 1.5])}
PICKS = [('ruins', 'S103', 'SP', 1536, 273), ('ruins', 'S103', 'SW', 1482, 317), ('ruins', 'S103', 'SE', 1591, 313),
         ('ruins', 'S103', 'NP', 1683, 282), ('ruins', 'S103', 'NE', 1746, 317),
         ('W', 'S103', 'NP', 2035, 530), ('W', 'S103', 'NE', 2016, 547), ('W', 'S103', 'NW', 2060, 547),
         ('W', 'S103', 'SP', 1967, 523), ('W', 'S103', 'SE', 1948, 536), ('AC', 'S103', 'NP', 498, 491),
         ('ruins', 'S102', 'SP', 355, 291), ('W', 'S102', 'NP', 2051, 512), ('W', 'S102', 'NE', 2030, 526),
         ('W', 'S102', 'NW', 2081, 532), ('AC', 'S102', 'NP', 349, 496), ('AC', 'S102', 'NE', 380, 517),
         ('ruins', 'S1882', 'SP', 1290, 287), ('ruins', 'S1882', 'SE', 1345, 326), ('ruins', 'S1882', 'NP', 1405, 287),
         ('ruins', 'S1882', 'NE', 1440, 326), ('W', 'S1882', 'NE', 1913, 539)]
LOOSE = {'ruins': 4, 'W': 2, 'AC': 2}


def project(q, points):
    x, y, z, azimuth, tilt, roll, scale = q
    ahead = np.array([cos(tilt)*cos(azimuth), cos(tilt)*sin(azimuth), sin(tilt)])
    right = np.array([sin(azimuth), -cos(azimuth), 0])
    up = np.cross(right, ahead)
    right, up = right*cos(roll)+up*sin(roll), up*cos(roll)-right*sin(roll)
    d = np.asarray(points, float)-[x, y, z]
    depth = d@ahead
    return np.c_[SIZE[0]/2+np.exp(scale)*(d@right)/depth, SIZE[1]/2-np.exp(scale)*(d@up)/depth]


def roof(x, y, width, depth, bearing, ridge, eave):
    """Peaks and eave corners at both gable ends."""
    c, s = cos(bearing), sin(bearing)
    return {end+side: (x+u*c-v*s, y+u*s+v*c, eave if u else ridge)
            for end, v in (('S', -depth/2), ('N', depth/2)) for side, u in (('P', 0), ('W', -width/2), ('E', width/2))}


def solve():
    cameras = {k: Camera(k) for k in ('W', 'AC')}

    def errors(q):
        roofs = {k: roof(*q[7+7*i:14+7*i]) for i, k in enumerate(START)}
        for letter, house, corner, u, v in PICKS:
            p = np.array([roofs[house][corner]])
            seen = project(q[:7], p)[0] if letter == 'ruins' else cameras[letter].project(p)[0]
            yield letter, np.nan_to_num(seen-[u, v], nan=1e3)

    def residual(q):
        held = [(q[7+7*i:14+7*i]-np.array(a))/b for i, (a, b) in enumerate(START.values())]
        return np.r_[np.ravel([e/LOOSE[k] for k, e in errors(q)]), np.ravel(held), q[2]+49.3, q[5]/.02]

    scale = np.r_[[10, 10, 1, .1, .05, .02, .2], np.ravel([b for _, b in START.values()])]
    fits = [least_squares(residual, np.r_[[x, y, -49.3, np.arctan2(-420-y, -585-x), 0, 0, np.log(f)], np.ravel([a for a, _ in START.values()])],
                          loss='soft_l1', max_nfev=300, x_scale=scale)
            for x, y in ((-420, -560), (-450, -580), (-480, -540)) for f in (1500, 2200, 3200)]
    best = min(fits, key=lambda r: r.cost).x
    return best, [(k, e) for k, e in errors(best)]


if __name__ == '__main__':
    q, left = solve()
    print('camera of the ruins', q[:3].round(1), 'azimuth %.1f° focal length %.0f px' % (np.degrees(q[3]), np.exp(q[6])))
    for i, k in enumerate(START):
        print(k, *(f'{n} {v:.2f}' for n, v in zip(FIELDS, q[7+7*i:14+7*i])))
    for k in LOOSE:
        print(k, 'rms %.1f px' % np.sqrt(np.mean([e@e for n, e in left if n == k])))
