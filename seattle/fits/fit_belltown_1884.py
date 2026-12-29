"""The camera of BU, on the west walk of Front Street north of Virginia, looking south about 1884.

    python3 -m seattle.fits.fit_belltown_1884             prints the camera and how far each mark is off
    python3 -m seattle.fits.fit_belltown_1884 --write     puts the camera into the captions too

Viewfinder has nine points in this picture a kilometre and more away, by the mill and the wharves. They give the
bearing, the lens and the level, and say little of the place. Two more stood close by, the chimney of 1725 Front and
that of a house on the shore. Their places had been solved from this picture alone, so they said nothing and pinned
the camera where it was, 15 m too far north. They are out.

Here the corners of four buildings beside Front Street on the insurance map of 1888 give the place. The map puts a
building to about a metre, so each may move by that much as a whole. The height hangs on the foot of 1725 Front, which
the view from the shore (IB) has at -13.1 for the house that stood there in 1881. HELD never enters the fit.
"""
import json
import sys

import numpy as np
from scipy.optimize import least_squares

from seattle.free_camera import axes, project, ray, spread
from seattle.paths import DATA
from seattle.tools import later_photographs

SIZE = np.array([1400, 815.])
START = [-358, 664, -5.4, -1.665, -.077, .037, 1656]
MAP, PIXEL, FAR = 1., 1.5, 3.
FOOT = -13.1, .8
# Corner of the map of 1888 and its pixel. The second pixel is read for the marks and says nothing of the place.
HOUSES = {
    '1725 Front': [('north east corner, eave', (-340.4, 588.1), (157, 319)), ('north west corner, foot', (-351.2, 587.5), (417, 433))],
    '1723 Front': [('west end of the ridge', (-346.6, 577.3), (289, 209))],
    'stable behind 1719 Front': [('north west corner, eave', (-370.7, 573.4), (801, 402))],
    'barn behind 1701 Front': [('north east corner, eave', (-353, 540.8), (490, 366)), ('north west corner, eave', (-360.5, 538.5), (583, 366))],
}
# The plank house and the corner of the barn farther off, seen but not used.
HELD = {'plank house behind 1623 Front, north west corner': ((-351.5, 491.3), 480), 'plank house behind 1623 Front, north east corner': ((-344.8, 493.2), 411)}
HELD_FAR = 'end of north coal bunker', 'Stetson and post smoke stack', 'freight house north peak'
OLD = {'58': 'its place on record was solved from this picture alone', '57': 'its place on record was solved from this picture alone'}
FIRST = -5401


def far(names=None):
    marks = next(q for q in later_photographs.stored() if q['letter'] == 'BU')['marks']
    return [(m['name'], np.array(m['xyz']), np.array(m['obs'])*SIZE) for m in marks if m['i'] > 0 and str(m['i']) not in OLD]


def there(p, plan, pixel):
    """The point over a place of the plan that a row of the scan shows."""
    away = ray(p, pixel, SIZE)
    flat = np.array(plan)-p[:2]
    return np.r_[plan, p[2]+away[2]*np.hypot(*flat)/np.hypot(*away[:2])]


def solve(without=()):
    points = far()
    names = [h for h in HOUSES if h not in without]

    def misses(q):
        p, out = q[:7], []
        for name, at, pixel in points:
            if name not in HELD_FAR:
                out += list((project(p, at, SIZE)[0]-pixel)/FAR)
        for h, move in zip(names, q[7:].reshape(-1, 2)):
            out += list(move/MAP)
            for _, plan, pixel in HOUSES[h]:
                out.append((project(p, [*(np.array(plan)+move), -9], SIZE)[0][0]-pixel[0])/PIXEL)
            if h == '1725 Front':
                name, plan, pixel = HOUSES[h][1]
                out.append((there(p, np.array(plan)+move, pixel)[2]-FOOT[0])/FOOT[1])
        return np.array(out)
    t = least_squares(misses, np.r_[START, np.zeros(2*len(names))], x_scale='jac', loss='soft_l1', max_nfev=300)
    return t, dict(zip(names, t.x[7:].reshape(-1, 2)))


def main(write):
    t, moved = solve()
    p, d = t.x[:7], spread(t)[:7]
    print('x y z', p[:3].round(2), '±', d[:3].round(2), 'yaw tilt roll', p[3:6].round(4), '±', d[3:6].round(4), 'focal', p[6].round(0), '±', d[6].round(0))
    for name, at, pixel in far():
        print(f'  {name:46}', (project(p, at, SIZE)[0]-pixel).round(1).tolist(), 'held out' if name in HELD_FAR else '')
    for h, move in moved.items():
        flat = [round(float(project(p, [*plan, -9], SIZE)[0][0]-pixel[0]), 1) for _, plan, pixel in HOUSES[h]]
        print(f'  {h:46} moved {move.round(1).tolist()} m, on the map it is off by {flat} px')
    for name, (plan, u) in HELD.items():
        print(f'  {name:46} {project(p, [*plan, -9], SIZE)[0][0]-u:.1f} px, held out')
    for h in HOUSES:
        print(f'  without {h:38}', solve([h])[0].x[:3].round(1).tolist() if h != '1725 Front' else 'the height is free')
    if write:
        file = DATA/'later/captions.json'
        captions = json.loads(file.read_text())
        turn = axes(p)
        captions['BU']['pose'] = dict(cam=p[:3].round(3).tolist(), az=round(float(p[3]-np.pi/2+np.radians(32.5)), 6), tilt=round(float(p[4]), 6), roll=round(float(p[5]), 6),
                                      fov=round(float(np.degrees(2*np.arctan2(SIZE[0]/2, p[6]))), 3))
        captions['BU']['drop'] = OLD
        marks = [(f'{h}, {name}', there(p, np.array(plan)+moved[h], pixel), pixel) for h in HOUSES for name, plan, pixel in HOUSES[h]]
        captions['BU']['marks'] = [dict(i=FIRST-n, id=f'bu-{n+1}', name=name, xyz=at.round(3).tolist(), obs=np.round(pixel/SIZE, 5).tolist(), modeled=False)
                                   for n, (name, at, pixel) in enumerate(marks)]
        file.write_text('{\n'+',\n'.join(f'{json.dumps(k)}: {json.dumps(c, ensure_ascii=False)}' for k, c in captions.items())+'\n}\n')
        later_photographs.recaption()
        q = next(q for q in later_photographs.stored() if q['letter'] == 'BU')
        assert np.allclose(q['axes'], turn, atol=1e-5)
        print('BU', q['cam'], q['rms'], 'px of 900')


if __name__ == '__main__':
    main('--write' in sys.argv)
