"""The camera of CT, from the south-east corner of the Hotel Denny over the swale to First Hill.

    python3 -m seattle.fits.fit_denny_swale_1892             prints the camera, the eaves and how far each mark is off
    python3 -m seattle.fits.fit_denny_swale_1892 --write     puts the camera into the captions too

Viewfinder has seven points in this picture, six of them on the far slope. Here the corners of 24 houses
on the Sanborn map of 1893 are read in the scan, from Sixth Street up to Boren. The map puts a house
to about a metre, so every house may move by that much as a whole. It has no heights, so each
house has an eave of its own, which its corners share. The height of the camera hangs on the
streets: the map prints the feet at Pine and Seventh, Pine and Eighth, and Olive and Seventh, and the plank
walks between them can be followed in the scan. Those lie close together in the left half and leave the height
and the roll open. Three houses on the far slope help, whose heights Viewfinder has from BF as well. At the
right it is the foot of the Crescent building, on Sixth between two printed heights, and 1422 Seventh, whose
eave and ridge were measured in BY.

The other points of Viewfinder and HELD never enter the fit.
"""
import json
import sys

import numpy as np
from scipy.optimize import least_squares

from seattle.free_camera import project, spread
from seattle.paths import DATA
from seattle.tools import later_photographs

SIZE = np.array([1500, 637.])
START = [-73, 602, 14.1, .0762, .0132, .0213, 2234]
MAP, PIXEL = 1., 1.
RISE = 2.   # metres an edge of a walk may lie above or below the printed height at its end


def feet(f):
    return -55+f*.3048


# House: corners on the map and where they stand in the scan. None is a height that was not read.
HOUSES = {
    'tenements, 1626 Seventh': [(295.6, 522.4, 105.5, 524)],
    'stores, 1616 Seventh': [(294.5, 501, 236.5, 518), (308.4, 501, 216, 513)],
    'pastor of the German church': [(251.3, 497.7, 335, 568), (251.3, 489.2, 393, 566)],
    'school of the German church': [(251.3, 489.2, 393, 583.5), (251.3, 484.1, 425, 583)],
    'tenements, 1607 Seventh, back': [(259.6, 465.7, 520, None)],
    'dwelling, 1601 Seventh': [(266, 448.3, 600, 534)],
    'dwellings, 616 Pine': [(236.5, 458.4, 620, 558.5), (236.4, 450.4, 667, 558)],
    'Cascade Laundry barn': [(194.3, 476, 640, 609), (194.3, 465, 706, 608)],
    'Portland Cracker Company': [(194.1, 427.4, 940, 571), (194.1, 409.3, 1040, 566.5)],
    'Seattle Steam Candy Company': [(194, 408.4, 1048, 547), (194.1, 386.9, 1169, 543)],
    'Crescent Manufacturing Company': [(194, 366, 1277, 540), (194, 353.7, 1338, 538.5)],
    'tenements, 1516 Sixth': [(201.7, 367.6, 1232, None)],
    'tenements, 701 Pike': [(291.5, 295.5, 1218, 411), (291.4, 277.8, 1287, 409.5), (327.8, 295.3, 1112, 408)],
    'Unitarian church, tower': [(294, 229.1, 1445, 407), (294, 222.9, 1463, 407)],
    'Unitarian church, front': [(296.6, 238.1, 1404, 428)],
    'dwelling, 1422 Seventh': [(296.7, 253.5, 1350, 435.5), (296.7, 244.4, 1383, 435.5)],
    'dwelling, 1603 Eighth': [(357.9, 466.2, 321, 437), (358, 453.4, 388, None)],
    'small house on the alley': [(364.1, 472.4, 281.5, 438.5), (364.1, 467.5, 306, 439)],
    'dwelling, 1518 Seventh': [(301.8, 369.6, 887, 446), (301.4, 362.8, 920, 446)],
    'dwelling, 1514 Seventh': [(301.7, 359.8, 930, None), (301.7, 353.1, 961, None)],
    'hut with a porch, Pine and Bellevue': [(705.2, 397.4, 224, 342), (705.2, 388.5, 247, 342)],
    'dwelling, 1123 Pine': [(749.6, 416.6, 139, 314.5), (749.6, 408.3, 163, 314)],
}
# Corners of walks at the crossings: place, how far it may move, height, how far that may move, pixels.
WALKS = {
    'Pine and Eighth, south west corner': ((375, 428.5), 1.5, feet(157)+.2, .5, (484, 443)),
    'Pine and Seventh, south west corner': ((275.4, 428.5), 1.5, feet(108)+.2, .5, (687, 555)),
    'Crescent building, foot at the south west': ((194, 353.7), 1, feet(109.9)+.2, .5, (1338, 584)),
    'dwelling, 1422 Seventh, ridge': ((298, 249), 1, -2.6, .5, (1367, 423.5)),
}
# Heights that another photograph gives, and how far they may be off.
EAVES = {'dwelling, 1422 Seventh': (-5.7, .4)}
# Edges of walks between two printed heights. Only the distance across the line counts.
EDGES = [
    ('Seventh, west walk, Pine to Olive', (275.4, 446.7, feet(108)+.2), (275.4, 556, feet(82)+.2), [(60, 611), (120, 605.5), (180, 600), (250, 593.5)]),
    ('Seventh, east walk, Pine to Olive', (291.5, 446.7, feet(108)+.7), (291.5, 556, feet(82)+.2), [(60, 586), (120, 581.5), (200, 575.5), (290, 568.5)]),
]
# Points of Viewfinder that stand in BF too, and the pixels they count for.
SHARED, SOLVED = ('cascade double house south', 'cascade hill bottom house', 'hillside house'), 2.5
MARKS = next(q for q in later_photographs.stored() if q['letter'] == 'CT')['marks']
HELD = {
    'tenements, 1626 Seventh, north west': (295.6, 537.3, 8),
    'stable, 1608 1/2 Sixth, south west': (226.7, 481, 503),
    'dwelling, 1608 Sixth, north west': (197.4, 484, 567),
    'dwelling, 1608 Sixth, south west': (197.4, 476.9, 612),
    'dwelling, 1522 Seventh, north west': (303, 388.2, 802),
    'dwelling, 1522 Seventh, south west': (303, 380.8, 829),
    'dwelling, 1529 Eighth, north west': (339.8, 412.7, 610),
    'dwelling, 1011 Pike, north west': (612, 292.4, 605),
    'dwelling, 1011 Pike, south west': (612.6, 276.5, 644),
    'Unitarian church, spire': (296.6, 226, 1446.5),
}


