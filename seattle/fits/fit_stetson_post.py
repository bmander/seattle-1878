"""The Stetson and Post Block at Second and Marion, and the photographs of it on Paul Dorpat's page.

    python3 -m seattle.fits.fit_stetson_post          the cameras, the building, and how far each point is off, 3 s
    python3 -m seattle.fits.fit_stetson_post SCANS    the same, and the entries EF to EI of the walk

SCANS is a folder with the prints as they were published, named as in SCAN below.

One solution holds the three cameras of the 1880s and the sizes of the row. The five houses are alike, so
one house in one picture measures all of them. No photograph gives a length by itself: the scale is that of
the Sanborn maps, where the row is 34.3 m long, 112 feet and a half, or five houses of 22 feet and a half.
The fourth camera, of about 1895, is solved after them, together with the shops that were built before the houses.

Points are in the frame of the record: u south along the front, v east into the houses, both from the middle
of the main block, z up from the floor of the houses.
"""
import json
import sys
from math import atan, cos, degrees, hypot, radians, sin
from pathlib import Path
from types import SimpleNamespace

import numpy as np
from PIL import Image
from scipy.optimize import least_squares

from seattle.free_camera import axes, entry, pixels, spread
from seattle.paths import DATA, PUBLIC

PAGE = 'https://pauldorpat.com/2015/02/21/seattle-now-then-the-stetson-and-post-block/'
MOHAI = 'https://digitalcollections.lib.washington.edu/digital/collection/imlsmohai/id/9687'
SCAN = dict(EF='stetson-post-business-block-mr-then.jpg', EG='x-stetson-post-lk-n-fm-marion-web.jpg',
            EH='x-stetson-post-apts-2nd-and-marion-web.jpg', EI='imlsmohai-9687.jpg')
# What is kept of the last scan. The rest is its mount.
CUT = dict(EI=(9, 7, 693, 443))
SIZE = dict(EF=(2000, 1184), EG=(1200, 691), EH=(800, 1202), EI=(700, 454))

# Where the record puts the frame: the middle, the way of u, and the floor. The floor lies 15.3 m below the deck of
# the tower, which the survey of the distant views has at -12.5, and 4.6 to 4.8 m above Second Street of 1878.
AT, TURN, FLOOR = (-194.6, -290.2), 269.2, -28.0
DEEP = 10.9
WIDE = 1800

# Metres, guess and freedom. A house is `m` wide; `door` and `bay` are the middles of both from its north wall.
GUESS = dict(
    m=(6.86, .03), door=(1.5, .5), bay=(4.7, .5), bf=(.85, .4), bb=(1.4, .4), bo=(1.1, .3), er=(.4, .2),
    s1=(.75, .4), mid=(3.8, .6), s2=(4.7, .6), top=(7.5, .8), eave=(8, .8), eo=(.9, .4), deck=(10.7, 1), di=(.9, .4), post0=(2.9, .4),
    rb=(1.7, .4), ro=(.9, .4), foot=(7.9, .8), crown=(10.2, 1), deep=(DEEP, .1),
    tb=(4.7, .5), th=(1.4, .4), to=(1, .4), td=(3.4, .8), te=(.8, .3), teave=(12.4, 1.5), tk=(.8, .3), tdeck=(15.6, 2),
    pw=(1.5, .4), po=(1.7, .5), roof=(3.7, .6), step=(1.4, .4),
    wall=(7.5, .1), cap=(-2.6, 1), sw=(.95, .3), gate=(.95, .3), yard=(.9, .8), foot0=(-5.2, 1), slope=(0, .03))


# The shops of 1890 and the stairs beside them on Marion, solved from EI with the house held.
SHOPS = dict(
    sf=(4.2, .2), gs=(0, .5), gz=(-.9, .6), ga=(1, .8), gw=(2.6, .6), go=(.3, .2), us=(17.6, .6), pier=(1.1, .3), grade=(-5.2, 1),
    pu=(0, .5), pv=(3.6, .6), pz=(1.6, .5), ue=(19, .6), za=(-.4, .4), va=(-7, 1), vb=(-6, 1), vc=(-2, 1.5), vd=(-1.5, 1.5), ve=(1, 2), zc=(-2.2, .8), ze=(-4, 1))


