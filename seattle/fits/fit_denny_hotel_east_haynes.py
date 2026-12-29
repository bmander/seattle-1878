"""The camera of GM, a view from Denny Hill over Fourth and Pike to First Hill of about 1890, by F. Jay Haynes.

    python3 -m seattle.fits.fit_denny_hotel_east_haynes [--write [GM.jpg]]    after python3 -m seattle.town

FAR has towers on First Hill whose places the survey gives, FEET corners of houses on the map at the ground, and SIDES
corners of houses on the map whose height does not count. CHECK is left out of the fit. --write puts the camera into
data/later/photographs.json, and with the scan of the library also the pictures into public/survey/.
"""
import sys

import numpy as np
from PIL import Image
from scipy.optimize import least_squares

from seattle import later
from seattle.free_camera import entry, project, spread
from seattle.paths import PUBLIC
from seattle.tools import later_photographs

SIZE = (768, 603)
FAR = {
    'Central School, north tower': ((221.8, -257.2, 52.4), (392.5, 261.5)),
    'Central School, south tower': ((221.3, -296.5, 49.0), (406.5, 268.5)),
    'Providence Hospital, central tower': ((92.6, -182.25, 34.4), (493.5, 277)),
    'Territorial University, peak': ((0, 0, 20.46), (558.5, 295)),
    'Coppins water tower': ((511.5, -448.1, 60.5), (248, 264)),
}
# Ground at the corner of a house, from the ground of the walk about 1890.
FEET = {
    '1506 Fourth, south-west foot': ('PK0534', 'sw', -17.8, (345, 428)),
    '1508 Fourth, north-west foot': ('PK0534', 'nw', -18.0, (320.5, 433)),
    'house on Fourth north of it, south-west foot': ('PK0307', 'sw', -18.6, (264, 458)),
}
SIDES = [('UN0226', 'sw', 400), ('UN0226', 'nw', 393), ('UN0229', 'sw', 377), ('UN0229', 'nw', 371.5), ('UN0231', 'sw', 351.5), ('UN0231', 'nw', 341.5),
         ('UN0038', 'sw', 379.5), ('PK0307', 'nw', 251), ('DE0787', 'nw', 91.5), ('DE0662', 'nw', 82)]
CHECK = [('DE0787', 'sw', 127), ('DE0662', 'sw', 110)]
# The tower of the church at Fourth and Pine by the map, and the pixels of its three corners in sight.
TOWER = [((-.5, 458.2), 33.5), ((-.5, 454.5), 52), ((3.4, 458.2), 15.5)]
GUESS = [-100, 558, 20, -1.187, -.01, 0, 832]
WORDS = dict(
    title='Denny Hill · Fourth and Pike, and First Hill', dated='About 1890',
    library='University of Washington Libraries, Special Collections, UW11905',
    notes='F. Jay Haynes took this from Denny Hill beside the place of the Hotel Denny. The steeple at the left is the church of the Norwegians and Danes at '
          'Fourth and Pine. The long block behind it is the Idaho Block on Pike. The trees of the university stand in the middle, with its white hall at the right. '
          'On First Hill are the two towers of the brick Central School and the spire of Providence Hospital. The dome of the court house is not there yet.')
SOURCE = 'https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/529'


def corners():
    side = dict(sw=lambda g: g[np.argmin(g[:, 0]+g[:, 1])], nw=lambda g: g[np.argmin(g[:, 0]-g[:, 1])])
    rings = {q['id']: np.array(later.rings(q)[0]) for q in later.everything() if q.get('at') and not q.get('x')}
    return lambda name, which: side[which](rings[name])


def main(write, scan=None):
    corner = corners()
    picks = dict(FAR) | {k: ((*corner(i, c), z), at) for k, (i, c, z, at) in FEET.items()}
    X, U = [np.array(k, float) for k in zip(*picks.values())]
    flat = lambda rows: (np.array([[*corner(i, c), 0] for i, c, _ in rows]), np.array([u for *_, u in rows]))
    A, a = flat(SIDES)
    B, b = np.array([[*q, -5] for q, _ in TOWER]), np.array([u for _, u in TOWER])
    loose = np.array([1]*len(FAR)+[2]*len(FEET))[:, None]

    def miss(p, tower=True):
        return np.r_[((project(p, X, SIZE)-U)/loose).ravel(), (project(p, A, SIZE)[:, 0]-a)/2, p[5]/.02, (project(p, B, SIZE)[:, 0]-b)/(4 if tower else 1e6)]
    steps = dict(x_scale=[10, 10, 3, .01, .01, .01, 50], loss='soft_l1')
    t = least_squares(miss, GUESS, **steps)
    p = t.x
    print('x y z', p[:3].round(1), '±', spread(t)[:3].round(1), 'lens', round(float(np.degrees(2*np.arctan(SIZE[0]/2/p[6]))), 1))
    for k, e in zip(picks, project(p, X, SIZE)-U):
        print(f'{k:48}', e.round(1))
    print('sides of houses', (project(p, A, SIZE)[:, 0]-a).round(1))
    C, c = flat(CHECK)
    print('held back', (project(p, C, SIZE)[:, 0]-c).round(1))
    q = least_squares(lambda p: miss(p, False), GUESS, **steps).x
    print('tower', (project(p, B, SIZE)[:, 0]-b).round(1), 'and when it is held back', (project(q, B, SIZE)[:, 0]-b).round(1))
    if write:
        row = entry('GM', p, picks, SIZE, SOURCE, -7801, **WORDS) | dict(size=list(SIZE))
        rows = [r for r in later_photographs.stored() if r['letter'] != 'GM']+[row]
        print('GM', row['rms'], 'px at 900 wide')
        if scan:
            with Image.open(scan) as im:
                assert im.size == SIZE, im.size
                im = im.convert('RGB')
                im.save(PUBLIC/'survey/later/GM.jpg', quality=90, optimize=True)
                im.thumbnail((248, 170))
                im.save(PUBLIC/'survey/thumb/GM.jpg', quality=78)
        later_photographs.write(rows)
        later_photographs.recaption()
    return p


if __name__ == '__main__':
    main('--write' in sys.argv, next((k for k in sys.argv[1:] if k != '--write'), None))
