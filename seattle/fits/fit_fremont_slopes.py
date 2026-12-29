"""What grew on the slopes before and behind Fremont in 1902, read from the photographs FH and FI.

    python3 -m seattle.fits.fit_fremont_slopes            the places and sizes
    python3 -m seattle.fits.fit_fremont_slopes --write    data/later/ground/yards-fremont-1902.json

The foot of each trunk and stump is set on the ground of the walk along its line of sight, and its height
and width follow from the distance. Two white stumps stand in both plates, at the right edge of FH and the
left edge of FI. They come out within four metres of each other. Firs on the sky line have no foot to see. They
stand on the crest of the ground there. A thicket is given by its foot, its top and its ends in the picture, and which
tree of it stands where is made up."""
import json
import random
import sys

import numpy as np

from seattle.fits.fit_fremont import relief
from seattle.free_camera import through
from seattle.paths import DATA

UW = 'https://digitalcollections.lib.washington.edu/digital/collection/curtis/id/'
# Left to right in the scan: across, foot, top, and the width of the trunk. All in pixels.
STUMPS = dict(FH=[(5, 475, 447, 10), (121, 419, 398, 7), (99, 444, 428, 8), (318, 495, 466, 8), (518, 417, 409, 4), (521, 478, 462, 10)],
              FI=[(57, 466, 452, 5), (102, 460, 446, 6), (231, 466, 446, 8), (258, 455, 441, 6), (255, 479, 473, 7), (172, 560, 540, 7), (572, 577, 537, 18),
                  (625, 632, 612, 18), (497, 645, 625, 16), (538, 615, 595, 16), (332, 585, 568, 14), (196, 600, 570, 8), (363, 497, 478, 15), (124, 655, 640, 7),
                  (92, 577, 560, 4), (110, 570, 560, 3), (142, 567, 555, 4), (324, 565, 550, 5), (258, 565, 550, 5)])
SNAGS = dict(FH=[(196, 495, 415, 13), (287, 430, 243, 4), (497, 400, 253, 2.5), (237, 393, 379, 2), (602, 517, 405, 2)],
             FI=[(286, 527, 490, 6), (183, 545, 500, 4), (427, 548, 440, 5), (735, 665, 575, 12)])
# Firs: across, foot, top, and the width of the crown, which the walk draws narrower than its number.
FIRS = dict(FH=[(12, 478, 338, 22), (95, 395, 325, 26), (314, 402, 250, 20), (337, 395, 330, 20), (377, 398, 322, 16), (354, 393, 345, 14)],
            FI=[(240, 440, 388, 26), (448, 470, 400, 15), (600, 440, 368, 34), (621, 575, 365, 24), (648, 440, 343, 16)])
# Thickets: from and to across, foot, top at both ends, how deep in metres and how many trees.
THICKETS = dict(FH=[(20, 140, 396, 369, 367, 30, 22), (160, 190, 396, 360, 358, 15, 5), (270, 300, 396, 371, 369, 15, 5), (320, 385, 394, 352, 356, 25, 8), (418, 447, 393, 356, 356, 12, 4),
                    (455, 530, 420, 350, 356, 20, 11), (556, 645, 440, 362, 351, 22, 14), (645, 768, 462, 351, 355, 26, 20)],
                FI=[(110, 235, 500, 404, 410, 22, 16), (235, 345, 470, 412, 420, 25, 14), (390, 545, 502, 422, 410, 22, 20), (545, 655, 470, 402, 385, 30, 14), (690, 768, 422, 378, 376, 25, 9)])
# Firs against the sky in FH: across, foot, top.
CREST = [(20, 248, 243), (25, 247, 243.5), (31, 247, 243), (66, 246, 238), (87, 245, 239), (108, 244, 234), (124, 244, 233), (129, 243, 237), (142, 241.5, 235), (153, 242, 238), (160, 241.5, 236), (170, 241, 234.5),
         (181, 241, 232.5), (186, 241, 234), (192, 241, 235), (199, 241, 234), (465, 250, 240), (469, 250, 243), (505, 249, 243), (510, 250, 241), (513, 250, 239), (528, 250, 241), (532, 249, 243), (545, 249, 239.5), (570, 247, 241)]
# Stumps too small to tell apart: from how near to how far from the eye, how many and how high. Their places are made up.
SMALL = (24, 230, 120, (.5, 1.7))
# The right end of the closed row behind the school: from and to across, the tops there, and how many. The rest is forest.
ROW = (322, 403, 233, 238.5, 46)
# Two large trees by a house below the churches.
ROUND = [(607, 313, 296, 11), (637, 315, 293, 15)]
# Brush: a piece of FH, how high it is and how many there are to a hectare.
BRUSH = dict(slope=([(4, 264), (60, 256), (110, 251), (170, 250), (214, 255), (226, 272), (190, 281), (130, 281), (80, 285), (4, 284)], (1.2, 2.8), 24),
             flat=([(4, 319), (90, 318), (178, 319), (176, 341), (90, 343), (4, 343)], (2.2, 4.4), 40))


