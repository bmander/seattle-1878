"""Estimate a level Front Street wall from the fixed A and F cameras.

Native scan rows along an edge are correlated. The RMS values below
measure agreement with the tracing, not independent survey errors.
"""
import math
import numpy as np
from scipy.optimize import least_squares
from fit_landmarks import sizes
from fit_school import photos
from front_wall import FACE, CREST, RAIL

# A looking down Front. Column, foot of rail, top of rail.
street = np.array([
    (665,557,516), (703,576,531), (744,595,548), (787,617,566),
    (830,634,582), (861,645,598), (892,657,612), (918,670,623),
    (949,687,639), (983,704,656), (1027,717,673), (1074,743,692),
])
# F looking inland. Trace the lip either side of the hall.
wharf = np.array([(342,519), (414,520), (625,521), (689,521)])


def line(camera, east, height, columns):
    q = photos[camera]
    w, h = sizes[camera]
    ends = np.array([[east, north, height] for north in (-249, -311)])
    x, y, z = np.array(q['axes']) @ (ends - q['cam']).T
    f = w / (2 * math.tan(math.radians(q['fov'] / 2)))
    u, v = w / 2 + f*x/z, h / 2 - f*y/z
    return v[0] + (columns - u[0]) * (v[1] - v[0]) / (u[1] - u[0])


def residuals(d):
    east, lip, rail = d
    col, foot, top = street.T
    return (line('A', east, lip, col) - foot,
            line('A', east, lip + rail, col) - top,
            line('F', east, lip, wharf[:,0]) - wharf[:,1])


def error(d):
    east, lip, rail = d
    foot, top, wall = residuals(d)
    # Allow for the blurred edge, an approximate tie to the grade at
    # Baxter's and a plausible handrail height. Both priors are soft.
    return np.r_[foot/5, top/5, wall/2, (lip+46.42)/.5, (rail-.95)/.16]


if __name__ == '__main__':
    from brotherhood import E
    initial = [-320, -47, 1]
    photos_only = least_squares(lambda d: error(d)[:-2], initial).x
    trial = least_squares(error, initial).x
    # Can a short gap explain both views if the heights are free?
    near = E + 2
    levels = least_squares(lambda d: error((near, *d))[:-2], initial[1:]).x
    for name, d in [('2 m gap', (near, *levels)), ('Photos only', photos_only),
                    ('With priors', trial),
                    ('Grid', (FACE, CREST, RAIL))]:
        print(name, 'east, lip, rail (m)', np.round(d, 2),
              'clearance to east facade (m)', round(d[0]-E, 2))
        print('  Level line RMS in px (A foot, A rail, F lip)',
              np.round([np.mean(r*r)**.5 for r in residuals(d)], 1))
