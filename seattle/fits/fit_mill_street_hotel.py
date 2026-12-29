"""The west end of the Occidental Hotel, its wall on James Street, and the camera of ED.

    python3 -m seattle.fits.fit_mill_street_hotel          the camera, the wall, and how far each point is off, 2 s
    python3 -m seattle.fits.fit_mill_street_hotel write    the entry of ED in data/later/photographs.json

fit_mill_street.py holds ED by five marks and by the places of some edges of the hotel from left to right, without
heights, and there the hotel stood 2 m too low. DX has the same end of the hotel, larger, and a camera that 26 marks
hold. Here DX stays as it is. The windows and the door of the narrow west wall are points that both pictures share. The
cheeks of the oriels on Mill Street stand where fit_first_street_car.py has them. Those on James Street, the length of
that wall and its line are solved. The oriels are taken as wide as those on Mill Street, 4.42 m.
"""
import json
import sys

import numpy as np
from scipy.optimize import least_squares

from seattle.fits.fit_mill_street import FIRST, Camera
from seattle.free_camera import entry, spread
from seattle.paths import DATA

FREE = np.array([3, 3, 1.5, .08, .08, .04, .12, .08, .08])
WEST, SOUTH, FLOOR = -299.42, -610., -48.75
ALONG = np.array([59.6, -36.72])/np.hypot(59.6, 36.72)
ORIELS, HALF, OUT = (3.45, 22.15, 41.04), 2.21, .48
# Pixels of the prints, DX first. On the west wall.
TIP = {'upper pair of windows, north foot': ((1069, 790), (310.2, 183.9)), 'upper pair of windows, south foot': ((1100.6, 790), (321.7, 183.9)),
       'north window of the upper pair, top': ((1075, 734.4), (312.2, 163.9)), 'south window of the upper pair, top': ((1094, 734.4), (319.2, 163.9)),
       'lower pair of windows, north foot': ((1069, 885.6), (310.2, 218.9)), 'lower pair of windows, south foot': ((1100.6, 885.6), (321.7, 218.9)),
       'north window of the lower pair, top': ((1075, 825.6), (312.2, 197.2)), 'south window of the lower pair, top': ((1094, 825.6), (319.2, 197.2)),
       'door, top of the arch': ((1084, 932), (315.8, 237))}
# The foot of the window in the west cheek of each oriel, lower floor.
MILL = [((1139.6, 889), (336.1, 220.6)), ((1198.3, 917.1), (358.3, 232.2)), ((1243.3, 930.8), (373.8, 239.2))]
JAMES = [((1026.6, 890), (295, 220.6)), ((961.3, 917.1), (275, 230.5)), ((912.5, 930.8), (260.5, 237))]
ENDS = ((895.4, 893), (255.3, 226.7))


def main():
    np.set_printoptions(suppress=True, linewidth=160)
    path = DATA/'later/photographs.json'
    photos = json.loads(path.read_text())['photos']
    old = {q['letter']: q for q in photos if q['letter'] in ('DX', 'ED')}
    cams = [Camera(old['DX']), Camera(old['ED'])]
    marks = [m for m in old['ED']['marks'] if 'Occidental' not in m['name']]
    at, seen = np.array([m['xyz'] for m in marks]), np.array([m['obs'] for m in marks])*cams[1].size
    names, still = list(TIP), np.zeros(9)

    def split(q):
        return q[:9], q[9:9+2*len(names)].reshape(-1, 2), q[9+2*len(names):]

    def points(q):
        _, tip, (foot, *oriels, end, line) = split(q)
        out = {n: ([WEST, SOUTH+s, z], TIP[n]) for n, (s, z) in zip(names, tip)}
        for i, x in enumerate(ORIELS):
            p = np.array([WEST, SOUTH])+ALONG*(x-HALF)+np.array([ALONG[1], -ALONG[0]])*OUT
            out[f'oriel {i+1} on Mill Street, window of the cheek, foot'] = ([*p, foot], MILL[i])
        for i, x in enumerate(oriels):
            out[f'oriel {i+1} on James Street, window of the cheek, foot'] = ([WEST+x-HALF, line+OUT, foot], JAMES[i])
        out['east end of the wall on James Street'] = ([WEST+end, line, -41], ENDS)
        return out

    def errors(q, each=False):
        move, _, (foot, *_, line) = split(q)
        off = {n: [(c.draw(m, [p])[0]-s)*(1, 'end of' not in n)*900/c.size[0] for c, m, s in zip(cams, (still, move), two)] for n, (p, two) in points(q).items()}
        if each:
            return off
        return np.concatenate([((cams[1].draw(move, at)-seen)*900/cams[1].size[0]*.6).ravel(), move/FREE, [(line+605.1), (foot-FLOOR-6.16)/.25],
                               *[np.r_[a, b*.6] for a, b in off.values()]])
    start = np.r_[still, np.ravel([(2, -40)]*len(names)), -42.6, 4, 20, 35, 42, -606]
    t = least_squares(errors, start, loss='soft_l1', f_scale=1.5, x_scale='jac')
    move, tip, wall = split(t.x)
    sd = spread(t)[-6:]
    p, middle, _ = cams[1].row(move)
    print('ED moved', move.round(3), 'to', np.round(p[:3], 2))
    print('James Street: foot of the windows, oriels, end of the wall, line of the wall', wall.round(2), '±', sd.round(2))
    for n, (a, b) in errors(t.x, True).items():
        print(n.ljust(62), points(t.x)[n][0][1:], 'DX', a.round(1), 'ED', b.round(1))
    if sys.argv[1:] == ['write']:
        c, q = cams[1], old['ED']
        row = entry('ED', p, {f'Occidental Hotel, {n}': (np.array(a, float), two[1]) for n, (a, two) in points(t.x).items() if 'end of' not in n}, q['size'], q['source'], FIRST['ED']-5, tuple(middle/c.size))
        for m, uv in zip(marks, c.draw(move, at)):
            m.update(fit=np.round(uv/c.size, 5).tolist(), err=round(float(np.hypot(*(uv-np.array(m['obs'])*c.size))*900/c.size[0]), 2))
        both = marks+row['marks']
        photos[photos.index(q)] = {**q, **{w: row[w] for w in ('lat', 'lng', 'alt', 'az', 'tilt', 'roll', 'fov', 'centre', 'cam', 'axes')}, 'marks': both,
                                   'rms': round(float(np.sqrt(np.mean([m['err']**2 for m in both]))), 2)}
        print('ED, error at 900 wide', q['rms'], 'to', round(float(np.sqrt(np.mean([m['err']**2 for m in both]))), 2), 'with', len(both), 'marks')
        path.write_text('{"photos": [\n'+',\n'.join('  '+json.dumps(q, ensure_ascii=False) for q in photos)+'\n]}\n')


if __name__ == '__main__':
    main()
