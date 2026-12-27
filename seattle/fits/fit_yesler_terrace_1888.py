"""The cameras of CM and CE, from Seventh and Jefferson, with the houses below them.

    python3 -m seattle.fits.fit_yesler_terrace_1888             prints cameras, houses and errors
    python3 -m seattle.fits.fit_yesler_terrace_1888 --write     puts both poses into the captions too
    python3 -m seattle.fits.fit_yesler_terrace_1888 check       fits without a part of the picks

CM (winter of 1888) and CE (1885 or 1886) stood 12 m apart and share most of their houses. Viewfinder
fitted them to marks that lie 100 m away or more. Here the corners of the houses in front are added.
Their plan comes from the Sanborn map of April 1888. The sheet may lie some metres off, so its two parts
have a shift of their own, and so has each house. The heights of floors, eaves and ridges are not on any
map and are solved with the cameras.

CZ, which looks down on James Street from the other side, takes part with the corners that
fit_courthouse.py has for it. They are measured on the map of 1893, which has a shift too.

`check` instead leaves out every sixth pick in turn, fits the rest, and prints how far off the ones left out fall.
Errors are pixels of a scan 1400 wide.
"""
from concurrent.futures import ProcessPoolExecutor
import json
import sys

import numpy as np
from scipy.optimize import least_squares

from seattle.fits import fit_courthouse
from seattle.fits.fit_columbia import pose, project
from seattle.paths import DATA, PUBLIC
from seattle.tools import later_photographs
from seattle.viewfinder import sizes

