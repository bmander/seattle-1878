"""The camera of IQ, on the roof of the Occidental Hotel, from the houses of Front Street, and where the west side stands.

usage: python3 -m seattle.fits.fit_mill_street_roofs [write]     after fit_mill_street, whose camera of DW it takes

Pixels are those of the scan of the library, 4000 wide. The walls of the west side take no part. Their places
were once taken from DW, whose camera was turned by a degree and a half, and that turned IQ too. `WALLS` prints
how far west IQ now has them. The heights of the front of Frye's Opera House are those that CD measured, in frye-opera-house.js.
The theatre behind it was never measured and is not used: IQ shows it 1 to 2 m higher than the model has it.
`SHARED` are corners that DW shows too, from the other end of the row. Their places are not given
but solved from both pictures, only `NORTH` has three northings of the maps. `write` puts the photograph into data/later/photographs.json, and the shared
corners into the entry of DW as well.
"""
import json
import sys

import numpy as np
from scipy.optimize import least_squares

from seattle.free_camera import axes, entry, project, spread
from seattle.paths import DATA

SIZE = (4000, 2355)
SOURCE = 'https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/3041'
WORDS = dict(title='Front Street from the roof of the Occidental Hotel', dated='about 1885', library='Souvenir Art Studio, UW Libraries, PH Coll 279',
             notes='The street is dressed with flags and firs, as for the Fourth of July. Banners tell of a match of base ball between Portland and Seattle and of the Chicago Boot & Shoe Store. The library has about 1884, but the opera house at the far right was opened in December of that year. The Union Block is not built yet.')
# South walls at the front: the northing and the pixel from the left.
WALLS = {'Front Street 59': (-523.5, 954), 'Front Street 61': (-503.9, 1314), 'Safe Deposit Building': (-494.7, 1482), 'Front Street 63': (-485.3, 1604)}
# Corners in IQ, pixels of the scan, and in DW, pixels of its print, 1800 wide.
SHARED = {'Safe Deposit Building, cross on the gable': ((1541.4, 848.6), (706.2, 606)),
          'Front Street 61, top of the pediment': ((1378.9, 893), (688.7, 602.5)),
          'Front Street 63, south-east corner of the roof': ((1707.9, 1073.6), (738.5, 673)),
          'Front Street 63, south-east corner of the belt': ((1704.3, 1307.9), (733.5, 745)),
          'Front Street 63, head of the upper south window': ((1643.6, 1173.6), (717.5, 701)),
          'Front Street 63, foot of the upper south window': ((1643.6, 1286), (717.5, 731)),
          'Front Street 63, head of the lower south window': ((1643.6, 1362), (718, 752)),
          'Front Street 63, foot of the lower south window': ((1643.6, 1485.7), (718, 783.7))}
# Corners that fit_mill_street marked in DW already.
HALL = {'Masonic Hall, eave at the front': ((2159.2, 2327.9), (1120, 739)),
        'Masonic Hall, top of the front': ((2167.5, 2090.4), (1122, 693))}
BOTH = SHARED | HALL
# Lines that run level from west to east: the northing of the wall and both ends in pixels. Only the slope is used.
LEVEL = {'Clayton Block, cornice': (-401.1, (2864.1, 1008.2), (3360, 1008.2)),
         "Sullivan's Block, south eave": (-475.4, (2705.3, 1363.2), (3536.8, 1378.9)),
         'Yesler Hall, south eave': (-522, (2605.3, 1766.3), (3994.7, 1812.6)),
         'Yesler Hall, ridge': (-518, (2626.3, 1513.7), (3994.7, 1547.4))}
# Level lines on the front of Frye's Opera House: northing, elevation, and a pixel on each. Right to about `HIGH` metres.
HIGH = .4
HEIGHTS = {"Frye's Opera House, top of the cornice": (-308.6, -29.6, (3170, 859)), "Frye's Opera House, foot of the cornice": (-307.9, -30.7, (3170, 889)),
           "Frye's Opera House, top of the mansard": (-307.2, -25.9, (3190, 787)), "Frye's Opera House, top of the end bay": (-307.1, -23.8, (3060, 741)),
           "Frye's Opera House, flat top of the dome": (-291.5, -19.6, (3095, 661))}
# Upright lines at corners on the maps of 1884 and, for the Clayton Block, of 1888, which are right to about `MAP` metres.
MAP = .7
CORNERS = {"Sullivan's Block, south-west corner": ((-308.1, -475.4), 2705.3), "Sullivan's Block, south-east corner": ((-290.1, -475.4), 3536.8),
           'Yesler Hall, south-west corner': ((-306.1, -523), 2605.3), 'House on Cherry Street, ridge': ((-288.1, -493.6), 3678.9),
           'Clayton Block, south-west corner': ((-308.1, -401.1), 2864.1), 'Clayton Block, south-east corner': ((-290.7, -401.1), 3360),
           "Frye's Opera House, south-west corner": ((-304, -307.8), 3007), "Frye's Opera House, south-east corner": ((-268.6, -307.8), 3708)}
# How far north three of the shared corners are on those maps. DW and IQ look along the street from one end, so
# their lines of sight tell how far west a front stands but hardly how far north.
NORTH = {'Safe Deposit Building, cross on the gable': -490, 'Front Street 61, top of the pediment': -499.2, 'Front Street 63, head of the lower south window': -485.3}
PATH = DATA/'later/photographs.json'


