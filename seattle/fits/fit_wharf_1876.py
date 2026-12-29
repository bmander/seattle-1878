"""The camera of HS, the wharf south of Yesler's with the Talbot coal yard, before 1878.

    PYTHONPATH=. python3 -m seattle.fits.fit_wharf_1876 [--write]

T and AC give the big shed at the end of the wharf (S1545), and the map of 1884 with
T and AC the edges of the two decks. The wagon shed at the right of HS is on no map. Only
its east wall and its eave help the camera, and its place is solved with it.
Coordinates here are the wharf's own, see pioneer_place.world.
"""
import sys

import numpy as np
from scipy.optimize import least_squares

from seattle.builders.pioneer_place import world
from seattle.free_camera import entry, project, spread
from seattle.tools.later_photographs import stored, write

SIZE = (1200, 826)
DECK, OVER = -52.4, .22
WEST, EAST, SOUTH, NORTH = -207.6, -195.0, -84.15, -67.65  # the walls of S1545


def at(u, v, z):
    return np.array([*world(u, v), z])


SHED = {
    'Talbot coal yard, south-west corner of the eave': (at(WEST-OVER, SOUTH-OVER, -47.85), (40.5, 300.5), 1),
    'Talbot coal yard, south-east corner of the eave': (at(EAST+OVER, SOUTH-OVER, -47.85), (69, 301.5), 2),
    'Talbot coal yard, north-east corner of the eave': (at(EAST+OVER, NORTH+OVER, -47.85), (267, 302.5), 1),
    'Talbot coal yard, middle of the ridge': (at(-201.3, -75.9, -44.45), (151.5, 268), 1),
    'Talbot coal yard, foot of the south-east corner': (at(EAST, SOUTH, DECK), (72, 360), 2),
}
# Edges of the decks: how far north, the level, how free, pixels along them, their error.
EDGES = [(-83.5, DECK, .8, [(210, 380), (350, 418), (550, 461), (650, 488), (850, 529), (1000, 567), (1185, 612)], 2),
         (-102.3, DECK, .7, [(97, 640), (137, 695), (185, 755), (240, 825)], 3),
         (-72.7, DECK-.1, .7, [(345, 376), (465, 404)], 2)]


def marks(q):
    west, east, south, ridge, eave, top = q[7:13]
    return {'Wagon shed, west end of the eave': (at(west, south, eave), (843, 357), 1),
            'Wagon shed, east end of the eave': (at(east, south, eave), (1097, 376), 1),
            'Wagon shed, east end of the ridge': (at(east, ridge, top), (1210, 273), 2.5),
            'Wagon shed, foot of the south-east corner': (at(east-OVER, south+OVER, -52.3), (1094, 502), 2)}


def misses(q):
    out = [(project(q[:7], x, SIZE)[0]-seen)/s for x, seen, s in [*SHED.values(), *marks(q).values()]]
    for move, (v, z, free, seen, s) in zip(q[13:], EDGES):
        a, b = project(q[:7], [at(-160, v+move, z), at(-112, v+move, z)], SIZE)
        across = np.array([a[1]-b[1], b[0]-a[0]])/np.linalg.norm(b-a)
        out += [(np.array(seen)-a)@across/s, [move/free]]
    return np.concatenate([*out, [q[5]/.03]])


def solve():
    start = [*world(-77, -105), -46, 2.0, -.1, 0, 1300, -112, -102, -73, -68, -48.5, -45.5, 0, 0, 0]
    scale = [10, 10, 2, .1, .05, .05, 200, 5, 5, 3, 3, 1, 1, 1, 1, 1]
    return least_squares(misses, start, x_scale=scale, max_nfev=2000)


if __name__ == '__main__':
    t = solve()
    q, free = t.x, spread(t)
    print('camera', q[:7].round(3), '+-', free[:7].round(2))
    print('wagon shed: west, east, eave, ridge, heights', q[7:13].round(2), '+-', free[7:13].round(2))
    seen = {name: (x, pixel) for name, (x, pixel, _) in SHED.items()}
    row = entry('HS', q[:7], seen, SIZE, 'https://pauldorpat.com/6-harington-crawford-dock-lk-nw-ca-1881-web/', -5801,
                title='The Talbot coal yard', dated='about 1876', library='Seattle Public Library, spl_shp_5142, scan by Paul Dorpat',
                notes='The wharf south of Yesler’s from a high place behind Commercial Street. A big shed with an open side stands at its end, with TALBOT COAL YARD in letters on the ridge. '
                      'A side-wheeler lies at the end of Yesler’s wharf and a small one in the slip.')
    for m in row['marks']:
        print(m['name'], m['err'])
    row['size'] = list(SIZE)
    if '--write' in sys.argv:
        write([r for r in stored() if r['letter'] != 'HS']+[row])
