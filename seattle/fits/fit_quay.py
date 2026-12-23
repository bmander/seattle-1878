"""Places along the waterfront from the larger prints of Peterson's panorama.

    python3 -m seattle.fits.fit_quay          residuals of the houses, the craft in F
    python3 -m seattle.fits.fit_quay trinity  the camera of the Trinity church photograph and the plan it gives

Three prints of AY are larger than our scan. Each was matched to the scan, and
PRINTS holds the matrices that carry a pixel of the print into the scan. "no1"
is 0.7 px off at the left edge of the scan, where "no1 north" is good to 0.1 px
for x below 340. "hill" is an enlargement of Denny Hill, 13 times the scan, for
x 168 to 272 and y 199 to 326. It served for the houses near Stewart. The
camera of AY is not changed. Picks are pixels of the print. The pictures are
at https://pauldorpat.com/2009/10/13/another-edge-clipping-1878/ .
"""
import sys

import numpy as np

from seattle import houses
from seattle.cameras import Camera

PRINTS = {
    'no1': [[.450934141, 4.28372648e-4, 1.47760575], [-3.49544974e-3, .459480427, -12.1534525], [-5.74248242e-6, -3.47607821e-6, 1]],
    'busby': [[.263029794, 3.10979883e-3, 138.009824], [-4.20552273e-3, .267921548, 121.493571], [-3.51950758e-6, 3.69703608e-7, .99724384]],
    'no1 north': [[.455141486, 6.50759168e-4, .417601355], [-2.28621275e-3, .465393098, -14.9674835], [-2.91273428e-7, 5.44767811e-7, 1]],
    'hill': [[.072693278, 1.84705692e-3, 167.391072], [-1.09116672e-3, .0765684568, 198.431695], [-3.63402733e-6, 7.66787673e-6, 1]]}
PICKS = {
    'S817': ('busby', {'roof ridge front': (796, 551), 'body right bottom': (821, 650), 'body left bottom': (780, 650), 'roof ridge back': (926, 549),
                       'roof right eave back': (948, 600), 'roof right eave front': (820, 601), 'roof left eave front': (776, 603)}),
    'S818': ('busby', {'roof ridge front': (987, 586), 'body right bottom': (1007, 649), 'body left bottom': (975, 649), 'roof ridge back': (1066, 583),
                       'roof right eave back': (1085, 618), 'roof right eave front': (1007, 619), 'roof left eave front': (972, 622)}),
    'S820': ('no1', {'body left bottom': (1250, 675.5), 'body right bottom': (1317.5, 672), 'body back left bottom': (1202, 674), 'roof ridge front': (1284, 607),
                     'roof left eave front': (1250, 632), 'roof right eave front': (1318, 629), 'roof left eave back': (1203, 633)}),
    'S819': ('no1', {'body right bottom': (1180, 669), 'roof ridge front': (1158, 611), 'roof right eave front': (1181, 635), 'roof left eave front': (1140, 636)}),
    'S815': ('busby', {'body left bottom': (290, 656), 'body right bottom': (358, 655), 'body back left bottom': (255, 655), 'roof ridge front': (324, 598),
                       'roof left eave front': (290, 627), 'roof left eave back': (255, 627), 'roof ridge back': (283, 598), 'roof right eave front': (362, 625)}),
    'S1734': ('busby', {'roof ridge front': (780, 540), 'roof ridge back': (754, 540), 'roof left eave front': (767, 562), 'roof right eave front': (797, 557)}),
    'S816': ('busby', {'roof ridge front': (369, 597), 'body left bottom': (362, 636), 'body right bottom': (379, 636), 'roof right eave front': (379, 610),
                       'roof right eave back': (418, 609), 'roof ridge back': (412, 596)})}
# Pixels of F at the waterline.
CRAFT = {'sloop bow': (615, 639), 'sloop stern': (702, 647), 'boat bow': (1141, 643), 'boat stern': (1078, 643),
         'scow south end': (1306, 614), 'scow north end': (1202, 622)}
