"""Solve the cameras of AV and AG from the shops of Commercial Street that they share with the model.

    python3 -m seattle.fits.fit_sammis           cameras, corners of the shops and the errors
    python3 -m seattle.fits.fit_sammis --write   the same, stored in cameras.json

Viewfinder solved Sammis's view AV and Robinson's AG from points across the town. That
leaves the shops in front of the two cameras about 6 m too far south: the bakery and the
saloon of 1865 have the widths, the steps and the heights of the shops S405, which N and
O and the map of 1884 put next to the opera house. The store of Hinds is in the same way
the San Francisco Store, S139. Both cameras move by about 5 m. The livery stable
is held twice as firmly, since eight photographs and the map agree on it. What is left of the
difference is at S405, 1.2 m at the saloon and 3.6 m at the north edge of the bakery. The other shops follow from the crossing of
the two views and are in data/later/records/landmarks-early.json.

Picks are pixels of the scan of AV, 4113 by 2210, and hundredths of the print of AG.
Errors are in pixels at 900 wide. The survey points on these shops go where the shops go.
"""
import sys

import numpy as np
from scipy.optimize import least_squares

from seattle.cameras import LOOSE, NONE, Camera, rms, store

# The street: metres east of its middle and north of Mill Street.
O, E, N = np.array([-361.81, -586.67]), np.array([.843391, -.5373]), np.array([.5373, .843391])
SPREAD = np.array([.15, .3, .12])  # of a known corner: across, along the street, up
FIRM, LOOSER = .5, 2  # the livery is in eight photographs, the shops S405 and S139 were altered before 1880
# Corners of the model, from data/buildings/S123.json, S405.json and S139.json.
KNOWN = {
    'stable front south foot': (8.958, -120.46, -52.), 'stable cornice south': (8.46, -120.56, -42.48),
    'stable cornice north': (8.46, -110.77, -42.48), 'stable front north foot': (8.958, -110.875, -52.),
    'bakery north top': (9.2, -158.95, -46.69), 'saloon cornice north': (9.2, -162.94, -45.92),
    'saloon cornice south': (9.2, -169.36, -45.92), 'saloon first window head': (9.296, -164.9, -48.6),
    'store wall top': (-12.12, -139.35, -44.2), 'store cornice south': (-11.3, -139.4, -43.42)}
PICKS = {
    'AV': {'stable front south foot': (2243, 1735), 'stable cornice south': (2262, 1355), 'stable cornice north': (2152, 1300),
           'stable front north foot': (2167, 1662), 'bakery north top': (3057, 1855), 'saloon cornice north': (3225, 1862),
           'saloon cornice south': (3575, 1988), 'saloon first window head': (3287, 2106), 'store wall top': (1412, 1505), 'store cornice south': (1455, 1436),
           'Williamson north foot': (2579, 1912), 'Williamson south foot': (2770, 2045), 'Williamson south top': (2782, 1735), 'Williamson north top': (2572, 1655),
           'Welch ridge north': (2950, 1660), 'Welch ridge south': (3265, 1772), 'Welch eave south': (3053, 1905),
           'Mercer peak': (2355, 1597), 'Mercer north foot': (2331, 1790), 'Mercer south foot': (2400, 1837), 'Mercer south eave': (2397, 1690),
           'wagon shop peak': (2295, 1590), 'wagon shop north eave': (2268, 1640)},
    'AG': {'stable cornice south': (24.2, 51), 'stable front south foot': (23.9, 84.4), 'bakery north top': (88.2, 70.6),
           'Williamson north foot': (53.1, 89.3), 'Williamson south foot': (67.8, 94), 'Williamson south top': (68, 68.9), 'Williamson north top': (52.5, 67),
           'Welch ridge north': (74.5, 63.4), 'Welch ridge south': (95.8, 64.6), 'Welch eave south': (88, 74.5),
           'Mercer peak': (33.9, 68.7), 'Mercer north foot': (31.7, 86.4), 'Mercer south foot': (37.2, 88.3), 'Mercer south eave': (37.1, 75.7),
           'wagon shop peak': (28.4, 68.3), 'wagon shop north eave': (26.3, 73.5)}}
