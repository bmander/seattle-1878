"""The first street car, EB, with the Occidental Hotel of 1884 beside it.

    python3 -m seattle.fits.fit_first_street_car          the cameras of EB and DZ, the hotel, how far each point is off, 10 s
    python3 -m seattle.fits.fit_first_street_car write    the same, and the entries EB and DZ of data/later/photographs.json

fit_yesler_leary.py solves both cameras from the Yesler-Leary Building alone. That is far from them and covers
little of the plate, so they could slide along the line of sight: EB stood 16 m too near to it. The hotel fills the
other half of both pictures. Here its Mill Street front holds them too. DX, ED and EA see its west end from the
other side with cameras that are well known, and CC its east end. They keep it from sliding with the two. The
Yesler-Leary Building and those four cameras stay as they are.

Three things from outside the pictures set the size of what is near: the 66 feet of Mill Street on the map, the
height of a man with a hat, 1.8 m, and a light pull towards the open street. The map of 1884 has the right length for
the hotel but draws it 5 m too far south.

EB still ends 2 to 3 m behind the two lines of the lots at the corner, and no weight on the pull brings it out.
All the ground that it shows is street and walk. So the camera seems to have stood on the lot.
"""
import json
import sys
from math import cos, degrees, radians, sin
from types import SimpleNamespace

import numpy as np
from scipy.optimize import least_squares

from seattle.fits import fit_yesler_leary as leary
from seattle.free_camera import axes, entry, spread
from seattle.paths import DATA

# The Yesler-Leary Building as fit_yesler_leary prints it, before fit_mill_street turned it by 0.8 degrees. The two
# cameras here are held by the hotel as well and were not turned with it.
LEARY = SimpleNamespace(
    px=-329.506, py=-588.846, mill=148.731, front=90.611, m1=13.262, m2=23.086, f1=12.268, f2=25.016, end=33.584, half=1.161, base=2.412, halff=1.055,
    basef=2.435, out=1.227, stand=0.318, hx=1.576, hy=1.075, gm=5.477, gf=3.057, head=-46.463, west=26.447, wall=26.692, depth=29.387, ox=-331.835,
    oy=-586.628, r=1.579, phi=-66.784, near=45.997, far=89.433, ek=0.749, eb=0.223, es=0.221, foot=-51.5, floor=-50.28, sill=-44.607, belt=-40.153,
    cornice=-35.162, eave=-32.122, re=1.889, ring=-26.898, rr=0.424, cap=-25.68, rc=0.575, ball=-22.686, star=-20.702)
# Metres, guess and freedom. hx, hy is the corner of the Mill Street front and the narrow west end, mill the bearing
# of that front, tip and james the bearings of the west end and of the James Street front, wide the west end.
# Distances along Mill Street count from hx, hy: p1 to p5 the east edges of the strips of quoins, w1 to w8 the west
# jambs of the windows between them, a, b and c the middles of the oriels, `half` of one and `out` of all.
# The saloon stands across Second Street, its corner at sx, sy. `west` and `east` are the curbs of the two walks along
# Second Street, metres east of the saloon, `north` the curb of the walk with the camera, metres out from the line
# of the saloon. Second Street is 66 feet wide on the map, `level` is how much higher that walk lies at its
# corner, and `fall` how much it drops for each metre south.
GUESS = dict(
    hx=(-303, 2), hy=(-611.5, 2), mill=(-32.3, 1), tip=(90, 4), wide=(5, 1),
    a=(4.2, 1), b=(22.6, 1), c=(40.8, 1.5), half=(2.2, .5), out=(.9, .4), step=(.95, .3), first=(-1.5, .5),
    p1=(7, 2), p2=(12, 2), p3=(20, 2), p4=(26, 2), p5=(35, 3),
    w1=(8, 2), w2=(10, 2), w3=(13, 2), w4=(15, 2), w5=(18, 2), w6=(28, 2), w7=(30, 2), w8=(33, 2),
    w9=(35.5, 3), w10=(37.5, 3), w11=(46, 3), w12=(48, 3), end=(52, 4), aside=(0, 4), sash=(1.05, .1),
    low=(-41.5, 3), up=(-36.5, 3), sill=(-41.8, 3), belt=(-38, 3), shelf=(-43, 3), es=(.45, .2), eb=(.45, .2), ei=(.15, .1),
    sx=(-288, 5), sy=(-642, 5), second=(-122.3, 1), foot=(-50.6, .6), panel=(-47, 2), eave=(-46, 2), front=(-43, 3),
    west=(4.5, 1), east=(15.5, 1), north=(2.5, 1.5), level=(0, .15), fall=(0, .02))
N = None


