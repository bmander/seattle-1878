"""The camera of DA, north from the court house, from the houses that stand near it.

    python3 -m seattle.fits.fit_court_house_hill             prints the camera, the eaves and how far each mark is off
    python3 -m seattle.fits.fit_court_house_hill --write     puts the camera into the captions too

Viewfinder has ten points in this picture, eight of them more than 230 m away. Here the corners of
houses on the Sanborn map of 1893 are added, from the tenements on Seventh Street just below the
camera to the row at Columbia. The map puts a house to about a metre, so every house may move
as a whole by a little less than that. It has no heights, so each house has an eave of its own, which its
corners share. The heights hang on the walk of Seventh Street, which passes the 262 feet printed at
Jefferson, on three houses that CE and CM measured, and on the far points of Viewfinder.

La Roche took CZ from the same place, and the two pictures meet at their edges. fit_courthouse.py has
its camera from other houses, so its place and the expected error of that place count here too. One tripod for
both fits nearly as well (x 282.4, y -769.3, z 36.4), but would move all that was measured in CZ by up to
half a metre, which is no more than the expected error of either.

HELD never enters the fit. It says what the result is worth.
"""
import json
import sys

import numpy as np
from scipy.optimize import least_squares

from seattle.free_camera import project, spread
from seattle.paths import DATA
from seattle.tools import later_photographs

SIZE = np.array([800, 573.])
MAP, PIXEL = .7, 1.
START = [282.6, -768.7, 35.7, 1.8797, -.0758, .0043, 1191.]


def feet(f):
    return -55+f*.3048


# House: corners on the map, and where they stand in the scan. None is a height that was not read.
HOUSES = {
    'tenements, 507 Seventh': [(246.3, -671.2, 343, 291.5), (255.3, -671.2, 447.5, 294.5)],
    'the low part behind them': [(241.9, -670.5, 300, 295.5)],
    'dwelling, 622 Jefferson': [(230.98, -684.97, 106, 408), (239.5, -684.97, 199.5, 415)],
    'alley cottage, ridge': [(211.25, -662.8, 56, 425)],
    'dwelling, 511 1/2 Seventh': [(233.8, -659.8, 270, None)],
    'Western House, kitchen': [(183.5, -633, 7, 372.5), (192.6, -633, 66, 375.5)],
    'row on Cherry, 525': [(161.4, -534.5, 206, 332)],
    'row on Cherry, 519': [(134, -529.7, 103, 330)],
    'tenements, 517 Cherry': [(113.3, -538, 3.5, None), (120.3, -538, 28.5, None)],
    'dwelling, 623 James': [(256.7, -633.6, 541, 341), (256.7, -621.8, 560, 330)],
    'dwellings, 601 Seventh': [(257.3, -595.4, 598, None)],
    'tenements, 701 Seventh': [(260, -501.8, 668, None)],
    'row on Columbia, 602': [(182, -406, 450, 251.5), (217.8, -406.5, 557, 253.5)],
    'Rainier Hotel': [(116.4, -397.4, 265, 240), (160.8, -397.4, 390, 240)],
    'dwelling, 712 Fifth': [(94, -438.3, 146, 270), (110, -439, 191, 270)],
}
HELD = {
    'Western House, north east': (199.2, -617.3, 168),
    'fire headquarters, south west': (224, -446.6, 556),
    'fire headquarters, south east': (249.6, -446.6, 657),
    'Rainier Hotel, north east': (161.6, -354.8, 430),
    'dwelling, 519 Columbia, south west': (137, -437.7, 268),
    'tenements, 517 Cherry, north east': (121, -519.5, 71),
}
# Heights that CE and CM give (yesler-terrace-1888.md), and how far they may be off.
EAVES = {'dwelling, 622 Jefferson': (18.44, .4), 'alley cottage, ridge': (11.51, .4), 'dwelling, 712 Fifth': (13.4, .5)}
# Points on the walk of Seventh: place, how far each may be off, pixels.
WALK = {'end of the rail on Seventh, at the lots of Jefferson': ((257.6, -708.5, feet(262)+.3), (.5, 1.5, .5), (303, 414))}
MARKS = next(q for q in later_photographs.stored() if q['letter'] == 'DA')['marks']
NEAR = {5, 18, 19}      # corners of houses that are read above, or that the map has more exactly
SURVEY = 2.
# Where fit_courthouse.py has the camera of CZ, and its expected error.
CZ = np.array([(280.35, -768.69, 35.95), (1.3, .92, .65)])


