"""Solve three views of Belltown that are not in our set, with the houses in them.

    python3 -m seattle.fits.fit_belltown            cameras, houses and errors
    python3 -m seattle.fits.fit_belltown check      each house left out in turn, and a mirrored control

5227   C. E. Watkins, 1882, north-west from the knoll at Lenora. Pixels of the
       1400 x 920 copy at pauldorpat.com, "Rowe's Row at 1st and Bell".
5226   C. E. Watkins, 1882, north from the brow of Denny Hill. Pixels of the left
       half, 768 x 412, of digitalcollections.lib.washington.edu/digital/collection/curtis/id/1160
shore  Belltown and Denny Hill from the water, about 1881. Pixels of the whole picture,
       769 x 349, of digitalcollections.lib.washington.edu/digital/collection/hester/id/121

The start of each house is its outline on the insurance maps of 1884 and 1888,
or its place in the photographs of our set. The far shore and the foot of the
Magnolia bluff level the two views of 1882. The low shore north of Vine levels
the third. The hall at Battery and the cottage at Virginia are later than 1878.
The house at Front and Pine, S682 here, is not in the model either: Peterson's
view of 1878 shows no house there. They serve here only as points.
"""
from math import cos, radians, sin
import sys

import numpy as np
from scipy.optimize import least_squares

