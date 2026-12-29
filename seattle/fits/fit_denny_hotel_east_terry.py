"""The plank wall with READ THE PRESS that holds the west edge of Terry above Pike, from photograph CT.

    node test/photo-desk.mjs &
    python3 -m seattle.fits.fit_denny_hotel_east_terry [--write]

EDGE has the upper edge of the wall in the pixels of the scan and FOOT the lowest place where it is seen. Both are
brought to the west edge of the street on the map. The roadway falls from the plank walk on its east side, which BF
measures, to this edge. The ground west of it may not stand in the line of sight from CT to the foot, so there it is
lowered. Around that it is the old ground.

Writes the two yards in data/later/ground/yards-denny-hotel-east.json, and the wall and its letters in
data/later/denny-hotel-east/terry.json. The records of the yards are those of the file, only `spots` are new.
"""
import json
import sys

import numpy as np
from scipy.interpolate import LinearNDInterpolator

from seattle.grades import ZERO
from seattle.paths import DATA
from seattle.tools.photo_desk import Desk, ask

EDGE = [(670, 389), (700, 383), (740, 375.2), (768, 369), (800, 361), (840, 352.5), (860, 348.5), (880, 345), (900, 340.5), (910, 337.5)]
FOOT = [(670, 396), (700, 395.5), (768, 382), (800, 375), (840, 366), (860, 363), (880, 361), (900, 354), (910, 352)]
# Left, right, upper and lower edge of each letter in the scan. The first is behind a tree.
LETTERS = [('R', 670, 677, 385, 392), ('E', 679, 685, 386.5, 395), ('A', 685, 691.5, 385.5, 394.5), ('D', 692, 698.5, 384.5, 393.5),
           ('T', 706.5, 713, 381.5, 391), ('H', 713.5, 720, 380.5, 390), ('E', 721, 726.5, 379, 388.5),
           ('P', 732.5, 739, 376.5, 386.5), ('R', 740, 746.5, 375, 385), ('E', 747.5, 753, 374, 383.5), ('S', 753.5, 759.5, 372.5, 382), ('S', 760, 766, 371, 380.5)]
NORTH, SOUTH = (565.9, 290.0), (564.5, 205.0)      # the west edge of the street
BLEND = 213                                        # from here to SOUTH the street comes back to its old height
WEST = 516


def edge(y):
    return NORTH[0]+(y-NORTH[1])*(SOUTH[0]-NORTH[0])/(SOUTH[1]-NORTH[1])


def on_edge(desk, u, v):
    p = desk.at(u, v, x=565.3)
    return desk.at(u, v, x=edge(p[1]))


def relief(street, slope):
    """Rows [x, y, feet, year], 1.2 m under the two yards, at the points of the relief, which are 16 m apart."""
    rows = []
    for x in (528, 544, 560, 576):
        spots = np.array(street if x == 576 else slope)
        for y in (288, 272, 256, 240, 224):
            if y == 288 and x in (528, 576):
                continue                                         # there is no wall there to be seen
            near = LinearNDInterpolator(spots[:, :2], spots[:, 2])(x, min(y, 283))
            rows.append([x, y, round((float(near)-1.2-ZERO)/.3048, 1), 1892])
    return rows


def main(write):
    desk = Desk('CT')
    top = np.array([on_edge(desk, *q) for q in EDGE])[::-1]
    foot = np.array([on_edge(desk, *q) for q in FOOT])[::-1]
    tops, feet = (lambda y: np.interp(y, top[:, 1], top[:, 2])), (lambda y: np.interp(y, foot[:, 1], foot[:, 2]))
    path = DATA/'later/denny-hotel-east/terry.json'
    before = {tuple(k): z for *k, z in json.loads(path.read_text()).get('before', [])} if path.exists() else {}

    def old(x, y):
        """The ground before the relief was lowered. It is kept in the file, for the desk only knows the one that is lowered."""
        x, y = round(float(x), 2), round(float(y), 2)
        if (x, y) not in before:
            before[x, y] = round(float(ask(eval=f'study.terrain.raw.height({x}, {y})')), 2)
        return before[x, y]

    # The street: the wall on its west, the old ground on its east, which goes through the walk of BF.
    street = []
    for y in (290, 284, 276, 268, 260, 252, 244, 236, 228, 220, BLEND, SOUTH[1]):
        w, e = edge(y), 585.
        east = old(e, y)
        west = old(w, y) if y in (290, SOUTH[1]) else tops(y)
        street += [[round(w+(e-w)*k, 1), y, round(west+(east-west)*k, 2)] for k in (0, .5, 1)]
    # The slope: under the sight to the foot, and nowhere above the old ground.
    slope = []
    ys = (290, 283, 275, 266, 257, 248, 239, 230, 221, BLEND, SOUTH[1])
    for x in (None, 558, 549, 540, 531, 523, WEST):
        for y in ys:
            q = edge(y) if x is None else x
            z = old(q, y)
            if y not in (290, SOUTH[1]) and x != WEST:
                far = (edge(y)-q)/(q-desk.cam[0])
                hit = y+(y-desk.cam[1])*far                      # where the sight over this place meets the wall
                if hit > foot[0, 1]-6:
                    f = feet(hit)
                    z = min(z, f+(desk.cam[2]-f)*(edge(y)-q)/(edge(y)-desk.cam[0])-.4*(x is not None))
            slope.append([round(q, 1), y, round(float(z), 2)])
    letters = []
    for c, l, r, t, b in LETTERS:
        a, e, h = on_edge(desk, l, (t+b)/2), on_edge(desk, r, (t+b)/2), on_edge(desk, (l+r)/2, t)[2]
        z = on_edge(desk, (l+r)/2, b)[2]
        letters.append([c, round(a[1], 2), round(e[1], 2), round(z, 2), round(h-z, 2)])
    ends = sorted([y for y in top[:, 1] if y > BLEND]+[BLEND], reverse=True)
    wall = [[round(y, 2), round(float(tops(y)), 2), round(float(feet(y)), 2)] for y in ends]
    for row in wall:
        print('wall  y %6.1f  top %5.1f  foot %5.1f' % tuple(row))
    for row in letters:
        print('letter', row)
    # The old ground is only cut away west of x 503 (TRENCH in src/clearing.js). So here the relief itself has to lie
    # below the street and the lots. These are the points of outskirts.levels.under in data/grades.json.
    for row in relief(street, slope):
        print('relief', row)
    if write:
        path = DATA/'later/ground/yards-denny-hotel-east.json'
        rows = json.loads(path.read_text())
        for r in rows:
            if r['id'] in ('Y-he-terry-street', 'Y-he-terry-slope'):
                r['spots'] = street if r['id'] == 'Y-he-terry-street' else slope
        path.write_text('[\n'+',\n'.join(json.dumps(r, ensure_ascii=False) for r in rows)+'\n]\n')
        kept = [[*k, z] for k, z in before.items()]
        path = DATA/'later/denny-hotel-east/terry.json'
        path.write_text(json.dumps(dict(wall=wall, letters=letters, before=kept)).replace(', [', ',\n[')+'\n')


if __name__ == '__main__':
    main('--write' in sys.argv)