class Fit:
    def __init__(self, without=()):
        self.houses = [h for h in HOUSES if h not in without]
        self.of = np.array([i for i, h in enumerate(self.houses) for _ in HOUSES[h]])
        c = [k for h in self.houses for k in HOUSES[h]]
        self.plan, self.seen = np.array([k[:2] for k in c], float), np.array([(k[2], k[3] or 0) for k in c], float)
        self.read = np.array([k[3] is not None for k in c])
        self.tall = np.array([any(k[3] is not None for k in HOUSES[h]) for h in self.houses])
        self.walk = np.array([[*a, *s] for a, _, s in WALK.values()])
        self.loose = np.array([b for _, b, _ in WALK.values()])
        self.far = [m for m in MARKS if m['i'] not in NEAR]
        self.xyz, self.obs = np.array([m['xyz'] for m in self.far]), np.array([m['obs'] for m in self.far])*SIZE
        q = np.r_[START, np.c_[np.zeros((len(self.houses), 2)), np.full(len(self.houses), 20.)].ravel(), np.zeros(3*len(WALK))]
        self.found = least_squares(self.misses, q, loss='soft_l1', x_scale='jac', max_nfev=400)
        self.dev, self.p = spread(self.found), self.found.x[:7]
        self.eaves = {h: (self.found.x[9+3*i], self.dev[9+3*i]) for i, h in enumerate(self.houses)}
        self.moved = {h: self.found.x[7+3*i:9+3*i] for i, h in enumerate(self.houses)}

    def errors(self, q):
        n = 7+3*len(self.houses)
        h, w = q[7:n].reshape(-1, 3), q[n:].reshape(-1, 3)
        off = project(q[:7], np.c_[self.plan+h[self.of, :2], h[self.of, 2]], SIZE)-self.seen
        off[:, 1] *= self.read
        return off, project(q[:7], self.walk[:, :3]+w, SIZE)-self.walk[:, 3:], project(q[:7], self.xyz, SIZE)-self.obs, h, w

    def misses(self, q):
        off, walk, far, h, w = self.errors(q)
        return np.concatenate([off.ravel()/PIXEL, walk.ravel()/PIXEL, far.ravel()/SURVEY, (h[:, :2]/MAP).ravel(),
                               (h[~self.tall, 2]-10)/10, [(h[self.houses.index(n), 2]-z)/e for n, (z, e) in EAVES.items() if n in self.houses], (w/self.loose).ravel(), (q[:3]-CZ[0])/CZ[1]])


def main(write):
    fit = Fit()
    p, d = fit.p, fit.dev[:7]
    print('x y z', p[:3].round(2), '±', d[:3].round(2), 'yaw tilt roll', p[3:6].round(5), '±', d[3:6].round(5), 'lens', round(np.degrees(2*np.arctan(SIZE[0]/2/p[6])), 3), '±', round(np.degrees(d[6]/p[6]), 3))
    off, walk, far, *_ = fit.errors(fit.found.x)
    size = np.hypot(*np.r_[off, walk].T)
    print(f'{len(size)} marks in the fit, middle {np.median(size):.1f}, worst {size.max():.1f} px of 800')
    flat = project(p, np.c_[fit.plan, [fit.eaves[fit.houses[i]][0] for i in fit.of]], SIZE)[:, 0]-fit.seen[:, 0]
    print(f'the same across the picture with every house where the map has it: middle {np.median(abs(flat)):.1f}, worst {abs(flat).max():.1f}')
    for i, h in enumerate(fit.houses):
        print(f'  {h:30} eave {'%6.2f ± %.2f' % fit.eaves[h] if fit.tall[i] else '  not read   '}  moved {fit.moved[h].round(1).tolist()}  off', off[fit.of == i].round(1).tolist(), ' on the map', flat[fit.of == i].round(1).tolist())
    for (n, (a, _, _)), miss, w in zip(WALK.items(), walk, fit.found.x[7+3*len(fit.houses):].reshape(-1, 3)):
        print(f'  {n:44}', miss.round(1).tolist(), 'moved', w.round(2).tolist())
    for m, miss in zip(fit.far, far):
        print(f"  Viewfinder, {m['name']:32}", miss.round(1).tolist())
    print('never in the fit')
    away = []
    for n, (x, y, u) in HELD.items():
        away.append(project(p, [[x, y, 15]], SIZE)[0, 0]-u)
        print(f'  {n:44}{away[-1]:6.1f} across')
    near = [m for m in MARKS if m['i'] in NEAR]
    for m, miss in zip(near, project(p, np.array([m['xyz'] for m in near]), SIZE)-np.array([m['obs'] for m in near])*SIZE):
        print(f"  Viewfinder, {m['name']:32}", miss.round(1).tolist())
    print(f'held back across: middle {np.median(np.abs(away)):.1f}, worst {np.abs(away).max():.1f} px of 800')
    if write:
        file = DATA/'later/captions.json'
        captions = json.loads(file.read_text())
        captions['DA']['pose'] = dict(cam=p[:3].round(3).tolist(), az=round(p[3]-np.pi/2+np.radians(32.5), 6), tilt=round(p[4], 6), roll=round(p[5], 6), fov=round(float(np.degrees(2*np.arctan(SIZE[0]/2/p[6]))), 4))
        file.write_text('{\n'+',\n'.join(f'{json.dumps(k)}: {json.dumps(c, ensure_ascii=False)}' for k, c in captions.items())+'\n}\n')
        later_photographs.recaption()


if __name__ == '__main__':
    main('--write' in sys.argv)