# House: west, south, east and north wall on the map of 1888.
HOUSES = {
    '622 Jefferson': (230.7, -682.4, 239.8, -677.2),
    '622 Jefferson, rear': (234.0, -677.2, 239.8, -673.8),
    '507 1/2 Seventh': (222.3, -665.0, 229.4, -659.8),
    'alley cottage': (208.1, -662.0, 212.5, -652.6),
    'alley cottage, lean-to': (212.5, -664.0, 215.7, -652.6),
    '516 Sixth': (180.0, -650.0, 185.7, -642.5),
    '600 Jefferson': (186.5, -683.5, 197.3, -677.7),
    '511 Seventh': (238.1, -658.3, 247.8, -652.8),
    '603 James, west': (182.2, -631.0, 192.2, -615.3),
    '603 James, east': (192.2, -625.0, 198.2, -615.3),
    '512 James': (107.8, -589.0, 118.5, -583.5),
    '514 James': (124.3, -590.1, 130.5, -582.8),
    '516 James': (135.9, -590.1, 141.6, -582.8),
    '618 Fifth': (90.0, -543.3, 98.4, -537.2),
    '616 Fifth': (98.4, -552.1, 109.0, -546.4),
    '622 Fifth': (86.8, -528.3, 96.1, -521.3),
    '622 Fifth, rear': (96.1, -527.7, 99.8, -521.8),
    '517 Cherry': (115.5, -531.1, 120.6, -520.0),
    '515 Cherry': (126.0, -529.2, 134.1, -520.5),
    '614 Sixth': (187.3, -551.8, 195.0, -546.3),
    '617 Fifth': (53.5, -548.7, 62.2, -538.6),
    '416 Cherry': (33.1, -492.3, 40.8, -483.8),
    'Sixth and Cherry': (184.4, -527.8, 198.3, -520.2),
}
PARTS = {'622 Jefferson, rear': '622 Jefferson', '603 James, east': '603 James, west', 'alley cottage, lean-to': 'alley cottage', '622 Fifth, rear': '622 Fifth'}
# View, house, place from west (0) to east (1) and south (0) to north (1), height, pixel. A sign after a
# number puts the point under the edge of the roof beyond that wall.
PICKS = [
    ('CM', '622 Jefferson', '0', '0', 'sill', 1065.8, 675.8), ('CM', '622 Jefferson', '0', '0', 'eave', 1068, None),
    ('CM', '622 Jefferson', '1', '0', 'eave', 1391.5, None),
    ('CM', '622 Jefferson, rear', '1', '1', 'eave', 1424.5, None), ('CM', '622 Jefferson, rear', '1+', '1+', 'eave', 1426, 554),
    ('CM', '622 Jefferson', '0-', '0-', 'eave', 1054, 497), ('CM', '622 Jefferson', '1+', '0-', 'eave', 1396, 537),
    ('CM', '622 Jefferson', '0-', '.5', 'ridge', 1081, 412.5), ('CM', '622 Jefferson', '1+', '.5', 'ridge', 1418, 441),
    ('CE', '622 Jefferson', '0', '0', 'eave', 1178.2, None), ('CE', '622 Jefferson', '1', '0', 'eave', 1502.5, None),
    ('CE', '622 Jefferson', '0-', '0-', 'eave', 1166, 864), ('CE', '622 Jefferson', '1+', '0-', 'eave', 1516, 879),
    ('CE', '622 Jefferson', '0-', '.5', 'ridge', 1186, 782.5), ('CE', '622 Jefferson', '1+', '.5', 'ridge', 1516.5, 792.3),
    ('CM', '507 1/2 Seventh', '0-', '.5', 'ridge', 1006, 468.3),
    ('CE', '507 1/2 Seventh', '0-', '.5', 'ridge', 1042.7, 851.7), ('CE', '507 1/2 Seventh', '0-', '0-', 'eave', 1027.6, 947.5),
    ('CE', '507 1/2 Seventh', '0', '0', 'eave', 1037.4, None),
    ('CM', 'alley cottage', '0', '0', 'eave', 731, None), ('CM', 'alley cottage', '0', '0', 'sill', 729.6, 661.5),
    ('CM', 'alley cottage', '0-', '0-', 'eave', 722.3, 598), ('CM', 'alley cottage', '1+', '0-', 'break', 796, 592),
    ('CM', 'alley cottage', '.5', '0-', 'ridge', 768, 553), ('CM', 'alley cottage', '.5', '1+', 'ridge', 833, 531),
    ('CE', 'alley cottage', '0', '0', 'eave', 738.6, None), ('CE', 'alley cottage', '0-', '0-', 'eave', 730.4, 1008),
    ('CE', 'alley cottage', '1+', '0-', 'break', 814.3, 995.4), ('CE', 'alley cottage', '.5', '0-', 'ridge', 780.7, 959.6),
     ('CE', 'alley cottage', '0', '0', 'sill', 738.6, 1075),
    ('CM', 'alley cottage, lean-to', '1+', '0-', 'eave', 829.5, 631), ('CM', 'alley cottage, lean-to', '1+', '1+', 'eave', 935, 589),
    ('CE', 'alley cottage, lean-to', '1+', '0-', 'eave', 863.6, 1036.4), ('CE', 'alley cottage, lean-to', '1+', '1+', 'eave', 948.6, 987),
    ('CM', '516 Sixth', '0', '0', 'eave', 386.8, None), ('CM', '516 Sixth', '0', '0', 'sill', 383.6, None),
    ('CM', '516 Sixth', '0-', '0-', 'eave', 382, 608), ('CM', '516 Sixth', '.5', '0-', 'ridge', 416, 580.4),
    ('CM', '516 Sixth', '.5', '1+', 'ridge', 490.7, 560),
    ('CE', '516 Sixth', '0', '0', 'eave', 290.7, None), ('CE', '516 Sixth', '0-', '0-', 'eave', 284, 1055),
    ('CE', '516 Sixth', '.5', '0-', 'ridge', 328, 1021.5), ('CE', '516 Sixth', '.5', '1+', 'ridge', 408, 991.3),
    ('CM', '600 Jefferson', '1', '0', 'eave', 156.5, None), ('CM', '600 Jefferson', '1', '0', 'sill', 155, None),
    ('CM', '600 Jefferson', '1', '1', 'eave', 260, None), ('CM', '600 Jefferson', '1+', '0-', 'eave', 158.5, 702.5),
    ('CM', '600 Jefferson', '1+', '1+', 'eave', 276.4, 666), ('CM', '600 Jefferson', '1+', '.5', 'ridge', 224.5, 613.5),
    ('CE', '600 Jefferson', '1+', '.5', 'ridge', 194.7, 1053.7),
    ('CM', '511 Seventh', '0', '0', 'eave', 1440.2, None), ('CM', '511 Seventh', '0', '0', 'sill', 1437, 504),
    ('CM', '511 Seventh', '0-', '0-', 'eave', 1426.7, 385.8), ('CM', '511 Seventh', '0-', '.5', 'ridge', 1433.9, 317),
    ('CE', '511 Seventh', '0', '0', 'eave', 1483.5, None), ('CE', '511 Seventh', '1', '0', 'eave', 1766, None),
    ('CE', '511 Seventh', '0-', '0-', 'eave', 1469, 745), ('CE', '511 Seventh', '0-', '.5', 'ridge', 1469, 680),
    ('CM', '603 James, west', '0', '0', 'eave', 579, None), ('CM', '603 James, west', '0-', '0-', 'eave', 568.3, 507),
    ('CM', '603 James, west', '1', '0', 'eave', 707.6, None), ('CM', '603 James, west', '1+', '0-', 'eave', 709, 524.2),
    ('CM', '603 James, east', '1+', '1+', 'eave', 896, 499), ('CM', '603 James, east', '1', '1', 'eave', 883.5, None),
    ('CE', '603 James, west', '0', '0', 'eave', 500.4, None), ('CE', '603 James, west', '0-', '0-', 'eave', 485.7, 932),
    ('CE', '603 James, west', '1+', '0-', 'eave', 655.7, 941.8), ('CE', '603 James, east', '1+', '0-', 'eave', 794.6, 926.8),
    ('CM', '512 James', '0', '0', 'eave', 190.6, None), ('CM', '512 James', '1', '0', 'eave', 264, None),
    ('CM', '512 James', '1+', '.5', 'ridge', 287.5, 478.5), ('CE', '512 James', '1', '0', 'eave', 53, None), ('CE', '512 James', '1+', '.5', 'ridge', 79, 930),
    ('CM', '514 James', '1', '0', 'eave', 349.5, None), ('CM', '516 James', '1', '0', 'eave', 439.7, None),
    ('CM', '618 Fifth', '0', '0', 'eave', 327.5, None), ('CM', '618 Fifth', '1', '1', 'eave', 409.5, None),
    ('CM', '618 Fifth', '1+', '0-', 'eave', 381, 404.5), ('CE', '618 Fifth', '1+', '0-', 'eave', 180.5, 835.5),
    ('CE', '618 Fifth', '0', '0', 'eave', 108.5, None), ('CE', '618 Fifth', '1', '1', 'eave', 214.5, None),
    ('CM', '616 Fifth', '1', '1', 'eave', 425, None), ('CE', '616 Fifth', '0', '0', 'eave', 120.5, None),
    ('CM', '622 Fifth', '0', '0', 'eave', 383, None), ('CM', '622 Fifth', '1+', '0-', 'eave', 434.5, 369),
    ('CE', '622 Fifth', '0', '0', 'eave', 175, None), ('CE', '622 Fifth', '1+', '0-', 'eave', 244, 790),
    ('CM', '622 Fifth, rear', '1', '0', 'eave', 457, None), ('CE', '622 Fifth, rear', '1', '0', 'eave', 272.5, None),
    ('CM', '517 Cherry', '0', '0', 'eave', 531, None), ('CM', '517 Cherry', '1', '0', 'eave', 569, None), ('CM', '517 Cherry', '1', '1', 'eave', 612, None),
    ('CM', '517 Cherry', '.5', '0-', 'peak', 551, 376.5), ('CE', '517 Cherry', '.5', '0-', 'peak', 392, 795),
    ('CE', '517 Cherry', '0', '0', 'eave', 368, None), ('CE', '517 Cherry', '1', '0', 'eave', 414.5, None), ('CE', '517 Cherry', '1', '1', 'eave', 464, None),
    ('CM', '515 Cherry', '0', '0', 'eave', 611.5, None), ('CM', '515 Cherry', '1', '0', 'eave', 657, None), ('CM', '515 Cherry', '1', '1', 'eave', 683, None),
    ('CE', '515 Cherry', '0', '0', 'eave', 466.5, None), ('CE', '515 Cherry', '1', '0', 'eave', 523, None),
    ('CM', '614 Sixth', '0', '0', 'eave', 1010.5, None), ('CE', '614 Sixth', '0', '0', 'eave', 946, None), ('CE', '614 Sixth', '1', '0', 'eave', 1033, None),
    ('CM', 'Sixth and Cherry', '0', '0', 'eave', 1042, None), ('CE', 'Sixth and Cherry', '0', '0', 'eave', 972, None),
    ('CE', 'Sixth and Cherry', '1', '0', 'eave', 1099, None),
]
PICKS += [
    ('CM', '617 Fifth', '1', '1', 'eave', 208.5, None), ('CM', '617 Fifth', '1', '0', 'sill', 146, 439.5),
    ('CM', '416 Cherry', '0', '0', 'eave', 273, None), ('CM', '416 Cherry', '1', '0', 'eave', 302.5, None), ('CM', '416 Cherry', '1', '1', 'eave', 337, None),
    ('CM', '416 Cherry', '1+', '0-', 'eave', 303, 364.5), ('CE', '416 Cherry', '1+', '0-', 'eave', 58, 791),
    ('CE', '416 Cherry', '1', '0', 'eave', 57, None), ('CE', '416 Cherry', '1', '1', 'eave', 98, None),
    ('CM', '512 James', '1+', '0-', 'eave', 265, 513), ('CM', '516 James', '1+', '0-', 'eave', 441, 483),
    ('CM', '516 James', '1+', '1+', 'eave', 490.7, 473), ('CM', '514 James', '1+', '0-', 'eave', 351.4, 483.4),
    ('CM', '616 Fifth', '1+', '0-', 'eave', 401.5, 452.5), ('CM', '616 Fifth', '1+', '.5', 'ridge', 414, 433),
    ('CM', '515 Cherry', '.5', '0-', 'ridge', 622.8, 396), ('CM', '515 Cherry', '0-', '0-', 'eave', 610.5, 403.6),
    ('CE', '515 Cherry', '.5', '0-', 'ridge', 480, 811.5),
    ('CM', '614 Sixth', '0-', '0-', 'eave', 1005, 443.3), ('CM', '614 Sixth', '0-', '.5', 'ridge', 1015, 421),
    ('CE', '614 Sixth', '0-', '.5', 'ridge', 950, 817.8), ('CE', '614 Sixth', '1+', '.5', 'ridge', 1038.8, 817.8),
    ('CE', '614 Sixth', '0-', '0-', 'eave', 943.8, 843.6), ('CE', '614 Sixth', '1+', '0-', 'eave', 1028.7, 845.5),
    ('CM', 'Sixth and Cherry', '0-', '0-', 'eave', 1036, 401), ('CE', 'Sixth and Cherry', '0-', '0-', 'eave', 966.9, 794.7),
    ('CM', '622 Jefferson', '1', '0', 'low', 1388.5, 650), ('CM', '603 James, west', '0', '0', 'low', 577, 610),
    ('CM', '603 James, west', '1', '0', 'break', 706, 590),
    ('CE', '622 Jefferson', '0', '0', 'foot', 1178.8, 1030), ('CE', '603 James, west', '0', '0', 'foot', 500, 1010),
]
# The houses that still stood in 1891, in CZ.
PICKS += [
    ('CZ', '514 James', '1+', '0-', 'eave', 804.8, 382), ('CZ', '516 James', '1+', '0-', 'eave', 852.9, 383.6),
    ('CZ', '516 James', '1+', '1+', 'eave', 880, 380.7), ('CZ', '512 James', '1+', '.5', 'ridge', 770.7, 374),
    ('CZ', '622 Fifth', '1+', '0-', 'eave', 859.9, 315), ('CZ', '622 Fifth', '0-', '0-', 'eave', 827, 312),
    ('CZ', '622 Fifth', '1+', '1+', 'eave', 880, 312.8),
]
# Two of these corners are marks of Viewfinder that other photographs see too, from the wharves, from Denny
# Hill and from the court house. Their cameras are held.
SHARED = {18: ('622 Jefferson', '0-', '.5', 'ridge'), 17: ('603 James, west', '0-', '0-', 'eave')}
ELSEWHERE = ('CC', 'DA', 'J', 'U')
# Where the ridge does not run over the middle.
UNEVEN = {'516 Sixth', '515 Cherry', '616 Fifth'}
# Marks of Viewfinder that name a house measured here, and two that are no sharp corners.
OWN = {17, 18, 16}
SOFT = {68: 6, 268: 6}
WEST = 83                       # Here the sheet of blocks 21 and 33 meets that of 303 to 314.
PIXEL, MARK, FAR, MAP, SHEET, EAVES = 1.5, 2.5, 3, .5, 2.0, (.4, .2)
WIDE, LEVEL = .4, .03
START = {'CM': None, 'CE': None, 'CZ': None}


