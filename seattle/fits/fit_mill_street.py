"""The shops across from the Yesler-Leary Building, and the cameras of DV, DW, DY, DX, EA and ED with them.

    python3 -m seattle.fits.fit_mill_street          the cameras, the points, and how far each is off, 5 s
    python3 -m seattle.fits.fit_mill_street check    the same with groups of points left out in turn, and how far they are then off
    python3 -m seattle.fits.fit_mill_street write    the six entries of data/later/photographs.json

fit_yesler_leary.py solves these cameras from the Yesler-Leary Building alone. It fills one side of each picture,
and on the other side the cameras were 5 to 9 px off at 900 wide. Here they keep every mark on that building and take
in what stands on the other side: in DV, DW and DY the wooden stores on the east side of Front Street, north of
James, and in DX, EA and ED the brick corner of Mill and Commercial. The corner of the Occidental Hotel holds the
last three too, at the place of fit_first_street_car.py. Its edges farther along Mill Street hold ED alone.

Two pictures from places 5 m apart say little about depth along the street, so the walls between the stores
are drawn to those of the map of 1888, with `MAP` metres of freedom. DY looks from farther east and higher. It was
no part of the solution when the corner store was first measured, and it met the corner to 0.3 px.
"""
import json
import sys
from math import asin, atan2

import numpy as np
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation

from seattle.free_camera import basis, entry, spread
from seattle.paths import DATA

MAP = .8
# How far a camera may go: metres, radians, the lens as a share, and the middle of the plate in shares of the width.
FREE = np.array([2, 2, 1, .06, .06, .03, .08, .05, .05])
FIRST = dict(DV=-4801, DW=-4831, DY=-4861, DX=-4871, EA=-4881, ED=-4891)
# Pixels of the prints in public/survey/later.
SEEN = {
    'corner store, top of the front at the wall': dict(DV=(1511, 769), DW=(1411, 580), DY=(611.2, 196.2)),
    'corner store, south end of the cornice': dict(DV=(1471, 772), DW=(1371, 580)),
    'corner store, north end of the cornice': dict(DV=(1427, 834), DW=(1286, 618)),
    'corner store, eave at the front': dict(DV=(1516, 862), DW=(1408, 675)),
    'corner store, head of the corner board': dict(DV=(1510, 870), DW=(1398, 685)),
    'corner store, top of the posters': dict(DV=(1521, 1085), DW=(1391, 895)),
    'corner store, west side of the chimney': dict(DV=(1747, 793), DW=(1615, 606)),
    'corner store, east side of the chimney': dict(DV=(1770, 790), DW=(1637, 605)),
    'corner store, east head of the first window': dict(DV=(1733, 887), DW=(1609, 709)),
    'corner store, west head of the first window': dict(DV=(1683, 889), DW=(1563, 709)),
    'corner store, foot of the corner': dict(DV=(1522, 1224), DW=(1388, 1050)),
    '604 Front, south end of the cornice': dict(DV=(1433, 872), DW=(1279, 655)),
    '604 Front, north end of the cornice': dict(DV=(1404, 918), DW=(1226, 680)),
    '604 Front, head of the corner board': dict(DV=(1445, 888), DW=(1288, 669)),
    '606 Front, top of the front at the wall': dict(DV=(1412, 853), DW=(1234, 618)),
    '606 Front, south end of the raised part': dict(DV=(1400, 854), DW=(1221, 618)),
    '606 Front, south end of the cornice': dict(DV=(1384, 884), DW=(1202, 648)),
    '606 Front, north end of the cornice': dict(DV=(1358, 924), DW=(1155, 671)),
    'Masonic Hall, top of the front': dict(DV=(1351, 964), DW=(1122, 693)),
    'Masonic Hall, eave at the front': dict(DV=(1352, 1006), DW=(1120, 739)),
    'Masonic Hall, north end of the cornice': dict(DV=(1311, 975), DW=(1075, 697)),
    'pole with one arm, top': dict(DV=(1308, 590), DW=(1186, 351), DY=(567.6, 105.9)),
    'pole with five arms, top': dict(DV=(1288, 738), DW=(1118, 490), DY=(587.4, 149)),
    'striped pole, top': dict(DV=(1557, 730), DW=(1476, 566), DY=(601.5, 195.6)),
    'Mill and Commercial, north urn on the cut corner': dict(DX=(1627, 362), EA=(1063, 444)),
    'Mill and Commercial, south urn on the cut corner': dict(DX=(1748, 306), EA=(1101, 443)),
    'Mill and Commercial, east end of the cornice': dict(DX=(1550, 661), EA=(1040, 497), ED=(494, 112)),
    'Mill Street beside it, west end of the cornice': dict(DX=(1551, 719), ED=(497, 137)),
    'Mill and Commercial, iron chimney': dict(DX=(1625, 240), EA=(1067, 364)),
}
# What the map of 1888 gives across Front Street.
LOTS = {'corner store, eave at the front': -586.5, 'corner store, north end of the cornice': -579.8, '604 Front, south end of the cornice': -578.2, '604 Front, north end of the cornice': -571.2,
        '606 Front, top of the front at the wall': -571.2, 'Masonic Hall, top of the front': -546.2, 'Masonic Hall, eave at the front': -549.8}