def bay(s, i, corner, over):
    """A corner of a bay of two storeys, fl and fr in front, bl and br at the wall, `over` metres outside it."""
    c, way = -2.5*s.m+i*s.m+(s.tb if i == 2 else s.bay), -1 if corner[1] == 'l' else 1
    lean = np.arctan2(s.bo, s.bb-s.bf)
    if corner[0] == 'f':
        return c+way*(s.bf+over*np.tan(lean/2)), -s.deep/2-s.bo-over
    return c+way*(s.bb+over/np.sin(lean)), -s.deep/2


def place(s, name):
    what, *rest = name.split()
    n, front = -2.5*s.m, -s.deep/2
    ends = dict(n=n, s=-n)
    if what in ('eave', 'deck'):
        k, z = (s.eo, s.eave) if what == 'eave' else (-s.di, s.deck)
        u = ends[rest[0][0]]+(k if rest[0][0] == 's' else -k)
        return u, (front-k if rest[0][1] == 'w' else -front+k), z
    if what == 'crest':
        # The posts of the iron cresting stand half a house apart.
        return n+s.post0+int(rest[0])*s.m/2, front+s.di, s.deck
    if what in ('sill1', 'mid', 'sill2', 'top'):
        z, k = dict(sill1=(s.s1, .06), mid=(s.mid, s.er), sill2=(s.s2, .06), top=(s.top, s.er))[what]
        return (*bay(s, int(rest[0]), rest[1], k), z)
    if what == 'arch':
        c = n+int(rest[0])*s.m+s.bay
        return dict(l=(c-s.rb, front-s.ro, s.foot), r=(c+s.rb, front-s.ro, s.foot), c=(c, front-s.ro, s.crown))[rest[1]]
    if what in ('teave', 'tdeck', 'twall'):
        c = n+2*s.m+s.tb
        k, z = dict(teave=(s.th+s.te, s.teave), tdeck=(s.tk, s.tdeck), twall=(s.th, (s.eave+s.teave)/2))[what]
        mid, half = front-s.to+s.td/2, s.td/2
        v = mid-(half+s.te if what == 'teave' else s.tk*half/s.th if what == 'tdeck' else half)*(1 if rest[0][0] == 'f' else -1)
        return c+(k if rest[0][1] == 'r' else -k), v, z
    if what == 'porch':
        c = n+int(rest[0])*s.m+s.door
        return c+(s.pw if rest[1] == 'r' else -s.pw), front-s.po, s.roof
    if what == 'floor':
        c = n+int(rest[0])*s.m+s.door
        return c+(s.sw if rest[1] == 'r' else -s.sw), front-s.step, 0
    if what in ('cap', 'foot'):
        # The face of the wall on Second, at the stairs of a house or at an end.
        u = -n+s.yard if rest[0] == 's' else n+int(rest[0])*s.m+s.door+(s.gate if rest[1] == 'r' else -s.gate)
        return u, front-s.wall, s.cap if what == 'cap' else s.foot0+s.slope*u
    if what == 'corner':
        return ends[rest[0][0]], (front if rest[0][1] == 'w' else -front), 6
    if what == 'gable':
        c = n+(int(rest[0])+.5)*s.m+s.gs
        return c+dict(l=-s.gw, r=s.gw, c=0)[rest[1]], front-s.sf-s.go, s.ga if rest[1] == 'c' else s.gz
    if what == 'pier':
        # At the ground: between two shops, or r, the south face of the last.
        c = s.us-s.pier/2 if rest[0] == '5' else n+int(rest[0])*s.m+s.gs
        return c+(s.pier/2 if rest[1] == 'r' else -s.pier/2), front-s.sf, s.grade
    if what == 'post':
        return n+int(rest[0])*s.m+s.pu, front-s.pv, s.pz
    if what == 'stair':
        k = rest[0]
        return s.ue, getattr(s, 'v'+k), dict(a=s.za, b=s.za, c=s.zc, d=s.zc, e=s.ze)[k]
    raise KeyError(name)


