"""The cameras of IM and IN, two views over the ground of the University that no survey has.

    python3 -m seattle.fits.fit_union_and_cupola                          prints the cameras and how far each mark is off
    python3 -m seattle.fits.fit_union_and_cupola --write IN               puts the camera of IN into the walk
    python3 -m seattle.fits.fit_union_and_cupola --write IM=a.jpg IN=b.jpg puts both in, with the scans of the library

IM is by Walter Davis, MOHAI imlsmohai/2141, from a high window or roof on the west side of Front, south of Pike,
over the grocery of Charles Louch and up Union Street. The cupola of the University and the three towers of the
hospital give the direction, and the square house at Front and Union and the steam laundry give the place. The
tower beside the cupola is that of the Coppins Water Works. The Central School is not there: its tower
would stand at column 343 of the crop, clear of the hospital, as high as the spire. So it is later than the fire of April 10, 1888.

IN is UW seattle/1403, "Seneca Street and Fourth Avenue, looking southeast". The Central School of 1883 and the
hospital are measured, so they give the direction and the lens. It comes out at the height of the cupola of the
University and within a few metres of it, and nothing else there is as high, so it is held to the cupola. Its own
height is what these far marks leave open, by a metre. So the houses at its feet are solved with it. Each is a box
whose plan the Sanborn map of 1888 gives to 0.8 m, with an eave and a ridge that are free. Three of them are in
Judkins's panorama of 1884 as well, photograph U, which looks at them from the other side and has a camera of its own.
The feet of the walls and the ground of the walk stay out of the solution and are printed as a check.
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
        'hospital, south tower, south west': ((91, -195.2, 8), (523.7, None), 1.5), 'hospital, north wing, north west': ((91, -152.4, 8), (391.5, None), 1.5),
        'hospital, south wing, south west': ((90.5, -214.5, 8), (570.5, None), 2.5)})
# The near houses in IN. A box: west wall, north wall, width, depth, eave, ridge and how far the eave stands out. The
# first four are those of the Sanborn map of 1888, the others a guess.
HOUSES = {'417 Seneca': (35.95, -54.6, 8.5, 8.4, 7.6, 11.8, .4), 'stable on the alley': (22.2, -62.8, 6.4, 6.5, 5.5, 10, .4), '422 Spring': (60.25, -109.35, 5.9, 8.65, 8.2, 11.5, .4),
          '422 Spring, low front': (58.6, -102.2, 9.75, 7.15, 7.7, 0, .3), '1108 Fifth': (91.3, -96.2, 6.8, 7, 8, 11.2, .3), '1102 Fifth': (94.15, -114.75, 9.7, 6.7, 13.3, 15, .6),
          'wood house on Fifth': (64.25, -88.85, 4.65, 5.7, 8.1, 10.6, .35), 'Fifth and Spring': (56.5, -146.8, 5.6, 12.6, 7.2, 11, .45), '426 Madison': (56.3, -195.5, 6.5, 11.15, 7.2, 8.7, .6)}
LOOSE = np.array([.8, .8, .5, .5, 4, 4, .15])
# Corners of the boxes: x from the west wall in parts of the width, y from the north wall in parts of the depth, how
# often the eave is added on either, the height (eave, ridge or, for a wall, None), the pixel and how sure it is.
EAVE, RIDGE = 4, 5
CORNERS = {
    '417 Seneca': [(.5, 0, 0, 1, RIDGE, (236.5, 261.5), 1.5), (.5, 1, 0, -1, RIDGE, (346.4, 252.4), 2), (0, 0, -1, 1, EAVE, (307, 346), 2), (0, 1, -1, -1, EAVE, (409.4, 326.5), 2), (1, 0, 1, 1, EAVE, (182, 331), 3),
                   (0, 0, 0, 0, None, 306, 1.5), (0, 1, 0, 0, None, 400, 1.5), (1, 0, 0, 0, None, 187, 2.5)],
    'stable on the alley': [(0, .5, -1, 0, RIDGE, (660, 289), 1.5), (0, 0, -1, 1, EAVE, (632, 380), 2), (1, 0, 1, 1, EAVE, (508, 371.5), 3), (0, 1, -1, -1, EAVE, (684, 363), 3), (0, 0, 0, 0, None, 630.5, 1.5), (1, 0, 0, 0, None, 522.5, 2)],
    '422 Spring': [(.5, 0, 0, 1, RIDGE, (406, 224.5), 1.5), (.5, 1, 0, -1, RIDGE, (456, 222), 2), (0, 0, -1, 1, EAVE, (437, 256), 2), (1, 0, 1, 1, EAVE, (377, 256), 2), (0, 1, -1, -1, EAVE, (488, 252.5), 2), (0, 0, 0, 0, None, 435.5, 1.5)],
    '422 Spring, low front': [(0, 0, 0, 0, None, 419.5, 1.5), (0, 0, -1, 1, EAVE, (420.5, 268), 1.5), (0, 1, -1, 0, EAVE, (456, 264.5), 2)],
    '1108 Fifth': [(0, .5, -1, 0, RIDGE, (118, 229.5), 1.5), (1, .5, 1, 0, RIDGE, (66, 229.5), 3)],
    '1102 Fifth': [(0, 0, -1, 1, EAVE, (188.5, 206.5), 1.5), (1, 0, 1, 1, EAVE, (122, 205.5), 2.5), (0, 1, -1, -1, EAVE, (236, 205), 4), (0, 0, 0, 0, None, 187, 1.5), (1, 0, 0, 0, None, 129.5, 2)],
    'wood house on Fifth': [(.5, 0, 0, 1, RIDGE, (245, 243), 1.5), (.5, 1, 0, -1, RIDGE, (289, 240), 1.5), (1, 0, 1, 1, EAVE, (220, 271), 2)],
    'Fifth and Spring': [(.5, 0, 0, 1, RIDGE, (586, 217.5), 1.5), (0, 0, -1, 1, EAVE, (611, 249), 1.5), (1, 0, 1, 1, EAVE, (560, 246), 2), (0, 0, 0, 0, None, 609.5, 1.5), (1, 0, 0, 0, None, 565, 2), (0, 1, 0, 0, None, 649, 1.5)],
    '426 Madison': [(0, 0, -1, 1, EAVE, (728.5, 230), 1.5), (1, 0, 1, 1, EAVE, (680, 231), 3), (0, 1, -1, -1, EAVE, (752, 228), 2), (0, 0, 0, 0, None, 727, 1.5), (0, 1, 0, 0, None, 748, 1.5)]}
# The same corners in photograph U, 2342 pixels wide. Its own marks in this quarter are off by about 4 pixels, half a metre.
IN_U = {'417 Seneca': [(.5, 0, 0, 1, RIDGE, (777.5, 470)), (0, 0, -1, 1, EAVE, (800, 500))], '422 Spring': [(.5, 0, 0, 1, RIDGE, (747, 463))], '422 Spring, low front': [(0, 0, -1, 1, EAVE, (752, 488.5))],
        '1102 Fifth': [(0, 0, -1, 1, EAVE, (552, 455.5)), (1, 0, 1, 1, EAVE, (494, 453))]}
# Where the foot of a wall or a fence is in plain sight, for the check: its place in a box and its pixel.
FEET = [('417 Seneca', 0, 0, (306, 436)), ('417 Seneca', 0, 1, (400, 418))]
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


def spot(box, u, v, east, north, level):
    x, y, wide, deep, *_, over = box
    return x+u*wide+east*over, y-v*deep+north*over, 0. if level is None else box[level]


def misses(k, q, say=False):
    out = []
    for name, (at, (u, v), sure) in MARKS[k].items():
        x, y = project(q, at, size(k))[0]
        d = [x-u] if v is None else [x-u, y-v]
        if say:
            print(f'  {name:44}', ' '.join(f'{e:6.1f}' for e in d))
        out += [e/sure for e in d]
    at, room = map(np.array, STAND[k])
    return np.array([*out, *(q[:3]-at)/room, q[4]/.1, q[5]/.06])


def near(q, panorama, say=False):
    """IN: the far marks, and the boxes of the houses in it and in U."""
    out = [*misses('IN', q[:7])]
    for (name, first), box in zip(HOUSES.items(), q[7:].reshape(-1, 7)):
        if say:
            print(f'  {name:26} moved {box[0]-first[0]:5.2f} {box[1]-first[1]:5.2f}  walls {box[0]:7.2f} {box[1]:8.2f} {box[0]+box[2]:7.2f} {box[1]-box[3]:8.2f}  eave {box[4]:5.2f} ridge {box[5]:5.2f} over {box[6]:.2f}')
        out += [*(box-first)/LOOSE]
        for *where, seen, sure in CORNERS[name]:
            x, y = project(q[:7], spot(box, *where), size('IN'))[0]
            d = [x-seen] if np.isscalar(seen) else [x-seen[0], y-seen[1]]
            if say:
                print(' '*28, seen, ' '.join(f'{e:6.1f}' for e in d))
            out += [e/sure for e in d]
        for *where, seen in IN_U.get(name, ()):
            d = panorama.px([spot(box, *where)])[0]-seen
            if say:
                print(' '*28, seen, ' '.join(f'{e:6.1f}' for e in d), ' in U')
            out += [*d/4]
    return np.array(out)


def solve(k):
    if k == 'IM':
        return least_squares(lambda q: misses(k, q), GUESS[k], x_scale=(10, 10, 5, .1, .05, .05, 100), loss='soft_l1', max_nfev=400)
    from seattle.tools.photo_desk import Desk
    panorama = Desk('U')
    return least_squares(lambda q: near(q, panorama), [*GUESS[k], *np.concatenate(list(HOUSES.values()))], x_scale=(10, 10, 5, .1, .05, .05, 100, *[1]*7*len(HOUSES)), loss='soft_l1', max_nfev=400)


def feet(q):
    """The height of the walls' feet in IN, which had no part in the solution."""
    boxes = dict(zip(HOUSES, q[7:].reshape(-1, 7)))
    for name, u, v, seen in FEET:
        x, y, _ = spot(boxes[name], u, v, 0, 0, None)
        z = least_squares(lambda z: project(q[:7], (x, y, z[0]), size('IN'))[0][1]-seen[1], [3.]).x[0]
        print(f'  foot of {name} at {x:.1f} {y:.1f}: {z:.2f}')