SIZE = {'5227': (1400, 920), '5226': (768, 412), 'shore': (769, 349)}
# Expected error of a pick, in pixels.
LOOSE = {'5227': 2.5, '5226': 1.5, 'shore': .4}
# East, north, height, azimuth from east, tilt, roll in degrees, focal length in pixels.
CAMERA = {
    '5227': [-309.0, 829.9, 7.6, 125.67, -8.6, 1.03, 2085],
    '5226': [-155.3, 555.2, 28.5, 117.48, -5.66, 0.05, 1105],
    'shore': [-757.8, -668.2, -38.9, 78.05, 0.38, -1.31, 1130],
}
# Ridge along the first side (E), the second (N) or a hip (H). Then the start: east, north,
# length along Bell and along Front, foot, wall, rise, turn. Then the expected error of the
# place, the size, the foot, and the wall and rise.
HOUSES = {
    'S668': ('H', [-338.4, 751.2, 9.5, 9.5, 1.5, 7.6, 3.5, 16.3], [2.0, 0.8, 2.0, 0.8]),
    'S663': ('H', [-311.6, 809.3, 8.0, 9.5, 6.8, 7.0, 1.6, 16.3], [2.5, 1.5, 2.5, 0.8]),
    'S274': ('H', [-228.7, 546.8, 13.0, 8.8, 6.5, 7.0, 1.6, 16.6], [2.0, 1.5, 2.0, 0.8]),
    'S688': ('N', [-190.86, 463.02, 5.5, 6.48, -3.82, 3.68, 2.82, 0.0], [1.0, 0.8, 0.7, 0.8]),
    'S689': ('N', [-171.46, 465.59, 4.59, 9.46, -3.58, 3.75, 2.27, 0.0], [1.0, 0.8, 0.7, 0.8]),
    'S673': ('E', [-248.4, 739.4, 9.9, 6.4, 5.29, 4.0, 2.56, 16.3], [1.2, 0.8, 2.5, 0.8]),
    'S677': ('E', [-330.0, 539.6, 9.0, 6.7, -11.0, 4.2, 3.2, 16.3], [2.5, 0.8, 2.0, 0.8]),
    'S682': ('E', [-323.8, 460.9, 8.5, 6.2, -15.0, 6.1, 2.48, 0.0], [2.5, 0.8, 2.5, 0.8]),
    'S664': ('N', [-348.0, 786.3, 7.5, 9.5, -1.5, 6.1, 3.0, 16.3], [2.0, 0.8, 2.5, 0.8]),
    'S654': ('N', [-397.0, 906.4, 4.2, 6.2, -21.02, 4.0, 1.68, 16.3], [1.2, 0.8, 1.5, 0.8]),
    'S653': ('N', [-402.1, 921.8, 3.7, 6.5, -21.62, 4.0, 1.48, 16.3], [1.2, 0.8, 1.5, 0.8]),
    'S651': ('E', [-404.9, 940.5, 7.2, 6.0, -22.18, 4.0, 2.4, 16.3], [1.2, 0.8, 1.5, 0.8]),
    'S633': ('E', [-467.5, 1014.0, 7.6, 5.6, -25.99, 4.0, 2.24, 16.3], [1.2, 0.8, 1.5, 0.8]),
    'hall': ('E', [-452.7, 1115.2, 25.0, 20.0, -23.89, 6.0, 4.0, 16.3], [1.5, 1.5, 1.5, 0.8]),
    'S628': ('E', [-444.7, 1062.9, 9.0, 8.0, -24.57, 4.0, 3.2, 16.3], [1.2, 1.5, 1.5, 0.8]),
    'S629': ('E', [-572.5, 1144.0, 8.0, 6.9, -32.01, 4.0, 2.76, 16.3], [1.2, 0.8, 1.5, 0.8]),
    'cottage': ('E', [-231.0, 688.4, 9.0, 8.0, -0.88, 2.9, 3.2, 16.3], [3.0, 0.8, 2.5, 0.8]),
    'S610': ('N', [-604.0, 1128.5, 4.6, 8.0, -36.0, 2.9, 1.84, 16.3], [2.0, 0.8, 1.5, 0.8]),
    'S609': ('N', [-639.0, 1101.0, 7.8, 10.3, -40.5, 4.0, 3.12, 16.3], [2.0, 0.8, 2.0, 0.8]),
    'S631': ('E', [-530.0, 1134.0, 7.5, 7.2, -27.6, 4.0, 2.2, 16.3], [1.5, 0.8, 1.5, 0.8]),
    'S656': ('H', [-467.0, 884.0, 8.0, 8.0, -27.6, 6.1, 2.0, 16.3], [5.0, 0.8, 2.0, 0.8]),
    'S658': ('E', [-522.5, 829.4, 8.0, 11.8, -32.0, 6.1, 4.72, 16.3], [3.0, 2.0, 3.0, 0.8]),
    'S665': ('E', [-413.7, 821.8, 9.0, 6.0, -18.0, 4.0, 2.4, 16.3], [3.0, 2.0, 3.0, 0.8]),
    'S671': ('E', [-325.6, 677.1, 8.0, 6.8, -13.0, 4.0, 2.72, 16.3], [2.5, 2.0, 3.0, 0.8]),
    'S676': ('E', [-343.7, 585.4, 9.0, 5.6, -13.0, 4.0, 2.24, 16.3], [3.0, 0.8, 2.0, 0.8]),
    'S670': ('N', [-306.0, 738.0, 7.2, 9.2, 4.0, 4.0, 2.9, 16.3], [4.0, 2.0, 2.0, 0.8]),
    'S678': ('E', [-310.0, 605.0, 7.0, 6.0, -7.6, 4.0, 2.4, 16.3], [4.0, 2.0, 2.0, 0.8]),
    'S661': ('E', [-350.0, 846.0, 8.0, 4.6, -7.0, 2.9, 1.84, 16.3], [8.0, 2.0, 3.0, 0.8]),
}
# Corners from the south-west: b at the foot, e under the eaves. Wr, Er, Sr and Nr end a ridge, P is a peak.
PICKS = {
    '5227': {
        'S654': {'Sr': (167, 552), 'Nr': (250, 527), 'SWe': (130, 592), 'SEe': (208, 600), 'SWb': (133, 655), 'SEb': (206, 664)},
        'S653': {'Sr': (325, 521), 'Nr': (380, 503), 'SWe': (293, 556), 'SEe': (366, 560), 'SEb': (367, 612)},
        'S651': {'Wr': (475, 458), 'Er': (585, 465), 'SWe': (458, 517), 'SEe': (565, 523), 'SEb': (562, 572)},
        'S633': {'Wr': (482, 362), 'Er': (546, 364), 'SWe': (472, 388), 'SEe': (538, 391), 'SWb': (473, 424), 'SEb': (536, 427)},
        'hall': {'Wr': (955, 261), 'Er': (1071, 263), 'SWe': (946, 283), 'SEe': (1066, 292), 'SEb': (1065, 345)},
        'S628': {'Wr': (878, 319), 'Er': (955, 322), 'SWe': (870, 346), 'SEe': (948, 351)},
        'S629': {'Wr': (525, 296), 'Er': (573, 299), 'SWe': (517, 324), 'SEe': (563, 327)},
        'S610': {'Sr': (359, 332), 'SWe': (348, 341), 'SEe': (372, 341), 'SWb': (349, 363), 'SEb': (372, 363)},
        'S609': {'Sr': (129, 346), 'Nr': (157, 342), 'SWe': (113, 361), 'SEe': (149, 371)},
        'S631': {'Wr': (670, 306), 'Er': (716, 306), 'SWe': (668, 318), 'SEe': (713, 318), 'SEb': (712, 341)},
    },
    '5226': {
        'S668': {'P': (65, 166)},
        'S663': {'SWe': (277, 146), 'SEe': (304, 146), 'NEe': (314, 144), 'SWb': (279, 170), 'SEb': (304, 171)},
        'S673': {'Wr': (366, 180), 'Er': (414, 181), 'SWe': (361, 201), 'SEe': (412, 200), 'SWb': (365, 226), 'SEb': (411, 228)},
        'cottage': {'Wr': (272, 282), 'Er': (334, 283), 'SWe': (264, 304), 'SEe': (331, 307), 'SEb': (330, 333)},
        'S670': {'Sr': (133, 181), 'SWe': (121, 193), 'SEe': (147, 193), 'SWb': (121, 214), 'SEb': (147, 214)},
        'S661': {'Wr': (246, 187.5), 'Er': (275, 187.5), 'SWe': (244, 196.5), 'SEe': (273, 196.5), 'SWb': (245, 208), 'SEb': (272, 208)},
    },
    'shore': {
        'S668': {'P': (470, 140.4)},
        'S663': {'P': (476.2, 139.2)},
        'S274': {'P': (614.3, 129.1), 'SEe': (621.2, 130.5)},
        'S688': {'Sr': (681.6, 137.2), 'Nr': (678.5, 137.5), 'SWe': (679.9, 140.3), 'NWe': (676.8, 140.3)},
        'S689': {'Sr': (697.6, 136.8), 'Nr': (694, 136.8), 'SWe': (695.7, 139.4), 'NWe': (692.3, 139.4)},
        'S673': {'Wr': (537.1, 139), 'Er': (542.8, 139), 'SWe': (538.8, 141.9), 'SEe': (544.5, 141.9), 'SWb': (539, 145.2)},
        'S677': {'Wr': (525.4, 148.5), 'Er': (531.6, 148.5), 'SWe': (526.8, 151.6), 'SEe': (532.8, 151.4), 'SWb': (526.8, 155.5), 'SEb': (532.5, 155.2)},
        'S682': {'Wr': (560.7, 144.4), 'Er': (569.6, 144.4), 'SWe': (562.4, 148.4), 'SEe': (571, 148.2), 'NWb': (559.5, 155.6)},
        'S664': {'Sr': (459.5, 145.6), 'Nr': (455.9, 145.6), 'SWe': (458, 147.8), 'NWe': (454, 148), 'SWb': (457.8, 150.9)},
        'S651': {'Er': (397.3, 164.9)},
        'S633': {'Wr': (339.2, 168.7), 'Er': (344.4, 168.7)},
        'S628': {'Wr': (347.9, 166.7), 'Er': (355.3, 166.7)},
        'S629': {'Wr': (261.1, 174.4), 'Er': (266.3, 174.4)},
        'S610': {'Sr': (244.6, 179.6), 'SEe': (246.8, 181.5)},
        'S656': {'P': (362.7, 167.2), 'SWe': (361, 168.1), 'SEe': (366.5, 168.2)},
        'S658': {'Wr': (324, 171.9), 'Er': (331.4, 171.9), 'SEe': (331.9, 174.1)},
        'S665': {'Wr': (400.9, 161.1), 'Er': (406.9, 161.2), 'SWe': (401.8, 162.6), 'SEe': (407.8, 162.6)},
        'S671': {'Wr': (500.5, 152.2), 'Er': (506.5, 152.3), 'SWe': (500.5, 154.9), 'SEe': (507.4, 154.9)},
        'S676': {'Wr': (510.8, 151.6), 'Er': (516.3, 151.6), 'SWe': (511.7, 154), 'SEe': (517.5, 154), 'SWb': (511.7, 156.6)},
        'S670': {'Sr': (500.3, 141.5), 'SEe': (503.2, 144.1), 'SEb': (502.7, 146.8)},
        'S678': {'Wr': (521.3, 147.1), 'Er': (525.4, 147.1), 'SWe': (522, 148.7)},
        'S631': {'Wr': (289.3, 173.1), 'Er': (293.9, 173.1)},
        'S661': {'Wr': (441.3, 153.2), 'Er': (446.3, 153.2), 'SWe': (441.5, 154.9), 'SEe': (447, 154.9)},
    }}