N = None
SEEN = dict(
    EF={'deck nw': (573, 75), 'deck ne': (234, 188), 'eave nw': (556, 170), 'eave ne': (130, 296), 'corner nw': (560, N), 'corner ne': (180, N),
        'crest 0': (691, 131), 'crest 1': (844, 189), 'crest 2': (975, 248), 'porch 0 l': (601, 472), 'porch 0 r': (740, 504), 'floor 0 l': (631, N), 'floor 0 r': (683, N),
        'sill2 0 fl': (793, 483), 'sill2 0 fr': (875, 498), 'mid 0 fl': (793, 511), 'mid 0 fr': (901, 541), 'top 0 fl': (802, 315), 'top 0 fr': (910, 348),
        'arch 0 l': (759, 256), 'arch 0 r': (875, 293), 'top 1 fl': (1079, 412), 'top 1 fr': (1163, 436), 'arch 1 l': (1037, 356), 'arch 1 r': (1127, 388),
        'teave fl': (1280, 219), 'teave fr': (1398, 278), 'teave bl': (1107, 256), 'tdeck fl': (1266, 95), 'tdeck fr': (1308, 118), 'tdeck bl': (1203, 109),
        'twall fl': (1271, N), 'twall fr': (1356, N), 'top 4 fr': (1650, 608),
        'cap 0 l': (985, 980), 'cap 0 r': (1064, 987), 'cap 1 l': (1302, 1002), 'foot 0 l': (985, 1106), 'foot 0 r': (1064, 1107), 'foot 1 l': (1297, 1109)},
    EG={'deck sw': (758, 90), 'deck se': (975, 168), 'eave sw': (757, 141), 'eave se': (1030, 235), 'corner sw': (757, N), 'corner se': (997, N),
        'top 4 fr': (678, 191), 'top 4 fl': (625, 203), 'mid 4 fr': (680, 311), 'mid 4 fl': (623, 317), 'top 3 fr': (537, 236), 'top 3 fl': (485, 250),
        'top 1 fr': (321, 299), 'top 1 fl': (286, 311), 'top 0 fr': (241, 324), 'top 0 fl': (212, 335), 'arch 4 r': (714, N), 'arch 4 l': (647, 178),
        'teave fr': (427, 122), 'teave fl': (364, 150), 'teave br': (533, 152), 'tdeck fr': (447, 52), 'tdeck fl': (421, 66), 'tdeck br': (483, 63),
        'twall fr': (428, N), 'twall fl': (384, N), 'eave nw': (196, 326), 'deck nw': (235, 280),
        'cap s': (513, 570), 'foot s': (524, 647), 'cap 4 r': (370, 570), 'foot 4 r': (365, 633)},
    EH={'top 0 fl': (86, 248), 'top 0 fr': (248, 250), 'top 0 bl': (54, 280), 'top 0 br': (282, 287), 'top 1 fl': (550, 257), 'top 1 fr': (699, 259), 'top 1 bl': (501, 287),
        'sill2 0 fl': (100, 426), 'sill2 0 fr': (238, 428), 'mid 0 fl': (86, 463), 'mid 0 fr': (251, 464), 'mid 1 fl': (550, 465), 'mid 1 fr': (706, 467),
        'sill1 0 fl': (97, 673), 'sill1 0 fr': (240, 675), 'arch 0 l': (80, 195), 'arch 0 r': (256, 205), 'arch 0 c': (169, 107), 'arch 1 l': (524, 205), 'arch 1 r': (687, 217), 'arch 1 c': (604, 120),
        'crest 0': (60, 112), 'crest 1': (278, 117), 'crest 2': (482, 121), 'crest 3': (680, 124), 'porch 1 l': (320, 472), 'porch 1 r': (500, 472), 'floor 1 l': (377, 717), 'floor 1 r': (462, 717),
        'cap 1 l': (425, 975), 'cap 1 r': (572, 972), 'foot 1 r': (582, N)},
    EI={'deck sw': (453, 54), 'deck se': (525, 105), 'eave sw': (462, 73.5), 'eave se': (550, 131), 'corner sw': (461, N), 'corner se': (540, N), 'eave nw': (147, 199), 'deck nw': (165, 177),
        'top 4 fr': (426, 101), 'top 4 fl': (392, 114), 'mid 4 fr': (429, 162), 'mid 4 fl': (394, 171), 'top 3 fr': (337, 136), 'top 3 fl': (310, 143), 'mid 3 fr': (339, 186), 'mid 3 fl': (313, 193),
        'top 1 fr': (216, 181), 'top 1 fl': (199, 186), 'top 0 fr': (175, 197), 'top 0 fl': (160, 201), 'arch 4 l': (402, N), 'arch 4 r': (437, N),
        'teave fr': (270, 84), 'teave fl': (236, 103), 'teave br': (318, 102), 'tdeck fr': (273, 55), 'tdeck fl': (260, 61), 'tdeck br': (290, 60), 'twall fr': (273, N), 'twall fl': (248, N),
        'gable 4 c': (360, N), 'gable 3 c': (275, 231), 'gable 2 c': (210, 246), 'gable 1 c': (163, 256), 'gable 4 l': (318, 245), 'gable 4 r': (403, 228), 'gable 3 l': (246, 258), 'gable 3 r': (305, 247),
        'gable 2 l': (193, 268), 'gable 2 r': (239, 260), 'pier 5 r': (428, 347), 'pier 5 l': (410, 347), 'pier 4 r': (326, 345), 'pier 4 l': (314, 344.5), 'pier 3 r': (252, 343), 'pier 3 l': (241, 342.5), 'pier 2 r': (197, 341.5), 'pier 2 l': (188, 341),
        'post 5': (414, 197), 'post 4': (317, 218), 'post 3': (243, 233), 'post 2': (192, 246),
        'stair a': (458, 226), 'stair b': (474, 229.5), 'stair c': (503, 270), 'stair d': (511, 270), 'stair e': (531, 298)})
