"""The shops across from the Yesler-Leary Building, and the cameras of DV, DW, DY, DX, EA and ED with them.

    python3 -m seattle.fits.fit_mill_street          the cameras, the points, and how far each is off, 5 s
    python3 -m seattle.fits.fit_mill_street check    the same with groups of points left out in turn, and how far they are then off
    python3 -m seattle.fits.fit_mill_street write    the nine entries of data/later/photographs.json. Then run
                                                     fit_mill_street_hotel.py and fit_mill_street_roofs.py with `write` too

fit_yesler_leary.py solves these cameras from the Yesler-Leary Building alone. It fills one side of each picture,
and on the other side the cameras were 5 to 9 px off at 900 wide. Here they keep every mark on that building and take
in what stands on the other side: in DV, DW and DY the wooden stores on the east side of Front Street, north of
James, and in DX, EA and ED the brick corner of Mill and Commercial. The corner of the Occidental Hotel holds the
last three too, at the place of fit_first_street_car.py. Its edges farther along Mill Street hold ED alone.

Two pictures from places 5 m apart say little about depth along the street, so the walls between the stores
are drawn to those of the map of 1888, with `MAP` metres of freedom. DY looks from farther east and higher. It was
no part of the solution when the corner store was first measured, and it met the corner to 0.3 px.

The Yesler-Leary Building alone does not tell which way it faces: a picture of it turns along with it. fit_yesler_leary.py
has it 0.8 degrees off the line of Front Street on the map of 1888 and 1.1 off that of Mill Street, and DW, held by it,
drew Frye's Opera House 24 px of 900 too far right. `FAR` has that house at the place that CD, CF and CP give it from the
bay and from Denny Hill, and the Clayton Block of the map. So the building is turned here about its corner until
`FRONT` is the bearing of its front on Front Street, with the marks on it. DV and DW alone would turn it by 1.6 degrees,
the pictures along Mill Street and the hotel by 0 to 0.3, and all of them together by 0.7. The map has 0.8. DU, EC and
EE, which see little else, go round with it.
"""
import json
import sys
from math import asin, atan2
from warnings import catch_warnings

import numpy as np
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation

from seattle.free_camera import basis, entry, spread
from seattle.paths import DATA

MAP = .8
# The two ends of the stores across the street lie in one line, within so many metres.
LINE = 1
SOFT = 1.5
# How far a camera may go: metres, radians, the lens as a share, and the middle of the plate in shares of the width.
FREE = np.array([2, 2, 1, .06, .06, .03, .08, .05, .05])
FIRST = dict(DV=-4801, DW=-4831, DY=-4861, DX=-4871, EA=-4881, ED=-4891)
# The corner about which the Yesler-Leary Building turns, and the bearing of Front Street on the map of 1888. Two marks
# of DW on that front tell its bearing in the file. Pictures of nothing else turn with it.
CORNER, FRONT = np.array([-329.5, -586, 0]), 89.8
WALL = 'bay on Front nearest the corner, sill, back left', 'north bay on Front, sill, back left'
ALONG = 'DU', 'EC', 'EE'
# Marks of DW that fit_mill_street_roofs.py places, with the camera that is solved here.
LATER = 'Safe Deposit Building', 'Front Street 6'
# What DW sees at Marion and Columbia Street: the place, and pixels of the print. None where only one can be read.
FAR = {
    "Frye's Opera House, south-west corner of the flat top of the dome": ((-301.9, -291.5, -19.6), (916.8, 703.8)),
    "Frye's Opera House, south-east corner of the flat top of the dome": ((-298.8, -291.5, -19.6), (930, 703.8)),
    "Frye's Opera House, top of the end bay": ((-303.3, -307.1, -23.8), (None, 719.5)),
    "Frye's Opera House, south wall at the front": ((-304, -307.8, -33), (904, None)),
    'Clayton Block, south wall at the front': ((-308.1, -401.1, -36), (922.5, None))}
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


def turning(photos):
    """What turns the building in the file to the line of the map. After `write` it turns no more."""
    marks = {m['name']: m['xyz'] for q in photos if q['letter'] == 'DW' for m in q['marks']}
    x, y, _ = np.subtract(*[marks[n] for n in reversed(WALL)])
    return Rotation.from_rotvec([0, 0, atan2(y, x)-np.radians(FRONT)]).as_matrix()


