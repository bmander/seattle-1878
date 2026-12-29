"""The camera of CL, from the gallery of the Coppins water tower west over the Central School.

    python3 -m seattle.fits.fit_water_tower             prints the camera, the heights and how far each mark is off
    python3 -m seattle.fits.fit_water_tower --write     puts the camera into the captions too

Viewfinder has ten points in this picture. Nine of them are good to 2 px. The tenth, 187, "blocky
building", is 120 px from where the picture has it, and is dropped in the captions.
All of them lie beyond the school, so they say little of the houses below the tower. Here the corners of
houses on the Sanborn map of 1888 are read in the scan, from Seventh to Eighth. The map puts a house to
about a metre, so every house may move by that much as a whole. It has no heights, so each house
has an eave and a foot of its own, which its corners share. The three houses on Madison have two storeys in front of the dashed line of the map only, and
their south corners are those of that line.

HELD never enters the fit.
"""
import json
import sys

import numpy as np
from scipy.optimize import least_squares

from seattle.free_camera import project, spread
from seattle.paths import DATA
from seattle.tools import later_photographs

SIZE = np.array([1800, 1076.])
MAP, PIXEL, SURVEY = 1., 1.2, 1.2
# House: corners on the map and where they stand in the scan, at the eave.
HOUSES = {
    '810 Seventh': [(283.3, -380.2, 97.1, 833.6), (292, -380.3, 118.6, 837)],
    'wing of 810 Seventh': [(296.4, -377.6, 169.4, 872), (296.5, -373, 206.4, 868)],
    'tenements on Marion': [(299.8, -346.4, 464.6, 810.5), (318.4, -346.4, 545, 832.3), (318.4, -337.7, 615.9, 831.4)],
    '750 Marion': [(324.7, -347.9, 565.4, 866.6), (331.6, -347.9, 604.3, 877)],
    'house on the alley': [(314.1, -315, 770.3, 786), (319, -315, 796.7, 793.6), (319, -308.6, 842.6, 787)],
    'Eighth and Marion': [(345.3, -311.6, 971.1, 833.6), (353, -311.6, 1019, 842.6)],
    '911 Eighth': [(349, -278.8, 1231.6, 729.5), (358.7, -278.8, 1289.6, 735.3), (358.7, -271.3, 1336, 728.7)],
    '717 Madison': [(328.6, -256.9, 1223.6, 687.6), (339, -256.9, 1287, 692.6)],
    '721 Madison': [(343.9, -255.2, 1331.8, 704), (351.9, -255.2, 1379.6, 709.5)],
    '723 Madison': [(353, -255.2, 1388.6, 710.6), (360.5, -255.2, 1438.9, 714.8)],
}
HELD = {
    'house on Marion near Seventh, south west': (294.1, -294.6, 817.1),
    'house on Marion near Seventh, wing, south east': (306.7, -294.6, 879.3),
    '722 Madison, south west': (350.4, -217.8, 1573),
    '722 Madison, south east': (358.4, -217.8, 1632),
    '722 Madison, north east': (358.5, -207.5, 1678.6),
}
DROP = 187

MARKS = [m for m in next(q for q in later_photographs.stored() if q['letter'] == 'CL')['marks'] if m['i'] != DROP]
# The middle of the gallery, and how far from it the photographer may have stood.
TOWER, GALLERY = (511.6, -447.7), 1.2
START = [510.97, -447.34, 58.44, 1.484+np.pi/2-np.radians(32.5), -.0459, -.0153, 2102]


def solved(p):
    return project(p, np.array([m['xyz'] for m in MARKS]), SIZE)-np.array([m['obs'] for m in MARKS])*SIZE


class Fit:
    def __init__(self, without=()):
        self.names = [h for h in HOUSES if h not in without]
        self.of = np.array([i for i, h in enumerate(self.names) for _ in HOUSES[h]])
        c = np.array([k for h in self.names for k in HOUSES[h]], float)
        self.plan, self.seen = c[:, :2], c[:, 2:]
        q = np.r_[START, np.c_[np.zeros((len(self.names), 2)), np.full(len(self.names), 21.)].ravel()]
        self.found = least_squares(self.misses, q, loss='soft_l1', x_scale='jac', max_nfev=300)
        self.dev, self.p, self.h = spread(self.found), self.found.x[:7], self.found.x[7:].reshape(-1, 3)

    def off(self, q):
        h = q[7:].reshape(-1, 3)[self.of]
        return project(q[:7], np.c_[self.plan+h[:, :2], h[:, 2]], SIZE)-self.seen

    def misses(self, q):
        h = q[7:].reshape(-1, 3)
        return np.concatenate([self.off(q).ravel()/PIXEL, solved(q[:7]).ravel()/SURVEY, (h[:, :2]/MAP).ravel(), (q[:2]-TOWER)/GALLERY])


def main(write):
    fit = Fit()
    p, d = fit.p, fit.dev[:7]
    lens = np.degrees(2*np.arctan(SIZE[0]/2/p[6]))
    print('x y z', p[:3].round(2), '±', d[:3].round(2), 'yaw tilt roll', p[3:6].round(5), '±', d[3:6].round(5), 'lens', round(lens, 3), '±', round(np.degrees(d[6]/p[6]*np.sin(np.radians(lens))), 3))
    off = fit.off(fit.found.x)
    size = np.hypot(*np.r_[off, solved(p)].T)
    print(f'{len(size)} marks, middle {np.median(size):.1f}, rms {np.sqrt(np.mean(size**2)):.1f}, worst {size.max():.1f} px of 1800')
    for i, h in enumerate(fit.names):
        print(f'  {h:26} eave {fit.h[i, 2]:6.2f} ± {fit.dev[7+3*i+2]:.2f}  moved {fit.h[i, :2].round(1).tolist()}  off', off[fit.of == i].round(1).tolist())
    for m, miss in zip(MARKS, solved(p)):
        print(f"  Viewfinder, {m['name']:32}", miss.round(1).tolist())
    # Every house left out in turn, and the place across the picture that the others give it.
    print('left out in turn, across')
    away = []
    for h in HOUSES:
        q = Fit([h])
        i = fit.names.index(h)
        c = np.array(HOUSES[h], float)
        miss = project(q.p, np.c_[c[:, :2], np.full(len(c), fit.h[i, 2])], SIZE)[:, 0]-c[:, 2]
        away += abs(miss).tolist()
        print(f'  {h:26}', miss.round(1).tolist())
    for h, (x, y, u) in HELD.items():
        miss = project(p, [[x, y, 22]], SIZE)[0, 0]-u
        away.append(abs(miss))
        print(f'  never in the fit, {h:46}{miss:6.1f}')
    print(f'middle {np.median(away):.1f}, worst {max(away):.1f}')
    if write:
        file = DATA/'later/captions.json'
        captions = json.loads(file.read_text())
        captions['CL']['pose'] = dict(cam=p[:3].round(3).tolist(), az=round(p[3]-np.pi/2+np.radians(32.5), 6), tilt=round(p[4], 6), roll=round(p[5], 6), fov=round(float(lens), 4))
        captions['CL']['drop'] = {str(DROP): 'the place on record is 25 m from the building in the picture'}
        file.write_text('{\n'+',\n'.join(f'{json.dumps(k)}: {json.dumps(c, ensure_ascii=False)}' for k, c in captions.items())+'\n}\n')
        later_photographs.recaption()


if __name__ == '__main__':
    main('--write' in sys.argv)
