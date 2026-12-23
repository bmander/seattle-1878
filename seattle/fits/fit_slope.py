"""Solve the camera of Watkins 5211 again for the slope between Mill and Spring.

    python3 -m seattle.fits.fit_slope          solve, leave each point of the hill out in turn, then shuffle them,
                                  and the next frame to the north from the same standpoint

fit_south.py fixes this camera by points near the shore. The points here are
survey points on the hill, picked in the same copy, 1300 wide. Two points that
seem to be in view are not used. The gable of 243 has two places in other
photographs that differ by about 10 m. The direction of 19 falls on the gable
of S1344, but in T the two are 24 px apart, so 19 is another building.
"""
import numpy as np
from scipy.optimize import least_squares

from seattle.fits import fit_south as south
from seattle.cameras import Camera

HILL = [('5211', 214, 777.5, 342.8), ('5211', 301, 1054, 344), ('5211', 187, 508, 307), ('5211', 334, 356.8, 335.3), ('5211', 335, 343.7, 330),
        ('5211', 245, 150, 377.8), ('5211', 99, 730, 372.8), ('5211', 260, 194.5, 322.8), ('5211', 12, 710, 338.2)]
# A gable in several photographs, not used in the fit: the pixel in 5211, then in ours.
GABLES = {'S1013': ((443.5, 337.5), {'S': (297.5, 322), 'T': (119, 364)})}

# The next frame north, 1200 wide, on the same site as 5-main-coda-seattle-waterfront-fm-king-st-wharf-city-dock-planking.
# The same detail in it and in 5211.
NORTH = [(902, 202, 267.3, 405.5), (861.5, 172.5, 223.5, 370), (798, 173, 150.8, 378), (743.5, 150.5, 89.7, 351.5), (723, 194.5, 65.5, 400.3),
         (710.8, 154, 48.5, 355.8), (723.3, 153.5, 63.2, 355.5), (816, 148.5, 172, 349), (830, 203, 193, 408.5)]


def solve(hill=HILL):
    return south.watkins(south.KNOWN+list(hill))


def north(frame, ties=NORTH):
    """The frame to the north, turned about the standpoint of 5211."""
    ties = np.array(ties)
    ahead = south.rays(frame, ties[:, 2:])

    def residual(q):
        return np.nan_to_num(np.r_[np.ravel(south.project(0, q, ahead)-ties[:, :2]), (q[4:]-[600, 281])/[40, 60], q[2]/np.radians(.5)], nan=south.MISS)
    start = np.r_[frame[0]+.4, -.03, 0, np.log(1480), 600, 281]
    return least_squares(residual, start, loss='soft_l1', x_scale=[.05, .02, .02, .05, 20, 20]).x


def meet(rays):
    """The place nearest to all the rays, and the distance of each from it."""
    N = [np.eye(3)-np.outer(d, d)/(d@d) for _, d in rays]
    p = np.linalg.solve(sum(N), sum(n@o for n, (o, _) in zip(N, rays)))
    return p, [np.linalg.norm(n@(p-o)) for n, (o, _) in zip(N, rays)]


if __name__ == '__main__':
    before = south.watkins()
    print('camera of fit_south.py on the hill, rms %.1f px across, %.1f down' % tuple(south.spread([south.off_watkins(before, r) for r in HILL])))
    at, view = south.trial('5211 with the hill', solve, south.off_watkins, HILL, south.swap_points)
    v = view['5211']
    print('  azimuth %.2f tilt %.2f roll %.2f, focal length %.0f' % (*np.degrees(v[:3]), np.exp(v[3])))
    away = [np.linalg.norm(south.POINTS[i]-at) for _, i, _, _ in HILL]
    print('  one pixel is %.2f to %.2f m at these points' % tuple(np.array([min(away), max(away)])/np.exp(v[3])))
    for k, (pixel, others) in GABLES.items():
        rays = [(at, south.rays(v, [pixel])[0])]
        for letter, q in others.items():
            o, d = Camera(letter).rays(np.array(float(q[0])), np.array(float(q[1])))
            rays.append((o, np.ravel(d)))
        p, off = meet(rays)
        print('  gable of', k, p.round(1), 'the rays pass within %.1f m' % max(off))
    def off(q, tie):
        return south.project(0, q, south.rays(v, [tie[2:]]))[0]-tie[:2]
    q = north(v)
    print('north frame azimuth %.2f tilt %.2f roll %.2f, focal length %.0f' % (*np.degrees(q[:3]), np.exp(q[3])))
    print('  rms of details left out %.1f px across, %.1f down' % tuple(south.spread([off(north(v, [t for t in NORTH if t is not tie]), tie) for tie in NORTH])))
