"""The camera of CW over the new docks, from the brick blocks, the wharf sheds and the hill at once.

    python3 -m seattle.fits.fit_new_docks_1890           camera, errors, heights
    python3 -m seattle.fits.fit_new_docks_1890 --write   the same, with the pose stored in captions.json

Viewfinder had twelve marks, all of them on the hill, and stood some forty metres too near the docks. Here
corners of the business blocks and of the wharf sheds on the Sanborn map of 1893 are added. The map
gives their place. Their heights are unknown and are solved: two corners of one cornice or eave
share a height, and that holds the horizon and the height of the camera.

The wharf sheet of the map joins the town at Yesler Avenue and the railway tracks. There the lines
of both sheets meet, but Yesler Avenue has a kink of about two degrees. So the wharf sheet may turn
about SEAM and be a little too large. The scale bar of the sheet gives no such stretch: it stands for
the few metres that the docks lie nearer to the town than the two sheets put together have them. Points in CHECK never enter the fit.
"""
import json
import sys

import numpy as np
from scipy.optimize import least_squares

from seattle.paths import DATA
from seattle.tools import later_photographs

SIZE = 1400, 642
DECK, SEA = -51.6, -54.65
# Name: east, north, the height it shares with others, pixels from the left and from the top.
# None is a coordinate that cannot be read. Cornices are read at the top edge.
BLOCKS = {
    'Holyoke nw': (-301.2, -141.6, 'Holyoke', 169, 246.5), 'Holyoke sw': (-301.2, -160, 'Holyoke', 207.5, 245),
    'Holyoke se': (-267, -160, None, 270.5, None),
    'Griffith nw': (-302.6, -178.4, 'Griffith', 247.5, 280.5), 'Griffith sw': (-302.6, -197, 'Griffith', 287.5, 280.5),
    'Noyes nw': (-362.2, -252.2, 'Noyes', 302, 266), 'Noyes, Knipe': (-362.4, -288.7, None, 397.5, None),
    'Campbell nw': (-362.9, -297.9, None, 422, None), 'Campbell sw': (-362.9, -307.1, 'Campbell', 448, 258.5),
    'Campbell se': (-328.3, -307.1, 'Campbell', 511.5, 261.5),
    'Frye nw': (-303.2, -271.8, None, 463, None), 'Frye sw': (-303.2, -307.8, 'Frye', 556.5, 244.5), 'Frye se': (-268, -307.8, 'Frye', 609.5, 247.5),
    'Colman nw': (-363.8, -327.6, 'Colman', 505.5, 286.5), 'Colman sw': (-363.8, -401, 'Colman', 726.5, 283.5),
    'Epler nw': (-263.5, -346.9, 'Epler', 717.5, 234.5), 'Epler sw': (-263.5, -365, 'Epler', 767, 231.5), 'Epler se': (-230.3, -365, None, 809, None),
    'Haller sw': (-262.5, -401.2, None, 873, None),
    'Toklas nw': (-363.2, -421.2, None, 796, None), 'Union, Washington': (-363.5, -471.2, None, 976, None),
    'Washington, Safe Deposit': (-363.7, -486.4, None, 1031.5, None), 'Safe Deposit, Gordon': (-364, -495.3, None, 1069.5, None),
    'Gordon, Kline': (-364, -504, None, 1105.5, None), 'Kline, Starr-Boyd': (-369.4, -512.9, None, 1138.5, None),
    'Starr-Boyd, bend': (-369.8, -523.5, None, 1182, None), 'Starr-Boyd s': (-345.7, -538.3, None, 1264, None)}
WHARF = {
    'A sw': (-689.2, -560.4, None, 794, None), 'C nw': (-677.6, -568, None, 931, None),
    'C sw': (-683.1, -576.3, 'deck', 1002.5, 442.5), 'C se': (-655.2, -594.6, None, 1269, None),
    'C ridge w': (-680.35, -572.15, 'C ridge', 962.5, 365), 'C ridge e': (-652.45, -590.45, 'C ridge', 1240, 359),
    'Yesler sw': (-610.7, -443.5, None, 278, None), 'Yesler ridge w': (-604, -433.4, None, 250.5, None),
    'Yesler nw': (-597.3, -423.3, None, 229, None)}
# The marks of the survey. The two on the Rainier Hotel take their place from the Sanborn map, which
# photograph CX confirms (fit_columbia.py). Only their height is that of the survey.
HOTEL = {'Rainier Hotel turret peak': (118, -353.3), 'Rainier Hotel southwest peak': (115, -392.5)}
CHECK = ['Griffith sw', 'Campbell se', 'Frye sw', 'Colman nw', 'Epler sw', 'Washington, Safe Deposit', 'Starr-Boyd, bend', 'C nw', 'Yesler ridge w',
         'Disney castle spire', 'providence central tower', 'Central School II south tower']
# How well a corner is known, in pixels: the edge itself, and a metre on the map, which is about 3 px in town and 6 on the wharf.
BLUR = {'hill': 2.5, 'block': 2., 'wharf': 3.}


