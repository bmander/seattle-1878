"""Solve the cameras of DL, the view over Brooklyn from Denny Hall, and DM, the Latona Bridge.

    python3 -m seattle.fits.fit_brooklyn                both cameras, the bridge and the hotel beside it
    python3 -m seattle.fits.fit_brooklyn DENNY BRIDGE   the same, and both entries of the walk from the two scans

DL was taken from the belfry of Denny Hall, whose place is known to a few metres. It is held by
the shore of Portage Bay, the two ends of the Latona Bridge and a fence along the east side of
Fifteenth Avenue. Its scan is only 850 pixels wide.

DM looks along the bridge from the north. The line of the bridge is that of the present one,
from the plat of Latona to the foot of the hill at Eastlake. The camera gives what no map has: the width
of the deck, the height of the trusses, and the hotel at the head of the bridge with its size. It
stood on the ground of the model, 1.5 to 4 m above it. Without that it slides up to 80 m along its view.

Heights are those of the walk, in which Lake Union lies at -51.25. The records are in
data/later/records/north-shore.json and data/later/ground/, the models in src/later/landmarks/portage-bay.js.
"""
import json
import sys
from math import atan, degrees, radians
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares

from seattle.fits.fit_kikisoblu import entry, project, ray, spread
from seattle.paths import DATA, PUBLIC

ARTICLE = 'https://pauldorpat.com/2013/06/29/seattle-now-then-the-latona-bridge/'
SIZE = dict(DL=(850, 549), DM=(2000, 979))
LAKE = -51.25
# The axis of the bridge between the two shores.
SOUTH, NORTH = np.array([3413, 3664.]), np.array([3538, 3888.])
LONG = float(np.hypot(*(NORTH-SOUTH)))
ALONG = (NORTH-SOUTH)/LONG
WEST = np.array([-ALONG[1], ALONG[0]])
# Ground of the walk about the place where DM was taken: x, y, height, and the slope to the east and north.
HILL = (3495, 4060, -34.0, .059, .15)

# DL. The far shore of the bay: x and y of the line between water and land.
SHORE = [(0, 232.5), (100, 233), (187, 235.5), (287, 235.5), (425, 234.5), (445, 232.5), (470, 231)]
# The fence along Fifteenth Avenue, with the ground of the walk below it.
FENCE = {(420, 342.5): (4329.3, 3662.5, -16.92), (480, 345): (4339.8, 3678.5, -15.63), (540, 348.5): (4350.2, 3694.5, -14.32),
         (600, 353): (4360.7, 3710.5, -13.18), (650, 356.5): (4368.5, 3722.5, -12.4)}
BELFRY = (4650, 3698)
# The deck at its two ends and below those of the trusses: pixel, metres from the south end, height above the lake.
DECK = {'south end of the bridge': ((516, 216), 0, 9.4), 'south end of the trusses': ((608.5, 220), 107, 11.8),
        'north end of the trusses': ((651, 222.5), 151, 11.4), 'north end of the bridge': ((757, 232), LONG, 6.3)}
WATER = [(612, 231), (647, 232)]

# DM. Half the width of the deck, the height of the trusses, their ends, the deck at both, and near the ends of the bridge.
GUESS = dict(half=(4, 4), truss=(6.5, 3), south=(107, 4), north=(151, 4), at_south=(11.8, .5), at_north=(11.4, .5), shore=(6.3, 1), hill=(9.4, .8), near=(256.5, 6))
# The hotel: feet of three corners, the roof over the first two, and the ridge.
HOTEL = dict(nw=(1549, 757.5), ne=(1214, 735), sw=(1601, 746), eave=(615, 599), ridge=572.5)
FLAT = 2.9


def on(t, out, high):
    """A point of the bridge: metres from its south end, west of its axis and above the lake."""
    return [*(SOUTH+ALONG*t+WEST*out), LAKE+high]


def outline():
    """The shore of the bay south-west of the campus."""
    waters = json.loads((DATA/'grades.json').read_text())['outskirts']['lakes']['waters']
    ring = np.array(next(w['shore'] for w in waters if w['name'] == 'Lake Union'), float)
    points = np.concatenate([a+np.linspace(0, 1, 12)[:-1, None]*(b-a) for a, b in zip(ring, np.roll(ring, -1, 0))])
    x, y = points.T
    return points[(x > 3400) & (x < 3530) & (y > 2300) & (y < 3650)]