# Upright edges of the Occidental Hotel, x, y and pixels from the left.
HOTEL = dict(DX={(-299.42, -610): 1131, (-298.87, -611.46): 1150, (-282.95, -621.27): 1204, (-266.86, -631.18): 1250},
             ED={(-299.42, -610): 331, (-299.43, -605.76): 300, (-298.87, -611.46): 339, (-282.95, -621.27): 361},
             EA={(-299.42, -610): 757, (-299.43, -605.76): 700, (-298.87, -611.46): 766, (-282.95, -621.27): 790, (-266.86, -631.18): 812})


class Camera:
    def __init__(self, q):
        self.size = np.array(q['size'], float)
        self.cam, self.turn = np.array(q['cam']), np.array(q['axes'])
        self.focal = self.size[0]/2/np.tan(np.radians(q['fov']/2))
        self.middle = np.array(q.get('centre', [.5, .5]))*self.size
        old = [m for m in q['marks'] if m['i'] > FIRST[q['letter']] or m['i'] < FIRST[q['letter']]-30]
        self.old = old
        self.at, self.seen = np.array([m['xyz'] for m in old]), np.array([m['obs'] for m in old])*self.size

    def row(self, move):
        """The camera moved, as free_camera has it, and the middle of the plate."""
        right, _, ahead = turn = Rotation.from_rotvec(move[3:6]).as_matrix()@self.turn
        yaw, tilt = atan2(ahead[1], ahead[0]), asin(ahead[2])
        level, up, _ = basis(yaw, tilt, 0)
        return [*(self.cam+move[:3]), yaw, tilt, atan2(right@up, right@level), self.focal*np.exp(move[6])], self.middle+move[7:]*self.size[0], turn

    def draw(self, move, at):
        p, middle, turn = self.row(move)
        x, y, far = turn@(np.atleast_2d(at)-p[:3]).T
        return np.c_[middle[0]+p[6]*x/far, middle[1]-p[6]*y/far]


def solve(cams, leave=()):
    """Both groups of pictures. They share no point."""
    a, b = (part({k: cams[k] for k in g}, leave) for g in (('DV', 'DW', 'DY'), ('DX', 'EA', 'ED')))
    return {**a[0], **b[0]}, {**a[1], **b[1]}, {**a[2], **b[2]}