def seen_by(q, size, points):
    """As project, for a lens that was moved up or aside before the plate."""
    return project(q, size, points)+np.array(q.get('shift', [0, 0]))*size[0]


def views():
    out = {q['letter']: q for q in later_photographs.stored() if q['letter'] in START}
    first = json.loads((DATA/'later/captions.json').read_text())
    return out, first


class Fit:
    def __init__(self, drop=()):
        self.q, _ = views()
        self.size = {k: np.array(q['size'], float) for k, q in self.q.items()}
        self.mains = [h for h in HOUSES if h not in PARTS]
        self.heights = sorted({(p[1], p[4]) for p in PICKS})
        self.picks = [p for p in PICKS if p[1] not in drop]
        self.marks = {}
        for k, q in self.q.items():
            m = [m for m in q['marks'] if m['i'] not in (OWN if k != 'CZ' else {6})]
            self.marks[k] = ([a['name'] for a in m], np.array([a['xyz'] for a in m]), np.array([a['obs'] for a in m])*self.size[k],
                             np.array([SOFT.get(a['i'], MARK) for a in m]))
        self.elsewhere = [(q, np.array(q.get('size') or sizes[q['letter']], float), SHARED[m['i']], np.array(m['obs']))
                          for f in (DATA/'later/photographs.json', PUBLIC/'survey/controls.json') for q in json.loads(f.read_text())['photos']
                          if q['letter'] in ELSEWHERE for m in q['marks'] if m['i'] in SHARED]
        cams = [[*q['cam'], q['az'], q['tilt'], q['roll'], q['fov']] for q in (self.q[k] for k in 'CM CE CZ'.split())]
        low = {'sill': 0, 'low': 1, 'foot': 1, 'eave': 4, 'break': 4, 'ridge': 7, 'peak': 7}
        base = {h: -.5+.12*(HOUSES[h][0]-180) for h in HOUSES}
        self.n = 21
        self.start = np.concatenate([np.ravel(cams), np.zeros(4), np.zeros(2), np.zeros(2*len(self.mains)), np.full(len(HOUSES), EAVES[0]), np.zeros(2), np.zeros(3*len(HOUSES)),
                                     [base[h]+low[z] for h, z in self.heights]])

    def parts(self, p):
        n, m = self.n, len(self.mains)
        cams = {k: pose(p[7*i:7*i+7]) for i, k in enumerate(('CM', 'CE', 'CZ'))}
        east, west, late = p[n:n+2], p[n+2:n+4], p[n+4:n+6]
        own = dict(zip(self.mains, p[n+6:n+6+2*m].reshape(-1, 2)))
        over = dict(zip(HOUSES, p[n+6+2*m:n+6+2*m+len(HOUSES)]))
        at = n+6+2*m+len(HOUSES)
        for i, k in enumerate(('CM', 'CE')):
            cams[k]['shift'] = [0, p[at+i]]
        size = dict(zip(HOUSES, p[at+2:at+2+3*len(HOUSES)].reshape(-1, 3)))
        up = dict(zip(self.heights, p[at+2+3*len(HOUSES):]))
        return cams, east, west, late, own, over, up, size

    def plan(self, parts, h):
        _, east, west, _, own, _, _, size = parts
        w, d, _ = size[h]
        return np.array(HOUSES[h])+np.tile((west if HOUSES[h][0] < WEST else east)+own[PARTS.get(h, h)], 2)+[-w/2, -d/2, w/2, d/2]

    def point(self, parts, pick):
        _, h, a, b, z = pick[:5]
        x0, y0, x1, y1 = self.plan(parts, h)
        over = parts[5][h]
        slip = parts[7][h][2]
        at = [low+(high-low)*(float(k.rstrip('+-'))+(slip if k[:1] == '.' else 0))+over*(k.endswith('+')-k.endswith('-')*1) for low, high, k in ((x0, x1, a), (y0, y1, b))]
        return [*at, parts[6][h, z]]

    def away(self, parts, seen):
        q, size, spot, obs = seen
        return project(q, size, [self.point(parts, (q['letter'], *spot))])[0]-obs*size

    def misses(self, parts, picks):
        out = np.full((len(picks), 2), np.nan)
        for k in ('CM', 'CE', 'CZ'):
            i = [j for j, p in enumerate(picks) if p[0] == k]
            seen = np.array([[np.nan if c is None else c for c in picks[j][5:7]] for j in i], float)
            if i:
                out[i] = seen_by(parts[0][k], self.size[k], [self.point(parts, picks[j]) for j in i])-seen
        return out

    def errors(self, p, ):
        parts = self.parts(p)
        fitted = [q for q in self.picks if len(q) == 7]
        miss = self.misses(parts, fitted).ravel()
        out = [miss[~np.isnan(miss)]/PIXEL]
        for k, (_, xyz, seen, w) in self.marks.items():
            out.append(((seen_by(parts[0][k], self.size[k], xyz)-seen)/w[:, None]).ravel())
        out.append(np.ravel([self.away(parts, k)/(FAR*size[0]/1400) for k in self.elsewhere for size in [k[1]]]))
        flat = np.array([c[1:4] for c in fit_courthouse.CORNERS], float)+[*parts[3], 0]
        u = np.array([c[4] for c in fit_courthouse.CORNERS])
        out.append((seen_by(parts[0]['CZ'], self.size['CZ'], flat)[:, 0]-u)/2.5)
        return np.concatenate(out), np.concatenate([np.concatenate(parts[1:4])/SHEET, np.ravel(list(parts[4].values()))/MAP,
                                                   (np.array(list(parts[5].values()))-EAVES[0])/EAVES[1],
                                                   # A camera on a tripod stands level. What puts the horizon high in CM is its lens.
                                                   [p[4]/LEVEL, p[11]/LEVEL],
                                                   np.ravel([v/[WIDE, WIDE, .15 if h in UNEVEN else .01] for h, v in parts[7].items()]),
                                                   (p[-len(self.heights):]-self.start[-len(self.heights):])/6])

    def solve(self):
        def robust(p):
            miss, prior = self.errors(p)
            # soft_l1 on the pixels alone, so that a wrong pick loses its pull and the map keeps its own
            return np.concatenate([np.sign(miss)*np.sqrt(2*(np.sqrt(1+miss**2)-1)), prior])
        return least_squares(robust, self.start, x_scale='jac', max_nfev=400)


