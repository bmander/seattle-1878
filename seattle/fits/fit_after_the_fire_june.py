"""The camera of HM, over the smoking ground to the Boston Block in June 1889, and how deep that house was then.

    python3 -m seattle.fits.fit_after_the_fire_june            the camera, the depth, and how far each point is off
    python3 -m seattle.fits.fit_after_the_fire_june SCAN       the same, and the entry HM of the walk

SCAN is the print of the University of Washington, 4000 pixels wide.

The front of the Boston Block has its place from the map of 1893 and its cornice from CX. Three far points
come from the survey of other photographs. The survey has a knob of the spire, not its tip, so only its place across counts. The walk before the house falls to the south
and is no mark. The house at 622 Second is held back as a check: its place comes from CV and the map of 1893. One unknown is the depth of the house: the map of 1893 gives it
30.8 m and CX of late 1890 agrees, but here its south wall ends much sooner.
"""
import json
import sys

import numpy as np
from PIL import Image
from scipy.optimize import least_squares

from seattle.free_camera import entry, project, spread
from seattle.paths import DATA, PUBLIC

SOURCE = 'https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/3194'
WIDE, HIGH = 2464, 1500
N = None
FLOOR = -38.45
W, NORTH, SOUTH, EAVE = -205.8, -422.55, -459.25, FLOOR+19.6
# East, north and up in metres, or a depth D behind the front. Pixels on a scan 2464 wide.
SEEN = {
    'Boston Block, south west corner, cornice': ((W, SOUTH, EAVE), (1258, 273)),
    'Boston Block, north west corner': ((W, NORTH, FLOOR+18), (887, 381)),
    'Boston Block, cornice at Columbia': ((W-.55, NORTH+.55, EAVE), (876, 359)),
    'Boston Block, end of the south wall': (('D', SOUTH, N), (1489, N)),
    'Colonial Block, south west corner': ((-204.5, -402.2, N), (722, N)),
    'Colonial Block, north west corner': ((-204.5, -365.8, N), (482, N)),
    'Spire of the Methodist church': ((-109.247, -332.278, N), (1277, N)),
    'Middle tower of the hospital': ((92.667, -182.258, 34.404), (1700, 356)),
    'North tower of the hospital': ((92.728, -170.084, 24.167), (1650, 429)),
    '622 Second, eave at the north west': ((-207.2, -515.2, -34.2), (2170, 483)),
}
HELD = {'North tower of the hospital', '622 Second, eave at the north west'}
GUESS = [-310, -598, -48, .93, .03, 0, 3500, 15]


def misses(p):
    rows = {}
    for name, ((x, y, z), (u, v)) in SEEN.items():
        at = np.array([W+p[7] if x == 'D' else x, y, -30 if z is N else z], float)
        a, b = project(p[:7], at, (WIDE, HIGH))[0]
        rows[name] = (a-u, 0 if v is N else b-v)
    return rows


def solve():
    def errors(p):
        return np.r_[np.array([m for name, m in misses(p).items() if name not in HELD]).ravel(), p[5]*100]
    return least_squares(errors, GUESS, x_scale=[1, 1, 1, .01, .01, .01, 30, 1], loss='soft_l1', f_scale=3)


def write(scan, p):
    image = Image.open(scan).convert('RGB')
    im = image.resize((1800, round(image.height*1800/image.width)), Image.LANCZOS)
    im.save(PUBLIC/'survey/later/HM.jpg', quality=82, optimize=True)
    size = list(im.size)
    im.thumbnail((248, 170))
    im.save(PUBLIC/'survey/thumb/HM.jpg', quality=80)
    k = size[0]/WIDE
    picks = {name: (np.array(at, float), (q[0]*k, q[1]*k)) for name, (at, q) in SEEN.items() if N not in at and N not in q and at[0] != 'D'}
    row = {**entry('HM', [*p[:6], p[6]*k], picks, size=size, first=-9400, source=SOURCE,
                   title='After the fire · the Boston Block over the smoke',
                   notes='The ground west of Second still smokes, and people stand in the street to look. The Boston Block and the Colonial Block were spared. The Boston Block is only half as deep as it was a year later. The spire of the Methodist church and the towers of the hospital stand behind.',
                   dated='June 1889', library='University of Washington Libraries'), 'size': size}
    path = DATA/'later/photographs.json'
    old = [q for q in json.loads(path.read_text())['photos'] if q['letter'] != 'HM']
    path.write_text('{"photos": [\n'+',\n'.join('  '+json.dumps(q, ensure_ascii=False) for q in [*old, row])+'\n]}\n')


def main():
    np.set_printoptions(suppress=True, linewidth=170)
    t = solve()
    print('east, north, up, turn, tilt, roll, focal length, depth of the Boston Block\n', t.x.round(3), '\n±', spread(t).round(3))
    for name, m in misses(t.x).items():
        print(f"{name:44}{m[0]:7.1f}{m[1]:7.1f} px{'  held back' if name in HELD else ''}")
    if len(sys.argv) > 1:
        write(sys.argv[1], t.x)


if __name__ == '__main__':
    main()
