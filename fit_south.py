"""Solve the cameras of three photographs of the south end that are not in our set.

    python3 fit_south.py          solve, leave each known point out in turn, then shuffle the points

Watkins 5211 and 5213, 1882, from the coal wharf at King Street. They were
taken from the standpoint of our AQ, so the three share one position. Picks
are pixels of these copies:
  5213        the stereo card, 1560 wide, right half
  5213 small  digitalcollections.lib.washington.edu/digital/collection/curtis/id/1230
  5211        pauldorpat.com/2015/02/21/seattle-now-then-the-stetson-and-post-block
Peiser, about 1884, from the roof of the Occidental Hotel, 1280 wide:
  pauldorpat.com/2019/01/05/seattle-now-then-a-look-across-skid-road-1884
Its known points are corners of buildings on the insurance map of 1884. Each
building has one height at the eave, found by the fit.
"""
from math import cos, sin
from pathlib import Path
import json

import numpy as np
from scipy.optimize import least_squares

from cameras import Camera

here = Path(__file__).resolve().parent
FRAMES = 'AQ', '5213', '5213 small', '5211'
WIDTH = {'AQ': 3000, '5213': 682, '5213 small': 768, '5211': 1300}
CENTRE = {'AQ': (1510, 820, 150, 150), '5213': (1105, 350, 15, 40), '5213 small': (384, 202, 40, 60), '5211': (650, 423, 40, 60)}
# The same detail in two frames: x and y in the first, x and y in the second.
TIES = {
    ('5213', '5213 small'): [(1140.2, 315.7, 599, 203.2), (876.9, 624.6, 462.3, 371.3), (830.4, 55.4, 430.8, 66.9), (1368.3, 83.8, 718.6, 76.8),
                             (796, 343.9, 415.4, 221.1), (1285.2, 543.4, 680.2, 324.3), (1408.5, 332.6, 744.1, 209.6), (960.1, 211.5, 501.9, 149.2)],
    ('5213 small', 'AQ'): [(713.5, 206, 340.3, 890.7), (647.4, 99.5, 91.7, 464.6), (732.4, 112.1, 429, 523.6), (663.9, 155.1, 150, 691.8),
                           (709.6, 156.2, 332.9, 693.3), (747.5, 194.8, 471.3, 843), (696.9, 122.6, 290.6, 561.6), (693.7, 179.9, 267.8, 790.5)],
    ('5213', 'AQ'): [(1405.2, 305.2, 448.8, 844.6), (1251.8, 202.6, 127, 635.6), (1409.3, 593.8, 447.1, 1445.9), (1346.2, 83.9, 334.4, 382.4),
                     (1329.8, 340.7, 292.7, 928.1), (1398.8, 149.2, 443, 520.7), (1357.3, 230.1, 353.7, 689.1), (1254.4, 323.3, 128.7, 900.8)],
    ('5211', '5213 small'): [(1270.3, 468.5, 151.7, 168.1), (1074.6, 288.6, 36.9, 60), (1257, 285.3, 146.9, 62.1), (1145.6, 378.6, 80.3, 115.7),
                             (1243.2, 383.2, 137.6, 119.1), (1170.1, 312.8, 95.6, 77), (1086.9, 350, 44, 98.2), (1205.8, 270, 117.4, 51.9)]}
# Survey points of public/survey/controls.json seen in the new frames.
KNOWN = [('5211', 340, 109, 308.5), ('5211', 308, 236, 325), ('5211', 309, 254.5, 329), ('5211', 246, 391, 367), ('5211', 332, 646, 353.5),
         ('5213', 267, 770.5, 154), ('5213', 53, 1387, 195), ('5213 small', 306, 375.8, 91.7), ('5213 small', 53, 728.6, 135.8)]
