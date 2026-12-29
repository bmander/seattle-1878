"""The camera of CA, solved again with the sheds on the wharves and the Marshall Block in it.

  python3 -m seattle.fits.fit_ocean_dock_1882

Viewfinder solved CA from 33 points, all of them 400 m or more away. fit_king_street_1888.py found that
the Marshall Block of the same year then stands 23 to 29 px from its place, and asked for another building
near the water to tell which is wrong. Three sheds do that: S1533, S1554 and S1549, whose outlines are on
the map of 1884. They miss on the same side as the block. One camera, 14 m from the old one, takes all four.
With the sheds held back the block and the far points alone put their nine corners within 5 px.

Pixels are those of the scan, 1300 x 846. Points 167 and 263 are left out: both are nearer than the others,
and the four buildings put them 11 and 8 px off.
"""
import json
from sys import argv

import numpy as np
from scipy.optimize import least_squares

from seattle.paths import DATA
from seattle.tools.later_photographs import axes

WIDE, HIGH = 1300, 846
OUT = {167, 263}
# The camera of Viewfinder, from which the search starts.
START = np.array([-762.34, -702.712, -38.728]), -0.5777105808161312, 43.44430268623265
# Middle, size along the grid, and the corners seen where they meet the deck.
SHEDS = {
    'S1533': ((-477.6, -596.04), (18.1, 8.8), dict(nw=(715, 484), sw=(747, 483), se=(823, 481))),
    'S1554': ((-481.96, -659.66), (13.9, 6.5), dict(nw=(1090, 489), sw=(1121, 488), se=(1174, 483))),
    'S1549': ((-506.55, -641.58), (8.9, 18.0), dict(sw=(1010, 498), se=(1053, 496)))}
# The Marshall Block, PS0145, by the top of its walls.
BLOCK = (-444.6, -666.3), (31.1, 18.3), dict(nw=(1106, 407), sw=(1187, 406), se=(1292, 407))
TURN = np.radians(-32.5)
ALONG, ACROSS = np.array([np.cos(TURN), np.sin(TURN)]), np.array([-np.sin(TURN), np.cos(TURN)])


def corner(at, size, name):
    return np.array(at)+ALONG*size[0]/2*(1 if 'e' in name else -1)+ACROSS*size[1]/2*(1 if 'n' in name else -1)


def seen(p, points):
    """Pixels of points for a camera: place, azimuth, tilt, roll and focal length in pixels."""
    x, y, z = axes(*p[3:6])@(np.array(points, float)-p[:3]).T
    return np.c_[WIDE/2+p[6]*x/z, HIGH/2-p[6]*y/z]


def solve(sheds, block):
    photo = next(q for q in json.loads((DATA/'later/photographs.json').read_text())['photos'] if q['letter'] == 'CA')
    marks = [m for m in photo['marks'] if m['i'] not in OUT]
    far, picked = np.array([m['xyz'] for m in marks]), np.array([m['obs'] for m in marks])*[WIDE, HIGH]

    def misses(x, sheds=sheds, block=block):
        out = {}
        for name, (at, size, corners) in SHEDS.items():
            if name in sheds:
                out[name] = seen(x[:7], [[*corner(at, size, c), x[7]] for c in corners])-list(corners.values())
        if block:
            out['PS0145'] = seen(x[:7], [[*corner(*BLOCK[:2], c), x[8]] for c in BLOCK[2]])-list(BLOCK[2].values())
        return out

    def rest(x):
        return np.concatenate([((seen(x[:7], far)-picked)/1.5).ravel(), *[m.ravel()/2 for m in misses(x).values()], [(x[7]+52.6)/.5, (x[8]+40)/3]])

    cam, az, fov = START
    x = np.array([*cam, az, 0, 0, WIDE/2/np.tan(np.radians(fov/2)), -52.6, -40])
    s = least_squares(rest, x, x_scale=[5, 5, 1, .01, .01, .01, 20, .5, .5], loss='soft_l1')
    sure = np.sqrt(np.diag(np.linalg.inv(s.jac.T@s.jac)))
    return s.x, sure, np.hypot(*(seen(s.x[:7], far)-picked).T), misses(s.x, SHEDS, True)


def main():
    for title, sheds, block in (('Everything', SHEDS, True), ('The sheds held back', (), True), ('The Marshall Block held back', SHEDS, False)):
        x, sure, e, off = solve(sheds, block)
        print(title)
        print('  camera', x[:3].round(2).tolist(), '±', sure[:3].round(2).tolist(), 'm, deck', x[7].round(2), 'top of the block', x[8].round(2))
        print('  pose', json.dumps(dict(cam=x[:3].round(3).tolist(), az=round(x[3], 6), tilt=round(x[4], 6), roll=round(x[5], 6), fov=round(2*np.degrees(np.arctan(WIDE/2/x[6])), 4))))
        print(f'  far points: {len(e)}, rms {np.sqrt(np.mean(e**2)):.2f}, worst {e.max():.1f} px')
        for name, m in off.items():
            print('  '+name, m.round(1).tolist())


if __name__ == '__main__':
    main()
