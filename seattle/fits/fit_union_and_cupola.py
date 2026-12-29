"""The cameras of IM and IN, two views over the ground of the University that no survey has.

    python3 -m seattle.fits.fit_union_and_cupola                       prints the cameras and how far each mark is off
    python3 -m seattle.fits.fit_union_and_cupola --write IM.jpg IN.jpg puts them into the walk, with the scans of the library

IM is by Walter Davis, MOHAI imlsmohai/2141, from a high window or roof on the west side of Front, south of Pike,
over the grocery of Charles Louch and up Union Street. The cupola of the University and the three towers of the
hospital give the direction, and the square house at Front and Union and the steam laundry give the place. The
tower beside the cupola is that of the Coppins Water Works. The Central School is not there: its tower
would stand at column 343 of the crop, clear of the hospital, as high as the spire. So it is later than the fire of April 10, 1888.

IN is UW seattle/1403, "Seneca Street and Fourth Avenue, looking southeast". The Central School of 1883 and the
hospital are measured, so they give the camera. It comes out at the height of the cupola of the University and within
a few metres of it, and nothing else there is as high, so it is held to the cupola. The near houses are on
the Sanborn map of 1888, and are given the 0.8 m by which that sheet can be off.
"""
import json
import sys

import numpy as np
from PIL import Image
from scipy.optimize import least_squares

from seattle.free_camera import entry, project, spread
from seattle.paths import DATA, PUBLIC
from seattle.tools import later_photographs

# The piece of the scan that is the picture: left, top, right, bottom.
CROP = dict(IM=(14, 8, 626, 354), IN=(0, 0, 768, 511))
SCHOOL = np.array([210, -275.6, 21.3])      # docs/research/central-school-1883.md


def school(x, y, z):
    return tuple(SCHOOL+(x, y, z))


# Mark: its place, the pixel of the piece (None: not read) and how sure, in pixels or, on the map, in metres.
MARKS = dict(
    IM={'University, top of the cupola': ((0, 0, 20.463), (259.5, 99.5), 1), 'hospital, top of the great tower': ((92.7, -181.8, 34.4), (366.6, 96.5), 1),
        'hospital, north tower': ((92.7, -169.9, 24.2), (356.3, 109.8), 1.5), 'hospital, south tower': ((92.7, -193.4, 24.2), (377, 110.5), 1.5),
        'house at Front and Union, eave north west': ((-292.4, 214.3, -19.4), (536, 277.5), 3), 'house at Front and Union, eave south west': ((-292.4, 205.5, -19.4), (585, 267), 3),
        'house at Front and Union, eave north east': ((-282, 214.3, -19.4), (432.5, 265), 3), 'steam laundry, south west corner': ((-160.15, 192.2, -14), (45.5, None), 3),
        'Coppins Water Works': ((506, -441, 40), (272.8, None), 2)},
    IN={'school, peak of the north wing': (school(0, 20.88, 12.55), (205, 115.5), 1.5), 'school, eave north west': (school(-14.07, 17.47, 10.175), (254.8, 125), 1.5),
        'school, eave north east': (school(14.07, 17.47, 10.175), (173, 128), 2), 'school, peak of the west wing': (school(-18.28, 0, 12.55), (306.5, 116), 1.5),
        'school, eave south west': (school(-14.07, -17.47, 10.175), (329.5, 127.8), 2), 'school, deck line north west': (school(-10.7, 14.1, 12.98), (253.3, 115), 1.5),
        'school, north clock': (school(0, 2.6, 23.9), (247.3, 78.3), 1.5), 'school, west clock': (school(-2.6, 0, 23.9), (261.5, 78.3), 2),
        'hospital, top of the great tower': ((92.7, -181.8, 34.4), (473, 68.5), 1.5), 'hospital, north tower, north west': ((91, -168, 8), (443, None), 1.5),
        'hospital, north tower, south west': ((91, -171.7, 8), (456, None), 1.5), 'hospital, great tower, north west': ((90.2, -179.6, 8), (481, None), 1.5),
        'hospital, great tower, south west': ((90.2, -184, 8), (496, None), 1.5), 'hospital, south tower, north west': ((91, -191.5, 8), (512.8, None), 1.5),
        'hospital, south tower, south west': ((91, -195.2, 8), (523.7, None), 1.5), 'hospital, north wing, north west': ((91, -150.5, 8), (391.5, None), 1.5),
        'hospital, south wing, south west': ((90.5, -214.5, 8), (570.5, None), 2.5)})
