"""The camera of CU, from a roof north of Pike down Second and Front to the smoke of 6 June 1889.

    python3 -m seattle.fits.fit_after_the_fire_pike     prints the camera, the eaves and how far each mark is off

It checks the camera of the captions, which comes from nine points of Viewfinder, some of them near. Four of
the nine never enter the fit here. Corners of ten houses on the Sanborn maps of 1888 and 1893 are read in the
scan too. A house may move by about a metre on the ground as a whole, and those of one block of a sheet by
another metre together. The maps have no heights, so each house has an eave of its own. The height of the
camera hangs on Union Street, whose heights are printed at Front and at Second, and on Viewfinder's points.

The two cameras agree within the error of the fit, so the captions keep theirs.
"""
import numpy as np
from scipy.optimize import least_squares

from seattle.free_camera import project, spread
from seattle.tools import later_photographs

SIZE = np.array([1800, 1118.])
# The camera of the captions.
START = [-228.923, 403.911, 1.461, -1.7563, -.0342, 0, 2069]
HOUSE, SHEET, PIXEL, POINT = 1., 1., 1., 2.
CORNER, SOLVED = .15, .4   # metres that a corner of a roof, and a point of Viewfinder, may be off

# Block of a sheet, house: corners on the map and where they stand in the scan. None is a height that was not read.
HOUSES = {
    ('67 of 1893', 'terrace, 1519 Second, roof'): [(-236.3, 383., 1206, 985), (-236.3, 378.7, 1110, 918), (-232.3, 372.6, 715, None), (-236.3, 370.6, 957, None)],
    ('67 of 1893', '110 Pike'): [(-260.3, 337.8, 1437, 926), (-266.2, 337.8, 1597, 918), (-260.3, 324., 1303, 866)],
    ('66 of 1893', 'Concord House'): [(-259.9, 284.3, 1064, 742), (-294.8, 284.6, 1606, 729)],
    ('66 of 1893', 'Clayton House'): [(-259.9, 266.2, 998, 690), (-259.9, 252.6, 963, 676.5), (-294.8, 266.4, 1487, None)],
    ('66 of 1888', 'outhouse, 1410 Front'): [(-262.5, 216.3, 868, None), (-270.4, 216.3, 950, None)],
    ('60 of 1888', "the doctor's rear wing"): [(-268.2, 159.1, 836, None), (-273.3, 159.1, 878, None)],
    ('60 of 1888', 'stable on Second'): [(-223., 146.4, 465, 680), (-232.3, 146.4, 538, 679)],
    ('60 of 1888', 'shed behind it'): [(-235.5, 133., 570, None)],
    ('61 of 1888', '1326 Second'): [(-193.9, 155., 236, None)],
    ('61 of 1888', '1332 Second'): [(-192.5, 166.7, 205, None)],
}
# The north edge of the planks of Union: place, printed height there, pixels.
UNION = [((-222, 193.8), -24.9, (470, 746)), ((-240, 193.8), -25.4, (640, 748)), ((-255, 193.8), -25.9, (780, 751.5))]
OUT = ('plymouth spire', 'AA denny west peak', '2nd barn house', 'Disney castle spire')
MARKS = next(q for q in later_photographs.stored() if q['letter'] == 'CU')['marks']
# HELD never enters the fit.
HELD = {
    'Concord House, ridge east': ((-259.9, 280.2), 1048),
}


def solved(p, marks):
    return project(p, np.array([m['xyz'] for m in marks]), SIZE)-np.array([m['obs'] for m in marks])*SIZE


