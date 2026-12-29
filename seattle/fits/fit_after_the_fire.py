"""The camera of CX, up Columbia Street late in 1890, from the houses on both sides of it.

    python3 -m seattle.fits.fit_after_the_fire             prints the camera and how far each corner is off
    python3 -m seattle.fits.fit_after_the_fire --write     puts it into the captions too

This takes the place of the camera of fit_columbia.py, which had twenty corners and stood on six
points of Viewfinder. Two of those, on the Rainier Hotel, are 5 to 6 m too far north. They came
from CX itself with a camera that stood over Front Street. The captions leave them out now.

Only the place across the picture is used for the corners, since the map has no heights. Every
building may stand a little beside its place on the map, by STRAY metres. The heights rest on the
tops of the Central School, the Coppins Water Works and the Colman house, which photographs taken
elsewhere agree on. Corners in HELD do not enter the fit.
"""
import json
import sys

import numpy as np
from scipy.optimize import least_squares

from seattle.fits.fit_columbia import pose, project
from seattle.free_camera import spread
from seattle.paths import DATA
from seattle.tools import later_photographs

# Building, corner, east and north in metres, pixels from the left of the scan.
CORNERS = [
    ('Boston Block', 'cornice at Second', -206.3, -421.6, 152),
    ('Boston Block', 'back of the roof', -174.9, -422.3, 716),
    ('Seattle Press', 'south west', -166.6, -402.8, 77),
    ('Columbia House', 'south west', -148, -403.1, 293),
    ('Columbia House', 'north west', -148, -393.7, 57),
    ('Columbia House', 'south east', -130.5, -403.2, 441),
    ('Simonelli House', 'south east', -130.2, -383.7, 47),
    ('Shorey Block', 'north west', -107.7, -423.9, 957),
    ('Shorey Block', 'south west', -107.5, -435.7, 1199),
    ('Eureka House', 'south west', -86.7, -402.6, 659),
    ('Atkins Block', 'north west', -69.5, -426.8, 1054),
    ('Atkins Block', 'south west', -69.5, -442.5, 1307),
    ('O. Cruse & Son', 'north west', -13, -399, 755),
    ('O. Cruse & Son', 'south west', -13, -405.9, 832),
    ('321 Marion', 'south west', -43.9, -348.4, 110),
    ('804 Fourth', 'gable, south', -4.8, -391.5, 727),
    ('804 Fourth', 'gable, north', -4.8, -385.6, 663),
    ('804 Fourth', 'north', 1.3, -381.2, 621),
    ('Colman house', 'north west', 5.5, -438.8, 1217),
    ('Colman house', 'tower, north', 4, -443.4, 1275),
    ('Colman house', 'tower, south', 4, -447, 1313),
    ('Colman house', 'south west', 3.8, -452.3, 1372),
    ('Double house, 414 Columbia', 'north west', 25.8, -387, 712),
    ('Double house, 414 Columbia', 'south west', 25.5, -402, 846),
    ('Cottage, 815 Fifth', 'south west', 54.1, -367, 583),
    ('Cottage, 815 Fifth', 'south east', 65.1, -367.2, 603),
    ('Cottage, 811 Fifth', 'south west', 54.1, -376.5, 660),
    ('Cottage, 811 Fifth', 'south east', 65.1, -376.4, 683),
    ('Fifth Avenue House', 'west wing, south west', 51.3, -346.9, 431),
    ('Fifth Avenue House', 'south west', 54, -355.5, 493),
    ('Fifth Avenue House', 'south east', 67.2, -355.6, 522),
    ('417 Marion', 'north west', 29.5, -336.6, 281),
    ('Rainier Hotel', 'north west', 116.4, -343.5, 533),
    ('Rainier Hotel', 'south wing, north', 116.4, -386.2, 822),
    ('Rainier Hotel', 'south wing, south', 116.4, -397.4, 897),
    ('Rainier Hotel', 'round tower', 118, -353.3, 599),
    ('Central School', 'north tower, north west', 218.9, -254.5, 226),
    ('Central School', 'middle bay, north', 206, -273.4, 287),
    ('Central School', 'middle bay, south', 206, -285.5, 350),
    ('Central School', 'south west', 208.5, -299, 420),
    ('Central School', 'south tower, south west', 218, -302.6, 458),
    ('Central School', 'south tower, south east', 225, -302.6, 467),
]
HELD = {('Columbia House', 'south east'), ('Shorey Block', 'south west'), ('Atkins Block', 'south west'), ('804 Fourth', 'gable, south'),
        ('Double house, 414 Columbia', 'south west'), ('Cottage, 811 Fifth', 'south west'), ('Fifth Avenue House', 'south west'), ('Colman house', 'tower, south'), ('Rainier Hotel', 'south wing, north'), ('Central School', 'south west'), ('Central School', 'middle bay, north')}