# On the Sanborn map of 1888: corner and the column of the picture in which it stands.
MAP = {'house on Seneca, north west corner': ((36, -54.7), 305), 'house on Seneca, south west corner': ((36, -63), 400.5), 'house on Seneca, north east corner': ((44.5, -54.7), 193),
       'stable, north west corner': ((22.3, -62.8), 631), 'stable, north east corner': ((28.7, -62.8), 523), 'house at Fifth and Spring, peak': ((63.2, -108.6), 405),
       '1100 Fifth, north west corner': ((94, -114.7), 189), '1100 Fifth, north east corner': ((104, -114.7), 130.5)}
GUESS = dict(IM=(-320, 270, -10, -.75, 0, 0, 800), IN=(0, 0, 17, -1.02, -.06, 0, 1240))
# Where the camera may stand: place, and how far from it.
STAND = dict(IM=((-310, 270, -10), (60, 60, 20)), IN=((0, 0, 17), (1.2, 1.2, 3)))
SOURCE = dict(IM='https://digitalcollections.lib.washington.edu/digital/collection/imlsmohai/id/2141', IN='https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/1403')
WORDS = dict(
    IM=dict(title='Union Street and the University over Louch’s grocery', dated='1888', library='Museum of History and Industry, imlsmohai/2141', near=3,
            notes='Walter Davis took this for Charles Louch, grocer at 1412 to 1416 Front Street, who gave it to his customers. The view goes up Union Street, past the steam laundry on the left, to '
                  'the University and the hospital. The Central School had burned in April. This is a lantern slide that was coloured by hand later, so its colours tell nothing. A plain print of it is in the same museum.'),
    IN=dict(title='From the cupola of the University to the hospital and the school', dated='about 1887', library='University of Washington Libraries, SEA1484', near=3,
            notes='From the cupola of the University over Fourth and Seneca. Providence Hospital has its new tower, and the wooden Central School stands behind it. The photographer is not known, '
                  'and the firm of Webster and Stevens copied the print later.'))


def size(k):
    left, top, right, bottom = CROP[k]
    return right-left, bottom-top


def misses(k, q, say=False):
    out = []
    for name, (at, (u, v), sure) in MARKS[k].items():
        x, y = project(q, at, size(k))[0]
        d = [x-u] if v is None else [x-u, y-v]
        if say:
            print(f'  {name:44}', ' '.join(f'{e:6.1f}' for e in d))
        out += [e/sure for e in d]
    for name, (at, u) in MAP.items() if k == 'IN' else ():
        e = project(q, (*at, 4), size(k))[0][0]-u
        if say:
            print(f'  {name:44} {e:6.1f}  on the map')
        out.append(e/np.hypot(1.5, .8*q[6]/np.hypot(*(q[:2]-at))))
    at, room = map(np.array, STAND[k])
    return np.array([*out, *(q[:3]-at)/room, q[4]/.1, q[5]/.06])


def main(write, scans):
    rows = []
    for k, first in (('IM', FIRST), ('IN', FIRST-40)):
        found = least_squares(lambda q: misses(k, q), GUESS[k], x_scale=(10, 10, 5, .1, .05, .05, 100), loss='soft_l1', max_nfev=400)
        q, dev = found.x, spread(found)
        print(k, 'x y z', q[:3].round(2), '±', dev[:3].round(2), 'yaw tilt roll', q[3:6].round(4), '±', dev[3:6].round(4), 'lens', round(float(np.degrees(2*np.arctan(size(k)[0]/2/q[6]))), 2))
        misses(k, q, True)
        seen = {name: (at, uv) for name, (at, uv, _) in MARKS[k].items() if uv[1] is not None}
        rows.append(entry(k, q, seen, size(k), SOURCE[k], first, **WORDS[k]) | dict(size=list(size(k))))
        print(k, rows[-1]['rms'], 'px at 900 wide')
    if not write:
        return
    for k, scan in zip(('IM', 'IN'), scans):
        with Image.open(scan) as im:
            im = im.convert('RGB').crop(CROP[k])
            im.save(PUBLIC/f'survey/later/{k}.jpg', quality=92, optimize=True)
            im.thumbnail((248, 170))
            im.save(PUBLIC/f'survey/thumb/{k}.jpg', quality=78)
    later_photographs.write([p for p in later_photographs.stored() if p['letter'] not in ('IM', 'IN')]+rows)
    later_photographs.recaption()


FIRST = -7601
if __name__ == '__main__':
    main('--write' in sys.argv, [a for a in sys.argv[1:] if a != '--write'])
