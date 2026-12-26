"""The camera of CY, down Third Avenue from Denny Hill, from the buildings that stand near it.

    python3 -m seattle.fits.fit_third_avenue            the misses, and what the picture says of heights
    python3 -m seattle.fits.fit_third_avenue --write    and the camera into data/later/captions.json

The thirteen points of Viewfinder all lie 400 to 1500 m away. They hold the direction and the
lens, but the camera could slide some metres about the hill, and the church at Pine stood up
to 55 pixels off. Here corners between Pine Street and Yesler Way are added, from the Sanborn
map of 1893 and, for what is younger, from the Baist map of 1908. Only the place across the
picture is used for these, since the maps have no heights.

Not used: the low house in front of the church. It stands about where the map of 1893 has the
Pine Street schoolhouse, but it is a third narrower than that.
"""
import json
import sys

import numpy as np
from scipy.optimize import least_squares

from seattle.fits.fit_columbia import pose, project
from seattle.free_camera import spread
from seattle.paths import DATA
from seattle.tools import later_photographs

# Corner, east and north in metres, pixels from the left of the scan, weight.
CORNERS = [
    ('Methodist Protestant, tower, west', -98.9, 431.7, 818, .6),
    ('Methodist Protestant, tower, east', -94.2, 431.6, 725, .6),
    ('Methodist Protestant, north east', -62.8, 430.6, 277, 1),
    ('Engine House No. 2, round tower', -98.7, 452.3, 776, 1),
    ('Hotel Snoqualmie, round corner', -121.2, 300.4, 1041, 1),
    ('Plymouth Church, spire', -97.3, 65.8, 896, 1),
    ('Plymouth Church, north west', -99.8, 89.4, 914, .7),
    ('Plymouth Church, north east', -73.9, 88, 787, .5),
    ('Lumber Exchange, north east', -227.8, -49.2, 1391, .6),
    ('Lumber Exchange, north west', -258.5, -48, 1513.5, .6),
    ('New Post Station, stack', -400.3, -453.1, 1602, .4),
]
ACROSS, SURVEY = 1, .5
# What the fit does not use: a name, east and north, and the pixel. The height is what comes out.
FEET = [('foot of the church tower', -98.9, 431.7, 824, 1184),
        ('crown of the stack', -400.3, -453.1, 1602, 640)]


def main():
    q = next(q for q in later_photographs.stored() if q['letter'] == 'CY')
    size = np.array(q['size'], float)
    marks, seen = np.array([m['xyz'] for m in q['marks']]), np.array([m['obs'] for m in q['marks']])*size
    flat = np.array([[x, y, -5] for _, x, y, _, _ in CORNERS])
    u, w = np.array([c[3:] for c in CORNERS], float).T

    def errors(p, use=slice(None)):
        now = pose(p)
        return np.concatenate([((project(now, size, marks)-seen)*SURVEY).ravel(), (ACROSS*w*(project(now, size, flat)[:, 0]-u))[use]])

    start = [-113.9, 595.1, 28.2, -2.5453, -.0374, -.0364, 41.37]
    fit = lambda *more: least_squares(errors, start, x_scale=[1, 1, 1, .01, .01, .01, .5], loss='soft_l1', f_scale=2, args=more)
    found = fit()
    now = pose(found.x)
    print('east, north, up, turn, tilt, roll, lens', found.x.round(4), '±', spread(found).round(4))
    for i, ((name, x, y, _, _), miss) in enumerate(zip(CORNERS, project(now, size, flat)[:, 0]-u)):
        away = np.hypot(x-found.x[0], y-found.x[1])
        less = fit([k for k in range(len(CORNERS)) if k != i]).x
        print(f'{name:36}{miss:7.1f} px{miss*away*2*np.tan(np.radians(found.x[6]/2))/size[0]:7.2f} m   without it the camera moves {np.hypot(*(less-found.x)[:2]):.1f} m')
    for m, miss in zip(q['marks'], project(now, size, marks)-seen):
        print(f"{m['name']:36}{miss.round(1)}")
    for name, x, y, a, b in FEET:
        z = np.linspace(-60, 60, 12001)
        v = project(now, size, np.c_[np.full(len(z), x), np.full(len(z), y), z])[:, 1]
        print(f'{name}: {z[np.abs(v-b).argmin()]:.1f} m')

    if '--write' in sys.argv:
        file = DATA/'later/captions.json'
        captions = json.loads(file.read_text())
        x, y, z, az, tilt, roll, fov = found.x.tolist()
        captions['CY']['pose'] = dict(cam=np.round([x, y, z], 3).tolist(), az=round(az, 6), tilt=round(tilt, 6), roll=round(roll, 6), fov=round(fov, 4))
        file.write_text('{\n'+',\n'.join(f'{json.dumps(k)}: {json.dumps(c, ensure_ascii=False)}' for k, c in captions.items())+'\n}\n')
        later_photographs.recaption()


if __name__ == '__main__':
    main()
