"""The camera of BZ, from Pike Street to the University, checked on the houses of the map.

    python3 -m seattle.fits.fit_central_school      prints the camera and how far each corner is off

Viewfinder solved BZ from the University and the hill. A lift of 1.4 m was put on it later, to
clear the walk of the scene. The feet of the fences and the porch floors show that the lift was
wrong and the ground too high, so the camera went back and the street came down.

Here are corners of houses as the Sanborn map of 1884 draws them. The map has no heights, so
only the column counts. Each house may stand STRAY metres beside its place on the map. The camera is
solved again from the corners alone, with Viewfinder's as a weak start, to see how far it moves.
Corners in HELD do not enter. CROSS has points seen in BZ and in the panoramas CI and CP from Denny
Hill, and prints how near to each other the lines of sight pass.
"""
import json

import numpy as np
from scipy.optimize import least_squares

from seattle.fits.fit_valley import Later
from seattle.paths import DATA

# Building, corner, east and north in metres, about how high, column of the scan.
CORNERS = [
    ('1422 Second', 'north west', -193.3, 275.2, -17, 42.5),
    ('1422 Second', 'south west', -193.3, 268.0, -17, 131),
    ('1410 Second', 'north west', -197.6, 227.2, -18, 528),
    ('1410 Second', 'south west', -197.6, 218.6, -18, 589),
    ('1410 Second', 'north east', -191.8, 227.2, -18, 470),
    ('Meat market', 'north west', -135.5, 203.35, -17, 252),
    ('Meat market', 'south west', -135.5, 195.05, -17, 299),
    ('1317 Third', 'north west', -134.3, 118.9, -16, 620),
    ('1317 Third', 'south west', -134.3, 112.5, -16, 638),
    ('1317 Third', 'north east', -126.5, 118.9, -16, 583),
    ('House above Third', 'north west', -97.5, 116.5, -13, 458),
    ('House above Third', 'south west', -97.5, 109.5, -13, 482),
    ('House at Third and Union', 'north west', -99.2, 168, -12, 270),
    ('House at Third and Union', 'south west', -99.2, 161.2, -12, 297.5),
]
HELD = {('1410 Second', 'north east'), ('Meat market', 'south west'), ('1317 Third', 'north east'), ('House above Third', 'south west')}
STRAY = .7
# The same point in BZ and in another photograph.
CROSS = [
    ('1410 Second, eave, north west', (528, 371), 'CI', (842.5, 312)),
    ('1410 Second, eave, north east', (470, 368), 'CI', (791.5, 312)),
    ('1410 Second, eave, north west', (528, 371), 'CO', (375, 646)),
    ('House above Third, eave, north west', (458, 357), 'CI', (401, 257)),
    ('House above Third, eave, north west', (458, 357), 'CP', (266, 305)),
    ('1317 Third, eave, north west', (620, 378), 'CI', (570, 275)),
    ('1317 Third, eave, north west', (620, 378), 'CP', (390, 319)),
]


def photograph(letter):
    rows = json.loads((DATA/'later/photographs.json').read_text())['photos']
    fixed = json.loads((DATA/'cameras.json').read_text())['cameras'].get(letter)
    return Later(next(r for r in rows if r['letter'] == letter), fixed and fixed['move']+fixed['turn']+[fixed['lens']])


def ray(cam, record, at):
    d = cam.axes.T@np.array([(at[0]-record['size'][0]/2)/cam.focal, (record['size'][1]/2-at[1])/cam.focal, 1])
    return cam.position, d/np.linalg.norm(d)


def main():
    record = next(r for r in json.loads((DATA/'later/photographs.json').read_text())['photos'] if r['letter'] == 'BZ')
    rows = {r['letter']: r for r in json.loads((DATA/'later/photographs.json').read_text())['photos']}
    now, P, seen = Later(record, [0]*7), np.array([c[2:5] for c in CORNERS]), np.array([c[5] for c in CORNERS])
    use = np.array([(c[0], c[1]) not in HELD for c in CORNERS])
    names = sorted({c[0] for c in CORNERS}); which = np.array([names.index(c[0]) for c in CORNERS])
    scale = np.array([1, 1, .3, .004, .004, .004, .03])

    def columns(p, stray):
        q = P.copy(); q[:, :2] += stray[which]
        return Later(record, list(p)).project(q)[:, 0]-seen

    def errors(x):
        p, stray = x[:7]*scale, x[7:].reshape(-1, 2)
        return np.concatenate([columns(p, stray)[use], x[:7], stray.ravel()/STRAY])

    r = least_squares(errors, np.zeros(7+2*len(names)))
    p, stray = r.x[:7]*scale, r.x[7:].reshape(-1, 2)
    before, after = now.project(P)[:, 0]-seen, columns(p, np.zeros_like(stray))
    loose = columns(p, stray)
    print('camera at', now.position.round(2), 'moves by', p[:3].round(2), 'm, turns', np.degrees(p[3:6]).round(2), 'degrees, lens', p[6].round(3))
    print(f'{"":42s}in use  solved  with its own place')
    for c, a, b, d, u in zip(CORNERS, before, after, loose, use):
        print(f'{c[0]+", "+c[1]:40s}{a:8.1f}{b:8.1f}{d:8.1f}{"" if u else "   held back"}')
    for name, e in (('in use', before), ('solved', after)):
        print(f'{name}: middle {np.median(abs(e)):.1f}, rms {np.sqrt((e**2).mean()):.1f} px; held back rms {np.sqrt((e[~use]**2).mean()):.1f}')
    for n, s in zip(names, stray):
        print(f'{n:28s} stands {s[0]:+.2f} east, {s[1]:+.2f} north of the map')
    for name, a, other, b in CROSS:
        (o, d), (m, e) = ray(now, record, a), ray(photograph(other), rows[other], b)
        t = np.linalg.lstsq(np.stack([d, -e], 1), m-o, rcond=None)[0]
        x, y = o+t[0]*d, m+t[1]*e
        print(f'{name:38s} BZ and {other}: {np.linalg.norm(x-y):.2f} m apart at {((x+y)/2).round(1)}')


if __name__ == '__main__':
    main()