class Camera:
    def __init__(self, q, turn=np.eye(3)):
        self.size = np.array(q['size'], float)
        self.cam, self.turn = np.array(q['cam']), np.array(q['axes'])
        self.focal = self.size[0]/2/np.tan(np.radians(q['fov']/2))
        self.middle = np.array(q.get('centre', [.5, .5]))*self.size
        old = [m for m in q['marks'] if m['i'] > FIRST[q['letter']] or m['i'] < FIRST[q['letter']]-30] if q['letter'] in FIRST else q['marks']
        old = [m for m in old if not m['name'].startswith(LATER)]
        self.old = old
        # They are all on the Yesler-Leary Building and turn with it.
        self.at, self.seen = CORNER+(np.array([m['xyz'] for m in old])-CORNER)@turn, np.array([m['obs'] for m in old])*self.size

    def along(self, turn):
        """The camera turned with the building, so that it sees the same."""
        self.cam, self.turn = CORNER+(self.cam-CORNER)@turn, self.turn@turn
        return self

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


def far(c, move):
    """How far the houses up the street are off in DW, at 900 wide."""
    at = c.draw(move, [a for a, _ in FAR.values()])
    return {n: [(a-b)*900/c.size[0] for a, b in zip(p, uv) if b is not None] for (n, (_, uv)), p in zip(FAR.items(), at)}


def firm(e):
    """An error that the soft loss gives back as its square. These places are known, so a wide miss is no bad pick."""
    return np.sign(e)*SOFT*np.sqrt((1+e*e/(2*SOFT**2))**2-1)


def solve(cams, leave=()):
    """Both groups of pictures. They share no point."""
    a, b = (part({k: cams[k] for k in group}, leave) for group in (('DV', 'DW', 'DY'), ('DX', 'EA', 'ED')))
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
        if 'DW' in cams and 'far' not in leave:
            out += [firm(np.array(e)) for e in far(cams['DW'], moves['DW']).values()]
        for n in names:
            out += [(cams[k].draw(moves[k], points[n])[0]-p)*900/cams[k].size[0] for k, p in SEEN[n].items()]
        out += [[(points[n][1]-y)/MAP] for n, y in LOTS.items() if n in points]
        out.append([(points['corner store, eave at the front'][0]-points['Masonic Hall, eave at the front'][0])/LINE] if 'Masonic Hall, eave at the front' in points and 'corner store, eave at the front' in points else [0])
        return np.concatenate(out)
    t = least_squares(errors, start, loss='soft_l1', f_scale=SOFT, x_scale='jac')
    return (*split(t.x), {**dict(zip(letters, spread(t).reshape(-1)[:9*len(letters)].reshape(-1, 9))), **dict(zip(names, spread(t)[9*len(letters):].reshape(-1, 3)))})


def main():
    np.set_printoptions(suppress=True, linewidth=160)
    path = DATA/'later/photographs.json'
    photos = json.loads(path.read_text())['photos']
    turn = turning(photos)
    cams = {q['letter']: Camera(q, turn) for q in photos if q['letter'] in FIRST}
    cams = {k: cams[k] for k in FIRST}
    moves, points, sd = solve(cams)
    for n, e in far(cams['DW'], moves['DW']).items():
        print('  ', n.ljust(66), np.round(e, 1))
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
        cams |= {q['letter']: Camera(q, turn).along(turn) for q in photos if q['letter'] in ALONG}
        for i, q in enumerate(photos):
            if (k := q['letter']) not in cams:
                continue
            c = cams[k]
            if k in ALONG:
                moves[k] = np.zeros(9)
            p, middle, _ = c.row(moves[k])
            with catch_warnings(action='ignore'):  # DU, EC and EE have no picks here, and no mean of their errors.
                row = entry(k, p, {n: (points[n], SEEN[n][k]) for n in SEEN if k in SEEN[n]}, q['size'], q['source'], FIRST.get(k), tuple(middle/c.size))
            for m, xyz, at in zip(c.old, c.at, c.draw(moves[k], c.at)):
                m.update(xyz=xyz.round(3).tolist(), fit=np.round(at/c.size, 5).tolist(), err=round(float(np.hypot(*(at-np.array(m['obs'])*c.size))*900/c.size[0]), 2))
            marks = c.old+row['marks']
            photos[i] = {**q, **{w: row[w] for w in ('lat', 'lng', 'alt', 'az', 'tilt', 'roll', 'fov', 'centre', 'cam', 'axes')}, 'marks': marks, 'rms': round(float(np.sqrt(np.mean([m['err']**2 for m in marks]))), 2)}
            print(k, 'error at 900 wide', q['rms'], 'to', photos[i]['rms'], 'with', len(marks), 'marks')
        path.write_text('{"photos": [\n'+',\n'.join('  '+json.dumps(q, ensure_ascii=False) for q in photos)+'\n]}\n')


if __name__ == '__main__':
    main()