STRAY, ACROSS = .5, .7
SURVEY = {10: (.3, .5), 11: (.3, .5), 154: (.3, .5), 71: (.3, .5)}


def solve(q, stray=STRAY, guess=(-234, -433, -15, -.82, 0, 0, 31.5)):
    size = np.array(q['size'], float)
    marks = [m for m in q['marks'] if m['i'] in SURVEY]
    at, seen, weigh = np.array([m['xyz'] for m in marks]), np.array([m['obs'] for m in marks])*size, np.array([SURVEY[m['i']] for m in marks])
    houses = list(dict.fromkeys(c[0] for c in CORNERS))
    which = np.array([houses.index(c[0]) for c in CORNERS])
    flat, u = np.array([(*c[2:4], -10) for c in CORNERS], float), np.array([c[4] for c in CORNERS], float)
    free = np.array([0 if c[:2] in HELD else ACROSS for c in CORNERS])

    def misses(p):
        now, moved = pose(p[:7]), flat.copy()
        moved[:, :2] += p[7:].reshape(-1, 2)[which]
        return project(now, size, moved)[:, 0]-u, project(now, size, at)-seen

    def errors(p):
        a, b = misses(p)
        return np.concatenate([a*free, (b*weigh).ravel(), p[7:]/stray, [p[5]*100]])

    found = least_squares(errors, np.r_[guess, np.zeros(2*len(houses))], x_scale=np.r_[1, 1, 1, .01, .01, .01, .5, np.ones(2*len(houses))], loss='soft_l1', f_scale=1.5)
    return found, *misses(found.x), houses, marks


def main(write):
    q = next(q for q in later_photographs.stored() if q['letter'] == 'CX')
    found, across, survey, houses, marks = solve(q)
    p = found.x[:7]
    print('east, north, up, turn, tilt, roll, lens', p.round(4), '±', spread(found)[:7].round(4))
    for c, miss in zip(CORNERS, across):
        print(f"{c[0]+', '+c[1]:46}{miss:7.1f} px{'  held back' if c[:2] in HELD else ''}")
    held = np.array([c[:2] in HELD for c in CORNERS])
    for name, some in ('fitted', across[~held]), ('held back', across[held]):
        print(f'{name}: middle {np.median(abs(some)):.1f}, rms {np.sqrt(np.mean(some**2)):.1f} px, worst {abs(some).max():.1f}')
    for h, d in zip(houses, found.x[7:].reshape(-1, 2)):
        print(f'{h:30} {d[0]:5.1f} east {d[1]:5.1f} north of the map')
    for m, miss in zip(marks, survey):
        print(f"{m['name']:36}{miss.round(1)}")
    if not write:
        return
    file = DATA/'later/captions.json'
    captions = json.loads(file.read_text())
    x, y, z, az, tilt, roll, fov = p.tolist()
    captions['CX']['pose'] = dict(cam=np.round([x, y, z], 3).tolist(), az=round(az, 6), tilt=round(tilt, 6), roll=round(roll, 6), fov=round(fov, 4))
    file.write_text('{\n'+',\n'.join(f'{json.dumps(k)}: {json.dumps(c, ensure_ascii=False)}' for k, c in captions.items())+'\n}\n')
    later_photographs.recaption()


if __name__ == '__main__':
    main('--write' in sys.argv)
