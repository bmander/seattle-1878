"""The camera of FG, the left frame of a panorama from the new fill on the tide flats, May 1896.

    python3 -m seattle.fits.fit_tide_flats_1896                    prints the camera and what each mark is worth
    python3 -m seattle.fits.fit_tide_flats_1896 --write [STRIP]    puts it into data/later/photographs.json too, and with
                                                                   the strip of Paul Dorpat, 1500 by 534 px, its scan

The strip joins two frames. The left one ends at 690 px and has the court house, the spire of the academy and the
Northern Pacific freight depot of 1890, all with places from other fits or from the map of 1893. The right one looks to
Beacon Hill. Only South School and one stack are certain in it, the school comes out a fifth too large, and so it is left.
See docs/research/south-flats.md.
"""
import sys

import numpy as np
from PIL import Image
from scipy.optimize import least_squares

from seattle.free_camera import entry, project, spread
from seattle.paths import PUBLIC
from seattle.tools import later_photographs

SIZE = (690, 534)
# The depot, LW0027: its middle, its turn, half its width and length, and the heights of ridge and eave from fit_beacon_frames.
AT, TURN, HALF, RIDGE, EAVE = (-428.8, -1186.5), 20.9, (13.2, 62.5), -41.1, -47.2


def depot(u, v, z):
    c, s = np.cos(np.radians(TURN)), np.sin(np.radians(TURN))
    return AT[0]+u*c-v*s, AT[1]+u*s+v*c, z


MARKS = {
    'Court house, tip of the dome': ((316.583, -840.042, 77.184), (44, 66.5)),
    'Academy, tip of the spire': ((153, -1303.8, 31.2), (448.7, 97.5)),
    'Freight depot, ridge, north end': (depot(0, HALF[1], RIDGE), (98, 147)),
    'Freight depot, eave, north west': (depot(-HALF[0], HALF[1], EAVE), (101, 164)),
    'Freight depot, ridge, south end': (depot(0, -HALF[1], RIDGE), (466, 152)),
    'Freight depot, eave, south west': (depot(-HALF[0], -HALF[1], EAVE), (483.5, 167.5)),
}
WORDS = dict(title='Tide flats · the new fill, the freight depot and First Hill', dated='May 1896', library='Collection of Paul Dorpat',
             notes='The plate is lettered “Tide Flats, May 1896”. The dredges had pumped the first land out of the bay in the summer before, and the camera stands on it. The long shed is the freight depot of the '
                   'Northern Pacific, with box cars on the trestle beside it. The court house is on First Hill at the left, and the Academy of the Holy Names has the spire. It is the left half of a panorama, and the '
                   'photographer is not known.')


def solve(names=tuple(MARKS)):
    at, px = (np.array([MARKS[k][i] for k in names], float) for i in (0, 1))
    # The roll is near nothing. The fill is at some -52, and the eye is held loosely about that.
    misses = lambda p: np.r_[(project(p, at, SIZE, (.5, .5))-px).ravel(), p[5]/.02, (p[2]+50.3)/3]
    return min((least_squares(misses, [x, -1200, -50, -.03, -.1, 0, f], x_scale=[50, 50, 5, .1, .05, .02, 100], loss='soft_l1') for x in (-650, -750) for f in (750, 950)), key=lambda r: r.cost)


def main(write=False, strip=None):
    found = solve()
    p = found.x
    print('FG x y z', p[:3].round(1), '±', spread(found)[:3].round(1), 'yaw tilt roll', p[3:6].round(4), 'lens', round(float(np.degrees(2*np.arctan(SIZE[0]/2/p[6]))), 1))
    for k, (at, px) in MARKS.items():
        q = solve([n for n in MARKS if n != k]).x
        print(f'   {k:34} misses by', (project(p, [at], SIZE, (.5, .5))[0]-px).round(1), ' left out: by', (project(q, [at], SIZE, (.5, .5))[0]-px).round(1), 'and the eye at', q[:3].round(0))
    if write:
        stored = {q['letter']: q for q in later_photographs.stored()}
        stored['FG'] = entry('FG', p, MARKS, SIZE, 'https://pauldorpat.com/2011/11/05/seattle-now-then-first-avenue-south/', -4701, **WORDS) | dict(size=list(SIZE))
        print('  ', stored['FG']['rms'], 'px at 900 wide')
        if strip:
            with Image.open(strip) as im:
                assert im.size == (1500, 534), im.size
                im = im.convert('RGB').crop((0, 0, *SIZE))
                im.save(PUBLIC/'survey/later/FG.jpg', quality=92, optimize=True)
                im.thumbnail((248, 170))
                im.save(PUBLIC/'survey/thumb/FG.jpg', quality=78)
        later_photographs.write(list(stored.values()))
        later_photographs.recaption()


if __name__ == '__main__':
    main('--write' in sys.argv, sys.argv[2] if len(sys.argv) > 2 else None)
