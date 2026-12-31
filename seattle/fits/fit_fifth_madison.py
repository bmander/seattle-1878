"""The camera of the photograph of the row at the south-east corner of Fifth and Madison, and the sizes of the row.

    python3 -m seattle.fits.fit_fifth_madison            the solution
    python3 -m seattle.fits.fit_fifth_madison FOLDER     the same, and the entry KI of the walk

KI looks from the north-west corner of the crossing, along Fifth to the south. FOLDER holds the scan of Paul Dorpat as
ki.jpg (1600 px wide). The plan comes from the Sanborn map of 1893 and each line may stray as far as its freedom below. The
heights are free. They hang on the eye, which stands a man's height over the west walk of Fifth in the scene. The plate was
cropped, so the height of the place the lens points to is solved too."""
import json
import sys
from math import atan2
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares

from seattle.free_camera import entry, project, spread, tied
from seattle.paths import DATA, PUBLIC

SIZE = (1600, 1053)
EYE = (3.45, .3)
TURN = -.0192  # The row stands 1.1 degrees off the grid, as Fifth does.

# Metres. `u` runs south along the front from the north-west corner, `v` east into the row, z are elevations of the scene.
HOUSE = dict(
    x=(90.75, .25), y=(-239.8, .25), long=(36.5, .5), deep=(17.05, .3),
    # The bays on Madison: near and far ends from the front, and how far they stand out.
    near0=(1.6, .3), near1=(4.7, .3), far0=(10.8, .3), far1=(14.1, .3), out=(.5, .3),
    # The bay of the corner house on Fifth. The four others stand `step` apart and are alike: a bay, and a porch beside it.
    a0=(3, .8), a1=(5.7, .8), first=(7.8, .5), step=(7.33, .15), wide=(2.7, .4), bay=(.5, .3),
    # The porches: north and south post, how far out, the overhang of the gable, its foot and peak, the floor and the beam.
    post_n=(3.3, .8), post_s=(6.3, .8), porch=(1.6, .3), lip=(.3, .2), gable_foot=(7.1, 3), gable=(8.3, 3), floor=(4, 3), beam=(6.7, 3),
    # The landing before each porch, its belt and the top of its boards. The stair goes down from it to the north.
    land_n=(4.5, 1), land_s=(6.4, 1), land=(2.7, .4), belt=(3.8, 3), board=(4.7, 3), stair=(2, 1),
    over=(.75, .3), inset=(1.5, 1), foot=(4, 3), frieze=(10, 3), eave=(11, 3), roof=(13, 3), peak=(13, 3), front_peak=(13, 3), crest=(13.6, 3), sill=(8, 3), base=(7.2, 3),
)


def place(s, u, v, z):
    """A point of the row in the scene."""
    return s['x']+v*np.cos(TURN)+u*np.sin(TURN), s['y']+v*np.sin(TURN)-u*np.cos(TURN), z