def scaled(fit, picks, miss):
    return miss*np.array([1400/fit.size[p[0]][0] for p in picks])[:, None]


def left_out(n):
    """Every sixth pick, from the n-th, as a fit without them has it. The marks stay in."""
    fit = Fit()
    out = [i for i, p in enumerate(PICKS) if i % 6 == n and len(p) == 7]
    # Only where another pick holds the same height, so that the point has a place.
    others = [(p[1], p[4]) for i, p in enumerate(PICKS) if i not in out and p[6] is not None]
    out = [i for i in out if PICKS[i][6] is None or (PICKS[i][1], PICKS[i][4]) in others]
    fit.picks = [p for i, p in enumerate(PICKS) if i not in out]
    parts = fit.parts(fit.solve().x)
    picks = [PICKS[i] for i in out]
    return list(zip(picks, scaled(fit, picks, fit.misses(parts, picks))))


def check():
    with ProcessPoolExecutor(3) as pool:
        rows = [r for part in pool.map(left_out, range(6)) for r in part]
    for k in ('CM', 'CE', 'CZ'):
        e = np.array([np.sqrt(np.nansum(m**2)) for p, m in rows if p[0] == k])
        print(k, 'left out in turn', len(e), 'points, middle', np.median(e).round(1), 'rms', np.sqrt(np.mean(e**2)).round(1), 'px at 1400')
    for p, m in rows:
        if np.nanmax(abs(m)) > 6:
            print('   ', *p[:5], m.round(1))