def main(write):
    """write: the letters to put into the walk, each with its scan or None."""
    rows = {}
    for k, first in (('IM', FIRST), ('IN', FIRST-40)):
        found = solve(k)
        q, dev = found.x, spread(found)
        print(k, 'x y z', q[:3].round(2), '±', dev[:3].round(2), 'yaw tilt roll', q[3:6].round(4), '±', dev[3:6].round(4), 'lens', round(float(np.degrees(2*np.arctan(size(k)[0]/2/q[6]))), 2))
        misses(k, q[:7], True)
        if k == 'IN':
            from seattle.tools.photo_desk import Desk
            near(q, Desk('U'), True)
            feet(q)
        q = q[:7]
        seen = {name: (at, uv) for name, (at, uv, _) in MARKS[k].items() if uv[1] is not None}
        rows[k] = entry(k, q, seen, size(k), SOURCE[k], first, **WORDS[k]) | dict(size=list(size(k)))
        print(k, rows[k]['rms'], 'px at 900 wide')
    if not write:
        return
    for k, scan in write.items():
        if not scan:
            continue
        with Image.open(scan) as im:
            im = im.convert('RGB').crop(CROP[k])
            im.save(PUBLIC/f'survey/later/{k}.jpg', quality=92, optimize=True)
            im.thumbnail((248, 170))
            im.save(PUBLIC/f'survey/thumb/{k}.jpg', quality=78)
    stored = later_photographs.stored()
    new = [k for k in write if k not in {p['letter'] for p in stored}]
    later_photographs.write([rows[p['letter']] if p['letter'] in write else p for p in stored]+[rows[k] for k in new])
    later_photographs.recaption()


FIRST = -7601
if __name__ == '__main__':
    words = [a.partition('=') for a in sys.argv[1:] if a != '--write']
    main({k: scan for k, _, scan in words} if '--write' in sys.argv else {})