def marks(s):
    """Name, place, pixel."""
    p = lambda u, v, z: place(s, u, v, s[z])
    o, i, b, n, L, D = s['over'], s['inset'], s['bay'], s['out'], s['long'], s['deep']
    rows = [
        ('north-west corner, foot of the frieze', p(0, 0, 'frieze'), (941, 349)),
        ('north-west corner, foot of the boards', p(0, 0, 'foot'), (941, 692)),
        ('north-east corner, foot of the frieze', p(0, D, 'frieze'), (261, 411)),
        ('south-west corner, foot of the frieze', p(L, 0, 'frieze'), (1497, 499)),
        ('north-west corner of the eave', p(-o, -o, 'eave'), (955, 297)),
        ('north-east corner of the eave', p(-o, D+o, 'eave'), (233, 370)),
        ('south-west corner of the eave', p(L+o, -o, 'eave'), (1508, 475)),
        ('north-west corner of the roof', p(i, i, 'roof'), (925, 232)),
        ('finial at the corner of the cresting', p(i, i, 'crest'), (925, 186)),
        ('near bay on Madison, peak', p(-n-.25, (s['near0']+s['near1'])/2, 'peak'), (793.5, 229)),
        ('far bay on Madison, peak', p(-n-.25, (s['far0']+s['far1'])/2, 'peak'), (435.5, 279)),
        ('near bay on Madison, foot, west', p(-n, s['near0'], 'base'), (873, 492)),
        ('near bay on Madison, foot, east', p(-n, s['near1'], 'base'), (735, 501)),
        ('near bay on Madison, sill, west', p(-n, s['near0'], 'sill'), (873, 455)),
        ('near bay on Madison, sill, east', p(-n, s['near1'], 'sill'), (735, 462)),
        ('near bay on Madison, west side against the wall', p(0, s['near0'], 'frieze'), (881.5, None)),
        ('far bay on Madison, west side against the wall', p(0, s['far0'], 'frieze'), (508, None)),
        ('far bay on Madison, sill, west', p(-n, s['far0'], 'sill'), (500, 481)),
        ('far bay on Madison, sill, east', p(-n, s['far1'], 'sill'), (385, 488)),
    ]
    south = lambda k, name=None: s['first']+s['step']*k+(s[name] if name else 0)
    g, h, l = -s['porch'], -s['porch']-s['lip'], -s['land']
    for k, (side, west, east, top) in enumerate(((1014.5, 1024, 1086, (1070.5, 266)), (1117, 1128, 1178.5, (1166.5, 302)), (1242, 1253, 1291, (1282, 344)),
                                                 (1343, 1353, 1386, (1382, 382)), (1427, 1437, 1462.5, (1459.5, 410.5)))):
        u0, u1 = (s['a0'], s['a1']) if not k else (south(k-1), south(k-1, 'wide'))
        rows += [(f'bay {k+1} on Fifth, against the wall', p(u0, 0, 'frieze'), (side, None)), (f'bay {k+1} on Fifth, north edge', p(u0, -b, 'frieze'), (west, None)),
                 (f'bay {k+1} on Fifth, south edge', p(u1, -b, 'frieze'), (east, None)), (f'bay {k+1} on Fifth, peak', p((u0+u1)/2, -b-.25, 'front_peak'), top)]
    for k, (north, far, peak, left, right, floor, beam) in enumerate(((1246, 1296, (1279, 507), (1253, 553), (1306, 563), (1267, 692), (1270, 573)), (1352, 1395, (1384, 528), (1359, 570.5), (1403, 580), (1364, 698), (1373, 588.5)),
                                                                      (1442, 1476, (1467, 547), (1447, 586), (1487, 592.5), (1452, 701), (1458, 600.5)), (1515.5, 1545, (1538, 561), (1520, 596), (1553, 602.5), (1525, 704), (1530, 610)))):
        u0, u1 = south(k, 'post_n'), south(k, 'post_s')
        rows += [(f'porch {k+2}, north post', p(u0, g, 'floor'), (north, None)), (f'porch {k+2}, south post', p(u1, g, 'floor'), (far, None)), (f'porch {k+2}, peak of the gable', p((u0+u1)/2, h, 'gable'), peak),
                 (f'porch {k+2}, foot of the gable, north', p(u0-s['lip'], h, 'gable_foot'), left), (f'porch {k+2}, foot of the gable, south', p(u1+s['lip'], h, 'gable_foot'), right),
                 (f'porch {k+2}, floor', p(u0+1, g, 'floor'), (None, floor[1])), (f'porch {k+2}, beam', p((u0+u1)/2, g, 'beam'), (None, beam[1]))]
    for k, (north, far, belt, board) in enumerate(((1298, 1330, 701, 662), (1400, 1427, None, None), (1486.5, 1508, 703, 673), (1556, 1576, 704, 676))):
        u0, u1 = south(k, 'land_n'), south(k, 'land_s')
        rows += [(f'landing {k+2}, north edge', p(u0, l, 'belt'), (north, None)), (f'landing {k+2}, south edge', p(u1, l, 'belt'), (far, None)),
                 (f'landing {k+2}, belt', p((u0+u1)/2, l, 'belt'), (None, belt)), (f'landing {k+2}, top of the boards', p((u0+u1)/2, l, 'board'), (None, board))]
    rows += [(f'stair {k+2}, foot', p(south(k, 'land_n')-s['stair'], l, 'belt'), (x, None)) for k, x in ((2, 1461), (3, 1534))]
    return rows


