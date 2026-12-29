"""Solve the cameras of DL, the view over Brooklyn from Denny Hall, and DM, the Latona Bridge.

These are the first solutions. fit_brooklyn_1908.py goes on from them, and what it writes is in the data. Do not run the
two commands below that write, or they put the old cameras and houses back.

    python3 -m seattle.fits.fit_brooklyn                both cameras, the bridge and the hotel beside it
    python3 -m seattle.fits.fit_brooklyn DENNY BRIDGE   the same, and both entries of the walk from the two scans

    python3 -m seattle.fits.fit_brooklyn houses         the houses of DL, into the records of the north shore

DL was taken from the belfry of Denny Hall, whose place is known to a few metres. It is held by
the shores of Portage Bay and Lake Union, the skyline of Queen Anne Hill, Duwamish Head far behind,
and a fence along the east side of Fifteenth Avenue. Its scan is only 850 pixels wide. The bridge is
not used, since its span has no other source. A first solution took the place where its trestle leaves
the land for the shore. That made the lens a quarter too short and Queen Anne Hill too low.

DM looks along the bridge from the north. The line of the bridge is that of the present one,
from the plat of Latona to the foot of the hill at Eastlake. The camera gives what no map has: the width
of the deck, the height of the trusses, and the hotel at the head of the bridge with its size. It
stood on the ground of the model, 1.5 to 4 m above it. Without that it slides up to 80 m along its view.

Heights are those of the walk, in which Lake Union lies at -51.25. The records are in
data/later/records/north-shore.json and data/later/ground/, the models in src/later/landmarks/portage-bay.js.
"""
import json
import re
import sys
from math import atan, degrees, radians
from pathlib import Path

import numpy as np
import shapely
from scipy.interpolate import RegularGridInterpolator
from scipy.optimize import least_squares
from shapely import affinity

from seattle import later
from seattle.free_camera import entry, project, ray, spread
from seattle.grades import TIDE
from seattle.houses import shore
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

# DL. Lines between water and land, x and y: the far shore of Portage Bay, its near shore, where brush hides the
# edge of the water, the far shore of Lake Union, and the shore from the point of the later gas works to Latona.
FAR = [(100, 233), (187, 235.5), (287, 235.5), (425, 234.5), (445, 232.5), (470, 231)]
NEAR = [(20, 263), (60, 263), (120, 261.5), (170, 261), (300, 258.5), (380, 258.5), (450, 261), (520, 261), (560, 260), (600, 258)]
WEST_SHORE = [(90, 157.5), (170, 159), (250, 160.7), (330, 162), (420, 163)]
LATONA = [(420, 176), (470, 177.5), (520, 181), (570, 184), (620, 187), (670, 190.5), (720, 193)]
# The skyline of Queen Anne Hill, and where the nearer of the far ridges ends on the left, at Duwamish Head.
SKYLINE = [(175, 119.5), (200, 116.5), (240, 112), (265, 107.5), (300, 104.5), (340, 102.5), (400, 103.5), (450, 105), (500, 106), (550, 106.5),
           (600, 107.5), (650, 109), (700, 110), (740, 111)]
HEAD = 97
# The point of the later gas works, and the land at the south end of the bridge, both at the water.
POINT, LANDING = ((402, 174), (2208, 3421)), ((554, 224), tuple(SOUTH))
# The fence along Fifteenth Avenue, with the ground of the walk below it.
FENCE = {(420, 342.5): (4329.3, 3662.5, -16.92), (480, 345): (4339.8, 3678.5, -15.63), (540, 348.5): (4350.2, 3694.5, -14.32),
         (600, 353): (4360.7, 3710.5, -13.18), (650, 356.5): (4368.5, 3722.5, -12.4)}
BELFRY = (4650, 3698)
BEND = 14700000  # as in src/outland.js

# DM. Half the width of the deck, the height of the trusses, their ends, the deck at both, and near the ends of the bridge.
GUESS = dict(half=(4, 4), truss=(6.5, 3), south=(107, 4), north=(151, 4), at_south=(11.8, .5), at_north=(11.4, .5), shore=(6.3, 1), hill=(9.4, .8), near=(256.5, 6))
# The hotel: feet of three corners, the roof over the first two, and the ridge.
HOTEL = dict(nw=(1549, 757.5), ne=(1214, 735), sw=(1601, 746), eave=(615, 599), ridge=572.5)
FLAT = 2.9


