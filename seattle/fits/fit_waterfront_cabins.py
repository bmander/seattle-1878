"""The camera of DD, the hillside from the bay, and the houses that it measures.

    python3 -m seattle.fits.fit_waterfront_cabins            the camera and its errors
    python3 -m seattle.fits.fit_waterfront_cabins --write [plate]    the same, and the cameras of DD and GE in data/later/photographs.json

The scan is Ron Edge's numbered copy, 10000 x 3960 pixels, see fit_kikisoblu.py. Upright edges of
buildings come from the Sanborn map of 1893, heights from the printed levels of West Street and of
Railroad Avenue. The print is not centred: the middle of the lens lies beyond its right edge, so it is
the left part of a wider plate. That plate is GE, a copy of 1400 x 530 pixels on Paul Dorpat's page. The part
of it that DD shows was found by laying one over the other, with a correlation of 0.97, so GE has the camera
of DD. With a picture of the plate --write also makes its scan. Edges marked as checks are not in the fit."""
import json
import sys
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares

from seattle.free_camera import axes, entry, project
from seattle.paths import DATA, PUBLIC

SIZE = 10000, 3960
# Name, x and y on the map of 1893, pixel across and down where the edge was read, and whether the fit uses it.
EDGES = [
    ('Hotel York, northwest corner', -343.25, 342.7, 5566, 700, True), ('Hotel York, southwest corner', -343.25, 324.1, 6588, 900, True),
    ('Hotel York, northeast corner', -318.35, 342.7, 5478, 900, True),
    ('London House, northwest corner', -454.05, 306.4, 8678, 2900, True), ('London House, southwest corner', -454.05, 288.0, 9861, 2900, True),
    ('Miles House, northwest corner', -336.6, 416.35, 1287, 900, True), ('Miles House, southwest corner', -336.6, 397.85, 2380, 900, True),
    ('The Oxford, northwest corner', -292.9, 397.5, 2454, 900, True), ('The Oxford and Our Home', -292.9, 379.1, 3447, 900, True),
    ('Our Home and Bradford House', -292.9, 361.1, 4428, 900, False), ('Bradford House, southwest corner', -292.9, 342.95, 5382, 1000, True),
    ('Palmer House, northwest post', -331.2, 288.2, 8454, 1400, False), ('Palmer House, northeast corner', -316.2, 288.0, 8350, 1400, True),
    ('Palmer House, southwest post', -331.2, 268.15, 9497, 1400, True),
    ('cabin 24, northwest corner', -434.1, 368.0, 4300, 2580, True), ('cabin 24, southwest corner', -434.1, 363.8, 4580, 2580, True),
    ('cabin 16, middle', -454.0, 387.55, 2855, 2450, False), ('cabin 21 above Pike, northwest corner', -393.2, 331.7, 6518, 2280, False),
    ('cabin 21 above Pike, southwest corner', -393.2, 326.2, 6850, 2280, False), ('cabin 30, northwest corner', -439.9, 332.7, 6690, 2650, False),
    ('cabin 30, southwest corner', -439.9, 327.4, 7012, 2650, False), ('cabin 32, southwest corner', -427.3, 321.1, 7350, 2800, False),
]
# The west edge of the planks of West Street, whose heights at Pike, Pine and Stewart are printed.
DECK = [(1030, 2125), (2100, 2195), (3050, 2270), (3500, 2292), (4000, 2325), (5870, 2500), (6600, 2525)]
STREET = [265, 312, 440, 477], [-46.2, -41.59, -33.97, -31.86]
# Railroad Avenue is 6 feet above the datum: the foot of the fish market, and the ends of the ties.
LEVELS = [('foot of the fish market', (-494.7, 352, -53.1), 5400, 3372, 10), ('ties of the railroad', (-535, 325, -53.1), 6900, 3422, 10), ('ties of the railroad, north', (-546, 370, -53.1), 4600, 3405, 40)]

# GE: its size, and where DD lies on it: pixels of GE for the width of DD, and the corner of DD.
PLATE, LIES = (1400, 530), (582.49, 3.71, 130.76)
WHOLE = dict(title='From the bay · Pike Street and the wharves', dated='about 1897', library='Ron Edge · from Paul Dorpat',
             notes='The whole plate of which DD is the left part. The hillside of cabins is at the left. The block with a corner tower and big letters is the London House on West Street, below the end of Pike. '
                   'At the right are the wharves toward Union Street. The camera is that of DD, which was solved from the left part alone, so what lies at the right tests it. Paul Dorpat dates it about 1897. The town of the scene is best known from the map of 1893.')


def middle(p):
    """Where the lens points, in shares of the scan."""
    return .5+p[7], .5


def pixel(p, at):
    return project(p[:7], at, SIZE, middle(p))