def project(p, points):
    """p is x, y, z, turn, tilt, roll and the angle of the lens in degrees."""
    x, y, z = later_photographs.axes(*p[3:6])@(np.atleast_2d(points)-p[:3]).T
    f = SIZE[0]/2/np.tan(np.radians(p[6]/2))
    return np.stack([SIZE[0]/2+f*x/z, SIZE[1]/2-f*y/z], -1)


def gather():
    photo = next(q for q in later_photographs.stored() if q['letter'] == 'CW')
    rows = [(m['name'], 'hill', *HOTEL.get(m['name'], m['xyz'][:2]), m['xyz'][2], m['obs'][0]*SIZE[0], m['obs'][1]*SIZE[1]) for m in photo['marks']]
    return rows+[(n, 'block', *r) for n, r in BLOCKS.items()]+[(n, 'wharf', *r) for n, r in WHARF.items()]


ROWS = gather()
LEVELS = sorted({r[4] for r in ROWS if isinstance(r[4], str)}-{'deck'})
WHERE = np.array([r[2:4] for r in ROWS], float)
SEEN = np.array([[np.nan if k is None else k for k in r[5:]] for r in ROWS], float)
KIND = np.array([r[1] for r in ROWS])
IN = np.array([r[0] not in CHECK for r in ROWS])
SEAM = np.array([-450., -530.])


def shift(p, at):
    """The wharf sheet, turned by p[7] about the seam and stretched by p[8]."""
    c, s = np.cos(p[7]), np.sin(p[7])
    return (np.asarray(at)-SEAM)@np.array([[c, s], [-s, c]])*(1+p[8])+SEAM


def misses(p):
    at = np.where((KIND == 'wharf')[:, None], shift(p, WHERE), WHERE)
    level = np.array([DECK if r[4] == 'deck' else p[9+LEVELS.index(r[4])] if isinstance(r[4], str) else -35. if r[4] is None else r[4] for r in ROWS])
    return project(p, np.c_[at, level])-SEEN


def solve(use=IN, start=(-835, -637, -41, -.523, -.009, 0, 39.7)):
    blur = np.array([BLUR[k] for k in KIND])[:, None]

    def errors(p):
        e = np.nan_to_num(misses(p)/blur)[use]
        size = np.hypot(*e.T)[:, None]+1e-9
        soft = e*np.sqrt(2*(np.sqrt(1+size**2)-1))/size
        # A level seen at one corner only is free. The prior keeps it finite and says nothing else.
        return np.concatenate([soft.ravel(), [p[7]/.03, p[8]/.04, p[5]/.02], (p[9:]+30)/100])
    return least_squares(errors, [*start, 0, 0, *[-30]*len(LEVELS)], x_scale=[30, 30, 3, .05, .02, .02, 2, .02, .02, *[5]*len(LEVELS)])


def report(name, e):
    size = np.sqrt(np.nansum(e**2, 1))
    print(f'{name:28}{len(e):3} points, middle {np.median(size):.1f} px, rms {np.sqrt((size**2).mean()):.1f}, worst {size.max():.1f}')


if __name__ == '__main__':
    found = solve()
    p, e = found.x, misses(found.x)
    sure = np.sqrt(np.diag(np.linalg.inv(found.jac.T@found.jac)))
    print('east, north, up', p[:3].round(2), '±', sure[:3].round(2))
    print('turn, tilt, roll in degrees', np.degrees(p[3:6]).round(3), '±', np.degrees(sure[3:6]).round(3), 'lens', p[6].round(2), '±', sure[6].round(2))
    print(f'wharf sheet turned {np.degrees(p[7]):.2f} ± {np.degrees(sure[7]):.2f}°, stretched {p[8]:+.1%} ± {sure[8]:.1%}')
    for n, z, s in zip(LEVELS, p[9:], sure[9:]):
        print(f'   {n:12}{z:8.2f} ± {s:.2f}')
    for r, miss, used in zip(ROWS, e, IN):
        print(f"{'' if used else '*':2}{r[0]:34}{miss[0]:7.1f}{miss[1]:7.1f}")
    for kind in BLUR:
        report('fitted, '+kind, e[IN & (KIND == kind)])
    report('fitted', e[IN])
    report('held back', e[~IN])
    old = next(q for q in later_photographs.stored() if q['letter'] == 'CW')
    if '--write' in sys.argv:
        file = DATA/'later/captions.json'
        captions = json.loads(file.read_text())
        captions['CW']['pose'] = dict(cam=p[:3].round(3).tolist(), az=round(p[3], 6), tilt=round(p[4], 6), roll=round(p[5], 6), fov=round(p[6], 4))
        file.write_text('{\n'+',\n'.join(f'{json.dumps(k)}: {json.dumps(c, ensure_ascii=False)}' for k, c in captions.items())+'\n}\n')
        later_photographs.recaption()