# The church in pixels of the 1200 by 827 copy.
TRINITY = {'fl': (412, 612), 'fr': (668, 635), 'br': (1158, 604), 'er': (667, 364), 'el': (383, 385), 'ebr': (1178, 408), 'rf': (517, 111), 'rb': (1028, 208)}


def carry(matrix, points):
    q = np.c_[np.asarray(points, float), np.ones(len(points))]@np.asarray(matrix).T
    return q[:, :2]/q[:, 2:]


def report():
    view, book = Camera('AY'), houses.records()
    print('Root mean square distance in pixels of the AY scan, 768 wide.')
    for key, (name, picks) in PICKS.items():
        points = houses.house(key, book[key]).points()
        seen = view.project(np.array([points[n] for n in picks], float))
        gap = np.hypot(*(seen-carry(PRINTS[name], list(picks.values()))).T)
        print(f'  {key:6} {np.sqrt(np.mean(gap**2)):.1f}, worst {gap.max():.1f}')
    # W is older than the fire of 1879. Only the ends of this roof show in it.
    roof = houses.house('S2100', book['S2100']).points()
    ends = Camera('W').project(np.array([roof['roof ridge front'], roof['roof ridge back']], float))
    print('  S2100 ridge ends in W', ends.round(0).tolist(), 'read at 1612 and 1511, row 512')
    f = Camera('F')
    print('Craft in F on the water at', houses.TIDE)
    for name, p in CRAFT.items():
        o, d = (np.ravel(v) for v in f.rays(np.array([float(p[0])]), np.array([float(p[1])])))
        print(f'  {name:15}', (o+d*(houses.TIDE-o[2])/d[2])[:2].round(1).tolist())


def trinity():
    """The camera and the church together. Its width is held near 7.3 m by a man at the door."""
    from scipy.optimize import least_squares
    size = np.array([1200, 827])
    def project(q, points):
        x, y, z, a, tilt, roll, f = q
        ahead = np.array([np.cos(tilt)*np.cos(a), np.cos(tilt)*np.sin(a), np.sin(tilt)])
        right = np.array([np.sin(a), -np.cos(a), 0])
        up = np.cross(right, ahead)
        right, up = right*np.cos(roll)+up*np.sin(roll), up*np.cos(roll)-right*np.sin(roll)
        d = np.asarray(points, float)-[x, y, z]
        return size/2+np.exp(f)*np.c_[d@right, -d@up]/(d@ahead)[:, None]
    def church(w, deep, eave, ridge, out):
        return {'fl': (0, 0, 0), 'fr': (w, 0, 0), 'br': (w, deep, 0), 'er': (w+.3, -out, eave), 'el': (-.3, -out, eave), 'ebr': (w+.3, deep+out, eave),
                'rf': (w/2, -out, ridge), 'rb': (w/2, deep+out, ridge)}
    start = np.array([7.3, 14, 4.6, 9, .4])
    def gap(v):
        p = church(*v[7:])
        return project(v[:7], [p[k] for k in TRINITY])-np.array(list(TRINITY.values()))
    def cost(v):
        return np.r_[np.clip(np.nan_to_num(gap(v), nan=900), -2000, 2000).ravel(), v[5]/.02, (v[6]-np.log(1800))/.5, (v[7:]-start)/[.3, 8, 1, 2, .2]]
    best = min((least_squares(cost, [28, -20, 2, a, .05, 0, np.log(1800), *start], x_scale=[5, 5, 1, .2, .1, .02, .3, .3, 8, 1, 2, .2]) for a in (2, 2.4, 2.8)), key=lambda s: s.cost)
    g = np.hypot(*gap(best.x).T)
    print(f'Trinity church: {np.sqrt(np.mean(g**2)):.1f} px of 1200, wide, deep, eave, ridge, overhang', best.x[7:].round(2).tolist())


if __name__ == '__main__':
    trinity() if 'trinity' in sys.argv[1:] else report()