def across(p, edge, rise=(0, 0)):
    _, a, b, points = edge
    q, r = project(p, np.array([a, b])+[[0, 0, rise[0]], [0, 0, rise[1]]], SIZE)
    t = (r-q)/np.hypot(*(r-q))
    return (np.array(points)-q)@[-t[1], t[0]]


def solved(p, marks):
    return project(p, np.array([m['xyz'] for m in marks]), SIZE)-np.array([m['obs'] for m in marks])*SIZE


class Fit:
    def __init__(self, without=()):
        self.houses = [h for h in HOUSES if h not in without]
        self.of = np.array([i for i, h in enumerate(self.houses) for _ in HOUSES[h]])
        c = [k for h in self.houses for k in HOUSES[h]]
        self.plan, self.seen = np.array([k[:2] for k in c], float), np.array([(k[2], k[3] or 0) for k in c], float)
        self.read = np.array([k[3] is not None for k in c])
        self.tall = np.array([any(k[3] is not None for k in HOUSES[h]) for h in self.houses])
        self.walks = np.array([[*w[0], w[2], *w[4]] for w in WALKS.values()])
        self.loose = np.array([[w[1], w[1], w[3]] for w in WALKS.values()])
        q = np.r_[START, np.c_[np.zeros((len(self.houses), 2)), np.full(len(self.houses), -13.)].ravel(), np.zeros(self.walks.shape[0]*3+2*len(EDGES))]
        self.found = least_squares(self.misses, q, loss='soft_l1', x_scale='jac', max_nfev=300)
        self.dev = spread(self.found)
        self.p = self.found.x[:7]
        self.eaves = {h: (self.found.x[7+3*i+2], self.dev[7+3*i+2]) for i, h in enumerate(self.houses)}
        self.moved = {h: self.found.x[7+3*i:9+3*i] for i, h in enumerate(self.houses)}

    def errors(self, q):
        n, m = 7+3*len(self.houses), len(self.walks)
        h, w, rise = q[7:n].reshape(-1, 3), q[n:n+3*m].reshape(-1, 3), q[n+3*m:].reshape(-1, 2)
        off = project(q[:7], np.c_[self.plan+h[self.of, :2], h[self.of, 2]], SIZE)-self.seen
        off[:, 1] *= self.read
        walk = project(q[:7], self.walks[:, :3]+w, SIZE)-self.walks[:, 3:]
        return off, walk, [across(q[:7], e, r) for e, r in zip(EDGES, rise)], h, w, rise

    def misses(self, q):
        off, walk, lines, h, w, rise = self.errors(q)
        return np.concatenate([off.ravel()/PIXEL, walk.ravel()/PIXEL, *[d/PIXEL/np.sqrt(len(d)/2) for d in lines],
                               (h[:, :2]/MAP).ravel(), (h[~self.tall, 2]+13)/5, [(h[self.houses.index(n), 2]-z)/e for n, (z, e) in EAVES.items() if n in self.houses], (w/self.loose).ravel(), rise.ravel()/RISE, solved(q[:7], [m for m in MARKS if m['name'] in SHARED]).ravel()/SOLVED])