def parts(q):
    """The sizes, how far each mark is off, and everything that the solution keeps small."""
    s, tie = tied(q[8:], HOUSE)
    rows = marks(s)
    seen = np.array([[np.nan if c is None else c for c in r[2]] for r in rows], float)
    d = np.nan_to_num(project(q[:7], np.array([r[1] for r in rows], float), SIZE, (.5, q[7]))-seen)
    return s, rows, d, np.r_[d.ravel(), q[4]/.01, q[5]/.01, (q[2]-EYE[0])/EYE[1], tie]


def solve():
    found = []
    for x, y in ((70, -200),):
        for f in (1800, 2400):
            start = [x, y, EYE[0], atan2(-245-y, 92-x), 0, 0, f, .6, *[a for a, _ in HOUSE.values()]]
            found.append(least_squares(lambda q: parts(q)[-1], start, loss='soft_l1', x_scale='jac', max_nfev=800))
    return min(found, key=lambda t: t.cost)


WORDS = dict(
    title='The row at Fifth and Madison', dated='about fall 1889', library='Lawton Gowey, from Paul Dorpat',
    source='https://pauldorpat.com/2012/03/24/seattle-now-then-row-houses-on-5th/',
    notes='South on Fifth through the crossing with Madison. The five houses, 912 to 922 Fifth, are new. Behind them the Rainier Hotel still has the scaffolds of its builders. '
          'The white ladders hold young trees. The heaps of earth may come from the work on the cable railway in Madison, which opened in 1890.',
)


def write(best, folder):
    """The picture and its entry in the walk."""
    from PIL import Image
    _, rows, _, _ = parts(best.x)
    path = DATA/'later/photographs.json'
    photos = [q for q in json.loads(path.read_text())['photos'] if q['letter'] != 'KI']
    first = min(m['i'] for q in photos for m in q['marks'])
    q = entry('KI', best.x[:7], {m[0]: (m[1], m[2]) for m in rows if None not in m[2]}, size=SIZE, first=first//100*100-1, centre=(.5, best.x[7]), **WORDS)
    with Image.open(folder/'ki.jpg') as im:
        im = im.convert('RGB')
        im.save(PUBLIC/'survey/later/KI.jpg', quality=88, optimize=True)
        q['size'] = im.size
        im.thumbnail((248, 170))
        im.save(PUBLIC/'survey/thumb/KI.jpg', quality=78)
    path.write_text('{"photos": [\n'+',\n'.join('  '+json.dumps(p, ensure_ascii=False) for p in [*photos, q])+'\n]}\n')
    print('KI', q['rms'], 'px at 900 wide')


def main():
    best = solve()
    s, rows, d, _ = parts(best.x)
    sd = spread(best)
    print(best.x[:8].round(4).tolist(), f'rms {np.sqrt((d**2).mean()):.2f} px')
    print('spread of the camera', sd[:8].round(4).tolist())
    for m, e in zip(rows, d):
        print(f'   {m[0]:45s}', e.round(1).tolist())
    print({k: (round(float(v), 2), round(float(e), 2)) for (k, v), e in zip(s.items(), sd[8:])})
    if len(sys.argv) > 1:
        write(best, Path(sys.argv[1]))


if __name__ == '__main__':
    main()