# Peiser: building, place on the map, height or None for its eave, pixel.
CORNERS = [('Oriental House', -310.32, -707.33, None, 793, 388), ('Oriental House', -284.17, -723.99, None, 368, 362), ('Oriental House', -315.29, -715.13, None, 857, 368),
           ('New Arlington House', -376.42, -810.17, None, 1196, 211), ('New Arlington House', -345.11, -830.12, None, 917, 208), ('New Arlington House', -384.15, -822.29, None, 1227, 207),
           ('tenement', -346.9, -764.06, None, 1087, 320), ('tenement', -351.2, -770.81, None, 1105, 320), ('tenement', -339.84, -768.56, None, 990, 320),
           ('stable at Main', -357.95, -781.18, None, 1139, 283), ('stable at Main', -337.61, -794.14, None, 918, 299),
           ('foot', -289.7, -676.6, -50.6, 410, 664), ('foot', -310.32, -707.33, -51.5, 792, 533), ('foot', -346.9, -764.06, -51.4, 1089, 378),
           ('foot', -351.2, -770.81, -51.4, 1105, 367), ('foot', -376.42, -810.17, -51.2, 1196, 310), ('foot', -357.95, -781.18, -51.4, 1137, 346),
           ('wall', -264.8, -747.06, -45, 154.5, None), ('wall', -280.63, -736.99, -45, 332, None),
           ('wall', -261.94, -813.63, -45, 261, None), ('wall', -248.19, -792.05, -45, 90, None)]
EAVES = {'Oriental House': -43, 'New Arlington House': -40.5, 'tenement': -46, 'stable at Main': -46}
MISS = 500


def axes(azimuth, tilt, roll):
    ahead = np.array([cos(tilt)*cos(azimuth), cos(tilt)*sin(azimuth), sin(tilt)])
    right = np.array([sin(azimuth), -cos(azimuth), 0])
    up = np.cross(right, ahead)
    return right*cos(roll)+up*sin(roll), up*cos(roll)-right*sin(roll), ahead


def project(position, frame, points):
    """frame: azimuth, tilt, roll, log of the focal length, centre."""
    right, up, ahead = axes(*frame[:3])
    d = np.asarray(points, float).reshape(-1, 3)-position
    depth = d@ahead
    depth = np.where(depth > .001, depth, np.nan)
    return np.c_[frame[4]+np.exp(frame[3])*(d@right)/depth, frame[5]-np.exp(frame[3])*(d@up)/depth]


def rays(frame, pixels):
    right, up, ahead = axes(*frame[:3])
    x, y = np.asarray(pixels, float).T
    return ahead+((x-frame[4])/np.exp(frame[3]))[:, None]*right-((y-frame[5])/np.exp(frame[3]))[:, None]*up


def places():
    photos = json.loads((here/'public/survey/controls.json').read_text())['photos']
    return {m['i']: np.array(m['xyz']) for p in photos for m in p['marks']}


POINTS = places()
AQ = Camera('AQ')
SEEN = np.array([m['xyz'] for m in AQ.marks]), np.array([m['obs']*AQ.size for m in AQ.marks])


def watkins(known=KNOWN):
    """Position and the four frames, in the order of FRAMES."""
    def residual(q):
        at, view = q[:3], dict(zip(FRAMES, q[3:].reshape(4, 6)))
        out = [np.ravel(project(at, view['AQ'], SEEN[0])-SEEN[1])*768/WIDTH['AQ']]
        for (a, b), rows in TIES.items():
            rows = np.array(rows)
            out.append(np.ravel(project(0, view[b], rays(view[a], rows[:, :2]))-rows[:, 2:])*768/WIDTH[b]*1.5)
        out += [(project(at, view[k], POINTS[i])[0]-[u, v])*768/WIDTH[k] for k, i, u, v in known]
        out += [(view[k][4:]-CENTRE[k][:2])/CENTRE[k][2:] for k in FRAMES]
        out += [(at-[-756, -696, -39.2])/[8, 8, 1.5], [view[k][2]/np.radians(.5) for k in FRAMES]]
        return np.nan_to_num(np.concatenate(out), nan=MISS)
    ahead = AQ.axes[2]
    azimuth = np.arctan2(ahead[1], ahead[0])
    start = np.r_[AQ.position]
    for k, turn, focal in zip(FRAMES, (0, .6, .65, 1.2), (AQ.focal, 1700, 1000, 1650)):
        start = np.r_[start, azimuth+turn, -.04, 0, np.log(focal), CENTRE[k][:2]]
    q = least_squares(residual, start, loss='soft_l1', x_scale=np.r_[2, 2, 1, np.tile([.05, .02, .02, .05, 20, 20], 4)], max_nfev=600).x
    return q[:3], dict(zip(FRAMES, q[3:].reshape(4, 6)))


