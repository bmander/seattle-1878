"""The cameras of BG and BD, from the east side of Denny Hill over the swale to Capitol Hill and Lake Union.

    python3 -m seattle.fits.fit_denny_east_1892             prints the cameras and how far each mark is off
    python3 -m seattle.fits.fit_denny_east_1892 --write     puts them into the captions too

BG is McDonald's of about 1892, BD La Roche's of about 1891. Viewfinder has nine points in the
one and six in the other, most of them far away, and leaves both cameras at 7.7. Two more pictures
from the same slope help to tie them: E1, number 3956 of about 1890, UW seattle/1097, from beside
the camera of BD, and E2, La Roche's view from near Fifth and Stewart, UW laroche/338. The four
are solved together with one place for each mark.

The places come from the corners of the houses on the Sanborn map of 1893, which the tracing has to
about a metre, so each may move by that much. The map has no heights. A height is free unless
it is printed: those of the street crossings, and the spire of the church at Sixth and Virginia,
65 feet on the map. HELD never enters the fit. It is there to see whether the cameras are right
where nothing pulls them.
"""
import json
import sys

import numpy as np
from scipy.optimize import least_squares

from seattle.free_camera import GRID, axes, project, spread
from seattle.paths import DATA
from seattle.tools import later_photographs

SIZE = dict(BG=(1500, 853), BD=(1280, 721), E1=(768, 599), E2=(800, 451))
START = dict(BG=[-62, 665, 16, .245, -.06, 0, 2490], BD=[-55, 645, 15, .853, -.1, 0, 1530],
             E1=[-55, 650, 14, .85, -.05, 0, 1000], E2=[25, 650, 0, .9, -.03, 0, 1000])
SEEN = dict(BG=1.5, BD=1.5, E1=2.2, E2=2.2)  # pixels of a picture 1400 wide
MAP, LEVEL = 1.0, .015


def feet(f):
    return -55+f*.3048