def unit(a):
    return np.array([cos(radians(a)), sin(radians(a))])


def on(s, along, out, z):
    """On the Mill Street front, metres from its west corner and out over the walk."""
    d = unit(s.mill)
    return np.array([*(np.array([s.hx, s.hy])+along*d+out*np.array([d[1], -d[0]])), z])


def saloon(s, south, z, east=0):
    """On the wall of the saloon along Second Street, or metres east of it."""
    d = unit(s.second)
    return np.array([*(np.array([s.sx, s.sy])+south*d+east*np.array([-d[1], d[0]])), z])


def place(s, name):
    what, *rest = name.split()
    if what == 'leary':
        return leary.place(LEARY, ' '.join(rest))
    if what == 'sash':
        return on(s, getattr(s, 'w'+rest[0]), 0, getattr(s, rest[1]))
    if what == 'pier':
        return on(s, getattr(s, 'p'+rest[0]), 0, s.low+1)
    if what == 'pane':
        return on(s, getattr(s, rest[0])+s.first+(int(rest[1])-1)*s.step, s.out, getattr(s, rest[2]))
    if what == 'oriel':
        if rest[1] == 'front':
            return on(s, getattr(s, rest[0]), s.out, s.up+2)
        middle, side, level = getattr(s, rest[0]), *rest[1:]
        way = -1 if 'west' in side else 1
        over, z = dict(sill=(s.ei, s.sill), belt=(s.eb, s.belt), shelf=(s.es, s.shelf), wall=(0, s.low+1))[level]
        return on(s, middle+way*(s.half+over*.5), over+(0 if 'back' in side else s.out), z)
    if what == 'middle':
        return on(s, getattr(s, 'w'+rest[0])+s.sash/2, 0, s.up+2)
    if what == 'east':
        return on(s, s.end, 0, s.up+2)
    if what == 'corner':
        return on(s, 0, 0, s.low+1) if rest == ['mill'] else on(s, 0, 0, s.low+1)+[*s.wide*unit(s.tip), 0]
    if what == 'curb':
        return saloon(s, -s.north, s.foot+s.level, s.east)
    return saloon(s, 0, getattr(s, rest[0]))


# Lines that cross the picture. A pick counts only by its distance above or below them.
LINES = dict(
    belt=lambda s: (on(s, 6, s.eb, s.belt), on(s, 30, s.eb, s.belt)), shelf=lambda s: (on(s, 6, s.es, s.shelf), on(s, 30, s.es, s.shelf)),
    foot=lambda s: (saloon(s, 0, s.foot), saloon(s, 5, s.foot)), panel=lambda s: (saloon(s, 0, s.panel), saloon(s, 5, s.panel)),
    eave=lambda s: (saloon(s, 0, s.eave), saloon(s, 5, s.eave)), west=lambda s: (saloon(s, 0, s.foot, s.west), saloon(s, 5, s.foot, s.west)),
    east=lambda s: (saloon(s, -s.north, s.foot+s.level, s.east), saloon(s, 3-s.north, s.foot+s.level-3*s.fall, s.east)),
    north=lambda s: (saloon(s, -s.north, s.foot+s.level, s.east), saloon(s, -s.north, s.foot+s.level, s.east+3)))
