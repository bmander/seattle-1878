"""The camera of FG, the left frame of a panorama from the new fill on the tide flats, May 1896.

    python3 -m seattle.fits.fit_tide_flats_1896                    prints the camera and what each mark is worth
    python3 -m seattle.fits.fit_tide_flats_1896 --write [STRIP]    puts it into data/later/photographs.json too, and with
                                                                   the strip of Paul Dorpat, 1500 by 534 px, its scan

The strip joins two frames. The left one ends at 690 px and has the court house, the spire of the academy and the
Northern Pacific freight depot of 1890, all with places from other fits or from the map of 1893. The right one looks to
Beacon Hill. Only South School and one stack are certain in it, the school comes out a fifth too large, and so it is left.

Walls on First Hill bind the direction and not the height. The edge of the railroad yard, whose planks lie at -51.6, binds
the height of the eye. The depot may stray a little from the map and from its heights in fit_beacon_frames.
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
# The depot, LW0027: its middle, its turn, half its width and length. Ridge and eave are the middle of what EU, EY, EZ and FB
# give when their rays pass the south end of the depot.
AT, TURN, HALF, RIDGE, EAVE = (-428.8, -1186.5), 20.9, (13.2, 62.5), -41.3, -46.6
# How far the depot may stray: x and y in metres, its turn in radians, ridge and eave in metres. Then the planks of the yard.
LOOSE = (1, 1, .01, .4, .7, .4)


def depot(u, v, z, stray=(0,)*6):
    x, y, turn, ridge, eave, _ = stray
    c, s = np.cos(np.radians(TURN)+turn), np.sin(np.radians(TURN)+turn)
    return AT[0]+x+u*c-v*s, AT[1]+y+u*s+v*c, z+(ridge if z == RIDGE else eave)


# A name, its place, its pixel and how blurred it is. None is a height that the picture does not give.
FIXED = {
    'Court house, tip of the dome': ((316.583, -840.042, 77.184), (44, 66.5), 1),
    'Court house, south east corner': ((330.1, -868.4, 60), (71.5, None), 1.5),
    'Academy, tip of the spire': ((153, -1303.8, 31.2), (448.9, 97), 1),
    'Academy, south corner': ((159.9, -1324.2, 0), (468.7, None), 1.5),
    'Academy, west corner': ((145.3, -1315, 0), (460.7, None), 1.5),
    '323 South Ninth, east corner': ((144.4, -1229, -8), (375.7, None), 1.5),
    'Edge of the yard, Lane Street': ((-498, -1131.5, -51.6), (None, 186.5), 1),
    'Edge of the yard, south of the depot': ((-416, -1292, -51.6), (None, 186.7), 1),
    'Edge of the yard, Charles Street': ((-404, -1321, -51.6), (None, 187), 1),
}
DEPOT = {
    'Freight depot, ridge, north end': ((0, HALF[1], RIDGE), (98, 147), 1),
    'Freight depot, eave, north west': ((-HALF[0], HALF[1], EAVE), (101, 164), 1),
    'Freight depot, ridge, south end': ((0, -HALF[1], RIDGE), (466, 152), 1),
    'Freight depot, eave, south west': ((-HALF[0], -HALF[1], EAVE), (483.5, 167.5), 1),
}
# Not in the fit, to test it.
CHECK = {
    'Central Hotel, south east corner': ((45.3, -945.5, -18), (59.5, None), 1.5),
    '309 South Ninth, north corner': ((164.5, -1178.2, -8), (319.5, None), 1.5),
    '1009 Jackson, south corner': ((250.1, -1345.3, 2), (474.6, None), 1.5),
}
WORDS = dict(title='Tide flats · the new fill, the freight depot and First Hill', dated='May 1896', library='Collection of Paul Dorpat',
             notes='The plate is lettered “Tide Flats, May 1896”. The dredges had pumped the first land out of the bay in the summer before, and the camera stands on it. The long shed is the freight depot of the '
                   'Northern Pacific, with box cars on the trestle beside it. The court house is on First Hill at the left, and the Academy of the Holy Names has the spire. It is the left half of a panorama, and the '
                   'photographer is not known.')


def marks(stray=(0,)*6):
    yard = {k: ((*at[:2], at[2]+stray[5]), px, blur) if 'yard' in k else (at, px, blur) for k, (at, px, blur) in FIXED.items()}
    return yard | {k: (depot(*at, stray), px, blur) for k, (at, px, blur) in DEPOT.items()}


def miss(p, at, px):
    """By how much the picture and the camera differ, 0 where the mark says nothing."""
    return np.array([0 if want is None else got-want for got, want in zip(project(p, [at], SIZE, (.5, .5))[0], px)])


def solve(names=(*FIXED, *DEPOT)):
    def misses(q):
        rows = marks(q[7:])
        # The roll is near nothing. The fill is at some -52, and the eye is held very loosely about that.
        return np.r_[np.concatenate([miss(q[:7], *rows[k][:2])/rows[k][2] for k in names]), q[5]/.02, (q[2]+50)/3, q[7:]/LOOSE]
    return min((least_squares(misses, [x, -1200, -50, -.03, -.1, 0, f, *[0]*6], x_scale=[50, 50, 5, .1, .05, .02, 100, 1, 1, .01, .5, .5, .5], loss='soft_l1') for x in (-650, -750) for f in (750, 950)), key=lambda r: r.cost)


def main(write=False, strip=None):
    found = solve()
    p, stray = found.x[:7], found.x[7:]
    print('FG x y z', p[:3].round(1), '±', spread(found)[:3].round(1), 'yaw tilt roll', p[3:6].round(4), 'lens', round(float(np.degrees(2*np.arctan(SIZE[0]/2/p[6]))), 1), 'the depot and the yard stray by', stray.round(3))
    rows = marks(stray)
    for k, (at, px, _) in rows.items():
        q = solve([n for n in rows if n != k]).x
        print(f'   {k:38} misses by', miss(p, at, px).round(1), ' left out: by', miss(q[:7], marks(q[7:])[k][0], px).round(1), 'and the eye at', q[:3].round(1))
    for k, (at, px, _) in CHECK.items():
        print(f'   {k:38} not in the fit, by', miss(p, at, px).round(1))
    if write:
        stored = {q['letter']: q for q in later_photographs.stored()}
        whole = {k: (at, px) for k, (at, px, _) in rows.items() if None not in px}
        stored['FG'] = entry('FG', p, whole, SIZE, 'https://pauldorpat.com/2011/11/05/seattle-now-then-first-avenue-south/', -4701, **WORDS) | dict(size=list(SIZE))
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