def crossing(p, points, x):
    """The point of a line that the camera sees at x."""
    seen = project(p, points, SIZE['DL'])
    ahead = (points[:, :2]-p[:2])@[np.cos(p[3]), np.sin(p[3])] > 0
    if not ahead.any():
        return points[0], np.array([0., 900.])
    points, seen = points[ahead], seen[ahead]
    order = np.argsort(seen[:, 0])
    points, seen = points[order], seen[order]
    return tuple(np.array([np.interp(x, seen[:, 0], v) for v in some.T]) for some in (points, seen))


def bridge(s):
    """What DM shows of the bridge: a point, its pixel and how well it can be read."""
    a, top, bay = s['half'], s['truss'], (s['north']-s['south'])/5
    n, m, h, k = s['north'], s['south'], s['at_north'], s['at_south']
    return {
        'west truss, north foot': (on(n, a, h), (950, 529.3), 1.5), 'west truss, south foot': (on(m, a, k), (1086.7, 527.3), 1.5),
        'west truss, north end of the chord': (on(n-bay, a, h+top), (976, 473.3), 1.5), 'west truss, south end of the chord': (on(m+bay, a, k+top), (1061.7, 471.7), 1.5),
        'east truss, north foot': (on(n, -a, h), (847.3, 523.3), 1.5), 'east truss, north end of the chord': (on(n-bay, -a, h+top), (871.7, 471.7), 1.5),
        'west truss, second post from the north': (on(n-2*bay, a, h+top), (1005, 472.3), 2), 'west truss, second post from the south': (on(m+2*bay, a, k+top), (1033.3, 472), 2),
        'water below the south foot': (on(m, a, 0), (1090.7, 622.7), 3), 'water below the north foot': (on(n, a, 0), (952, 643.3), 5),
        'west rail at the south shore': (on(0, a, s['hill']), (1360.7, 510.7), 4), 'west rail near the north shore': (on(s['near'], a, s['shore']), (227.5, 629), 5),
    }


def belfry():
    ring = outline()

    def misses(p):
        out = []
        for (x, y), t, high in DECK.values():
            (u, v), = project(p, on(t, 0, high), SIZE['DL'])
            out += [(u-x)/4, (v-y)/3]
        line = np.array([on(t, 0, 0) for t in np.linspace(0, LONG, 21)])
        out += [(crossing(p, line, x)[1][1]-y)/2 for x, y in WATER]
        out += [(crossing(p, np.c_[ring, np.full(len(ring), LAKE)], x)[1][1]-y)/2 for x, y in SHORE]
        fence = np.array(list(FENCE.values()))
        out += [(crossing(p, fence, x)[1][1]-y)/3 for x, y in FENCE]
        return np.r_[np.clip(out, -300, 300), (p[0]-BELFRY[0])/6, (p[1]-BELFRY[1])/6, (p[2]-30)/20, p[5]/.03]

    best = min((least_squares(misses, [*BELFRY, 35, radians(yaw), -.11, 0, 1200], x_scale=[1, 1, 1, .01, .01, .01, 20], loss='soft_l1') for yaw in (184, 188)), key=lambda t: t.cost)
    p = best.x
    seen = {name: (on(t, 0, high), pixel) for name, (pixel, t, high) in DECK.items()}
    line = np.array([on(t, 0, 0) for t in np.linspace(0, LONG, 21)])
    seen |= {f'water below the bridge {i+1}': (crossing(p, line, q[0])[0], q) for i, q in enumerate(WATER)}
    seen |= {f'far shore {i+1}': (crossing(p, np.c_[ring, np.full(len(ring), LAKE)], q[0])[0], q) for i, q in enumerate(SHORE) if q[0]}
    seen |= {f'fence on Fifteenth {i+1}': (crossing(p, np.array(list(FENCE.values())), q[0])[0], q) for i, q in enumerate(FENCE)}
    return p, seen, spread(best)


def shore():
    x, y, z, east, north = HILL
    size = SIZE['DM']
    guess = list(GUESS.values())

    def misses(q):
        p, made = q[:7], bridge(dict(zip(GUESS, q[7:])))
        out = [(e/w) for (at, pixel, w) in made.values() for e in project(p, at, size)[0]-pixel]
        ground = z+east*(p[0]-x)+north*(p[1]-y)
        return np.r_[np.clip(out, -1e4, 1e4), [(v-a)/b for v, (a, b) in zip(q[7:], guess)], p[5]/.02, (p[2]-ground-2.5)/1.5]

    starts = [np.r_[a, b, -32, np.arctan2(3776-b, 3475-a), -.05, 0, f, [g for g, _ in guess]] for a, b in ((3480, 4060), (3420, 4080), (3460, 4100)) for f in (2200, 3000)]
    best = min((least_squares(misses, s, x_scale=np.r_[5, 5, 1, .02, .02, .01, 50, [w for _, w in guess]], loss='soft_l1', max_nfev=400) for s in starts), key=lambda t: t.cost)
    return best.x[:7], dict(zip(GUESS, best.x[7:])), spread(best)