class View:
    def __init__(self, letter, ground):
        q = next(q for q in json.loads((DATA/'later/photographs.json').read_text())['photos'] if q['letter'] == letter)
        self.eye, self.turn, self.size, self.ground = np.array(q['cam']), np.array(q['axes']), q['size'], ground
        self.focal = self.size[0]/2/np.tan(np.radians(q['fov']/2))
        self.far = np.arange(4, 4000, .5)

    def along(self, u, v):
        way = np.array([(u-self.size[0]/2)/self.focal, (self.size[1]/2-v)/self.focal, 1])@self.turn
        return self.eye+self.far[:, None]*way/np.hypot(*way[:2])

    def foot(self, u, v):
        """Where the ray through a pixel meets the ground, and metres to a pixel there."""
        at = self.along(u, v)
        k = np.flatnonzero(self.ground(at[:, 0], at[:, 1]) > at[:, 2])
        return self.scale(at[k[0]]) if len(k) else None

    def crest(self, u, v, near=1500, far=2700):
        """The highest ground on the sky line below a pixel."""
        at = self.along(u, v)[(self.far > near) & (self.far < far)]
        z = self.ground(at[:, 0], at[:, 1])
        seen = through(self.turn, self.focal, self.size, np.c_[at[:, :2], z]-self.eye)[:, 1]
        k = np.argmin(seen)
        return self.scale(np.r_[at[k, :2], z[k]])

    def scale(self, p):
        return p, (p-self.eye)@self.turn[2]/self.focal


def streets():
    rows = json.loads((DATA/'later/ground/streets.json').read_text())
    return [(np.array(a, float)[:2], np.array(b, float)[:2], r.get('width', 10)/2+2) for r in rows if r.get('line') for a, b in zip(r['line'], r['line'][1:])]


def houses():
    from seattle import later
    return [(np.array(r['at']), max(r['size'])*.7+2) for name in ('north-shore',) for r in later.read(name) if not r.get('x') and 'at' in r]


def free(x, y, ways, lots):
    for a, b, w in ways:
        if min(a[0], b[0])-w < x < max(a[0], b[0])+w and min(a[1], b[1])-w < y < max(a[1], b[1])+w:
            d = b-a
            t = np.clip(((x, y)-a)@d/(d@d or 1), 0, 1)
            if np.hypot(*(a+t*d-(x, y))) < w:
                return False
    return all(np.hypot(*(p-(x, y))) > r for p, r in lots)


def inside(ring, x, y):
    odd = False
    for (a, b), (c, d) in zip(ring, ring[1:]+ring[:1]):
        if (b > y) != (d > y) and x < (c-a)*(y-b)/(d-b)+a:
            odd = not odd
    return odd


def places():
    ground, luck = relief(), random.Random(1902)
    views = {n: View(n, ground) for n in ('FH', 'FI')}

    def trunks(table):
        rows = []
        for n, marks in table.items():
            for u, foot, top, wide in marks:
                p, m = views[n].foot(u, foot)
                rows.append([*p[:2].round(1), round((foot-top)*m, 1), round(wide*m, 2)])
        return rows
    ways, lots = streets(), houses()
    thick = []
    for n, marks in THICKETS.items():
        for a, b, foot, top0, top1, deep, many in marks:
            for i in range(many):
                s = (i+luck.random())/many
                u = a+(b-a)*s
                p, m = views[n].foot(u, foot)
                back = (p-views[n].eye)[:2]
                p = p[:2]+back/np.hypot(*back)*deep*luck.random()
                # A tree further back is as high as its top in the picture asks, and no lower than the scrub.
                q, m = views[n].scale(np.r_[p, ground(*p)[0]])
                low = through(views[n].turn, views[n].focal, views[n].size, (q-views[n].eye)[None])[0, 1]
                high = (low-(top0+(top1-top0)*s)-3*luck.random())*m*(.86+.14*luck.random())
                thick.append([*p.round(1), round(min(14., max(3., high)), 1)])
    eye, small = views['FH'].eye[:2], []
    ends = [np.arctan2(*(views[n].along(u, 300)[0]-views[n].eye)[1::-1]) for n, u in (('FH', 0), ('FI', 768))]
    while len(small) < SMALL[2]:
        a, d = luck.uniform(*ends), SMALL[1]*np.sqrt(luck.uniform((SMALL[0]/SMALL[1])**2, 1))
        p = eye+d*np.array([np.cos(a), np.sin(a)])
        if all(np.hypot(*(p-q[:2])) > 4 for q in small):
            small.append([*p.round(1), round(luck.uniform(*SMALL[3]), 1)])
    crest = []
    for u, foot, top in CREST:
        p, m = views['FH'].crest(u, foot, *((1500, 2400) if u < 400 else (2300, 2700)))
        crest.append([*p[:2].round(1), round((foot-top)*m, 1), round((foot-top)*m*.24, 1)])
    row = []
    for i in range(ROW[4]):
        s = (i+luck.random())/ROW[4]
        p, m = views['FH'].crest(ROW[0]+(ROW[1]-ROW[0])*s, 245, 1950, 2350)
        foot = through(views['FH'].turn, views['FH'].focal, views['FH'].size, (p-views['FH'].eye)[None])[0, 1]
        high = (foot-ROW[2]-(ROW[3]-ROW[2])*s-3*luck.random())*m
        row.append([*p[:2].round(1), round(high, 1), round(high*.24, 1)])
    brush = {}
    for name, (ring, (low, high), many) in BRUSH.items():
        edge = [tuple(views['FH'].foot(*q)[0][:2]) for q in ring]
        (l, b), (r, t) = np.min(edge, axis=0), np.max(edge, axis=0)
        rows = []
        for _ in range(int((r-l)*(t-b)/1e4*many)):
            x, y = luck.uniform(l, r), luck.uniform(b, t)
            if inside(edge, x, y) and free(x, y, ways, lots):
                rows.append([round(x, 1), round(y, 1), round(luck.uniform(low, high), 1)])
        brush[name] = rows
    return dict(stumps=trunks(STUMPS), small=small, snags=trunks(SNAGS), firs=[[*p, round(1.7*w, 1)] for *p, w in trunks(FIRS)], thicket=thick, crest=crest, row=row, round=trunks({'FH': ROUND}), **brush)


