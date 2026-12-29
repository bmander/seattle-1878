"""The camera of CX, up Columbia Street, from the buildings that stand near it.

    python3 -m seattle.fits.fit_columbia

Viewfinder has six points in this picture, all of them on the hill. They leave open how
far back the camera stood, and its solution lies 96 m too far west, over Front Street.
Here corners of buildings on the Sanborn map of 1893 are added, from Second Avenue to
Fifth. Only the place across the picture is used for these, since the map has no heights.

The two points on the Rainier Hotel are left out across the picture. The map has its
tower and its gable 5 to 6 m farther south than they are, and the picture agrees with the map.

The result goes into data/later/captions.json as the "pose" of CX, and with it into
data/later/photographs.json.

fit_after_the_fire.py has since replaced this camera, with forty corners. Do not run this one again.
"""
import json

import numpy as np
from scipy.optimize import least_squares

from seattle.free_camera import spread
from seattle.paths import DATA
from seattle.tools import later_photographs

# Corner, east and north in metres, pixels from the left of the scan, weight.
CORNERS = [
    ('Boston Block, cornice at Second', -206.3, -421.6, 152, .5),
    ('Boston Block, back of the roof', -174.9, -422.3, 716, .7),
    ('214 Columbia, south west', -166.7, -402.8, 77, 1),
    ('Columbia House, south west', -148, -403, 293, 1),
    ('Columbia House, north west', -148, -394, 57, 1),
    ('Columbia House, south east', -130.7, -403.2, 441, .7),
    ('Shorey Block, north west', -107.7, -423.9, 957, 1),
    ('Shorey Block, south west', -107.5, -435.7, 1200, 1),
    ('Eureka House, south west', -86.7, -402.6, 660, 1),
    ('Atkins Block, north west', -69.5, -426.8, 1054, 1),
    ('Atkins Block, south west', -69.5, -442.5, 1308, 1),
    ('Shop at Fourth, north west', -13, -399, 755, .4),
    ('Shop at Fourth, south west', -13, -405.9, 836, .4),
    ('804 Fourth, gable, south', -1.8, -393, 735, .7),
    ('804 Fourth, gable, north', -2, -387.5, 663, .7),
    ('804 Fourth, north', 3, -382.2, 621, .7),
    ('House below Fifth, north west', 24, -386.9, 713, .6),
    ('House below Fifth, south west', 24, -403, 850, .6),
    ('Rainier Hotel, round tower', 118, -353.3, 599, .7),
    ('Rainier Hotel, south gable', 115, -392.5, 862, .5),
]
HOTEL = {8, 9}
ACROSS, SURVEY = .4, .4


def project(q, size, points):
    x, y, z = np.array(q['axes'])@(np.asarray(points, float)-q['cam']).T
    half = np.tan(np.radians(q['fov']/2))
    return size[0]*np.stack([.5+x/z/half/2, .5*size[1]/size[0]-y/z/half/2], -1)


def pose(p):
    x, y, z, az, tilt, roll, fov = p
    return dict(cam=[x, y, z], axes=later_photographs.axes(az, tilt, roll), fov=fov)


def main():
    q = next(q for q in later_photographs.stored() if q['letter'] == 'CX')
    size = np.array(q['size'], float)
    marks = np.array([m['xyz'] for m in q['marks']])
    seen = np.array([m['obs'] for m in q['marks']])*size
    free = np.array([[.02 if m['i'] in HOTEL else SURVEY, SURVEY] for m in q['marks']])
    flat = np.array([[x, y, -20] for _, x, y, _, _ in CORNERS])
    u, w = np.array([c[3:] for c in CORNERS], float).T

    def errors(p):
        now = pose(p)
        return np.concatenate([((project(now, size, marks)-seen)*free).ravel(),
                               ACROSS*w*(project(now, size, flat)[:, 0]-u), [p[5]*200]])

    found = min((least_squares(errors, [x, -430, -20, q['az'], 0, 0, q['fov']], x_scale=[10, 10, 5, .05, .05, .05, 2],
                               loss='soft_l1', f_scale=2) for x in (-330, -280, -240)), key=lambda s: s.cost)
    now = pose(found.x)
    print('east, north, up, turn, tilt, roll, lens', found.x.round(4), '±', spread(found).round(4))
    for (name, x, y, _, _), miss in zip(CORNERS, project(now, size, flat)[:, 0]-u):
        away = np.hypot(x-found.x[0], y-found.x[1])
        print(f'{name:34}{miss:7.1f} px{miss*away*2*np.tan(np.radians(found.x[6]/2))/size[0]:7.2f} m')
    for m, miss in zip(q['marks'], project(now, size, marks)-seen):
        print(f"{m['name']:34}{miss.round(1)}")

    file = DATA/'later/captions.json'
    captions = json.loads(file.read_text())
    x, y, z, az, tilt, roll, fov = found.x.tolist()
    captions['CX']['pose'] = dict(cam=np.round([x, y, z], 3).tolist(), az=round(az, 6), tilt=round(tilt, 6), roll=round(roll, 6), fov=round(fov, 4))
    file.write_text('{\n'+',\n'.join(f'{json.dumps(k)}: {json.dumps(c, ensure_ascii=False)}' for k, c in captions.items())+'\n}\n')
    later_photographs.recaption()


if __name__ == '__main__':
    main()