ROUGH = dict(EF=(-32, -30), EG=(34, -32), EH=(-6, -26), EI=(34, -34))


def project(p, at, size):
    """As free_camera, with two more numbers: how far below and beside the middle of the scan the lens points, as parts of its width."""
    return pixels(axes(p), p[6], (size[0]*(.5+p[8]), size[1]/2+p[7]*size[0]), np.atleast_2d(at)-p[:3])


def soft(e):
    return np.sign(e)*np.sqrt(2*(np.sqrt(1+e*e)-1))


def misses(p, at, seen, size, firm=1.5):
    scale = size[0]/900 if size[0] > size[1] else size[1]/900
    return [e for (u, v), (x, y) in zip(project(p, at, size), seen) for e in (soft((u-x)/scale/firm), 0 if y is None else soft((v-y)/scale/firm))]


def rough(n, s, aim=(0, 0, 4), rough_at=None):
    """The camera of one photograph for given sizes of the row, from several first guesses."""
    at, seen, size = np.array([place(s, k) for k in SEEN[n]], float), list(SEEN[n].values()), SIZE[n]
    best = None
    for k in (.8, 1.1, 1.5):
        for f in (.8, 1.2, 1.8):
            u, v = np.multiply(rough_at or ROUGH[n], (1, k))
            middle = at.mean(0)
            yaw = np.arctan2(middle[1]-v, middle[0]-u)
            p = [u, v, -3.5, yaw, .1, 0, f*max(size), 0, 0]
            t = least_squares(lambda q: [*misses(q, at, seen, size, 3), q[7]/.08, q[8]/.03, q[5]/.04], p, x_scale=[3, 3, 1, .05, .05, .02, size[0]/8, .03, .03], max_nfev=150)
            if best is None or t.cost < best.cost:
                best = t
    return best.x