CUT = dict(built=[1893.5, 1902.2], start=1900.5, gone=[1902.3, None])
WORDS = dict(
    stumps=dict(name='Stumps on the north slope of Queen Anne Hill', sort='stump', **CUT, guessed='the year', why='Each stump in the photographs FH and FI of 1902 stands where its foot meets the ground of the scene. They are the plainest of some hundred.'),
    small=dict(name='More stumps on the north slope of Queen Anne Hill', sort='stump', **CUT, guessed='the year, their number and their places', why='FH and FI of 1902 show the slope full of stumps between those that can be told apart.'),
    snags=dict(name='Dead trunks on the north slope of Queen Anne Hill', sort='snag', **CUT, guessed='the year', why='Bare and broken trunks left in the clearing in FH and FI. The tallest is the one that crosses the sky line in FH.'),
    firs=dict(name='Firs left on the north slope of Queen Anne Hill', sort='fir', **CUT, guessed='the year', why='Thin ragged firs left between the stumps in FH and FI, some with a few boughs at the top only.'),
    thicket=dict(name='Alders and maples below the clearing', sort='tree', built=[1893.5, 1902.2], start=1896, gone=[1902.3, None], guessed='the year, the kinds, and which tree stands where in the thicket',
                 why='A belt of young broad-leaved trees along the lower edge of the clearing in FH and FI, higher toward the lake.'),
    crest=dict(name='Lone firs on the sky line of Phinney Ridge and Wallingford', sort='fir', built=[None, 1902.2], start=1898, gone=[1902.3, None], guessed='the year, and how far off each stands',
               why='Single firs against the sky in FH, left and right of the closed row behind the school. Each is set on the crest of the ground below it.'),
    row=dict(name='East end of the row of firs behind the school', sort='fir', built=[None, 1902.2], start=1898, gone=[1902.3, None], guessed='the year, how far off they stand, and which stands where',
             why='In FH a closed row of tall firs stands behind the school and ends a little right of it. The forest of the scene covers the left part.'),
    round=dict(name='Two large trees above the mills of Fremont', sort='tree', built=[None, 1902.2], start=1896, gone=[1902.3, None], guessed='the year and the kind', why='Two dark round crowns beside a house in FH.'),
    slope=dict(name='Brush on the slope of Phinney Ridge', sort='shrub', built=[1893.5, 1902.2], start=1897, gone=[1902.3, None], guessed='the year, and which bush stands where',
               why='FH shows dark low brush without trees on the slope west of the school, which was cleared by 1890.'),
    flat=dict(name='Brush on the flat west of Fremont', sort='shrub', built=[1893.5, 1902.2], start=1897, gone=[1902.3, None], guessed='the year, and which bush stands where',
              why='A belt of tall brush between the outlet of the lake and the first houses in FH.'),
)


def main():
    found = places()
    rows = []
    for name, at in found.items():
        high = [p[2] for p in at]
        print(f'{name:8s}{len(at):4d}  {min(high):5.1f} to {max(high):5.1f} m high')
        rows.append(dict(id='G-fremont-1902-'+name, kind='plants', **WORDS[name], sources=[UW+'1400'] + ([UW+'1401'] if name in ('stumps', 'small', 'snags', 'firs', 'thicket') else []), at=[[float(v) for v in p] for p in at]))
    if '--write' in sys.argv:
        (DATA/'later/ground/yards-fremont-1902.json').write_text('[\n'+',\n'.join(json.dumps(r, ensure_ascii=False) for r in rows)+'\n]\n')
    else:
        for name in ('stumps', 'snags', 'firs', 'crest', 'round'):
            print(name, found[name])


if __name__ == '__main__':
    main()