def part(cams, leave):
    names, letters = [n for n in SEEN if n not in leave and set(SEEN[n]) & set(cams)], list(cams)

    def meet(n):
        a, b = np.eye(3)*1e-6, np.zeros(3)
        for k, (u, v) in SEEN[n].items():
            c = cams[k]
            r = c.turn.T@[(u-c.middle[0])/c.focal, (c.middle[1]-v)/c.focal, 1]
            q = np.eye(3)-np.outer(r, r)/(r@r)
            a, b = a+q, b+q@c.cam
        return np.linalg.solve(a, b)
    start = np.r_[np.zeros(9*len(letters)), np.ravel([meet(n) for n in names])]

    def split(q):
        return dict(zip(letters, q.reshape(-1)[:9*len(letters)].reshape(-1, 9))), dict(zip(names, q[9*len(letters):].reshape(-1, 3)))

    def errors(q):
        moves, points = split(q)
        out = []
        for k, c in cams.items():
            s = 900/c.size[0]
            out += [((c.draw(moves[k], c.at)-c.seen)*s).ravel(), moves[k]/FREE]
            if k in HOTEL:
                near = {a: u for a, u in HOTEL[k].items() if k == 'ED' or a[0] < -298}
                out.append((c.draw(moves[k], [(*a, -41.4) for a in near])[:, 0]-np.array(list(near.values())))*s)
        for n in names:
            out += [(cams[k].draw(moves[k], points[n])[0]-p)*900/cams[k].size[0] for k, p in SEEN[n].items()]
        out += [[(points[n][1]-y)/MAP] for n, y in LOTS.items() if n in points]
        out.append([(points['corner store, eave at the front'][0]-points['Masonic Hall, eave at the front'][0])/.4] if 'Masonic Hall, eave at the front' in points and 'corner store, eave at the front' in points else [0])
        return np.concatenate(out)
    t = least_squares(errors, start, loss='soft_l1', f_scale=1.5, x_scale='jac')
    return (*split(t.x), {**dict(zip(letters, spread(t).reshape(-1)[:9*len(letters)].reshape(-1, 9))), **dict(zip(names, spread(t)[9*len(letters):].reshape(-1, 3)))})


def main():
    np.set_printoptions(suppress=True, linewidth=160)
    path = DATA/'later/photographs.json'
    photos = json.loads(path.read_text())['photos']
    cams = {q['letter']: Camera(q) for q in photos if q['letter'] in FIRST}
    cams = {k: cams[k] for k in FIRST}
    moves, points, sd = solve(cams)
    for k, c in cams.items():
        e = np.hypot(*(c.draw(moves[k], c.at)-c.seen).T)*900/c.size[0]
        print(k, 'moved', moves[k].round(3), '±', sd[k][:3].round(2), f'old marks, median {np.median(e):.2f}, worst {e.max():.1f}')
        if k in HOTEL:
            u = c.draw(moves[k], [(*a, -41.4) for a in HOTEL[k]])[:, 0]
            print('   edges of the hotel, left or right by', ((u-np.array(list(HOTEL[k].values())))*900/c.size[0]).round(1))
    for n, at in points.items():
        off = {k: np.round((cams[k].draw(moves[k], at)[0]-p)*900/cams[k].size[0], 1).tolist() for k, p in SEEN[n].items()}
        print(n.ljust(50), at.round(2), '±', sd[n].round(2), off)
    if sys.argv[1:] == ['check']:
        for group in ('corner store', '604', '606', 'Masonic', 'pole', 'Mill and'):
            out = [n for n in SEEN if group in n]
            m = solve(cams, out)[0]
            # A point that was left out is put where the first of its pictures and the full solution have it, and drawn in all.
            print(group, 'left out:', {k: round(float(np.median([np.hypot(*(cams[k].draw(m[k], points[n])[0]-SEEN[n][k]))*900/cams[k].size[0] for n in out if k in SEEN[n]])), 1)
                                       for k in cams if any(k in SEEN[n] for n in out)})
    if sys.argv[1:] == ['write']:
        for i, q in enumerate(photos):
            if (k := q['letter']) not in cams:
                continue
            c = cams[k]
            p, middle, _ = c.row(moves[k])
            row = entry(k, p, {n: (points[n], SEEN[n][k]) for n in SEEN if k in SEEN[n]}, q['size'], q['source'], FIRST[k], tuple(middle/c.size))
            for m, at in zip(c.old, c.draw(moves[k], c.at)):
                m.update(fit=np.round(at/c.size, 5).tolist(), err=round(float(np.hypot(*(at-np.array(m['obs'])*c.size))*900/c.size[0]), 2))
            marks = c.old+row['marks']
            photos[i] = {**q, **{w: row[w] for w in ('lat', 'lng', 'alt', 'az', 'tilt', 'roll', 'fov', 'centre', 'cam', 'axes')}, 'marks': marks, 'rms': round(float(np.sqrt(np.mean([m['err']**2 for m in marks]))), 2)}
            print(k, 'error at 900 wide', q['rms'], 'to', photos[i]['rms'], 'with', len(marks), 'marks')
        path.write_text('{"photos": [\n'+',\n'.join('  '+json.dumps(q, ensure_ascii=False) for q in photos)+'\n]}\n')


if __name__ == '__main__':
    main()