def main(write):
    fit = Fit()
    found = fit.solve()
    parts = fit.parts(found.x)
    spread = np.sqrt(np.diag(np.linalg.pinv(found.jac.T@found.jac)))
    for i, k in enumerate(('CM', 'CE', 'CZ')):
        print(k, 'east, north, up, turn, tilt, roll, lens', found.x[7*i:7*i+7].round(4), '±', spread[7*i:7*i+7].round(4))
    print('lens moved by', parts[0]['CM']['shift'], parts[0]['CE']['shift'], 'of the width; cost', round(found.cost, 1))
    print('the sheets of 1888 east and west, and that of 1893, are shifted by', *[k.round(2) for k in parts[1:4]])
    for k in fit.elsewhere:
        print('in', k[0]['letter'], *k[2], (fit.away(parts, k)*1400/k[1][0]).round(1))
    miss = scaled(fit, PICKS, fit.misses(parts, PICKS))
    for p, e in zip(PICKS, miss):
        if '-v' in sys.argv or np.nanmax(abs(e)) > 4:
            print(f'{p[0]} {p[1]:24}{p[2]:>4}{p[3]:>4} {p[4]:6}{e.round(1)}')
    for k, (names, xyz, seen, _) in fit.marks.items():
        e = (seen_by(parts[0][k], fit.size[k], xyz)-seen)*1400/fit.size[k][0]
        print(k, 'marks', '; '.join(f'{n} {a.round(1)}' for n, a in zip(names, e)))
    size = np.array([np.sqrt(np.nanmean(e**2)*(~np.isnan(e)).sum()) for e in miss])
    held = np.array([len(p) > 7 for p in PICKS])
    for k in ('CM', 'CE', 'CZ'):
        view = np.array([p[0] == k for p in PICKS])
        for name, which in (('fitted', view & ~held), ('held back', view & held)):
            if which.any():
                print(k, name, which.sum(), 'points, middle', np.median(size[which]).round(1), 'rms', np.sqrt(np.mean(size[which]**2)).round(1), 'px at 1400')
    print('house, moved from the map, eaves over, heights')
    zs = dict(zip(fit.heights, spread[-len(fit.heights):]))
    for h in HOUSES:
        print(f'{h:24}', fit.plan(parts, h).round(2), parts[4][PARTS.get(h, h)].round(2), parts[7][h].round(2), round(parts[5][h], 2),
              {z: f'{v:.2f}±{zs[a, z]:.2f}' for (a, z), v in parts[6].items() if a == h})
    if write:
        file = DATA/'later/captions.json'
        captions = json.loads(file.read_text())
        for i, k in enumerate(('CM', 'CE')):
            x, y, z, az, tilt, roll, fov = found.x[7*i:7*i+7].tolist()
            captions[k]['pose'] = dict(cam=np.round([x, y, z], 3).tolist(), az=round(az, 6), tilt=round(tilt, 6), roll=round(roll, 6), fov=round(fov, 4), centre=[.5, round(.5+float(parts[0][k]['shift'][1])*fit.size[k][0]/fit.size[k][1], 5)])
        file.write_text('{\n'+',\n'.join(f'{json.dumps(k)}: {json.dumps(c, ensure_ascii=False)}' for k, c in captions.items())+'\n}\n')
        later_photographs.recaption()
    return fit, found


if __name__ == '__main__':
    if 'check' in sys.argv:
        check()
    else:
        main('--write' in sys.argv)