OVER = .35  # eaves
# Pixel, elevation in degrees as seen from the start, azimuth where it is known.
FAR = {'5227': [((300, 150), -.345, None), ((620, 156), -.33, None), ((925, 162), -.31, None), ((935, 177), -.745, 119.8)],
       '5226': [((40, 104.5), 11500, None), ((200, 105.5), 12500, None), ((338, 117), 4650, 119.8)]}
LOW_SHORE = [((-814, 1588, -54), 196.7), ((-679, 1055, -54), 196.7), ((-605, 848, -54), 196.8), ((-555, 717, -54), 196.8), ((-534, 628, -54), 195.7)]


def basis(q):
    a, t, r = q[3:6]
    ahead = np.array([cos(t)*cos(a), cos(t)*sin(a), sin(t)])
    right = np.array([sin(a), -cos(a), 0])
    up = np.cross(right, ahead)
    return right*cos(r)+up*sin(r), up*cos(r)-right*sin(r), ahead


def project(q, points, size):
    right, up, ahead = basis(q)
    d = np.asarray(points, float)-q[:3]
    depth = np.maximum(d@ahead, 1)
    return np.c_[size[0]/2+np.exp(q[6])*(d@right)/depth, size[1]/2-np.exp(q[6])*(d@up)/depth]