def solve(cams, s, names, guess=GUESS, held=None):
    keys, n = list(guess), len(names)

    def split(q):
        return dict(zip(names, q[:9*n].reshape(n, 9))), SimpleNamespace(**(held or {}), **dict(zip(keys, q[9*n:])))

    def errors(q):
        c, g = split(q)
        r = []
        for k, p in c.items():
            r += misses(p, np.array([place(g, x) for x in SEEN[k]], float), SEEN[k].values(), SIZE[k])+[p[5]/.03, p[7]/.08, p[8]/.03]
        return np.array([*r, *((getattr(g, k)-a)/b for k, (a, b) in guess.items())])
    start = np.r_[np.concatenate([cams[k] for k in names]), [getattr(s, k) for k in keys]]
    scale = np.r_[np.concatenate([[3, 3, 1, .05, .05, .02, SIZE[k][0]/8, .03, .03] for k in names]), [b for _, b in guess.values()]]
    t = least_squares(errors, start, x_scale=scale, max_nfev=300)
    return (*split(t.x), t)


FIRST = {n: -2201-50*i for i, n in enumerate(SCAN)}
WORDS = dict(
    EF=dict(title='The Stetson and Post Block', dated='about 1884', library='David Judkins, MOHAI, from Paul Dorpat', source=PAGE,
            notes='Five houses in one row, long called the first apartment house of Seattle. The partners of the mill, George Stetson and John Post, built them in 1880 and 1881 from their own doors, '
                  'windows and turned posts, and lived in two of them. The camera stands on Second Street, near its west side. Marion Street is behind the far end. A woman stands at the third door '
                  'and two people wait on the stairs of the second. The model of the row was measured in this picture and the next two, so it fits by itself.'),
    EG=dict(title='The Stetson and Post Block from Marion Street', dated='about 1884', library='From Paul Dorpat', source=PAGE,
            notes='From the south side of Marion Street at Second. A woman with a parasol stands on the bank before the last house, the one of John Post in 1881. The wall along Marion is made of boards cut to '
                  'look like stone. The low roofs at the right are the kitchens and the wood sheds on the alley. Dorpat puts it at about 1884.'),
    EH=dict(title='The second house of the Stetson and Post Block', dated='between 1883 and 1888', library='David Judkins, from Paul Dorpat', source=PAGE,
            notes='The library of the University has the whole of this plate and calls it the residence of Thomas Burke, the lawyer. Dorpat thinks that it is Caroline Burke who comes down the '
                  'stairs to the carriage.'),
    EI=dict(title='The Stetson and Post Block with its shops', dated='about 1895', library='MOHAI, 1980.6923.74', source=MOHAI,
            notes='Second Street was made wider after the fire, and five shops took the place of the stairs and the bank. The roof of the shops is the terrace of the houses, and a stair on Marion '
                  'Street leads up to it. Robeson Brothers at the corner sold and mended umbrellas. This is later than the last year of the timeline.'))
SAID = dict(deck='edge of the roof', crest='post of the cresting', eave='eave', corner='corner', top='roof of the bay', mid='ledge of the bay', sill1='lower sill of the bay', sill2='upper sill of the bay', arch='dormer', teave='eave of the tower',
            tdeck='top of the tower', twall='corner of the tower', porch='roof of the porch', floor='step at the door', cap='wall on Second, cap', foot='wall on Second, foot', gable='gable of the shop', pier='pier of the shops',
            post='pedestal of the terrace', stair='stair on Marion')
WHERE = dict(n='north', s='south', w='west', e='east', l='left', r='right', c='middle', f='front', b='back')


def said(name):
    what, *rest = name.split()
    if what == 'stair':
        return f"{SAID[what]}, {'abcde'.index(rest[0])+1}"
    words = [('house '+str(int(q)+1) if q.isdigit() else ' '.join(WHERE[x] for x in q)) for q in rest]
    return ', '.join([SAID[what], *words])