def peiser(corners=CORNERS):
    """Position, frame and eaves."""
    def misses(q):
        eave = dict(zip(EAVES, q[9:]))
        for name, x, y, z, u, v in corners:
            e = project(q[:3], q[3:9], (x, y, eave[name] if z is None else z))[0]-[u, np.nan if v is None else v]
            yield np.array([e[0], 0 if v is None else e[1]])/(5 if name == 'foot' else 3)

    def residual(q):
        return np.nan_to_num(np.r_[np.ravel(list(misses(q))), (q[:3]-[-285, -615, -35])/[10, 10, 4], q[5]/.01, (q[7:9]-[640, 350])/40,
                                   (q[9:]-list(EAVES.values()))/3], nan=MISS)
    start = np.r_[-290, -609, -31, np.radians([-94, -6, 0]), np.log(1700), 640, 350, list(EAVES.values())]
    q = least_squares(residual, start, loss='soft_l1', max_nfev=400, x_scale=np.r_[2, 2, 1, .05, .02, .02, .05, 20, 20, [1]*len(EAVES)]).x
    return q[:3], q[3:9], dict(zip(EAVES, q[9:]))


def off_watkins(fit, row):
    k, i, u, v = row
    return project(fit[0], fit[1][k], POINTS[i])[0]-[u, v]


def off_peiser(fit, row):
    name, x, y, z, u, v = row
    e = project(fit[0], fit[1], (x, y, fit[2][name] if z is None else z))[0]-[u, u if v is None else v]
    return np.array([e[0], np.nan if v is None else e[1]])


def spread(errors):
    return np.sqrt(np.nanmean(np.square(errors), 0))


def trial(name, solve, off, rows, pixels):
    """Leave each row out, then give the pixels of the rows to one another."""
    whole = solve()
    print(name, 'position', whole[0].round(1))
    print('  rms %.1f px across, %.1f px down' % tuple(spread([off(whole, r) for r in rows])))
    print('  rms of points left out %.1f across, %.1f down' % tuple(spread([off(solve([q for q in rows if q is not r]), r) for r in rows])))
    random, worst = np.random.default_rng(1), []
    for _ in range(12):
        mixed = pixels(rows, random)
        fit = solve(mixed)
        worst.append(np.nanmean(spread(np.nan_to_num([off(fit, r) for r in mixed], nan=MISS))))
    print('  shuffled, rms %.0f px at best, %.0f at the middle' % (min(worst), np.median(worst)))
    return whole


def swap_corners(rows, random):
    order = random.permutation(len(rows))
    return [(*a[:4], *(rows[j][4:] if rows[j][5] is not None or a[5] is None else (rows[j][4], a[5]))) for a, j in zip(rows, order)]


def swap_points(rows, random):
    order = random.permutation(len(rows))
    return [(k, rows[j][1], u, v) for (k, _, u, v), j in zip(rows, order)]


def nearest(o, d, p, e):
    """Middle of the shortest line between two rays, and its length."""
    s, t = np.linalg.lstsq(np.array([d, -e]).T, p-o, rcond=None)[0]
    return (o+s*d+p+t*e)/2, np.linalg.norm(o+s*d-p-t*e)


if __name__ == '__main__':
    at, view = trial('Watkins', watkins, off_watkins, KNOWN, swap_points)
    for k in FRAMES:
        print('  %-10s azimuth %.2f tilt %.2f roll %.2f, focal length %.0f' % (k, *np.degrees(view[k][:3]), np.exp(view[k][3])))
    # S1674 took no part. Its west peak in 5213 and in AL, whose camera is ours.
    AL = Camera('AL')
    o, d = AL.rays(np.array(878.), np.array(640.))
    peak, gap = nearest(at, rays(view['5213'], [(1064, 193)])[0], o, np.ravel(d))
    print('  west peak of S1674 from 5213 and AL', peak.round(2), 'the rays pass %.2f m apart' % gap)
    at, frame, eave = trial('Peiser', peiser, off_peiser, CORNERS, swap_corners)
    print('  azimuth %.2f tilt %.2f roll %.2f, focal length %.0f' % (*np.degrees(frame[:3]), np.exp(frame[3])))
