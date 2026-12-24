"""Solve the cameras of CF, CD and CQ together with the sheds on the docks between Marion and Columbia.

    python3 -m seattle.fits.fit_docks           cameras, the four buildings and the errors
    python3 -m seattle.fits.fit_docks --write   the same, with the cameras of CF and CD stored in cameras.json

Moore's panorama CF looks at the docks from 60 to 150 m, but Viewfinder solved it from points on the
hills. The map of April 1888 has two of the buildings on the ground where the picture shows them:
Colman's hay warehouse, and the row of the Queen City Boiler Works, a stable and a carpenter, which was
one shed before. CQ of a year or two later sees the west gable of both. Of the boathouse only the width
and length come from that map, for by then its float lay farther out. The coal bunkers have about the
size of those on the map, but the ridge runs the other way.

Buildings stand square to the plat within a degree or two. x0 is the west wall, y0 the south wall.
Errors are in pixels at 900 wide. CQ keeps its pose. The records and models are in
data/later/records/landmarks-docks.json and src/later/landmarks/marion-docks.js.
"""
import json
import sys

import numpy as np
from scipy.optimize import least_squares

from seattle import viewfinder
from seattle.cameras import LOOSE, NONE, Camera, rms, store
from seattle.paths import DATA

DECK, SEA = -51.6, -54.65
LETTERS = ['CF', 'CD', 'CQ']
for q in json.loads((DATA/'later/photographs.json').read_text())['photos']:
    if q['letter'] in LETTERS:
        viewfinder.photos[q['letter']], viewfinder.sizes[q['letter']] = q, q['size']
# x0, y0, length to the east, width to the north, turn, floor, eave at the wall, ridge, overhang at the gable, at the eaves
FIELDS = ['x0', 'y0', 'long', 'wide', 'turn', 'floor', 'eave', 'ridge', 'over gable', 'over eave']
PRIOR = {
    'hay': ([-487.9, -338.1, 19, 12.2, 0, DECK, -47, -43.5, .6, .6], [1.5, 1, .4, .3, .015, .1, 3, 3, .3, .3]),
    'long': ([-423, -338, 36, 12.6, 0, DECK, -47, -44, .5, .5], [1.5, 1, 12, .4, .015, .1, 3, 3, .3, .3]),
    'boat': ([-415, -352, 24.4, 8.5, 0, -51, -48.5, -46, 1.8, 1], [20, 20, 1.5, 1, .02, 3, 3, 3, .3, .3]),
    'bunker': ([-405, -370.4, 18.3, 7.1, 0, DECK, -46.5, -43, 1.2, 1.2], [20, 20, 6, 1, .02, .1, 3, 3, .5, .5])}
# Points of a building: from the south-west corner in lengths and widths, then overhangs, then the height.
WHERE = {
    'ridge w': (0, .5, -1, 0, 'ridge'), 'ridge e': (1, .5, 1, 0, 'ridge'),
    'tip sw': (0, 0, -1, -1, 'tip'), 'tip nw': (0, 1, -1, 1, 'tip'), 'tip se': (1, 0, 1, -1, 'tip'),
    'foot nw': (0, 1, 0, 0, 'floor'), 'foot sw': (0, 0, 0, 0, 'floor'),
    'wall sw': (0, 0, 0, 0, 'eave'), 'wall nw': (0, 1, 0, 0, 'eave'), 'wall se': (1, 0, 0, 0, 'eave'),
    'rail sw': (0, 0, -1, -1, 'floor'), 'rail nw': (0, 1, -1, 1, 'floor'), 'rail se': (1, 0, 1, -1, 'floor')}
# None leaves one coordinate out: of a wall only its line from left to right can be read.
PICKS = {
    'CF': {'hay': {'ridge w': (225, 229), 'ridge e': (471, 254), 'tip sw': (321.5, 294), 'tip nw': (127, 297), 'tip se': (541, 307.5),
                   'foot nw': (140, 371), 'wall nw': (143, None), 'wall sw': (320.5, None), 'wall se': (540, None)},
           'long': {'ridge w': (757, 288), 'ridge e': (904, 302.5), 'tip sw': (819, 325), 'tip nw': (692, 325),
                    'wall nw': (697, None), 'wall sw': (818, None)},
           'boat': {'tip nw': (861, 349.5), 'tip sw': (961.5, 350.5), 'tip se': (1058, 353.5), 'rail nw': (861, 377), 'rail sw': (961.5, 378.5),
                    'rail se': (1058, 377), 'wall nw': (873, None), 'wall sw': (956, None), 'wall se': (1048, None)},
           'bunker': {'ridge w': (1184.5, 283.5), 'tip nw': (1135, 314), 'tip sw': (1235, 315.5), 'tip se': (1266, 322),
                      'wall nw': (1152, None), 'wall sw': (1219.5, None), 'foot sw': (1219, 372)}},
    'CD': {'boat': {'tip nw': (440, 660), 'tip sw': (674, 663), 'rail nw': (450, 735), 'rail sw': (674, 738)},
           'bunker': {'wall sw': (1278, None)}},
    'CQ': {'hay': {'ridge w': (672, 275), 'tip nw': (662, 281), 'tip sw': (683, 282)},
           'long': {'ridge w': (797, 270.5), 'tip nw': (782, 279), 'tip sw': (811.5, 280.5), 'tip se': (880, 277.5)}}}
