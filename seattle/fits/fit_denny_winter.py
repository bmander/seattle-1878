"""The cameras of CN and CB, from Denny Hill over Pike and Pine to First Hill.

    python3 -m seattle.fits.fit_denny_winter             prints both cameras and how far each corner is off
    python3 -m seattle.fits.fit_denny_winter --write     puts them into the captions too

Both photographs show the houses on Pike and Pine between Fourth and Sixth, CN from the west
and CB from the north. Viewfinder solved each from marks that are mostly far away: the houses in
front stood 5 to 8 px too far right in CN, and in CB up to 35 px. CB had also been raised by 3.2 m
to clear the ground of the scene. Here the corners of eleven buildings on the Sanborn map of 1888 are
added, and both cameras are solved together.

A corner is a place on the map and a column of the scan. Where a height is given too, it
is the top of the wall, and both photographs see it at one height which is free. Every building
may stand STRAY metres beside its place on the map.

The columns of CN between 145 and 400 are read in an enlargement which Paul Dorpat published. It was
laid on the scan by 246 small patches, which agree to 0.2 px.

Corners in HELD do not enter the fit, nor do the marks in KEPT.
"""
import json
import sys

import numpy as np
from scipy.optimize import least_squares

from seattle.fits.fit_columbia import pose, project
from seattle.free_camera import spread
from seattle.paths import DATA
from seattle.tools import later_photographs

ENLARGED = np.array([[.2104986, -.0073084, 146.8326], [.0077749, .2103911, 230.7970]])


def en(x, y):
    """A point of the enlargement, in the scan of CN."""
    return tuple(ENLARGED@[x, y, 1])


# Building, corner, east and north in metres, height at which the column is read, its place in CN and in CB.
CORNERS = [
    ('418 Pike', 'north east', 56.7, 343.7, 'eave', en(991, 561), (950.5, 335)),
    ('418 Pike', 'north west', 49.8, 343.6, 'eave', en(1097, 562), (990.3, 335)),
    ('418 Pike', 'south west', 47.5, 325.9, 'eave', (440, 352.5), None),
    ('Bay shed', 'north east', 45.5, 356.7, 'eave', en(976, 765), (1013.3, 381.5)),
    ('Bay shed', 'north west', 38.6, 356.9, 'eave', en(1094, 777), (1056, 381.5)),
    ('412 Pike', 'south west', 38.3, 338.2, 'eave', (430.2, 387), None),
    ('412 Pike', 'north west', 38.5, 346.1, 'eave', (403.7, 390), None),
    ('1510 Fifth', 'north east', 70.0, 354.3, 'eave', en(617, 725), None),
    ('1510 Fifth', 'north west', 58.4, 356.2, 'eave', en(771, 749), (939.5, 382)),
    ('1510 Fifth', 'south west', 58.3, 347.6, 'eave', en(915, 729), None),
    ('1510 Fifth', 'step of the north wall', 63.5, 355.2, 'eave', en(706, 748), (909, 382)),
    ('Hall', 'north west', 66.8, 300.2, 'back wall', (449, 332), (905, 329.5)),
    ('Hall', 'south west', 66.8, 282.5, 'back wall', (493.6, np.nan), None),
    ('Hall', 'north east', 73.6, 300.1, 'back wall', None, (865.5, 329.5)),
    ('501 Pike', 'north east', 102.2, 297.9, 'eave', en(1006, 471), (729, 350)),
    ('501 Pike', 'north west', 95.4, 298.0, 'eave', en(1092, 471), None),
    ('503 Pike', 'north east', 111.1, 297.8, 'eave', en(878, 467), (681, 350.5)),
    ('503 Pike', 'north west', 105.0, 297.9, 'eave', en(955, 471), None),
    ('505 Pike', 'north east', 120.8, 297.7, 'eave', en(754, 465), None),
    ('505 Pike', 'north west', 114.6, 297.8, 'eave', en(833, 468), None),
    ('507 Pike', 'north east', 131.1, 297.8, 'eave', en(634, 463), None),
    ('507 Pike', 'north west', 124.5, 297.9, 'eave', en(713, 463), None),
    ('Board barn', 'north east', 75.3, 556.7, 'eave', None, (498.5, 435)),
    ('Board barn', 'north west', 67.2, 556.8, 'eave', None, (617, 442)),
    ('Board barn', 'south west', 67.1, 547.7, 'eave', None, (650.5, 433)),
    ('House at 100, 500', 'north east', 116.3, 503.8, 'wing', None, (215.5, 490)),
    ('House at 100, 500', 'north west', 100.7, 504.0, 'eave', None, (378, 446.5)),
]
HELD = {('418 Pike', 'north west'), ('1510 Fifth', 'step of the north wall'), ('501 Pike', 'north west'), ('503 Pike', 'north west'),
        ('505 Pike', 'north west'), ('507 Pike', 'north west'), ('Hall', 'south west'), ('Bay shed', 'north west')}