def meet(p, x, u, v):
    """The place on the upright plane at x that a pixel shows."""
    way = np.array([(u-SIZE[0]*(.5+p[7]))/p[6], (SIZE[1]/2-v)/p[6], 1])@axes(p)
    return np.array(p[:3])+way*(x-p[0])/way[0]


def level(p, x, y, v):
    """The height at x, y that lies on row v."""
    z = -30.
    for _ in range(4):
        a, b = pixel(p, [(x, y, z), (x, y, z+1)])[:, 1]
        z += (v-a)/(b-a)
    return z


def across(p):
    return np.array([pixel(p, (x, y, level(p, x, y, v)))[0, 0]-u for _, x, y, u, v, _ in EDGES])


def planks(p):
    along = np.linspace(300, 500, 60)
    edge = pixel(p, np.c_[np.full(60, -414.6), along, np.interp(along, *STREET)])
    order = np.argsort(edge[:, 0])
    return np.array([np.interp(u, edge[order, 0], edge[order, 1])-v for u, v in DECK])


def solve():
    used = np.array([e[5] for e in EDGES])

    def misses(p):
        return np.r_[across(p)[used]/12, planks(p)/12, [(pixel(p, at)[0, 1]-v)/s for _, at, _, v, s in LEVELS], p[5]/.02, p[7]/.5]

    t = least_squares(misses, [-888, 385, -48, -.27, .035, .01, 29800, .6], x_scale=[30, 5, 3, .03, .02, .02, 2000, .2], loss='soft_l1')
    solve.spread = np.sqrt(np.diag(np.linalg.pinv(t.jac.T@t.jac)))
    return t.x


def whole(p, picks):
    """The entry of GE, with the marks of DD."""
    k, x, y = LIES
    q = [*p[:6], p[6]*k/SIZE[0]]
    lens = (x+(.5+p[7])*k)/PLATE[0], (y+SIZE[1]/2*k/SIZE[0])/PLATE[1]
    marks = {n: (at, (x+u*k/SIZE[0], y+v*k/SIZE[0])) for n, (at, (u, v)) in picks.items()}
    row = entry('GE', q, marks, PLATE, 'https://pauldorpat.com/2015/05/23/seattle-now-then-the-louch-grocery-on-first-avenue/', -4500, centre=lens, **WHOLE)
    row['size'], row['near'] = list(PLATE), 60
    return row


def scan(letter, file):
    """The scan and its small copy."""
    from PIL import Image
    with Image.open(file) as im:
        im = im.convert('RGB')
        im.save(PUBLIC/f'survey/later/{letter}.jpg', quality=90, optimize=True)
        im.thumbnail((248, 170))
        im.save(PUBLIC/f'survey/thumb/{letter}.jpg', quality=78)


def main():
    p = solve()
    print('camera', np.round(p[:3], 1), '±', np.round(solve.spread[:3], 1), 'middle of the lens at', round((.5+p[7])*SIZE[0]), 'focal length', round(p[6]))
    off = across(p)
    for (name, *_, used), e in zip(EDGES, off):
        print(f'{name:42s} {e:5.0f} {"" if used else "check"}')
    used = np.array([e[5] for e in EDGES])
    print('at 900 wide, in the fit', round(float(np.sqrt(np.mean(off[used]**2)))*.09, 2), 'checks', round(float(np.sqrt(np.mean(off[~used]**2)))*.09, 2))
    print('planks of West Street, up and down', np.round(planks(p)).astype(int))
    if '--write' not in sys.argv:
        return
    picks = {n+('' if used else ', a check'): ((x, y, level(p, x, y, v)), (u, v)) for n, x, y, u, v, used in EDGES}
    path = DATA/'later/photographs.json'
    lines = path.read_text().split('\n')
    k = next(i for i, s in enumerate(lines) if '"letter": "DD"' in s)
    old = json.loads(lines[k].rstrip(','))
    row = entry('DD', p, picks, SIZE, old['source'], -401, centre=middle(p), title=old['title'], dated=old['dated'], library=old['library'], notes=old['notes'])
    row['size'], row['near'] = old['size'], 60    # nothing nearer is looked at, which keeps far walls from flickering
    lines[k] = '  '+json.dumps(row, ensure_ascii=False)+(',' if lines[k].endswith(',') else '')
    plate = whole(p, picks)
    lines = [q for q in lines if '"letter": "GE"' not in q]
    k = max(i for i, q in enumerate(lines) if q.startswith('  {"letter"'))
    lines[k] = lines[k].rstrip(',')+','
    lines.insert(k+1, '  '+json.dumps(plate, ensure_ascii=False))
    path.write_text('\n'.join(lines))
    for name in [a for a in sys.argv[1:] if a != '--write']:
        scan('GE', Path(name))


if __name__ == '__main__':
    main()
