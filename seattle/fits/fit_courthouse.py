"""The camera of CZ, west from the court house, from the houses that stand near it.

    python3 -m seattle.fits.fit_courthouse             prints the camera and how far each corner is off
    python3 -m seattle.fits.fit_courthouse --write     puts it into the captions too

Viewfinder has nine points in this picture, none of them nearer than 200 m. They fit to a
pixel or two and still leave the houses just below the camera 5 to 10 pixels out of place.
Here corners of houses on the Sanborn map of 1893 are added, from Fifth to Sixth along James
and Jefferson. Only the place across the picture is used for these, since the map has no
heights. The west peak of 502 Fifth, a point of Viewfinder, is left to its corners on the map.

The rail on the west side of Seventh was not used. It lies on the line of the lots,
1.1 m above the walk, and that walk rises to the 275 feet that the map of 1888 prints at Terrace.

The result goes into data/later/captions.json as the "pose" of CZ, and with it into
data/later/photographs.json.
"""
import json
import sys

import numpy as np
from scipy.optimize import least_squares

from seattle.fits.fit_columbia import pose, project
from seattle.paths import DATA
from seattle.tools import later_photographs

# Corner, east and north in metres, about how high, pixels from the left of the scan.
CORNERS = [
    ('517 James, south east', 143.5, -624.5, -3, 730),
    ('517 James, north east', 143.5, -615.8, -3, 763.5),
    ('517 James, south west', 138, -624.3, -3, 706),
    ('515 James, south east', 137, -624.3, -3, 701.5),
    ('515 James, south west', 131.2, -624.2, -3, 680),
    ('513 James, south east', 130.2, -624.2, -3, 677),
    ('514 Jefferson, south east', 131, -683.4, -3, 394),
    ('514 Jefferson, south west', 125.4, -683.4, -3, 379),
    ('514 Jefferson, north east', 131, -675.8, -3, 438),
    ('502 Fifth, south east', 110.1, -682.1, -7, 335),
    ('502 Fifth, south west', 100.7, -681.9, -7, 311),
    ('502 Fifth, north east', 110.1, -674.4, -7, 379),
    ('424 Jefferson, north east', 65.7, -674.6, -10, 270),
    ('514 Fifth, south east', 93.2, -645.2, -9, 460.5),
    ('514 Fifth, south west', 84.2, -645.1, -9, 437),
    ('516 Fifth, north east', 93.2, -632.7, -9, 516),
    ('514 James, south east', 130.8, -591.2, 2, 802),
    ('514 James, south west', 124.9, -591.2, 2, 779),
    ('516 James, south east', 142.2, -591.3, 2, 853),
    ('516 James, south west', 136.3, -591.2, 2, 825),
    ('422 James, south east', 57.4, -587.8, -5, 576),
    ('422 James, south west', 51.1, -587.7, -5, 562),
    ('422 James, north east', 57.4, -579.3, -5, 604),
    ('414 James, south east', 35.7, -588.6, -5, 524),
    ('607 Fifth, south east', 58.3, -573.4, -3, 622),
    ('607 Fifth, north east', 58.3, -565.9, -3, 648),
]
LEFT_OUT = {6}
ACROSS, SURVEY = .4, .5


def main(write):
    q = next(q for q in later_photographs.stored() if q['letter'] == 'CZ')
    size = np.array(q['size'], float)
    marks = np.array([m['xyz'] for m in q['marks']])
    seen = np.array([m['obs'] for m in q['marks']])*size
    free = np.array([[0, 0] if m['i'] in LEFT_OUT else [SURVEY, SURVEY] for m in q['marks']])
    flat = np.array([c[1:4] for c in CORNERS], float)
    u = np.array([c[4] for c in CORNERS], float)

    def errors(p):
        now = pose(p)
        return np.concatenate([((project(now, size, marks)-seen)*free).ravel(),
                               ACROSS*(project(now, size, flat)[:, 0]-u)])

    found = least_squares(errors, [282.6, -768.7, 35.7, 1.5704, -.0791, -.0054, 42.39], x_scale=[1, 1, 1, .01, .01, .01, .5],
                          loss='soft_l1', f_scale=1)
    now, spread = pose(found.x), np.sqrt(np.diag(np.linalg.pinv(found.jac.T@found.jac)))
    print('east, north, up, turn, tilt, roll, lens', found.x.round(4), '±', spread.round(4))
    for (name, x, y, _, _), miss in zip(CORNERS, project(now, size, flat)[:, 0]-u):
        away = np.hypot(x-found.x[0], y-found.x[1])
        print(f'{name:34}{miss:7.1f} px{miss*away*2*np.tan(np.radians(found.x[6]/2))/size[0]:7.2f} m')
    for m, miss in zip(q['marks'], project(now, size, marks)-seen):
        print(f"{m['name']:34}{miss.round(1)}{'  left out' if m['i'] in LEFT_OUT else ''}")
    if not write:
        return

    file = DATA/'later/captions.json'
    captions = json.loads(file.read_text())
    x, y, z, az, tilt, roll, fov = found.x.tolist()
    captions['CZ']['pose'] = dict(cam=np.round([x, y, z], 3).tolist(), az=round(az, 6), tilt=round(tilt, 6), roll=round(roll, 6), fov=round(fov, 4))
    file.write_text('{\n'+',\n'.join(f'{json.dumps(k)}: {json.dumps(c, ensure_ascii=False)}' for k, c in captions.items())+'\n}\n')
    later_photographs.recaption()


if __name__ == '__main__':
    main('--write' in sys.argv)