SEEN = dict(
    EB={**{'leary '+k: v for k, v in (leary.SEEN['EB'] | {
        'f1 k bl': (1297, 718), 'f1 k fl': (1367, 724), 'm1 k fr': (755, 718), 'm1 k br': (826, 715), 'm2 k fr': (650, 763), 'm2 k br': (715, 758),
        'm1 a3 br': (841, N), 'm2 a3 br': (727, N), 'm1 a3 fr': (790, N), 'm2 a3 fr': (683, N)}).items() if k not in ('hotel', 'f1 b fl')},
        'sash 1 low': (1969.8, 778.8), 'sash 2 low': (2060.4, 760.6), 'sash 3 low': (2188.7, 736.2), 'sash 4 low': (2307.9, 712.1), 'sash 5 low': (2426.7, 688.6),
        'sash 6 low': (3171, 540.2), 'sash 7 low': (3385, 497.8), 'sash 8 low': (3627, 447.1),
        'sash 1 up': (1965.2, 394.9), 'sash 2 up': (2055.4, 363.1), 'sash 3 up': (2185.1, 317.4), 'sash 4 up': (2303.9, 275.7), 'sash 5 up': (2422.2, 235.3),
        'pier 1': (1918, N), 'pier 2': (2144, N), 'pier 3': (2541, N), 'pier 4': (3093, N), 'pier 5': (3893, N),
        'pane b 1 low': (2593, 632.5), 'pane b 2 low': (2660, 618.7), 'pane b 3 low': (2728.3, 603.8), 'pane b 4 low': (2801, 589.4),
        'pane a 1 low': (1686, 814), 'pane a 2 low': (1717, 809), 'pane a 3 low': (1752, 801.6), 'pane a 4 low': (1788, 794),
        'pane a 1 up': (1682, 462), 'pane a 2 up': (1715, 449), 'pane a 3 up': (1749.5, 438.5), 'pane a 4 up': (1783, 425),
        'oriel b east sill': (2875.6, 592), 'oriel b backeast sill': (2951, 605), 'oriel b east belt': (2878.5, 97), 'oriel b backeast belt': (2950, 120),
        'oriel b east shelf': (2878.5, 697), 'oriel a east belt': (1808, 468),
        'saloon foot': (524, 1606), 'saloon eave': (513, 850), 'saloon front': (507, 480), 'curb': (2703, 2323)},
    DZ={**{'leary '+k: v for k, v in leary.SEEN['DZ'].items()}, 'pier 1': (5483, N), 'pier 2': (6003, N), 'oriel a west wall': (4918, N), 'oriel a east wall': (5252, N)},
    DX={'corner mill': (1131, N), 'corner james': (1037, N), 'oriel a west wall': (1150, N), 'oriel b west wall': (1204, N), 'oriel c west wall': (1250, N)},
    ED={'corner mill': (331, N), 'corner james': (300, N), 'oriel a west wall': (339, N), 'oriel b west wall': (361, N)},
    CC={'oriel a front': (897.8, N), 'middle 1': (915.4, N), 'middle 2': (925.5, N), 'middle 3': (939.2, N), 'middle 4': (950, N), 'middle 5': (960.4, N),
        'oriel b front': (988, N), 'middle 6': (1007.8, N), 'middle 7': (1018.3, N), 'middle 8': (1028.4, N), 'middle 9': (1042, N), 'middle 10': (1051.8, N),
        'oriel c front': (1074.8, N), 'middle 11': (1090, N), 'middle 12': (1099.2, N), 'east end': (1109, N)},
    EA={'corner mill': (757, N), 'corner james': (700, N), 'oriel a west wall': (766, N), 'oriel b west wall': (790, N), 'oriel c west wall': (812, N)})
ALONG = dict(
    EB=dict(belt=[(1903.6, 474.7), (2097.6, 412.6), (2130, 403.5), (2487.5, 287.4), (3076, 80)],
            shelf=[(1908, 874), (2106.7, 844.5), (2139, 839), (2495.6, 778.8), (3076, 676), (3798, 560.5)],
            foot=[(0, 1637), (200, 1625), (378, 1618)], panel=[(0, 1044), (250, 1050), (505, 1055)], eave=[(0, 824), (250, 838), (490, 850)],
            west=[(0, 1768), (370, 1736), (740, 1703)], east=[(1840, 2600), (2270, 2463), (2690, 2328)], north=[(2900, 2400), (3200, 2500), (3500, 2590)]),
    DZ=dict(belt=[(5518, 1061), (5904, 965), (5992, 943), (6335, 857)], shelf=[(5499, 2104), (5894, 2107), (5976, 2107), (6336, 2115)]))
FREE = 'EB', 'DZ'
FAR = 4
WIDE = 20.12
STORE = 1.5
EYE = 2.05
START = dict(EB=[-274, -655, -48.6, 2.01, 0, 0, 3700, 0], DZ=[-268, -653, -45, 2.36, .03, .015, 8700, 0])


def fixed():
    """What draws a point with the cameras that stay, in the pixels of the scans here."""
    photos = {q['letter']: q for q in json.loads((DATA/'later/photographs.json').read_text())['photos']}

    def draw(q):
        size = np.array(q['size'])
        focal, centre = size[0]/2/np.tan(radians(q['fov']/2)), np.array(q.get('centre', [.5, .5]))*size

        def at(points):
            x, y, far = np.array(q['axes'])@(np.atleast_2d(points)-q['cam']).T
            return np.c_[centre[0]+focal*x/far, centre[1]-focal*y/far]
        return at, size[0]
    return {n: draw(photos[n]) for n in SEEN if n not in FREE}


def misses(cams, s, others):
    """How far each pick is off, in pixels of a picture 900 wide."""
    rows = {}
    for n, seen in SEEN.items():
        draw, wide = (lambda at, n=n: leary.project(cams[n], at, leary.SIZE[n]), leary.SIZE[n][0]) if n in FREE else others[n]
        for name, m, (u, v) in zip(seen, draw(np.array([place(s, k) for k in seen])), seen.values()):
            rows[n, name] = ((m[0]-u+(s.aside if n == 'CC' else 0))*900/wide, 0 if v is None else (m[1]-v)*900/wide)
        for name, picks in ALONG.get(n, {}).items():
            a, b = draw(np.array(LINES[name](s)))
            for i, (u, v) in enumerate(picks, 1):
                rows[n, f'{name} line {i}'] = (0, (a[1]+(b[1]-a[1])*(u-a[0])/(b[0]-a[0])-v)*900/wide)
    return rows