# The houses of DL: the middle of the foot, then the width, the depth, the wall and the rise of the roof as
# they would show face on, in pixels.
HOUSES = '''
NS1012 270 263.4 13.6 11.9 6.0 5.8
NS1215 574 323.2 23.2 52.5 16.4 10.3
NS1216 484 320.7 32.7 34.3 17.8 -
NS1217 550 295.2 26.3 39.4 7.6 12.6
NS1218 741 254.1 16.3 23.7 11.9 7.7
NS1219 647 257.1 22.2 16.4 11.7 7.1
NS1220 144 279.7 13.6 26.9 14.0 -
NS1221 75 281.0 17.0 21.7 14.1 -
NS1222 561 281.7 21.1 24.6 8.1 9.0
NS1223 26 307.8 24.6 27.2 8.6 6.9
NS1224 173 280.7 17.9 18.9 5.8 5.1
NS1226 760 294.7 15.4 39.7 9.2 7.4
NS1227 199 275.9 14.8 16.7 8.2 6.4
NS1228 414 283.9 20.7 17.8 10.2 9.4
NS1229 703 249.5 12.6 15.8 9.2 9.2
NS1230 799 302.6 32.6 27.7 15.2 15.5
NS1231 817 255.5 14.4 16.0 7.0 6.1
NS1232 535 287.8 14.3 27.6 9.1 10.3
NS1233 488 287.5 15.1 24.5 7.2 7.0
NS1234 723 300.2 19.3 23.0 6.6 13.5
NS1235 799 259.4 17.6 15.0 7.0 5.8
NS1236 388 330.8 22.4 23.8 12.7 17.1
NS1237 746 280.5 13.3 12.1 13.7 -
NS1238 763 255.8 10.1 9.8 8.1 3.9
NS1239 765 281.5 8.8 16.8 8.4 1.9
NS1240 610 273.4 12.5 10.0 6.3 9.0
NS1241 509 275.3 13.4 11.3 8.8 -
NS1242 496 272.3 13.5 11.4 5.3 6.1
NS1243 637 297.1 21.1 17.8 9.9 7.9
NS1244 435 280.3 8.9 11.6 11.4 6.5
NS1245 141 312.6 15.2 11.1 9.8 7.7
NS1246 641 275.1 10.0 8.4 6.9 2.7
NS1247 82 315.2 12.7 11.4 10.4 7.8
NS1248 624 273.6 8.9 8.1 6.7 5.0
NS1249 105 302.6 6.3 14.1 6.7 4.4
NS1250 280 290.2 12.6 10.7 6.2 6.0
NS1251 419 329.5 34.7 8.0 12.7 5.7
NS1252 292 292.2 12.6 10.6 7.1 6.0
NS1253 827 313.3 9.8 11.0 7.0 4.0
NS1254 720 339.2 15.7 9.4 10.5 4.5
NS1255 455 336.7 18.6 8.6 8.2 3.9
'''


def on(t, out, high):
    """A point of the bridge: metres from its south end, west of its axis and above the lake."""
    return [*(SOUTH+ALONG*t+WEST*out), LAKE+high]


def relief():
    """The ground beyond the town as the walk draws it, by x and y."""
    x, y, h = shore()
    grid = RegularGridInterpolator((y, x), np.nan_to_num(h, nan=-60), bounds_error=False, fill_value=-60)
    return lambda a, b: grid((b, a))+TIDE-(a*a+b*b)/BEND


def shores():
    """Pieces of the shore of the lake by name, as points a few metres apart."""
    waters = json.loads((DATA/'grades.json').read_text())['outskirts']['lakes']['waters']
    ring = np.array(next(w['shore'] for w in waters if w['name'] == 'Lake Union'), float)
    points = np.concatenate([a+np.linspace(0, 1, 12)[:-1, None]*(b-a) for a, b in zip(ring, np.roll(ring, -1, 0))])
    x, y = points.T
    pick = dict(far=(x > 3380) & (x < 3530) & (y > 2300) & (y < 3680), near=(x > 3500) & (y > 2600) & (y < 3990),
                west=(x < 1560) & (y > 1700) & (y < 4300), latona=(x > 1960) & (x < 3000) & (y > 3400) & (y < 3920))
    return np.c_[points, np.full(len(points), LAKE)], pick