def main(write):
    fit = Fit()
    p, d = fit.p, fit.dev[:7]
    print('x y z', p[:3].round(2), '±', d[:3].round(2), 'yaw tilt roll', p[3:6].round(5), '±', d[3:6].round(5), 'lens', round(np.degrees(2*np.arctan(SIZE[0]/2/p[6])), 3), '±', round(np.degrees(d[6]/p[6]), 3))
    off, walk, lines, *_ = fit.errors(fit.found.x)
    size = np.hypot(*np.r_[off, walk].T)
    print(f'{len(size)} marks in the fit, middle {np.median(size):.1f}, worst {size.max():.1f} px of 1500')
    # What is left when no house may move is the error of map and camera together.
    flat = project(p, np.c_[fit.plan, [fit.eaves[fit.houses[i]][0] for i in fit.of]], SIZE)[:, 0]-fit.seen[:, 0]
    print(f'the same across the picture with every house where the map has it: middle {np.median(abs(flat)):.1f}, worst {abs(flat).max():.1f}')
    for i, h in enumerate(fit.houses):
        print(f'  {h:36} eave {'%7.2f ± %.2f' % fit.eaves[h] if fit.tall[i] else '   not read   '}  moved {fit.moved[h].round(1).tolist()}  off', off[fit.of == i].round(1).tolist(), ' on the map', flat[fit.of == i].round(1).tolist())
    for n, w in zip(WALKS, walk):
        print(f'  {n:36}', w.round(1).tolist())
    for e, a in zip(EDGES, lines):
        print(f'  {e[0]:36}', a.round(1).tolist())
    print('never in the fit')
    away = []
    for n, (x, y, u) in HELD.items():
        miss = project(p, [[x, y, -10]], SIZE)[0, 0]-u
        away.append(abs(miss))
        print(f'  {n:44}{miss:6.1f} across')
    for m, miss in zip(MARKS, solved(p, MARKS)):
        if m['name'] not in SHARED:
            away.append(np.hypot(*miss))
        print(f"  Viewfinder, {m['name']:32}", miss.round(1).tolist(), 'in the fit' if m['name'] in SHARED else '')
    print(f'{len(away)} held back, middle {np.median(away):.1f}, worst {max(away):.1f} px of 1500')
    if write:
        file = DATA/'later/captions.json'
        captions = json.loads(file.read_text())
        captions['CT'].pop('lift', None)
        captions['CT']['pose'] = dict(cam=p[:3].round(3).tolist(), az=round(p[3]-np.pi/2+np.radians(32.5), 6), tilt=round(p[4], 6), roll=round(p[5], 6), fov=round(float(np.degrees(2*np.arctan(SIZE[0]/2/p[6]))), 4))
        file.write_text('{\n'+',\n'.join(f'{json.dumps(k)}: {json.dumps(c, ensure_ascii=False)}' for k, c in captions.items())+'\n}\n')
        later_photographs.recaption()


if __name__ == '__main__':
    main('--write' in sys.argv)