def solve(leave=()):
    keys, others = list(GUESS), fixed()

    def split(q):
        return dict(zip(FREE, q[:8*len(FREE)].reshape(-1, 8))), SimpleNamespace(**dict(zip(keys, q[8*len(FREE):])))

    def errors(q):
        cams, s = split(q)
        e = np.array([np.multiply(v, FAR if k[0] == 'CC' else 1) for k, v in misses(cams, s, others).items() if k not in leave]).ravel()
        # The three windows between two strips stand evenly.
        even = [(s.w5+s.w3-2*s.w4)/.05, (s.w8+s.w6-2*s.w7)/.05]
        # Mill Street is 66 feet wide on the map too, and the furniture store closes the walk of the camera.
        across = ([s.hx-s.sx, s.hy-s.sy]@np.array([-unit(s.mill)[1], unit(s.mill)[0]])-WIDE)/.5
        d = unit(s.second)
        inside = min(0, WIDE-.4-(cams['EB'][:2]-[s.sx, s.sy])@[-d[1], d[0]])/STORE
        # A man at the wall of the saloon and one in the road, each taken for 1.8 m with the hat.
        man = (cams['EB'][2]-s.foot-EYE)/.08
        return np.r_[leary.soft(e), even, across, inside, man, *[(p[5]/.03, p[7]/.08) for p in cams.values()], [(getattr(s, k)-a)/b for k, (a, b) in GUESS.items()]]
    start = np.r_[np.concatenate([START[n] for n in FREE]), [a for a, _ in GUESS.values()]]
    scale = np.r_[np.concatenate([[3, 3, 1, .05, .05, .02, leary.SIZE[n][0]/8, .03] for n in FREE]), [b for _, b in GUESS.values()]]
    t = least_squares(errors, start, x_scale=scale, max_nfev=200)
    return (*split(t.x), t, misses(*split(t.x), others))


def write(cams, s):
    path = DATA/'later/photographs.json'
    photos = json.loads(path.read_text())['photos']
    for i, q in enumerate(photos):
        n = q['letter']
        if n not in cams:
            continue
        (wide, high), p = leary.SIZE[n], cams[n]
        cut = leary.SCAN[n][1]
        k = q['size'][0]/wide
        picks = {}
        for name, (u, v) in SEEN[n].items():
            what, *rest = name.split()
            if v is not None:
                picks[f'Yesler-Leary Building, {leary.said(" ".join(rest))}' if what == 'leary' else f'Occidental Hotel, {name}' if what in ('sash', 'pane', 'oriel') else name] = (place(s, name), (u*k, v*k))
        middle = .5, (high/2+p[7]*wide)/cut[3]
        words = {w: q[w] for w in ('title', 'dated', 'library', 'notes')}
        photos[i] = {**entry(n, [*p[:6], p[6]*k], picks, size=q['size'], first=leary.FIRST[n], centre=middle, source=q['source'], **words), 'size': q['size'], **{k: q[k] for k in ('near',) if k in q}}
        print(n, 'error at 900 wide', photos[i]['rms'])
    path.write_text('{"photos": [\n'+',\n'.join('  '+json.dumps(q, ensure_ascii=False) for q in photos)+'\n]}\n')


def main():
    np.set_printoptions(suppress=True, linewidth=160)
    cams, s, t, off = solve()
    sd = spread(t)
    for i, (n, p) in enumerate(cams.items()):
        print(n, p.round(3), '±', sd[8*i:8*i+3].round(2), 'fov', round(degrees(2*np.arctan(leary.SIZE[n][0]/2/p[6])), 1))
    for (k, v), d in zip(vars(s).items(), sd[8*len(cams):]):
        print(f'{k:8}{v:9.2f} ± {d:.2f}   from {GUESS[k][0]}')
    for n in SEEN:
        size = {k: np.hypot(*v) for (m, k), v in off.items() if m == n}
        print(n, len(size), 'picks, median', round(float(np.median(list(size.values()))), 2), 'worst', [(k, *np.round(off[n, k], 1).tolist()) for k in sorted(size, key=size.get)[-6:]])
    if sys.argv[1:] == ['write']:
        write(cams, s)
    return cams, s


if __name__ == '__main__':
    main()