def crossing(p, line, held, xs):
    """Points of a shore that the camera sees at each x, the nearest where there are several."""
    seen, found = project(p, line, SIZE['DL']), []
    held = held & ((line[:, :2]-p[:2])@[np.cos(p[3]), np.sin(p[3])] > 200)
    a, b = seen[:-1, 0], seen[1:, 0]
    for x in xs:
        i = np.flatnonzero(held[:-1] & held[1:] & ((a-x)*(b-x) <= 0) & (a != b))
        if not len(i):
            found.append(([np.nan]*3, np.nan))
            continue
        t = (x-a[i])/(b[i]-a[i])
        y = seen[i, 1]+t*(seen[i+1, 1]-seen[i, 1])
        k = y.argmax()
        found.append((line[i[k]]+t[k]*(line[i[k]+1]-line[i[k]]), y[k]))
    return np.array([f[0] for f in found]), np.array([f[1] for f in found])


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
    """The camera of DL, the points it is held by, and its expected errors."""
    land, (line, pick), size = relief(), shores(), SIZE['DL']
    away, turns = np.arange(1500, 9000, 25), np.linspace(-.4, .4, 260)
    # Duwamish Head and the bluff behind it, above the beach.
    x, y = [k.ravel() for k in np.meshgrid(np.arange(-6400, -3500, 50.), np.arange(-500, 2500, 50.))]
    bluff = np.c_[x, y, land(x, y)]
    bluff = bluff[bluff[:, 2] > TIDE+35]
    fence, edge = np.array(list(FENCE.values())), {'far': FAR, 'near': NEAR, 'west': WEST_SHORE, 'latona': LATONA}

    def hill(p, trees):
        yaw = p[3]+turns
        x, y = p[0]+np.outer(np.cos(yaw), away), p[1]+np.outer(np.sin(yaw), away)
        slope = (land(x, y)-p[2])/away
        k = slope.argmax(1)
        i = np.arange(len(k))
        at = np.c_[x[i, k], y[i, k], p[2]+slope[i, k]*away[k]+trees]
        seen = project(p, at, size)
        order = np.argsort(seen[:, 0])
        return [np.array([np.interp([u for u, _ in SKYLINE], seen[order, 0], v[order]) for v in some.T]).T for some in (at, seen)]

    def misses(q):
        """Unknown beside the camera: the height of trees on the hill, and of the brush at the near shore."""
        p, trees, brush = q[:7], *q[7:]
        out = []
        for (name, picks), good in zip(edge.items(), (2, 4, 2, 3)):
            seen = crossing(p, line, pick[name], [u for u, _ in picks])[1]-[v for _, v in picks]
            out += [np.nan_to_num(seen-(brush*p[6]/900 if name == 'near' else 0), nan=60)/good]
        out += [(hill(p, trees)[1][:, 1]-[v for _, v in SKYLINE])/3, [(project(p, bluff, size)[:, 0].max()-HEAD)/8]]
        out += [(project(p, [*at, LAKE], size)[0]-pixel)/good for (pixel, at), good in ((POINT, 12), (LANDING, 8))]
        seen = project(p, fence, size)
        out += [[(np.interp(u, seen[:, 0], seen[:, 1])-v)/4 for u, v in FENCE]]
        return np.r_[np.concatenate(out), (p[0]-BELFRY[0])/6, (p[1]-BELFRY[1])/6, (p[2]-33)/10, p[5]/.03, (trees-6)/6, (brush-3)/2]

    best = min((least_squares(misses, [*BELFRY, 33, radians(yaw), -.095, 0, f, 6, 3], x_scale=[1, 1, 1, .01, .01, .01, 20, 3, 1], diff_step=1e-5, loss='soft_l1', max_nfev=80)
                for yaw in (-173.3, -174.3) for f in (1200, 1500, 1700)), key=lambda t: t.cost)
    p, trees, brush = best.x[:7], *best.x[7:]
    seen = {}
    for name, picks, words in (('far', FAR, 'far shore of Portage Bay'), ('west', WEST_SHORE, 'far shore of Lake Union'), ('latona', LATONA, 'shore west of Latona')):
        at = crossing(p, line, pick[name], [u for u, _ in picks])[0]
        seen |= {f'{words} {i+1}': (a, q) for i, (a, q) in enumerate(zip(at, picks))}
    seen |= {f'skyline of Queen Anne Hill {i+1}': (a, q) for i, (a, q) in enumerate(zip(hill(p, trees)[0], SKYLINE)) if i % 2}
    seen |= {'point of the later gas works': ([*POINT[1], LAKE], POINT[0]), 'land at the south end of the bridge': ([*LANDING[1], LAKE], LANDING[0])}
    u = project(p, fence, size)[:, 0]
    seen |= {f'fence on Fifteenth {i+1}': (np.array([np.interp(q[0], u, v) for v in fence.T]), q) for i, q in enumerate(FENCE)}
    print('DL trees on the hill', round(trees, 1), 'brush at the shore', round(brush, 1))
    return p, seen, spread(best)


