"""The water tower of the sash and door works at King Street, from which five of the photographs were taken.

    python3 -m seattle.fits.fit_king_street_tank    its place and sizes, how far each point is off, and where the cameras stand

AQ, by Watkins in September 1882, shows all of the tower from 235 m. BS, his plate beside it, shows the tank
over the roofs, and CO, from Denny Hill in 1884, shows it from the north. The Sanborn map of April 1888 draws
the tank as a circle on a square frame that lies with King Street, and gives its volume and its height.

One solution holds the place, the turn and the sizes. The cameras keep their poses. Each picture may slide by a
few pixels as a whole, because the poses were solved from points across the town. Heights are elevations of the scene.
"""
import json
from math import cos, pi, radians, sin, sqrt, tan

import numpy as np
from scipy.optimize import least_squares

from seattle.cameras import Camera
from seattle.free_camera import spread, tied
from seattle.paths import DATA, PUBLIC

LATER = {p['letter']: p for p in json.loads((DATA/'later/photographs.json').read_text())['photos']}
SURVEY = {p['letter']: p for p in json.loads((PUBLIC/'survey/controls.json').read_text())['photos']}
SIZE = dict(AQ=(3000, 1644))
# Middle of the circle on the map, and of the one on the map of 1884, whose sheet ends here.
MAP, MAP84 = (-614.81, -883.57), (-616.08, -883.52)
CORNERS = dict(nw=(-1, 1), ne=(1, 1), se=(1, -1), sw=(-1, -1))
# Guess and freedom. Half widths of the frame at the cap and at the lowest girt, of the cap and of the gallery,
# radii of the tank, and heights from the lowest girt up. The turn is that of true north in the grid.
GUESS = dict(x=(MAP[0], 1), y=(MAP[1], 1), turn=(-32.5, 3), top=(1.6, .5), low=(3, .8), cap=(1.9, .5), gallery=(2.4, .5), foot=(1.8, .3), lip=(1.65, .3),
             girt0=(-51.6, 1.5), girt1=(-46, 3), girt2=(-42, 3), under=(-40.5, 2), floor=(-39.8, 2), rail=(-38.9, 2), crest=(-36.2, 2),
             AQu=(0, 2), AQv=(0, 2), BSu=(0, 3), BSv=(0, 3), COu=(0, 6), COv=(0, 6))


def lens(letter):
    """Position, axes, focal length and the size of the scan."""
    if letter in SIZE:
        c = Camera(letter)
        return c.position, c.axes, c.focal, c.size
    q = LATER[letter]
    return np.array(q['cam']), np.array(q['axes']), q['size'][0]/2/tan(radians(q['fov']/2)), np.array(q['size'], float)


LENS = {k: lens(k) for k in ('AQ', 'BS', 'CO')}


def pixel(s, letter, at):
    eye, turn, focal, size = LENS[letter]
    x, y, z = turn@(np.asarray(at, float)-eye)
    return size/2+focal*np.array([x, -y])/z+(s[letter+'u'], s[letter+'v'])


def spot(s, east, north, z):
    a = radians(s['turn'])
    return s['x']+east*cos(a)-north*sin(a), s['y']+east*sin(a)+north*cos(a), s[z]


def leg(s, corner, z):
    """The middle of a leg. They lean in on a straight line from the lowest girt to the cap."""
    t = (s[z]-s['girt0'])/(s['under']-s['girt0'])
    return spot(s, *(k*(s['low']+t*(s['top']-s['low'])) for k in CORNERS[corner]), z)


def corner(s, name, half, z):
    return spot(s, *(k*s[half] for k in CORNERS[name]), z)


def side(s, letter, way, radius, z):
    """The edge of the tank at the left (-1) or right (1) of a picture."""
    right = LENS[letter][1][0][:2]
    right = right/np.hypot(*right)
    return s['x']+way*right[0]*s[radius], s['y']+way*right[1]*s[radius], s[z]


def tank(letter, left, right, crest, floor):
    """Pixels of the sides at the lip and at the foot, None where the edge is lost."""
    rows = [('lip', 'crest', left[0], right[0], crest), ('foot', 'floor', left[1], right[1], floor)]
    return {f'{letter} tank, {r}, {"left" if w < 0 else "right"}': (letter, lambda s, r=r, z=z, w=w: side(s, letter, w, r, z), (u, v))
            for r, z, a, b, v in rows for w, u in ((-1, a), (1, b)) if u}


