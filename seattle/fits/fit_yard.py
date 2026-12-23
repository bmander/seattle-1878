"""Solve the camera of AS, the railway yard, from features that other views fix.

    python3 -m seattle.fits.fit_yard           pose, points and the marks that were held back
    python3 -m seattle.fits.fit_yard --write   the same, stored in cameras.json

Viewfinder solved AS from five points. Three of them rest on AS itself, which
left its lens and tilt free. The fit adds the west gable of the depot, which
stands upright on the deck, and the gauge of the rails, three feet. AQ and AU
place the depot ridge, the ramp and the school and keep their poses.

The trestle, traced from AU at the level of the deck, the north end and the
cupola of the engine house on their rays from AQ, and the foot of the gas
holder of the 1878 print are held back from the test and only join the last fit.
Picks are pixels of the scans. Errors are in pixels at 900 wide.
"""
import sys

import numpy as np
from scipy.optimize import least_squares

from seattle.cameras import NONE, YARD, Camera, records, rms, store
from seattle.builders.pioneer_place import local, world

DECK, GAUGE = -51.16, .914
UNITS = np.array([1, 1, 1, .01, .01, .01, .01])
# Ridge ends of the depot, the school peak and the foot of the coal ramp.
SEEN = {56: (1284.9, 487.3), 55: (1315.5, 475.2), 50: (679.4, 324.7), 37: (1071.1, 1189.8)}
OTHERS = {56: dict(AQ=(1215.1, 610.8), AU=(611.9, 385.6)), 55: dict(AQ=(1171.3, 608.5), AU=(629.1, 387.6)),
          50: dict(AU=(1301.6, 377.6)), 37: dict(AQ=(1520.7, 753.7))}
START = {56: (96, -366, -42), 55: (121, -366, -42), 50: (554, -212, -21), 37: (-9, -370, -51.2)}
SIGMA = {'AS': .7, 'AQ': 1.2, 'AU': 2.5}
# Tips of the west eaves and the corners of that wall on the deck.
GABLE = {'north eave': (1195, 527.5), 'south eave': (1379, 528), 'north foot': (1213.5, 694), 'south foot': (1371, 694)}
RAILS = [((1386, 900), (1419, 900)), ((1346, 1050), (1389, 1050)), ((1318, 1150), (1369, 1150))]
# The curved trestle: its north rail in AU, and its top edge in AS.
TRESTLE_AU = [(780, 430), (800, 438), (815, 447), (822, 455), (824, 465), (815, 476), (800, 480), (780, 487), (760, 493), (740, 497)]
TRESTLE = np.array([(1520, 520), (1545, 514), (1580, 508), (1600, 506), (1650, 498), (1700, 494), (1750, 492),
                    (1800, 487), (1840, 485), (1880, 482), (1920, 481), (1960, 479)], float)
# North end and cupola of the engine house: pixels in AQ, and x in AS.
SHED = [((1283, 620), 1626), ((1407, 633), 1877), ((1435, 633), 1926)]
SHED_AT, SHED_RIDGE = 142, -45.3
# Foot of the gas holder's wall in AS. The print puts its centre at this place.
HOLDER, PRINTED, WHARF = (1023, 517), (433, -302), -52.6

others = {k: Camera(k) for k in ('AQ', 'AU')}


def onto(camera, u, v, z):
    """Where the ray through a pixel meets a level."""
    eye, ray = camera.rays(np.array(float(u)), np.array(float(v)))
    return eye+ray*(z-eye[2])/ray[2]


CURVE = np.array([onto(others['AU'], *p, DECK) for p in TRESTLE_AU])


def trestle(camera):
    p = camera.project(CURVE)
    p = p[np.argsort(p[:, 0])]
    return (np.interp(TRESTLE[:, 0], *p.T)-TRESTLE[:, 1])*camera.scale


def shed(camera):
    miss = []
    for pick, x in SHED:
        a, b = [np.array(local(*onto(others['AQ'], *pick, z)[:2])) for z in (-44, -46)]
        v = (a+(b-a)*(SHED_AT-a[0])/(b-a)[0])[1]
        miss.append(camera.project(np.array([*world(SHED_AT, v), SHED_RIDGE]))[0]-x)
    return np.array(miss)*camera.scale


def holder(camera):
    """Metres from the holder's place in the print to where AS puts its foot."""
    return float(np.hypot(*np.subtract(local(*onto(camera, *HOLDER, WHARF)[:2]), PRINTED)))