# Name: place on the map, how far it may move, height and how far that may move, or None, and
# where it is seen. A None in a pixel is a height that was not read.
MARKS = {
    'church, tip of the spire': ((142.7, 787.7), 1, -2.9, 1.5, dict(BG=(34.5, 444), BD=(1003.5, 302), E2=(462.5, 226))),
    'church, front gable': ((137, 793), 4, None, None, dict(BD=(960, 372), E2=(434.5, 271))),
    'water tower of South Lake Union': ((542.2, 975), 1.5, None, None, dict(BG=(174, 372), BD=(1196, 264), E1=(652, 340), E2=(746, 231))),
    '1935 Fifth, south west': ((20.9, 712.1), 1, None, None, dict(BG=(133, None), BD=(849, None))),
    '1935 Fifth, south east': ((29.4, 714.5), 1, None, None, dict(BG=(173, 703.5), BD=(897.5, 442), E1=(716, 470))),
    '1935 Fifth, north west': ((14.1, 720.9), 1, None, None, dict(BD=(680, 445))),
    '1935 Fifth, top of the roof': ((20, 716), 6, None, None, dict(BD=(778, 403), E1=(655, 450))),
    '1933 Fifth, north west': ((23, 706), 1, None, None, dict(BG=(294, None), BD=(937, None))),
    '1933 Fifth, south west': ((24.8, 700.1), 1, None, None, dict(BG=(462, 768), BD=(1032.5, 499))),
    '1933 Fifth, south east': ((33, 702.4), 1, None, None, dict(BG=(478, None))),
    '1933 Fifth, west gable': ((23.9, 703.1), 1, None, None, dict(BG=(376, 691), BD=(985.5, 446))),
    'shed on the alley, north west': ((5.9, 686.4), 1, None, None, dict(BG=(664, None))),
    'shed on the alley, south west': ((7, 682.9), 1, None, None, dict(BG=(763, None))),
    'shed on the alley, west gable': ((6.5, 684.7), 1, None, None, dict(BG=(720, 752), BD=(1083, 492.5))),
    '1918 Fifth, north west': ((68.1, 680.3), 1, None, None, dict(BG=(1101, None), E2=(591, 350))),
    '1918 Fifth, south west': ((69, 676.3), 1, None, None, dict(BG=(1186, None), E2=(632, 355))),
    '1914 Fifth, north west': ((71.3, 673.9), 1, None, None, dict(BG=(1229, None), E2=(672, 383))),
    '1914 Fifth, south west': ((72.7, 668.7), 1, None, None, dict(E2=(731, 390))),
    # A white house at the corner of Fifth and Virginia that the map no longer has.
    'house at the corner, north west': ((63, 727), 20, None, None, dict(BG=(234.5, None), E2=(281.5, None))),
    'house at the corner, south west': ((65, 720), 20, None, None, dict(BG=(342, None), BD=(1080, None), E2=(316, None))),
    'house at the corner, west gable': ((64, 723.5), 20, None, None, dict(BG=(289, 619), BD=(1048, 404), E2=(299, 264))),
    '514 Virginia, north west': ((82, 779.4), 1, None, None, dict(BD=(785, 389))),
    '514 Virginia, south west': ((84.8, 768.5), 1, None, None, dict(BD=(843, 391))),
    '518 Virginia, south west': ((96.3, 771.9), 1, None, None, dict(BD=(882.5, 398))),
    '518 Virginia, south east': ((101.3, 773.6), 1, None, None, dict(BD=(899, None))),
    '522 Virginia, south west': ((107.9, 775.4), 1, None, None, dict(BD=(918, 407))),
    '522 Virginia, south east': ((112.9, 776.9), 1, None, None, dict(BD=(935, None))),
    '1913 Seventh, north west': ((221.9, 717.5), 1, None, None, dict(BG=(928, None))),
    '1913 Seventh, south west': ((223.9, 710.4), 1, None, None, dict(BG=(992, None))),
    'tenements at Seventh and Stewart, west': ((277.2, 664.6), 1, None, None, dict(BG=(1378, 576))),
    'tenements at Seventh and Stewart, north': ((284.8, 666.7), 1, None, None, dict(BG=(1363, 565))),
    '1934 Eighth, north west': ((331.9, 816.1), 1, None, None, dict(BG=(460, 532))),
    '1934 Eighth, south west': ((334.1, 809.2), 1, None, None, dict(BG=(510, 532))),
    '1930 Eighth, north west': ((339.8, 808.4), 1, None, None, dict(BG=(519.5, 533))),
    '1930 Eighth, south west': ((341.5, 801.4), 1, None, None, dict(BG=(567, 533))),
    '1922 Eighth, north west': ((347.4, 789.5), 1, None, None, dict(BG=(637, 540))),
    '1922 Eighth, south west': ((348.8, 784.3), 1, None, None, dict(BG=(669, 540))),
    'tin shop, 1907 Ninth, north west': ((416.6, 750.7), 1, None, None, dict(BG=(915, 411))),
    'tin shop, 1907 Ninth, south west': ((418.3, 745), 1, None, None, dict(BG=(947, 411))),
    '1901 Ninth, south west': ((421, 725.8), 1, None, None, dict(BG=(1042, 396))),
    # Printed heights: 79 feet at Eighth and Stewart. The walks lie a little higher.
    'Eighth and Stewart, north walk': ((364, 711.5), 1.5, feet(79)+.3, .8, dict(BG=(1112, 548))),
    'Eighth and Stewart, south walk': ((371, 693), 1.5, feet(79)+.3, .8, dict(BG=(1213, 536))),
    'crocket point': ((1363.1, 3017.3), 25, -49, 1, dict(BD=(352, 237.5), E1=(173, 341), E2=(293, 223))),
    'shore of Lake Union': ((1100, 2350), 500, -48.7, 1, dict(BD=(395, 235))),
    'chimney of the Western Mill': ((420, 1700), 400, None, None, dict(BD=(546, 247), E1=(280, 339), E2=(388, 229))),
    'white house by Lake Union': ((500, 900), 300, None, None, dict(BD=(845, 320), E1=(468, 374), E2=(516, 262))),
    'Eighth and Virginia, west': ((330, 800), 300, None, None, dict(BD=(955, 358.5), E2=(556, 284))),
}
# Edges of walks between two printed heights. Only the distance across the line counts.
EDGES = [
    ('Eighth, east walk, Virginia to Stewart', (333.8, 816.5, feet(60)+.3), (362.3, 712, feet(79)+.3), 'BG', [(500, 584), (600, 576.5), (700, 569), (790, 562.5), (900, 557), (1000, 549.5), (1100, 545)]),
    ('Ninth, west edge of the trestle, Virginia to Lenora', (410.5, 847.2, feet(94)), (369.5, 971.2, feet(56)), 'BG', [(187, 515.5), (250, 508), (300, 502), (340, 498.5)]),
    ('Fifth, east walk, Virginia to Stewart', (47.8, 746.1, feet(150)+.2), (84.4, 621.2, feet(124)+.2), 'E2', [(571, 390), (686, 423), (760, 446)]),
    ('Stewart, south walk, Ninth to Eighth, its two ends', (457.6, 716.3, feet(128)+.2), (363, 690.7, feet(79)+.2), 'BG', [(1121, 431), (1208, 540)]),
]
# The same, but never in the fit.
HELD_EDGES = [
    ('Stewart, south walk, Ninth to Eighth, between them', (457.6, 716.3, feet(128)+.2), (363, 690.7, feet(79)+.2), 'BG', [(1156, 480), (1180, 509)]),
    ('Ninth, east edge of the trestle, Virginia to Lenora', (427.5, 852.8, feet(94)), (386.5, 976.8, feet(56)), 'BG', [(187, 509), (250, 502.5), (300, 497), (340, 491.5)]),
]
# Never in the fit. The place is that of the map, or None if two pictures have to agree on it.
# The height is the printed one, or None.
HELD = {
    '1912 Eighth, north west': ((370.1, 758.7), None, dict(BG=(835.5, None))),
    '1912 Eighth, south west': ((372.7, 752.4), None, dict(BG=(877.5, None))),
    '1910 Eighth, north west': ((360.8, 748), None, dict(BG=(890, None))),
    '1910 Eighth, south west': ((361.3, 743.3), None, dict(BG=(917, None))),
    '1827 Eighth, north west': ((344.8, 655), None, dict(BG=(1437.5, None))),
    '1827 Eighth, south west': ((346.9, 648), None, dict(BG=(1481.5, None))),
    'frame at Ninth and Stewart, north west': ((493.8, 723.1), None, dict(BG=(1108, None))),
    'frame at Ninth and Stewart, south west': ((494.5, 716.6), None, dict(BG=(1140, None))),
    '1901 Ninth, north west': ((415.7, 744), None, dict(BG=(948, None))),
    '2000 Seventh, west gable': ((240, 816.6), None, dict(BG=(221, 607), BD=(1160, 412))),
    '2004 Seventh, north west': ((234.8, 826.8), None, dict(BG=(136, 615), BD=(1106, 417))),
    '2004 Seventh, south west': ((236.2, 821.6), None, dict(BG=(180, 615), BD=(1135, 417))),
    '710 Virginia, north west': ((272.4, 830.6), None, dict(BG=(229, 585), BD=(1178, 401))),
    'Stewart half way from Eighth to Seventh, south walk': ((314.5, 675.4), -32.1, dict(BG=(1302, 588))),
}