def sight(q, pixel, size):
    """Azimuth and elevation of a pixel, in degrees."""
    right, up, ahead = basis(q)
    d = ahead+right*(pixel[0]-size[0]/2)/np.exp(q[6])-up*(pixel[1]-size[1]/2)/np.exp(q[6])
    return np.degrees(np.arctan2(d[1], d[0])), np.degrees(np.arctan2(d[2], np.hypot(*d[:2])))


def corners(h, ridge):
    x, y, e, n, foot, wall, rise, turn = h
    c, s = cos(turn), sin(turn)

    def at(u, v, z):
        return x+u*c-v*s, y+u*s+v*c, z
    out = {}
    for name, i, j in ('SW', -1, -1), ('SE', 1, -1), ('NE', 1, 1), ('NW', -1, 1):
        out[name+'b'] = at(i*e/2, j*n/2, foot)
        out[name+'e'] = at(i*(e/2+OVER), j*(n/2+OVER), foot+wall-.2)
    top = foot+wall+rise
    out['P'] = at(0, 0, top)
    if ridge == 'E':
        out['Wr'], out['Er'] = at(-e/2-OVER, 0, top), at(e/2+OVER, 0, top)
    elif ridge == 'N':
        out['Sr'], out['Nr'] = at(0, -n/2-OVER, top), at(0, n/2+OVER, top)
    return out