def gauge(camera):
    ends = np.array([[onto(camera, *p, DECK)[:2] for p in pair] for pair in RAILS])
    along = ends[2, 0]-ends[0, 0]
    return np.abs((ends[:, 0]-ends[:, 1])@[-along[1], along[0]])/np.hypot(*along)


def parts(q):
    return Camera('AS', q[:7]*UNITS), {i: q[7+3*k:10+3*k] for k, i in enumerate(SEEN)}, q[19:]


def gable(points, sizes):
    half, eave, over = sizes
    along = (points[55]-points[56])[:2]
    along = along/np.hypot(*along)
    north = np.array([-along[1], along[0]])
    def at(side, z, out, back=0):
        return np.array([*(points[56][:2]+north*side*(half+out)+along*back), z])
    return {'north eave': at(1, eave, over), 'south eave': at(-1, eave, over),
            'north foot': at(1, DECK, 0, over), 'south foot': at(-1, DECK, 0, over)}


def fit(held):
    """held names the tests that take part in this fit."""
    def errors(q):
        camera, points, sizes = parts(q)
        e = [q[:7]*UNITS/[80, 80, 6, .6, .6, .02, .6], [(sizes[0]-4)/1.5, (sizes[1]+44.5)/2, (sizes[2]-.45)/.15], [(points[37][2]-DECK)/.05]]
        for i, p in points.items():
            e.append((camera.project(p)-SEEN[i])*camera.scale/SIGMA['AS'])
            e += [(others[k].project(p)-seen)*others[k].scale/SIGMA[k] for k, seen in OTHERS[i].items()]
        wall = gable(points, sizes)
        e += [(camera.project(wall[k])-seen)*camera.scale for k, seen in GABLE.items()]
        foot = wall['north foot']
        e.append([(camera.project(foot+[0, 0, 6.5])-camera.project(foot))[0]/1.2])
        e.append((gauge(camera)-GAUGE)/.03)
        if 'trestle' in held:
            e.append(trestle(camera)/3.5)
        if 'shed' in held:
            e.append(shed(camera)/2)
        return np.concatenate([np.ravel(x) for x in e])
    q = np.r_[np.zeros(6), 20, np.ravel([[*world(u, v), z] for u, v, z in START.values()]), 4, -44, .45]
    return least_squares(errors, q, loss='soft_l1', x_scale='jac', max_nfev=500)


def tell(name, camera):
    u, v = local(*camera.position[:2])
    ahead, right = camera.axes[2], camera.axes[0]
    print(f'{name}: eye {u:.1f}, {v:.1f}, {camera.position[2]:.1f}, azimuth {np.degrees(np.arctan2(ahead[0], ahead[1])):.1f}°, '
          f'tilt {np.degrees(np.arcsin(ahead[2])):.1f}°, roll {np.degrees(np.arcsin(right[2])):.1f}°, '
          f'{2*np.degrees(np.arctan(camera.size[0]/2/camera.focal)):.1f}° wide')
    print(f'   trestle {rms(trestle(camera)):.1f} px, engine house {rms(shed(camera)):.1f} px, gas holder {holder(camera):.0f} m from the print, '
          f'gauge {gauge(camera).mean():.2f} m')


if __name__ == '__main__':
    tell('Viewfinder', Camera('AS', NONE))
    for held in ((), ('trestle',), ('shed',), ('trestle', 'shed')):
        r = fit(held)
        camera, points, sizes = parts(r.x)
        tell('fit with '+' and '.join(held) if held else 'fit without the tests', camera)
    # AS sees the north end of the engine house along its ridge.
    a, b = [np.array(local(*onto(camera, 1626, 517, z)[:2])) for z in (-44.8, SHED_RIDGE)]
    points[54] = np.array([*world(SHED_AT, a[1]+(b-a)[1]*(SHED_AT-a[0])/(b-a)[0]), 0])
    points[54][2] = onto(camera, 1626, 517, -44.8)[2]
    for i, p in points.items():
        print(i, np.round([*local(*p[:2]), p[2]], 2), {k: np.round((others[k].project(p)-s)*others[k].scale, 1).tolist() for k, s in OTHERS.get(i, {}).items()})
    print('depot', np.round(sizes, 2))
    if '--write' in sys.argv:
        spread = np.sqrt(np.diag(np.linalg.inv(r.jac.T@r.jac)))[:7]*UNITS
        store({'AS': camera}, {'AS': spread}, points)