def across(cams, edge, rise=(0, 0)):
    """How far the pixels of an edge lie from the line between its two ends, which may be raised."""
    _, a, b, c, points = edge
    p, r = project(cams[c], np.array([a, b])+[[0, 0, rise[0]], [0, 0, rise[1]]], SIZE[c])
    t = (r-p)/np.hypot(*(r-p))
    return (np.array(points)-p)@[-t[1], t[0]]


class Fit:
    def __init__(self, use):
        self.use, self.names = use, [k for k, m in MARKS.items() if set(m[4]) & set(use)]
        rows = [MARKS[k] for k in self.names]
        self.place = np.array([m[0] for m in rows], float)
        self.near = np.array([m[1]*MAP for m in rows], float)
        self.level = np.array([-15 if m[2] is None else m[2] for m in rows], float)
        self.sure = np.array([40 if m[2] is None else m[3] for m in rows], float)
        self.edges = [e for e in EDGES if e[3] in use]
        self.seen = {c: np.array([(i, u, v or 0, v is not None) for i, m in enumerate(rows) if c in m[4] for u, v in [m[4][c]]], float) for c in use}

    def split(self, q):
        a, b = 7*len(self.use), 7*len(self.use)+3*len(self.names)
        return dict(zip(self.use, q[:a].reshape(-1, 7))), q[a:b].reshape(-1, 3), q[b:].reshape(-1, 2)

    def errors(self, q):
        """Pixels of the scan, by picture, and the distances from the edges of the walks."""
        cams, move, ends = self.split(q)
        at = np.c_[self.place+move[:, :2], move[:, 2]]
        off = {}
        for c, o in self.seen.items():
            off[c] = project(cams[c], at[o[:, 0].astype(int)], SIZE[c])-o[:, 1:3]
            off[c][:, 1] *= o[:, 3]
        return off, [across(cams, e, rise) for e, rise in zip(self.edges, ends)], at

    def misses(self, q):
        cams, move, ends = self.split(q)
        off, lines, _ = self.errors(q)
        scale = {c: SEEN[c]*SIZE[c][0]/1400 for c in self.use}
        return np.concatenate([np.clip(off[c]/scale[c], -900, 900).ravel() for c in self.use]
                              + [d/scale[e[3]]/np.sqrt(len(d)/2) for d, e in zip(lines, self.edges)]
                              + [move[:, 0]/self.near, move[:, 1]/self.near, (move[:, 2]-self.level)/self.sure, ends.ravel()/.8, [cams[c][5]/LEVEL for c in self.use]])

    def solve(self):
        q = np.concatenate([np.ravel([START[c] for c in self.use]), np.c_[0*self.place, self.level].ravel(), np.zeros(2*len(self.edges))])
        self.found = least_squares(self.misses, q, loss='soft_l1', x_scale='jac', max_nfev=200)
        self.dev = spread(self.found)[:7*len(self.use)].reshape(-1, 7)
        self.cams = self.split(self.found.x)[0]
        return self