class Fit:
    def __init__(self):
        self.names = list(HOUSES)
        self.blocks = sorted({b for b, _ in self.names})
        c = [(i, *k) for i, h in enumerate(self.names) for k in HOUSES[h]]
        self.of = np.array([k[0] for k in c])
        self.block = np.array([self.blocks.index(b) for b, _ in self.names])
        self.plan = np.array([k[1:3] for k in c], float)
        self.read = np.array([k[4] is not None for k in c])
        self.seen = np.array([(k[3], k[4] or 0) for k in c], float)
        self.tall = np.array([any(k[3] is not None for k in HOUSES[h]) for h in self.names])
        self.away = np.hypot(PIXEL, CORNER*START[6]/np.hypot(*(self.plan-START[:2]).T))[:, None]
        self.marks = [m for m in MARKS if m['name'] not in OUT]
        self.far = np.array([[np.hypot(POINT, SOLVED*START[6]/np.hypot(*(np.array(m['xyz'][:2])-START[:2])))] for m in self.marks])
        n, b = len(self.names), len(self.blocks)
        q = np.r_[START, np.c_[np.zeros((n, 2)), np.full(n, -13.)].ravel(), np.zeros(2*b)]
        self.found = least_squares(self.misses, q, loss='soft_l1', x_scale='jac', max_nfev=500)
        self.dev, self.p = spread(self.found), self.found.x[:7]

    def errors(self, q):
        n = 7+3*len(self.names)
        h, s = q[7:n].reshape(-1, 3), q[n:].reshape(-1, 2)
        off = project(q[:7], np.c_[self.plan+h[self.of, :2]+s[self.block][self.of], h[self.of, 2]], SIZE)-self.seen
        off[:, 1] *= self.read
        union = np.array([project(q[:7], [[*a, z]], SIZE)[0, 1]-v for a, z, (_, v) in UNION])
        return off, union, h, s

    def misses(self, q):
        off, union, h, s = self.errors(q)
        return np.concatenate([(off/self.away).ravel(), union/2, (h[:, :2]/HOUSE).ravel(), (s/SHEET).ravel(), (h[~self.tall, 2]+13)/8,
                               (solved(q[:7], self.marks)/self.far).ravel()])


def main():
    fit = Fit()
    p, d = fit.p, fit.dev[:7]
    print('x y z', p[:3].round(2), '±', d[:3].round(2), 'yaw tilt roll', p[3:6].round(5), '±', d[3:6].round(5), 'lens', round(np.degrees(2*np.arctan(SIZE[0]/2/p[6])), 3), '±', round(np.degrees(d[6]/p[6]), 3))
    off, union, h, s = fit.errors(fit.found.x)
    size = np.hypot(*off.T)
    print(f'{len(size)} corners in the fit, middle {np.median(size):.1f}, worst {size.max():.1f} px of 1800; Union', union.round(1).tolist())
    for i, n in enumerate(fit.names):
        print(f'  {n[1]:32} eave {h[i, 2]:7.2f} ± {fit.dev[9+3*i]:.2f}  moved {(h[i, :2]+s[fit.block[i]]).round(1).tolist()}  off', off[fit.of == i].round(1).tolist())
    before = [m for m in MARKS]
    for m, a in zip(before, solved(p, before)):
        print(f"  Viewfinder, {m['name']:30}", a.round(1).tolist(), 'held back' if m['name'] in OUT else '')
    away = [np.hypot(*a) for m, a in zip(MARKS, solved(p, MARKS)) if m['name'] in OUT]
    print('never in the fit')
    for n, ((x, y), u) in HELD.items():
        i = next(i for i, k in enumerate(fit.names) if k[1].startswith('Concord' if 'Concord' in n else 'terrace'))
        miss = project(p, [[*(np.array([x, y])+h[i, :2]+s[fit.block[i]]), h[i, 2]]], SIZE)[0, 0]-u
        away.append(abs(miss))
        print(f'  {n:44}{miss:6.1f} across')
    print(f'{len(away)} held back, middle {np.median(away):.1f}, worst {max(away):.1f} px of 1800')
    held = np.r_[START, fit.found.x[7:]]
    stay = least_squares(lambda q: fit.misses(np.r_[START, q]), held[7:], loss='soft_l1', x_scale='jac', max_nfev=500)
    off, union, _, _ = fit.errors(np.r_[START, stay.x])
    size = np.hypot(*off.T)
    print(f'the camera of the captions: corners middle {np.median(size):.1f}, worst {size.max():.1f} px; Union', union.round(1).tolist())
    size = np.hypot(*solved(START, MARKS).T)
    print(f"  Viewfinder's {len(size)} points middle {np.median(size):.1f}, worst {size.max():.1f} px; cost {stay.cost:.1f} against {fit.found.cost:.1f}")


if __name__ == '__main__':
    main()