def solve(picks, tries=60):
    views = list(picks)
    names = sorted({h for v in views for h in picks[v]})
    first = np.array([[*HOUSES[h][1][:7], radians(HOUSES[h][1][7])] for h in names])
    loose = np.array([[p, p, s, s, f, w, w, .017] for p, s, f, w in (HOUSES[h][2] for h in names)])
    start = np.array([[*CAMERA[v][:3], *np.radians(CAMERA[v][3:6]), np.log(CAMERA[v][6])] for v in views])

    def errors(cameras, houses):
        made = {h: corners(row, HOUSES[h][0]) for h, row in zip(names, houses)}
        return {(v, h): project(q, [made[h][k] for k in p], SIZE[v])-np.array(list(p.values()), float)
                for v, q in zip(views, cameras) for h, p in picks[v].items()}

    def split(v):
        n = 7*len(views)
        return v[:n].reshape(-1, 7), v[n:].reshape(-1, 8)

    def residual(v):
        cameras, houses = split(v)
        r = [(e/LOOSE[k[0]]).ravel() for k, e in errors(cameras, houses).items()]
        r += [((houses-first)/loose).ravel(), cameras[:, 5]/.03]
        for name, q in zip(views, cameras):
            for pixel, given, azimuth in FAR.get(name, ()):
                a, e = sight(q, pixel, SIZE[name])
                if name == '5227':
                    want = given*(1+.6*((q[2]+54.65)/58.65-1))
                else:
                    want = np.degrees(np.arctan2(-54.65-q[2]-given**2/14.7e6, given))
                r.append([(e-want)/.05]+([(a-azimuth)/.7] if azimuth else []))
            if name == 'shore':
                r.append([(project(q, [p], SIZE[name])[0][1]-v)/.8 for p, v in LOW_SHORE])
                # AQ was taken from the same wharf at about this height.
                r.append([q[2]+39.2, (q[0]+756)/25, (q[1]+696)/25])
        return np.concatenate([np.ravel(a) for a in r])
    size = np.r_[np.tile([20, 20, 5, .1, .05, .02, .1], len(views)), loose.ravel()]
    fit = least_squares(residual, np.r_[start.ravel(), first.ravel()], x_scale=size, loss='soft_l1', max_nfev=tries)
    cameras, houses = split(fit.x)
    return dict(zip(views, cameras)), dict(zip(names, houses)), errors(cameras, houses), fit.cost


def rms(e):
    return np.sqrt((e**2).sum(1).mean())


def main():
    cameras, houses, errors, cost = solve(PICKS)
    for v, q in cameras.items():
        print(f'{v:6}', q[:3].round(1), 'azimuth %.1f tilt %.2f roll %.2f focal %.0f' % (*np.degrees(q[3:6]), np.exp(q[6])),
              'rms %.2f px' % rms(np.concatenate([e for k, e in errors.items() if k[0] == v])))
    for h, row in houses.items():
        print(f'{h:8} at {row[0]:.1f} {row[1]:.1f}  size {row[2]:.1f} {row[3]:.1f}  foot {row[4]:.1f}  wall {row[5]:.1f}  rise {row[6]:.1f} ',
              ', '.join('%s %.1f px' % (k[0], rms(e)) for k, e in errors.items() if k[1] == h))


def check():
    """The start of a house, seen by the camera that the other houses give, and the picks mirrored."""
    for v, picks in PICKS.items():
        cost = solve({v: picks}, 40)[3]
        off = []
        for h in picks:
            camera = solve({v: {k: p for k, p in picks.items() if k != h}}, 25)[0][v]
            row = HOUSES[h][1]
            made = corners([*row[:7], radians(row[7])], HOUSES[h][0])
            e = project(camera, [made[k] for k in picks[h]], SIZE[v])-np.array(list(picks[h].values()), float)
            off.append(np.hypot(*e.mean(0)))
        swap = str.maketrans('EW', 'WE')
        mirrored = {h: {k.translate(swap): (SIZE[v][0]-a, b) for k, (a, b) in p.items()} for h, p in picks.items()}
        print(v, 'cost %.0f, mirrored %.0f' % (cost, solve({v: mirrored}, 40)[3]),
              'left out, px:', ', '.join('%s %.0f' % a for a in zip(picks, off)), flush=True)


if __name__ == '__main__':
    check() if 'check' in sys.argv else main()