def held(cams):
    """How far the marks that the fit never saw are off, in pixels of the scan. Only a height that no one knows is chosen for them."""
    out = []
    for name, (place, z, seen) in HELD.items():
        def off(h):
            return np.concatenate([(project(cams[c], [*place, h[0]], SIZE[c])[0]-[u, v or 0])*[1, v is not None] for c, (u, v) in seen.items()])
        h = [z] if z is not None else least_squares(off, [-25.]).x if any(v for _, v in seen.values()) else [-25]
        out.append((name, dict(zip(seen, off(h).reshape(-1, 2).round(1).tolist())), round(float(h[0]), 1)))
    return out


def turned(p):
    """The direction, tilt and roll of a camera as the captions have them, the direction counted from north."""
    turn = axes(p)
    ahead, right = GRID.T@turn[2], GRID.T@turn[0]
    az = float(np.arctan2(-ahead[0], ahead[1]))
    level = np.array([np.cos(az), np.sin(az), 0])
    return dict(az=az, tilt=float(np.arcsin(ahead[2])), roll=float(np.arctan2(right@np.cross(level, ahead), right@level)))


def met(cams, stored):
    """The places of the marks that both pictures have, where the two lines of sight meet. Viewfinder had
    guessed them from cameras that stood 6 m too low."""
    seen = {c: {m['i']: m['obs'] for m in stored[c]['marks']} for c in ('BG', 'BD')}
    old = {m['i']: m['xyz'] for m in stored['BG']['marks']}
    out = {}
    for i in sorted(set(seen['BG'])&set(seen['BD'])):
        miss = lambda q: np.concatenate([project(cams[c], q[None], SIZE[c]).ravel()[:2]-np.array(seen[c][i])*SIZE[c] for c in seen])
        out[i] = least_squares(miss, np.array(old[i], float)).x.round(3).tolist()
    return out


def main(write):
    fit = Fit(['BG', 'BD', 'E1', 'E2']).solve()
    off, lines, at = fit.errors(fit.found.x)
    for c, p, d in zip(fit.use, fit.cams.values(), fit.dev):
        size = np.hypot(*off[c].T)*1400/SIZE[c][0]
        print(c, 'x y z', p[:3].round(2), '±', d[:3].round(2), 'yaw tilt roll', p[3:6].round(4), '±', d[3:6].round(4), 'lens', round(np.degrees(2*np.arctan(SIZE[c][0]/2/p[6])), 2),
              f'{len(size)} marks, middle {np.median(size):.2f}, worst {size.max():.1f} px of 1400')
    for i, name in enumerate(fit.names):
        print(f'{name:42}', {c: off[c][j].round(1).tolist() for c in fit.use for j, o in enumerate(fit.seen[c]) if o[0] == i},
              'moved', np.hypot(*(at[i, :2]-fit.place[i])).round(1), 'height', at[i, 2].round(1))
    for e, d in zip(fit.edges, lines):
        print(e[0], d.round(1))
    print('\nheld back')
    away = {c: [] for c in fit.use}
    for name, miss, h in held(fit.cams):
        print(f'{name:52}', miss, 'height', h)
        for c, e in miss.items():
            away[c].append(np.hypot(*e)*1400/SIZE[c][0])
    for e in HELD_EDGES:
        print(f'{e[0]:52}', e[3], across(fit.cams, e).round(1).tolist())
        away[e[3]] += np.abs(across(fit.cams, e)*1400/SIZE[e[3]][0]).tolist()
    print({c: f'{len(v)} marks, middle {np.median(v):.1f}, worst {max(v):.1f} px of 1400' for c, v in away.items() if v})
    if write:
        file = DATA/'later/captions.json'
        captions = json.loads(file.read_text())
        for c in ('BG', 'BD'):
            pose = turned(fit.cams[c])
            captions[c].pop('lift', None)
            captions[c]['pose'] = dict(cam=fit.cams[c][:3].round(3).tolist(), **{k: round(v, 6) for k, v in pose.items()}, fov=round(float(np.degrees(2*np.arctan(SIZE[c][0]/2/fit.cams[c][6]))), 4))
        file.write_text('{\n'+',\n'.join(f'{json.dumps(k)}: {json.dumps(c, ensure_ascii=False)}' for k, c in captions.items())+'\n}\n')
        stored = later_photographs.stored()
        places = met(fit.cams, {q['letter']: q for q in stored})
        for q in stored:
            if q['letter'] in ('BG', 'BD'):
                for m in q['marks']:
                    m['xyz'] = places.get(m['i'], m['xyz'])
        later_photographs.write(stored)
        later_photographs.recaption()


if __name__ == '__main__':
    main('--write' in sys.argv)