STRAY, ACROSS, UP = .6, .7, .5
# Marks of Viewfinder. Those of ASTRAY rest on the old place of CB, or stand beside their own.
MARKS = .5
ASTRAY = {'CB': {340, 130, 147}, 'CN': {152, 153}}
KEPT = {'CB': {187, 151, 146}, 'CN': {187, 151, 105, 149}}
LETTERS = 'CN', 'CB'


def solve(photos):
    houses = list(dict.fromkeys(c[0] for c in CORNERS))
    levels = list(dict.fromkeys((c[0], c[4]) for c in CORNERS))
    house = np.array([houses.index(c[0]) for c in CORNERS])
    level = np.array([levels.index((c[0], c[4])) for c in CORNERS])
    flat = np.array([c[2:4] for c in CORNERS], float)
    free = np.array([c[:2] not in HELD for c in CORNERS])
    seen = [np.array([c[k] or (np.nan, np.nan) for c in CORNERS], float) for k in (5, 6)]
    n, m = len(houses), len(levels)

    def corners(p):
        move, up = p[14:14+2*n].reshape(-1, 2), p[14+2*n:]
        return np.c_[flat+move[house], up[level]]

    def misses(p):
        at = corners(p)
        out = []
        for k, l in enumerate(LETTERS):
            q, now = photos[l], pose(p[7*k:7*k+7])
            size = np.array(q['size'], float)
            out.append((project(now, size, at)-seen[k],
                        project(now, size, [x['xyz'] for x in q['marks']])-np.array([x['obs'] for x in q['marks']])*size))
        return out

    def errors(p):
        out = [(p[14:14+2*n]/STRAY)]
        for l, (a, b) in zip(LETTERS, misses(p)):
            a = (a*[ACROSS, UP])[free]
            out.append(a[np.isfinite(a)])
            count = np.array([x['i'] not in ASTRAY[l] | KEPT[l] for x in photos[l]['marks']])
            out.append((b*MARKS*900/photos[l]['size'][0])[count].ravel())
        return np.concatenate(out)

    start = [v for l in LETTERS for v in (*photos[l]['cam'], *(photos[l][k] for k in ('az', 'tilt', 'roll', 'fov')))]
    found = least_squares(errors, np.r_[start, np.zeros(2*n), np.full(m, -8.)],
                          x_scale=np.r_[np.tile([1, 1, 1, .01, .01, .01, .5], 2), np.ones(2*n+m)], loss='soft_l1', f_scale=1)
    return found, misses(found.x), dict(zip(houses, found.x[14:14+2*n].reshape(-1, 2))), dict(zip(levels, found.x[14+2*n:]))


def table(name, off):
    size = np.hypot(*np.nan_to_num(off).T)
    print(f'{name}: middle {np.median(size):.1f}, rms {np.sqrt(np.mean(size**2)):.1f} px, worst {size.max():.1f}')


def main(write):
    photos = {q['letter']: q for q in later_photographs.stored()}
    found, off, moves, heights = solve(photos)
    error = spread(found)
    for k, (l, (corners, marks)) in enumerate(zip(LETTERS, off)):
        print(l, found.x[7*k:7*k+7].round(4), '±', error[7*k:7*k+7].round(4))
        ok = np.isfinite(corners[:, 0])
        held = np.array([c[:2] in HELD for c in CORNERS])
        for c, d, o in zip(CORNERS, corners, ok):
            if o:
                print(f"  {c[0]+', '+c[1]:42}{d[0]:7.1f}{d[1]:7.1f}{'  held back' if c[:2] in HELD else ''}")
        ids = np.array([m['i'] for m in photos[l]['marks']])
        for m, d in zip(photos[l]['marks'], marks):
            print(f"  {m['name']:42}{d[0]:7.1f}{d[1]:7.1f}{'  held back' if m['i'] in KEPT[l] else '  not used' if m['i'] in ASTRAY[l] else ''}")
        table('  corners fitted', corners[ok & ~held])
        table('  corners held back', corners[ok & held])
        table('  marks fitted', marks[[i not in KEPT[l] | ASTRAY[l] for i in ids]])
        table('  marks held back', marks[[i in KEPT[l] for i in ids]])
    for h, d in moves.items():
        print(f'{h:20}{d[0]:6.1f} east{d[1]:6.1f} north of the map  ', *(f'{k[1]} {v:.1f}' for k, v in heights.items() if k[0] == h))
    if not write:
        return
    file = DATA/'later/captions.json'
    captions = json.loads(file.read_text())
    for k, l in enumerate(LETTERS):
        x, y, z, az, tilt, roll, fov = found.x[7*k:7*k+7].tolist()
        captions[l]['pose'] = dict(cam=np.round([x, y, z], 3).tolist(), az=round(az, 6), tilt=round(tilt, 6), roll=round(roll, 6), fov=round(fov, 4))
        captions[l].pop('lift', None)
    file.write_text('{\n'+',\n'.join(f'{json.dumps(k)}: {json.dumps(c, ensure_ascii=False)}' for k, c in captions.items())+'\n}\n')
    later_photographs.recaption()


if __name__ == '__main__':
    main('--write' in sys.argv)