POINTS = {
    **tank('AQ', (1927.3, 1924.8), (None, 1982), 532, 591.7),
    **tank('BS', (37, 36), (72, 75), 563, 600.5),
    **tank('CO', (1027.6, 1027), (1034, 1035.5), 359.7, 367.8),
    **{f'AQ gallery, {k}': ('AQ', lambda s, k=k: corner(s, k, 'gallery', 'floor'), p) for k, p in dict(ne=(1904.7, 592), nw=(1929.4, 591.7), sw=(2003.3, 592.3)).items()},
    **{f'AQ rail, {k}': ('AQ', lambda s, k=k: corner(s, k, 'gallery', 'rail'), p) for k, p in dict(nw=(1929.4, 577.9), sw=(2003.3, 578.3)).items()},
    **{f'AQ cap, {k}': ('AQ', lambda s, k=k: corner(s, k, 'cap', 'under'), p) for k, p in dict(ne=(1914.7, 602), sw=(1992.7, 602)).items()},
    **{f'AQ leg at the cap, {k}': ('AQ', lambda s, k=k: leg(s, k, 'under'), (u, 602)) for k, u in dict(ne=1922.9, nw=1937, se=1970, sw=1984).items()},
    **{f'AQ leg at the second girt, {k}': ('AQ', lambda s, k=k: leg(s, k, 'girt2'), (u, 639.5)) for k, u in dict(ne=1917, nw=1934, se=1972.5, sw=1991.5).items()},
    **{f'AQ leg at the first girt, {k}': ('AQ', lambda s, k=k: leg(s, k, 'girt1'), p) for k, p in dict(ne=(1904.7, 714), nw=(1928.5, 717), sw=(2002, 717)).items()},
    **{f'AQ leg at the lowest girt, {k}': ('AQ', lambda s, k=k: leg(s, k, 'girt0'), p) for k, p in dict(ne=(1894.5, 795), nw=(1923.5, 802), sw=(2016.5, 802)).items()},
}
SIGMA = dict(AQ=1, BS=1.2, CO=.8)


def errors(s):
    return {k: pixel(s, letter, at(s))-seen for k, (letter, at, seen) in POINTS.items()}


def fit():
    def miss(q):
        s, loose = tied(q, GUESS)
        return np.concatenate([loose, *(e/SIGMA[k[:2]] for k, e in errors(s).items())])
    return least_squares(miss, [a for a, _ in GUESS.values()], loss='soft_l1', x_scale=[b for _, b in GUESS.values()])


if __name__ == '__main__':
    r = fit()
    s, _ = tied(r.x, GUESS)
    for (k, v), e in zip(s.items(), spread(r)):
        print(f'{k:8} {v:9.2f} ± {e:.2f}')
    for k, e in errors(s).items():
        print(f'{k:38} {e[0]:5.1f} {e[1]:5.1f} px')
    all_ = {l: [np.hypot(*e) for k, e in errors(s).items() if k[:2] == l] for l in LENS}
    print({l: f'{np.median(e):.1f} px, {np.median(e)*900/LENS[l][3][0]:.1f} at 900 wide' for l, e in all_.items()})
    print('to the circle of 1888', round(float(np.hypot(s['x']-MAP[0], s['y']-MAP[1])), 2), 'm, of 1884', round(float(np.hypot(s['x']-MAP84[0], s['y']-MAP84[1])), 2), 'm')
    # The staves are taken for 7 cm, and the water for 15 cm below the lip.
    a, b, high = s['foot']-.07, s['lip']-.07, s['crest']-s['floor']-.15
    print('volume', round(pi*high/3*(a*a+a*b+b*b)*264.17), 'US gallons, foot of the tank', round((s['floor']-s['girt0'])/.3048, 1), 'and lip', round((s['crest']-s['girt0'])/.3048, 1), 'feet over the lowest girt')
    # The cameras that stood up there, as Viewfinder and data/cameras.json have them.
    a = radians(s['turn'])
    for letter in ('AC', 'AL', 'AS', 'AT', 'BW'):
        eye = Camera(letter).position if letter in SURVEY else np.array(LATER[letter]['cam'])
        dx, dy = eye[:2]-(s['x'], s['y'])
        print(letter, f"{dx*cos(a)+dy*sin(a):6.1f} m east, {dy*cos(a)-dx*sin(a):6.1f} m north, {sqrt(dx*dx+dy*dy):5.1f} m off the middle, eye {eye[2]-s['floor']:.1f} m over the floor of the gallery")