def write(folder, cams, s):
    rows = []
    for n, p in cams.items():
        with Image.open(folder/SCAN[n]) as im:
            assert im.size == SIZE[n], (n, im.size)
            cut = CUT.get(n, (0, 0, *im.size))
            im = im.convert('RGB').crop(cut)
        middle = (SIZE[n][0]*(.5+p[8])-cut[0])/im.width, (SIZE[n][1]/2+p[7]*SIZE[n][0]-cut[1])/im.height
        k = min(1, WIDE/im.width)
        if k < 1:
            im = im.resize((WIDE, round(im.height*k)), Image.LANCZOS)
        im.save(PUBLIC/f'survey/later/{n}.jpg', quality=84 if k < 1 else 92, optimize=True)
        size = list(im.size)
        im.thumbnail((248, 170))
        im.save(PUBLIC/f'survey/thumb/{n}.jpg', quality=80)
        t = radians(TURN)
        turned = np.array([[cos(t), -sin(t), 0], [sin(t), cos(t), 0], [0, 0, 1]])
        home = np.array([*AT, FLOOR])
        picks = {said(x): (home+turned@place(s, x), ((q[0]-cut[0])*k, (q[1]-cut[1])*k)) for x, q in SEEN[n].items() if q[1] is not None}
        eye = [*(home+turned@p[:3]), (p[3]+t+np.pi) % (2*np.pi)-np.pi, p[4], p[5], p[6]*k]
        words = dict(WORDS[n])
        rows.append({**entry(n, eye, picks, size=size, first=FIRST[n], centre=middle, source=words.pop('source'), **words), 'size': size})
        print(n, 'eye', np.round(eye[:3], 2), 'error at 900 wide', rows[-1]['rms'], 'middle', np.round(middle, 3))
    path = DATA/'later/photographs.json'
    old = [q for q in json.loads(path.read_text())['photos'] if q['letter'] not in cams]
    path.write_text('{"photos": [\n'+',\n'.join('  '+json.dumps(q, ensure_ascii=False) for q in [*old, *rows])+'\n]}\n')


def report(cams, s, t, guess=GUESS):
    for n, p in cams.items():
        a, k = project(p, np.array([place(s, x) for x in SEEN[n]], float), SIZE[n]), 900/max(SIZE[n])
        e = {x: (round((u-q[0])*k, 1), None if q[1] is None else round((v-q[1])*k, 1)) for x, (u, v), q in zip(SEEN[n], a, SEEN[n].values())}
        far = {x: hypot(i, j or 0) for x, (i, j) in e.items()}
        print(n, np.round(p, 3), 'median', round(float(np.median(list(far.values()))), 2), 'fov', round(degrees(2*atan(SIZE[n][0]/2/p[6])), 1))
        print('   worst', [(x, *e[x]) for x in sorted(far, key=far.get)[-8:]])
    for (k, a), d in zip(((k, getattr(s, k)) for k in guess), spread(t)[9*len(cams):]):
        print(f'{k:8}{a:8.2f} ± {d:.2f}   from {guess[k][0]}')


def main():
    np.set_printoptions(suppress=True, linewidth=170)
    s = SimpleNamespace(**{k: a for k, (a, _) in GUESS.items()})
    names = ['EF', 'EG', 'EH']
    cams = {n: rough(n, s) for n in names}
    cams, s, t = solve(cams, s, names)
    report(cams, s, t)
    held = vars(s)
    s = SimpleNamespace(**held, **{k: a for k, (a, _) in SHOPS.items()})
    last, s, t = solve(dict(EI=rough('EI', s)), s, ['EI'], SHOPS, held)
    report(last, s, t, SHOPS)
    if len(sys.argv) > 1:
        write(Path(sys.argv[1]), {**cams, **last}, s)
    return {**cams, **last}, s


if __name__ == '__main__':
    main()
