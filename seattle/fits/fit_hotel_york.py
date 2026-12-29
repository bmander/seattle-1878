"""The camera of GF, the Hotel York at Front and Pike from the street, and the heights of its two fronts.

    python3 -m seattle.fits.fit_hotel_york            the camera, the heights and the errors
    python3 -m seattle.fits.fit_hotel_york --write [scan]    the same, and the entry of GF in data/later/photographs.json

The scan is the copy of 1300 x 1589 pixels on Paul Dorpat's page. The four upright edges come from the
wall of the building on the map of 1893. How much of the corner is cut off, and the heights of the
string course, the cornice and the eaves above the walk, come out of the fit. The upright edges
hardly run together, though the camera looks up. So the lens was raised, as it was for buildings, and the
height at which it points comes out of the fit too."""
import json
import sys
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares

from seattle.fits.fit_waterfront_cabins import scan
from seattle.free_camera import entry, project, spread
from seattle.paths import DATA

SIZE = 1300, 1589
WEST, EAST, SOUTH, NORTH = -343.25, -318.35, 324.57, 342.87
WALK = -20.4   # Pike Street and Front Street at the corner
# Which edge, which line, and the pixel.
SEEN = [
    ('west', 'string', 87, 1099), ('left', 'string', 527, 1000), ('right', 'string', 717, 993), ('north', 'string', 1189, 1057),
    ('west', 'cornice', 81, 687), ('left', 'cornice', 529.5, 370), ('right', 'cornice', 714, 366), ('north', 'cornice', 1183, 580),
    ('left', 'eaves', 532, 130), ('right', 'eaves', 699, 125), ('left', 'walk', 530, 1297), ('right', 'walk', 717, 1294),
]

WORDS = dict(title='Pike Street and Front · the Hotel York', dated='1903', library='Lawton Gowey · from Paul Dorpat',
             notes='The Hotel York stood at the northwest corner of Pike Street and First Avenue, the Front Street of 1893. It opened in 1890 as the Ripley, and Alfred Palmer owned it. The architects were Towle and Wilcox. '
                   'Two wagons of the Empire Laundry stand before it. The digging of the railroad tunnel cracked its foundations in 1903, and it came down the year after. The model has both fronts from this picture, so it fits by itself. The signs and awnings of 1903 are left out.')


def edges(cut):
    return {'west': (WEST, SOUTH), 'left': (EAST-cut, SOUTH), 'right': (EAST, SOUTH+cut), 'north': (EAST, NORTH)}


def places(p):
    line = {'walk': WALK, 'string': WALK+p[8], 'cornice': WALK+p[9], 'eaves': WALK+p[10]}
    at = edges(p[7])
    return np.array([(*at[e], line[k]) for e, k, *_ in SEEN])


def middle(p):
    """Where the lens points, in shares of the print."""
    return .5, .5+p[11]


def solve():
    want = np.array([s[2:] for s in SEEN])

    def misses(p):
        return np.r_[(project(p[:7], places(p), SIZE, middle(p))-want).ravel()/3, (p[2]-WALK-1.7)/.5, p[4]/.05]

    return least_squares(misses, [-300, 306, WALK+1.7, 2.3, .02, 0, 1300, 2.5, 5, 17, 21, .3], x_scale=[5, 5, 1, .1, .1, .05, 200, 1, 1, 2, 2, .2], loss='soft_l1')


def main():
    t = solve()
    p, e = t.x, spread(t)
    print('camera', np.round(p[:3], 1), '±', np.round(e[:3], 1), 'yaw, tilt, roll', np.round(np.degrees(p[3:6]), 1), 'focal length', round(p[6]), 'lens points at', round(SIZE[1]*middle(p)[1]))
    for name, a, b in zip(('cut corner', 'string course', 'cornice', 'eaves'), p[7:11], e[7:11]):
        print(f'{name:14s} {a:6.2f} ± {b:.2f} m')
    off = project(p[:7], places(p), SIZE, middle(p))-np.array([s[2:] for s in SEEN])
    for (edge, line, *_), (u, v) in zip(SEEN, off):
        print(f'{edge:6s} {line:8s} {u:6.1f} {v:6.1f}')
    print('error in pixels', round(float(np.sqrt((off**2).sum(1).mean())), 1))
    if '--write' not in sys.argv:
        return
    word = {'west': 'west end', 'left': 'corner, west edge', 'right': 'corner, east edge', 'north': 'north end'}
    picks = {f'Hotel York, {line}, {word[edge]}': (at, (u, v)) for (edge, line, u, v), at in zip(SEEN, places(p))}
    row = entry('GF', p, picks, SIZE, 'https://pauldorpat.com/2014/11/15/seattle-now-then-the-hotel-york/', -4550, centre=middle(p), **WORDS)
    row['size'] = list(SIZE)
    path = DATA/'later/photographs.json'
    lines = [q for q in path.read_text().split('\n') if '"letter": "GF"' not in q]
    k = max(i for i, q in enumerate(lines) if q.startswith('  {"letter"'))
    lines[k] = lines[k].rstrip(',')+','
    lines.insert(k+1, '  '+json.dumps(row, ensure_ascii=False))
    path.write_text('\n'.join(lines))
    for name in [a for a in sys.argv[1:] if a != '--write']:
        scan('GF', Path(name))


if __name__ == '__main__':
    main()