def bridge_camera():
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


def houses():
    """Every house on the ground of the walk along its line of sight, beside the streets and the railway and on dry land."""
    p, land, (line, pick) = belfry()[0], relief(), shores()
    bay = shapely.Polygon(line[:, :2])
    lay = lambda name: json.loads((DATA/f'later/ground/{name}.json').read_text())
    ways = [shapely.LineString(np.array(r['line'])[:, :2]).buffer(r.get('width', 5)/2+1) for name in ('streets', 'railways') for r in lay(name)
            if r.get('line') and any(3500 < x < 4700 and 3200 < y < 4300 for x, y, *_ in r['line'])]
    taken, rows = shapely.union_all([*ways, bay.buffer(3)]), later.read('north-shore')
    index, away, shifts = {r['id']: r for r in rows}, np.arange(200, 1100, .5), {}
    for text in HOUSES.strip().splitlines():
        i, u, v, *sizes = text.split()
        way = ray(p, (float(u), float(v)), SIZE['DL'])
        way /= np.hypot(*way[:2])
        at = p[:3]+away[:, None]*way
        under = at[:, 2] < land(at[:, 0], at[:, 1])
        k = int(under.argmax()) if under.any() else len(away)-1
        r, best = index[i], None
        # The nearest free place on the line of sight, before or behind.
        for n in sorted(range(len(away)), key=lambda n: abs(n-k)):
            w, d, wall, rise = (None if s == '-' else float(s)*away[n]/p[6] for s in sizes)
            box = affinity.translate(affinity.rotate(shapely.box(-w/2, -d/2, w/2, d/2), r['turn'], origin=(0, 0)), *at[n, :2])
            if not box.intersects(taken):
                best = n
                break
        far, taken = away[best], taken.union(box.buffer(.5))
        shifts[i] = round(float(far-away[k]), 1)
        r.update(at=at[best, :2].round(1).tolist(), size=[round(w, 1), round(d, 1)], **{name: round(v, 1) for name, v in (('wall', wall), ('rise', rise)) if v})
        r['why'] = re.sub(r'\d+ m from the camera\. Good to some \d+ m', f'{round(far, -1):.0f} m from the camera. Good to some {10 if far < 450 else 15 if far < 650 else 25} m', r['why'])
    later.save('north-shore', rows)
    print(len(shifts), 'houses. Moved along the line of sight to a free place:', {i: v for i, v in shifts.items() if abs(v) >= 1})


WORDS = dict(
    DL=dict(title='Brooklyn and Portage Bay from Denny Hall', dated='about 1896', library='from Paul Dorpat',
            notes='The new university on its hill looks south-west over Brooklyn, now the University District, soon after Denny Hall was built. The Latona Bridge crosses the narrows about where the '
                  'Ship Canal Bridge is now. Lake Union and Queen Anne Hill lie behind it. The fence across the middle runs along Fifteenth Avenue. The timeline ends in 1893 and shows that year, without the hall, the fence and '
                  'the paths of the campus. The houses were placed from this picture, so they fit by themselves. Those far from the camera are good to some 25 metres. Which of them stood by 1893 is a guess. The bridge of the scene is not in its place here: its span stands about 60 metres too far north.'),
    DM=dict(title='The Latona Bridge', dated='before July 1891', library='Ron Edge · from Paul Dorpat',
            notes='The bridge from Latona to the foot of Capitol Hill was dedicated on 1 July 1891. There is no wire for the electric cars on it yet. Ron Edge lent this print to Paul Dorpat. The large house may have been a hotel, '
                  'and washing hangs beside it. The heights of the bridge and the place and size of the house were measured from this picture, so they fit by themselves. The camera stood near the present Northeast 40th Street, good to about 20 metres.'),
)


def main():
    if sys.argv[1:] == ['houses']:
        return houses()
    p, seen, sd = belfry()
    print('DL camera', np.round(p[:3], 1), '±', np.round(sd[:3], 1), 'field', round(degrees(2*atan(425/p[6])), 1))
    q, s, t = bridge_camera()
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