def other():
    """DW as in the file: position, axes, focal length and middle in the pixels of its print."""
    q = next(q for q in json.loads(PATH.read_text())['photos'] if q['letter'] == 'DW')
    size = np.array([1800, 1800/q['aspect']])
    return np.array(q['cam']), np.array(q['axes']), 900/np.tan(np.radians(q['fov']/2)), size*q.get('centre', [.5, .5]), size


DW = other()


def through(at):
    east, up, ahead = DW[1]@(np.asarray(at)-DW[0])
    return DW[3]+DW[2]*np.array([east, -up])/ahead


def shared(p):
    """The places of the shared corners: where the two lines of sight pass each other."""
    out = {}
    for n, (iq, dw) in BOTH.items():
        m, b = np.zeros((3, 3)), np.zeros(3)
        for cam, line in ((p[:3], ray(p, iq)),
                          (DW[0], np.array([(dw[0]-DW[3][0])/DW[2], (DW[3][1]-dw[1])/DW[2], 1])@DW[1])):
            line = line/np.linalg.norm(line)
            w = np.eye(3)-np.outer(line, line)
            m, b = m+w, b+w@cam
        out[n] = np.linalg.solve(m, b)
    return out


def middle(p):
    return .5+p[7], .5+p[8]


def ray(p, uv):
    return np.array([(uv[0]-SIZE[0]*middle(p)[0])/p[6], (SIZE[1]*middle(p)[1]-uv[1])/p[6], 1])@axes(p)


def seen(p, at):
    return project(p, at, SIZE, middle(p))[0]


def errors(p, each=False):
    out = {}
    for n, at in shared(p).items():
        out |= {n: (seen(p, at)-BOTH[n][0])*900/SIZE[0], n+', in DW': (through(at)-BOTH[n][1])/2}
        if n in NORTH:
            out[n+', northing'] = np.array([(at[1]-NORTH[n])/MAP])
    for n, (north, *ends) in LEVEL.items():
        rays = [ray(p, uv) for uv in ends]
        (a, near), (b, far) = ((p[2]+r[2]*k, k) for r in rays for k in ((north-p[1])/r[1],))
        out[n] = np.array([(b-a)*p[6]/((near+far)/2)*900/SIZE[0]])
    for n, (at, u) in CORNERS.items():
        out[n] = np.array([(seen(p, [*at, -40])[0]-u)/p[6]*(at[1]-p[1])/MAP])
    for n, (north, z, uv) in HEIGHTS.items():
        line = ray(p, uv)
        out[n] = np.array([(p[2]+line[2]*(north-p[1])/line[1]-z)/HIGH])
    # He stood on the west end of the roof.
    return out if each else np.r_[tuple(out.values())+((p[0]+290)/12, (p[1]+608)/1.5, (p[2]+27)/4, p[5]/.02, *p[7:]/.03)]


def main():
    np.set_printoptions(suppress=True, linewidth=160)
    t = least_squares(errors, [-298, -608, -27, 1.7, -.05, 0, 5700, 0, 0], x_scale=[1, 1, 1, .01, .01, .01, 100, .01, .01], loss='soft_l1', f_scale=1.5)
    print(t.x.round(3), '±', spread(t).round(3))
    for n, e in errors(t.x, True).items():
        metres = MAP if n in CORNERS or 'northing' in n else HIGH if n in HEIGHTS else 0
        print(n.ljust(64), f'{e[0]*metres:.2f} m' if metres else e.round(1))
    for n, at in shared(t.x).items():
        print(n.ljust(64), at.round(2))
    for n, (north, u) in WALLS.items():
        line = ray(t.x, (u, 1300))
        print(f'{n}, south wall at the front'.ljust(64), 'x', round(t.x[0]+line[0]*(north-t.x[1])/line[1], 2))
    if sys.argv[1:] == ['write']:
        photos = [q for q in json.loads(PATH.read_text())['photos'] if q['letter'] != 'IQ']
        k = 1800/SIZE[0]
        picks = {n: (at, np.array(BOTH[n][0])*k) for n, at in shared(t.x).items()}
        p = t.x.copy()
        p[6] *= k
        photos.append(entry('IQ', p, picks, (1800, 1060), SOURCE, min(m['i'] for q in photos for m in q['marks'])-50, middle(p), **WORDS) | {'size': [1800, 1060]})
        dw = next(q for q in photos if q['letter'] == 'DW')
        dw['marks'] = [m for m in dw['marks'] if m['name'] not in SHARED]
        first = min(m['i'] for q in photos for m in q['marks'])-50
        for n, at in shared(t.x).items():
            if n in HALL:
                continue
            fit = through(at)
            dw['marks'].append(dict(i=first-len(dw['marks']), id=f"dw-{len(dw['marks'])+1}", name=n, xyz=at.round(3).tolist(), obs=np.round(SHARED[n][1]/DW[4], 5).tolist(),
                                    fit=np.round(fit/DW[4], 5).tolist(), err=round(float(np.hypot(*(fit-SHARED[n][1])))/2, 2), modeled=False))
        dw['rms'] = round(float(np.sqrt(np.mean([m['err']**2 for m in dw['marks']]))), 2)
        PATH.write_text('{"photos": [\n'+',\n'.join('  '+json.dumps(q, ensure_ascii=False) for q in photos)+'\n]}\n')


if __name__ == '__main__':
    main()
