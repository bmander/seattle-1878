"""Every street corner of the town of 1878, for the heading of the walk.

    python3 -m seattle.maps.corners       writes public/survey/corners.json

The lines are those of glover.py: the surveyed streets, continued as the plats
run. A corner counts where two of them cross, whether or not both were graded
by 1878. The avenues change their numbers and their course at Mill Street, so
those north of it and those south of it are kept apart.
"""
from itertools import combinations
from math import hypot
import json
import re

import numpy as np

from seattle.paths import PUBLIC
from seattle.maps.glover import streets

NORTH = 'Front West Second Third Fourth Fifth Sixth Seventh Eighth Ninth Tenth'.split()
SOUTH = ['Commercial', 'South Second', 'South Third', 'South Fourth', 'South Fifth', 'South Sixth']
UPTOWN = ('Mill Terrace Jefferson James Cherry Columbia Marion Madison Spring Seneca University Union Pike Pine '
          'Stewart Virginia Lenora Blanchard Bell Battery Wall Vine Cedar').split()
DOWNTOWN = 'Mill Washington Main Jackson King'.split()
CROSSINGS = [(a, b) for a in NORTH for b in UPTOWN] + [(a, b) for a in SOUTH for b in DOWNTOWN] + \
    [('Mill', 'Jefferson'), ('Mill', 'Terrace')]

# No corner here: the ten acres of the University lie across the street.
CLOSED = {'Fourth & University'}
# How far a line may be continued past its last point to meet another, in
# metres. Third is drawn to James, but Glover shows it running on to Mill. The
# papers of 1878 name Fifth and Jackson, by the gas works, though both lines stop
# short of it. Pike ends just before Ninth.
REACH = {'Third': 145, 'South Fifth': 110, 'Jackson': 160, 'Pike': 40}


def lines():
    """The stretches of each street. glover.py names some "Commercial South" or "Mill South East"."""
    found = {}
    for name, line in streets().items():
        found.setdefault(re.sub(r'(?<=\w) South( East)?$', '', name), []).append(line)
    return found


def longer(line, reach):
    d, e = line[0]-line[1], line[-1]-line[-2]
    return np.vstack([line[0]+d/hypot(*d)*reach, line, line[-1]+e/hypot(*e)*reach])


def meet(one, two):
    for p, q in zip(one, one[1:]):
        for r, s in zip(two, two[1:]):
            m = np.array([q-p, r-s]).T
            if abs(np.linalg.det(m)) > 1e-6:
                t, u = np.linalg.solve(m, r-p)
                if 0 <= t <= 1 and 0 <= u <= 1:
                    return p+t*(q-p)


def corners():
    town, found = lines(), []
    for a, b in CROSSINGS:
        name = f'{a} & {b}'
        if name in CLOSED:
            continue
        spots = (meet(longer(p, REACH.get(a, 25)), longer(q, REACH.get(b, 25))) for p in town[a] for q in town[b])
        spot = next((s for s in spots if s is not None), None)
        # Where an avenue north of Mill meets one south of it, one name is enough.
        if spot is not None and all(hypot(*(spot-at)) > 20 for _, at in found):
            found.append((name, spot))
    return found


if __name__ == '__main__':
    found = corners()
    rows = [json.dumps(dict(name=name, at=[round(float(v), 1) for v in at])) for name, at in found]
    path = PUBLIC/'survey/corners.json'
    path.write_text('[\n'+',\n'.join(rows)+'\n]\n')
    near = min((hypot(*(p-q)), a, b) for (a, p), (b, q) in combinations(found, 2))
    print(len(found), 'corners, the closest two', round(near[0]), 'm apart:', near[1], 'and', near[2])