def hotel(p):
    """Its place, size and turn on flat ground FLAT above the lake, and the height of its eaves and ridge there."""
    size = SIZE['DM']

    def land(pixel):
        d = ray(p, pixel, size)
        return p[:3]+d*(LAKE+FLAT-p[2])/d[2]

    def rise(at, y):
        d = ray(p, (project(p, at, size)[0, 0], y), size)
        return p[2]+d[2]*np.hypot(*(at-p[:3])[:2])/np.hypot(*d[:2])-at[2]
    nw, ne, sw = (land(HOTEL[k]) for k in ('nw', 'ne', 'sw'))
    wide, deep = np.hypot(*(ne-nw)[:2]), np.hypot(*(sw-nw)[:2])
    return dict(middle=((ne+sw)/2)[:2], wide=wide, deep=deep, turn=degrees(np.arctan2(*(ne-nw)[1::-1])),
                eaves=(rise(nw, HOTEL['eave'][0]), rise(ne, HOTEL['eave'][1])), ridge=rise((ne+sw)/2, HOTEL['ridge']))


WORDS = dict(
    DL=dict(title='Brooklyn and Portage Bay from Denny Hall', dated='about 1896', library='from Paul Dorpat',
            notes='The new university on its hill looks south-west over Brooklyn, now the University District, soon after Denny Hall was built. The Latona Bridge crosses the narrows about where the '
                  'Ship Canal Bridge is now, and Lake Union lies behind it. The fence across the middle runs along Fifteenth Avenue. The walk ends in 1893 and shows that year, without the hall, the fence and '
                  'the paths of the campus. The houses were placed from this picture, so they fit by themselves. Those far from the camera are good to some 20 metres. Which of them stood by 1893 is a guess.'),
    DM=dict(title='The Latona Bridge', dated='before July 1891', library='Ron Edge · from Paul Dorpat',
            notes='The bridge from Latona to the foot of Capitol Hill was dedicated on 1 July 1891. There is no wire for the electric cars on it yet. Ron Edge lent this print to Paul Dorpat. The large house may have been a hotel, '
                  'and washing hangs beside it. The heights of the bridge and the place and size of the house were measured from this picture, so they fit by themselves. The camera stood near the present Northeast 40th Street, good to about 20 metres.'),
)


def main():
    p, seen, sd = belfry()
    print('DL camera', np.round(p[:3], 1), '±', np.round(sd[:3], 1), 'field', round(degrees(2*atan(425/p[6])), 1))
    q, s, t = shore()
    print('DM camera', np.round(q[:3], 1), '±', np.round(t[:3], 1), 'field', round(degrees(2*atan(1000/q[6])), 1))
    print('bridge', {k: f'{v:.1f} ± {e:.1f}' for (k, v), e in zip(s.items(), t[7:])}, 'of', round(LONG, 1))
    print('hotel', {k: np.round(v, 1).tolist() for k, v in hotel(q).items()})
    rows = dict(DL=entry('DL', p, seen, size=SIZE['DL'], source=ARTICLE, first=-1101, **WORDS['DL']),
                DM=entry('DM', q, {k: v[:2] for k, v in bridge(s).items()}, size=SIZE['DM'], source=ARTICLE, first=-1201, **WORDS['DM']))
    for k, row in rows.items():
        print(k, 'error at 900 wide', row['rms'], [m['err'] for m in row['marks']])
    if len(sys.argv) < 3:
        return
    from PIL import Image
    for (k, row), scan in zip(rows.items(), sys.argv[1:]):
        with Image.open(Path(scan)) as im:
            assert im.size == SIZE[k], im.size
            im = im.convert('RGB')
            im.save(PUBLIC/f'survey/later/{k}.jpg', quality=88, optimize=True)
            row['size'] = im.size
            im.thumbnail((248, 170))
            im.save(PUBLIC/f'survey/thumb/{k}.jpg', quality=78)
    path = DATA/'later/photographs.json'
    photos = [r for r in json.loads(path.read_text())['photos'] if r['letter'] not in rows]+list(rows.values())
    path.write_text('{"photos": [\n'+',\n'.join('  '+json.dumps(r, ensure_ascii=False) for r in photos)+'\n]}\n')


if __name__ == '__main__':
    main()