FRAME = {'AV': (4113, 2210), 'AG': (100, 100)}
# Survey points at the corners above, and those on the front of the store, which AV places on a plane across the street.
CORNERS = {192: 'Williamson north top', 193: 'Williamson south top', 207: 'saloon cornice south', 209: 'Mercer peak', 219: 'bakery north top'}
PLANES = {221: -139.4, 220: -143.2, 206: -143.4}


def scene(p):
    p = np.asarray(p, float)
    return np.concatenate([O+p[..., :1]*E+p[..., 1:2]*N, p[..., 2:]], -1)


def street(p):
    return np.array([(p[:2]-O)@E, (p[:2]-O)@N, p[2]])


letters, known = list(PICKS), list(KNOWN)
free = [n for n in PICKS['AV'] if n not in KNOWN]
names, held = known+free, np.array(list(KNOWN.values()))
firm = np.array([FIRM if n.startswith('stable') else LOOSER for n in known])[:, None]
seen = {l: np.array(list(PICKS[l].values()))/FRAME[l] for l in letters}
which = {l: [names.index(n) for n in PICKS[l]] for l in letters}


def soft(e, much=3.):
    n = np.hypot(*e.T)[:, None]+1e-9
    return e*much*np.sqrt(np.log1p((n/much)**2))/n


def errors(p):
    poses, corners = p[:7*len(letters)].reshape(-1, 7), p[7*len(letters):].reshape(-1, 3)
    out = {}
    for l, c in zip(letters, poses):
        camera = Camera(l, c)
        shops = (camera.project(scene(corners[which[l]]))-seen[l]*camera.size)*camera.scale
        out[l] = camera, np.nan_to_num(camera.strays(), nan=50), np.nan_to_num(shops, nan=50)
    return out, poses, corners


def residuals(p):
    out, poses, corners = errors(p)
    parts = [(poses/(3*LOOSE)).ravel(), ((corners[:len(known)]-held)/(SPREAD*firm)).ravel(), ((corners[len(known):]-[9.1, -145, -49])/[.3, 40, 8]).ravel()]
    for _, far, near in out.values():
        parts += [soft(far/2.5).ravel(), near.ravel()]
    return np.concatenate(parts)


start = np.concatenate([np.zeros(7*len(letters)), held.ravel(), np.tile([9., -145, -49], len(free))])
found = least_squares(residuals, start, x_scale='jac', max_nfev=400)
out, poses, corners = errors(found.x)
spread = np.sqrt(np.diag(np.linalg.inv(found.jac.T@found.jac)))[:7*len(letters)].reshape(-1, 7)

for l, (camera, far, near) in out.items():
    print(f'{l}: moved {np.hypot(*camera.correction[:2]):.1f} m to {np.round(street(camera.position), 1)}, '
          f'lens {np.expm1(camera.correction[6]):+.1%}. Survey points {Camera(l, NONE).miss():.2f} -> {camera.miss():.2f} px, shops {rms(np.hypot(*near.T)):.2f} px')
for n, p in zip(names, corners):
    print(f'  {n:26s}', p.round(2), 'off the model by' if n in KNOWN else '', (p-KNOWN[n]).round(2) if n in KNOWN else '')

points = {i: scene(corners[names.index(n)]) for i, n in CORNERS.items()}
view = out['AV'][0]
for i, along in PLANES.items():
    eye, ray = view.rays(*np.asarray(view.sighted(i), float))
    points[i] = eye+ray*(along-(eye[:2]-O)@N)/(ray[:2]@N)
for i, p in sorted(points.items()):
    print(f'  point {i}', street(p).round(2))
if '--write' in sys.argv:
    store({l: out[l][0] for l in letters}, dict(zip(letters, spread)), points)
