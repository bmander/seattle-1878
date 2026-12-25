"""The camera of Warner & Randolph's "Ballard Sawmills", and the heights of the two Stimson mills.

    python3 -m seattle.fits.fit_ballard          the solution and its checks
    python3 -m seattle.fits.fit_ballard SCAN     the same, and the entry DG of the walk

SCAN is the print of the University of Washington, 640 x 432 with its mount (WAR0253):
https://digitalcollections.lib.washington.edu/digital/collection/warner/id/81

The library puts it "probably on Salmon Bay". Two mills with a slide each stand side by side, the left
one's boiler chimney to its right, the other's behind it, and the hood of a refuse burner between the two
chimneys. On the Sanborn sheets of 1893 only the mills of the Stimson Mill Co. have that order. The
Seattle Cedar mill with the Salmon Bay mill, and that one with the West Coast mill, miss by 70 px and more.

The plan is the one of 1893 and only heights, camera and lens are free. The water is taken at the logs
before the slides. The pile driver hides the far corner of the north mill. Nothing in the fit knows of the pier
of the company on the survey of 1895 (seattle/maps/canal.py). The camera comes out on its head, at 101 to 118, 7410.
"""
import json
import sys
from math import atan, degrees, radians

import numpy as np
from PIL import Image
from scipy.optimize import least_squares

from seattle.fits.fit_kikisoblu import entry, project, spread, tied
from seattle.paths import DATA, PUBLIC

SOURCE = 'https://digitalcollections.lib.washington.edu/digital/collection/warner/id/81'
FRAME, TIDE = (22, 17, 625, 390), -54.65
SIZE = (FRAME[2]-FRAME[0], FRAME[3]-FRAME[1])
# Guess and freedom of heights above the water, in metres.
HEIGHTS = {'south eave': (9, 5), 'south ridge': (12, 5), 'south floor': (4, 3), 'south chimney': (30, 12), 'north eave': (9, 5), 'north ridge': (11, 5),
           'north chimney': (25, 12), 'hood': (22, 10), 'shop eave': (8, 5)}
# Point in the walk, pixel of the scan and its error.
SEEN = {
    'south mill, eave at the bay': ((180, 7482.5, 'south eave'), (533.6, 215), 1.5),
    'south mill, foot of the wall': ((180, 7482.5, 'south floor'), (536, 260), 2),
    'south mill, top of the gable': ((178, 7488.8, 'south ridge'), (489.6, 196.6), 2),
    'south mill, top of its chimney': ((213.5, 7508, 'south chimney'), (543.6, 123), 3),
    'south mill, chimney at the roof': ((213.5, 7508, None), (547.6, 201), 2),
    'refuse burner, top of the hood': ((232.5, 7533, 'hood'), (512, 164.5), 4),
    'north mill, eave at the bay': ((177.5, 7563, 'north eave'), (247.6, 226), 1.5),
    'north mill, top of the gable': ((177.1, 7570, 'north ridge'), (224, 221), 4),
    'north mill, top of its chimney': ((200.5, 7560.5, 'north chimney'), (342.4, 168), 1.5),
    'north mill, chimney at the roof': ((200.5, 7560.5, None), (344, 232), 1.5),
    'shop, corner towards the bay': ((180.5, 7517, 'shop eave'), (391, 231), 3),
    'logs before the south slide': ((158, 7481, 0), (418, 293), 4),
}
FREE = {'south mill, chimney at the roof': (14, 3), 'north mill, chimney at the roof': (11, 3)}


def at(name, s):
    x, y, z = SEEN[name][0]
    return np.array([x, y, TIDE+(s[z] if isinstance(z, str) else s[name] if z is None else z)])


def solve():
    guess = {**HEIGHTS, **FREE}

    def misses(q):
        s, held = tied(q[7:], guess)
        e = [(project(q[:7], at(n, s), SIZE)[0]+FRAME[:2]-pixel)/w for n, (_, pixel, w) in SEEN.items()]
        return np.r_[np.ravel(e), held, q[4]/.1, q[5]/.04, np.log(max(q[6], 99)/850)/.4]

    start = [a for a, _ in guess.values()]
    best = min((least_squares(misses, np.r_[x, y, TIDE+4, radians(h), .05, 0, 850, start], loss='soft_l1', x_scale=np.r_[5, 5, 1, .05, .05, .02, 100, np.full(len(start), 2)])
                for x, y, h in ((84, 7398, 55), (60, 7380, 50), (110, 7420, 60))), key=lambda t: t.cost)
    return best.x[:7], tied(best.x[7:], guess)[0], spread(best)


WORDS = dict(
    title='The Stimson mills from the log pond', dated='1891 or 1892', library='UW Libraries, Warner & Randolph 118, WAR0253',
    notes='The scan says “Ballard Sawmills” and the library “probably on Salmon Bay”. The plan of 1893 settles it. These are the two saw mills of the Stimson Mill Company, '
          'the south one on the right. Logs come up a slide into the open gable of each. A pile driver floats before the north mill, and between the two chimneys smokes the '
          'hood of the refuse burner. The camera stood some four metres above the water, where a survey of 1895 has a pier of the company. The heights of the mills were taken from '
          'this picture, so they fit by themselves.')


def main():
    p, s, sd = solve()
    print('camera', np.round(p[:3], 1), '±', np.round(sd[:3], 1), 'above the water', round(p[2]-TIDE, 1), 'tilt and roll', np.round(np.degrees(p[4:6]), 1),
          'field', round(degrees(2*atan(SIZE[0]/2/p[6])), 1), 'focal length', round(p[6]), '±', round(sd[6]))
    for (k, v), e in zip(s.items(), sd[7:]):
        print('  ', k, f'{v:.1f} ± {e:.1f}')
    for n, (_, pixel, _) in SEEN.items():
        print('  ', n, 'off by', np.round(project(p, at(n, s), SIZE)[0]+FRAME[:2]-pixel, 1))
    if len(sys.argv) < 2:
        return
    with Image.open(sys.argv[1]) as im:
        assert im.size == (640, 432), im.size
        im = im.convert('RGB').crop(FRAME)
        im.save(PUBLIC/'survey/later/DG.jpg', quality=92, optimize=True)
        im.thumbnail((248, 170))
        im.save(PUBLIC/'survey/thumb/DG.jpg', quality=80)
    made = {n: (at(n, s), np.subtract(pixel, FRAME[:2])) for n, (_, pixel, _) in SEEN.items()}
    path = DATA/'later/photographs.json'
    old = [q for q in json.loads(path.read_text())['photos'] if q['letter'] != 'DG']
    row = entry('DG', p, made, size=SIZE, source=SOURCE, first=FIRST, **WORDS)
    row['size'] = SIZE
    print('error at 900 wide', row['rms'])
    path.write_text('{"photos": [\n'+',\n'.join('  '+json.dumps(q, ensure_ascii=False) for q in [*old, row])+'\n]}\n')


FIRST = -650


if __name__ == '__main__':
    main()