# Where the water meets piles and floats. The piles before the hay warehouse stand under the edge of the
# dock, APRON metres before its west wall. The boathouse floats under the front of its gallery, but its
# landing float reaches farther out, so this reading has little weight. The pile in CD stands under a deck.
APRON = 2, .7
WET = {'CF': {'west': (198, 440), 'west 2': (232, 440), 'boat': (961, 419)}, 'CD': {'pile': (1335, 890)}}
names = list(PRIOR)
START = np.array([-330, -335, APRON[0], -450, -385])
mean, spread = [np.array([PRIOR[n][i] for n in names], float) for i in (0, 1)]


def corner(p, where, lift=0.):
    """A point of a building in metres. `lift` is how far the tide has raised one that floats."""
    x0, y0, long, wide, turn, floor, eave, ridge, og, oe = p
    a, b, c, d, level = WHERE[where]
    u, v = a*long+c*og, b*wide+d*oe
    # The roof goes on falling over the eave.
    z = dict(floor=floor, eave=eave, ridge=ridge, tip=eave-oe*(ridge-eave)/(wide/2))[level]
    return np.array([x0+u*np.cos(turn)-v*np.sin(turn), y0+u*np.sin(turn)+v*np.cos(turn), z+lift])


def errors(q):
    poses, seas, places, shapes = q[:21].reshape(3, 7), q[21:23], q[23:28], q[28:].reshape(-1, 10)
    out = {}
    for letter, pose in zip(LETTERS, poses):
        camera, rows = Camera(letter, pose), {}
        if letter in WET:
            sea = seas[LETTERS.index(letter)]
            edge = shapes[names.index('hay')][0]-places[2]
            spots = {'west': (edge, places[0]), 'west 2': (edge, places[1]), 'boat': corner(shapes[names.index('boat')], 'rail sw')[:2], 'pile': places[3:]}
            for n, pick in WET[letter].items():
                rows['water', n] = (camera.project(np.array([*spots[n], sea]))-pick)*camera.scale*(.2 if n == 'boat' else 1)
            if letter == 'CD':
                rows['deck', 'pile'] = (camera.project(np.array([*places[3:], DECK]))-(1335, 765))*camera.scale
        for name, picks in PICKS[letter].items():
            p = shapes[names.index(name)]
            for where, pick in picks.items():
                at = camera.project(corner(p, where, seas[1]-seas[0] if (letter, name) == ('CD', 'boat') else 0))
                rows[name, where] = np.array([0. if k is None else a-k for a, k in zip(at, pick)])*camera.scale
        out[letter] = camera, rows
    return out, shapes


def soft(e, much=3.):
    n = np.hypot(*e.T)[:, None]+1e-9
    return e*much*np.sqrt(np.log1p((n/much)**2))/n


def residuals(q):
    out, shapes = errors(q)
    parts = [(q[:21].reshape(3, 7)/LOOSE).ravel(), (q[21:23]-SEA)/1, (q[23:28]-START)/[30, 30, APRON[1], 30, 30], ((shapes-mean)/spread).ravel()]
    # The boathouse lies in the water south of the long shed, so its roof ends a metre before the wall.
    boat, shed = shapes[names.index('boat')], shapes[names.index('long')]
    parts.append([max(0, boat[1]+boat[3]+boat[9]+1-shed[1])/.2])
    for letter, (camera, rows) in out.items():
        # CQ is a small scan of a far view: half a pixel is 20 cm there.
        parts += [soft(np.nan_to_num(camera.strays(), nan=50)/2).ravel(), np.nan_to_num(np.array(list(rows.values())), nan=50).ravel()]
    return np.concatenate(parts)


def solve():
    found = least_squares(residuals, np.concatenate([np.zeros(21), [SEA, SEA], START, mean.ravel()]), x_scale='jac', max_nfev=300)
    return found, np.sqrt(np.diag(np.linalg.inv(found.jac.T@found.jac)))


if __name__ == '__main__':
    found, sure = solve()
    out, shapes = errors(found.x)
    for i, (letter, (camera, rows)) in enumerate(out.items()):
        print(f'{letter}: moved {np.round(camera.correction[:3], 2)} ± {np.round(sure[7*i:7*i+3], 2)} m, turned {np.round(np.degrees(camera.correction[3:6]), 2)}°, '
              f'lens {np.expm1(camera.correction[6]):+.1%}. Survey points {Camera(letter, NONE).miss():.2f} -> {camera.miss():.2f} px, docks {rms(np.hypot(*np.array(list(rows.values())).T)):.2f} px')
        print('   ', ', '.join(f'{n} {w} {np.round(e, 1)}' for (n, w), e in rows.items() if np.hypot(*e) > 1))
    for k, name in enumerate(names):
        print(name, ', '.join(f'{f} {np.degrees(v) if f == "turn" else v:.2f}±{np.degrees(s) if f == "turn" else s:.2f}' for f, v, s in zip(FIELDS, shapes[k], sure[28+10*k:38+10*k])))
    print('water in CF and CD', np.round(found.x[21:23], 2), '±', np.round(sure[21:23], 2), 'apron', np.round(found.x[25], 1), 'pile of CD', np.round(found.x[26:28], 1))
    if '--write' in sys.argv:
        store({n: out[n][0] for n in ('CF', 'CD')}, {'CF': sure[:7], 'CD': sure[7:14]}, {})
