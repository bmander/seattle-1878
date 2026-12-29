"""The camera of IQ, on the roof of the Occidental Hotel, from the houses of Front Street.

usage: python3 -m seattle.fits.fit_mill_street_roofs [write]

Pixels are those of the scan of the library, 4000 wide. The walls of the west side are those that DW and DY
measured, and Frye's Opera House is the model of frye-opera-house.js. A mark without a height only holds the
upright line. `write` puts the photograph into data/later/photographs.json.
"""
import json
import sys

import numpy as np
from scipy.optimize import least_squares

from seattle.free_camera import entry, project, spread
from seattle.paths import DATA

SIZE = (4000, 2355)
SOURCE = 'https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/3041'
WORDS = dict(title='Front Street from the roof of the Occidental Hotel', dated='about 1885', library='Souvenir Art Studio, UW Libraries, PH Coll 279',
             notes='The street is dressed with flags and firs, as for the Fourth of July. Banners tell of a match of base ball between Portland and Seattle and of the Chicago Boot & Shoe Store. The library has about 1884, but the opera house at the far right was opened in December of that year. The Union Block is not built yet.')
WALLS = {'Front Street 59, south wall at the front': ((-331.3, -522.5), 954), 'Front Street 61, south wall at the front': ((-332.3, -501.2), 1314),
         'Safe Deposit Building, south wall at the front': ((-332.2, -491.8), 1482), 'Front Street 63, south wall at the front': ((-332.1, -482), 1604)}
POINTS = {"Frye's Opera House, hall, parapet at the south-east corner": ((-268.6, -307.8, -28), (3708, 791)),
          "Frye's Opera House, cornice at the corner of Front Street": ((-304, -307.8, -29.6), (2986, 847)),
          'Front Street 60, edge of the cove at the north end': ((-331.4, -501.4, -36.65), (1364, 1348))}


def errors(p, each=False):
    out = {n: (project(p, [*at, -36], SIZE)[0][:1]-u)*900/SIZE[0] for n, (at, u) in WALLS.items()}
    out |= {n: (project(p, at, SIZE)[0]-uv)*900/SIZE[0] for n, (at, uv) in POINTS.items()}
    # He stood on the west end of the roof.
    return out if each else np.r_[tuple(out.values())+((p[0]+290)/12, (p[1]+608)/1.5, (p[2]+27)/4, p[5]/.02)]


def main():
    np.set_printoptions(suppress=True, linewidth=160)
    t = least_squares(errors, [-298, -608, -27, 1.7, -.05, 0, 5700], x_scale=[1, 1, 1, .01, .01, .01, 100], loss='soft_l1', f_scale=1.5)
    print(t.x.round(3), '±', spread(t).round(3))
    for n, e in errors(t.x, True).items():
        print(n.ljust(64), e.round(1))
    if sys.argv[1:] == ['write']:
        path = DATA/'later/photographs.json'
        photos = [q for q in json.loads(path.read_text())['photos'] if q['letter'] != 'IQ']
        k = 1800/SIZE[0]
        picks = {n: (np.array(at, float), np.array(uv)*k) for n, (at, uv) in POINTS.items()}
        p = t.x.copy()
        p[6] *= k
        photos.append(entry('IQ', p, picks, (1800, 1060), SOURCE, min(m['i'] for q in photos for m in q['marks'])-50, **WORDS) | {'size': [1800, 1060]})
        path.write_text('{"photos": [\n'+',\n'.join('  '+json.dumps(q, ensure_ascii=False) for q in photos)+'\n]}\n')


if __name__ == '__main__':
    main()
