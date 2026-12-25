"""The camera of CO, the right half of David Judkins's panorama from Denny Hill.

    python3 -m seattle.fits.fit_judkins          the camera, the errors, and data/cameras.json
    python3 -m seattle.fits.fit_judkins lens     the same with a bent lens, to see whether the scan needs one

Viewfinder placed the camera with 27 marks. Some of them sit metres off the thing they name. Corners that
do not come from this picture alone join them here: the school of the Holy Names and the Pavilion, which
fit_yesler_college.py solves from seven photographs, and the walls of four houses on the Sanborn map of
1884. The map gives those across the print only, because it says nothing of their height. U is the left half, from the same tripod,
so the camera stays where it stands and only the turn and the lens change.
"""
import json
import sys

import numpy as np
from scipy.optimize import least_squares

from seattle.cameras import store
from seattle.fits import fit_yesler_college as college
from seattle.fits.fit_valley import Later
from seattle.paths import DATA
from seattle.tools.photo_desk import Desk

LETTER = 'CO'
# Column of the scan 1800 wide, plan of 1884, a height near the middle of the wall.
CORNERS = [
    ('barn on Third, northeast', 498.5, -222.4, 146.5, -25), ('barn on Third, northwest', 573, -232.2, 146.9, -25),
    ('Denny house, northeast', 1004.5, -287, 152.4, -28), ('Denny house, northwest', 1069, -295.5, 152.4, -28),
    ('carpenter on Front, northeast', 932, -325.1, -19.4, -35), ('carpenter on Front, northwest', 1030, -340.4, -14.8, -35),
]
# How far a mark of the survey, a corner of the map and a solved corner may be off, in metres.
MARK, PLAN, SOLVED = .6, 1.2, .3
# The tripod of U, in metres.
STILL = .02


def solved(record):
    """Corners of the school and the Pavilion with their pixels in CO."""
    desks = {k: Desk(k) for k in college.LETTERS}
    # CO as Viewfinder has it, so that a second run does not start from the result of the first.
    raw, desk = Later(record), desks[LETTER]
    desk.cam, desk.axes, desk.f = raw.position, raw.axes, raw.focal
    fit, shift, p = college.solve(desks)
    rows = []
    for picks, points in ((college.SCHOOL, college.school(fit)), (college.HALL, college.hall(p))):
        rows += [(name, seen, points[name]) for name, seen in picks[LETTER].items() if None not in seen]
    return rows


def solve(record, corners, bent=False):
    marks = np.array([m['xyz'] for m in record['marks']]), np.array([record['size']*np.array(m['obs']) for m in record['marks']])
    plan, columns = np.array([c[2:] for c in CORNERS]), np.array([c[1] for c in CORNERS])
    known, seen = np.array([c[2] for c in corners]), np.array([c[1] for c in corners])
    start = Later(record)
    far = lambda points: np.linalg.norm(points-start.position, axis=1)

    def drawn(p, points):
        px = Later(record, p[:7]).project(points)
        if bent:
            middle = np.array(record['size'])/2+100*p[7:9]
            out = (px-middle)/start.focal
            px = middle+(px-middle)*(1+p[9]*np.sum(out**2, 1))[:, None]
        return px

    def errors(p):
        a = (drawn(p, marks[0])-marks[1])/np.hypot(1.5, start.focal*MARK/far(marks[0]))[:, None]
        b = (drawn(p, plan)[:, 0]-columns)/np.hypot(1, start.focal*PLAN/far(plan))
        c = (drawn(p, known)-seen)/np.hypot(1, start.focal*SOLVED/far(known))[:, None]
        return np.concatenate([a.ravel(), b, c.ravel(), p[:3]/STILL, [p[6]/.02], p[7:]/[.5, .5, .5] if bent else []])
    found = least_squares(errors, np.zeros(10 if bent else 7), loss='soft_l1', x_scale='jac')
    return found.x, np.sqrt(np.diag(np.linalg.inv(found.jac.T@found.jac))), found.cost


def main():
    record = next(q for q in json.loads((DATA/'later/photographs.json').read_text())['photos'] if q['letter'] == LETTER)
    corners = solved(record)
    found, spread, cost = solve(record, corners)
    camera, before = Later(record, found), Later(record)
    if 'lens' in sys.argv:
        p, s, bent = solve(record, corners, True)
        print(f'cost {cost:.1f}, with a bent lens {bent:.1f}; middle off by {(100*p[7:9]).round(1)} px, bend {p[9]:.3f} ± {s[9]:.3f}, '
              f'which moves a corner of the print by {p[9]*(1027/before.focal)**2*1027:.1f} px')
        return
    off = lambda c, points, seen: (c.project(points)-seen).round(1)
    print(f"{'':36}{'px before':>16}{'px after':>16}")
    for name, column, *place in CORNERS:
        print(f'{name:36}{off(before, place, [column, 0])[0, 0]:16.1f}{off(camera, place, [column, 0])[0, 0]:16.1f}')
    for name, seen, place in corners+[(m['name'][:34], record['size']*np.array(m['obs']), m['xyz']) for m in record['marks']]:
        a, b = off(before, place, seen)[0], off(camera, place, seen)[0]
        print(f'{name:36}{a[0]:8.1f}{a[1]:8.1f}{b[0]:8.1f}{b[1]:8.1f}')
    print('at', camera.position.round(2).tolist(), 'correction', found.round(5).tolist(), 'spread', spread.round(4).tolist())
    store({LETTER: camera}, {LETTER: spread}, {})


if __name__ == '__main__':
    main()
