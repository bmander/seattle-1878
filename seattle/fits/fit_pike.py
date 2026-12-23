"""BB. The ruins of the Pike Street coal wharf, seen from the King Street wharf about 1881.

    python3 -m seattle.fits.fit_pike                 solve the camera and write its record
    python3 -m seattle.fits.fit_pike detail.jpg      also make the scan again from the print below
    python3 -m seattle.fits.fit_pike wharf           only place the wharf by B and BB

The camera is the third one of fit_belltown.py. Its picks were read on the whole
picture, 769 x 349, at digitalcollections.lib.washington.edu/digital/collection/hester/id/121
A sharper copy of the middle of it, 1600 x 422, is at
pauldorpat.com/wp-content/uploads/2010/02/pikepier-ruins-c1881-web11.jpg

MATCH takes a pixel of the whole picture to the detail. It comes from 487 features
common to both, which it leaves 1.5 px of 1600 apart. The detail lies to the right of
the axis of the lens. The viewer needs the axis in the middle, so the scan is the
detail turned about the camera until it is. That stretches it by under 3 percent
and changes nothing else.

Neither print shows the bunker itself. B is the photograph of it standing.
"""
from math import asin, atan2, atan, cos, degrees, radians, sin
import json
import sys

import numpy as np

from seattle.paths import DATA, PUBLIC
from seattle.builders import coal_wharf
from seattle.fits import fit_belltown as shore
from seattle import houses as registered

LETTER, NAME = 'BB', 'pike-ruins'
MATCH = np.array([[4.28398867, -.0170069376, -1416.98709],
                  [-.0121081555, 4.24188599, -480.846016],
                  [3.43610514e-5, -1.58175308e-5, 1]])
MIDDLE = 518.4, 165.8       # of the scan, on the whole picture
SIZE = 1564, 408            # of the scan
FOCAL = 4.18                # of the scan, as a multiple of that of the whole picture
ENDS = {'P': 'peak', 'Wr': 'west end of the ridge', 'Er': 'east end of the ridge',
        'Sr': 'south end of the ridge', 'Nr': 'north end of the ridge'}
# The wharf in B, in pixels: the posts of the high trestle, numbered from the bunker shoreward.
# One is hidden by a pile driver.
BENTS = {0: 1043, 1: 1063.7, 2: 1085.8, 4: 1128.7, 5: 1148.3, 6: 1170, 7: 1192, 8: 1213.7, 9: 1235.3, 10: 1257.5,
         11: 1279.7, 12: 1301.7, 13: 1324.7, 14: 1347.7, 15: 1370.8}
TRACK = [(1030, 316.7), (1090, 316.7), (1310, 315.8), (1376, 315.5)]    # stringers under the rails
DECK = [(1040, 343), (1128.7, 340.8), (1279.7, 340.3), (1347.7, 338)]   # low deck
BUNKER = 892, 1027.8                                                    # its two ends
SLOPE = [(1500, 288.1), (1530, 273.1), (1546.2, 268.1), (1585, 249.8)]  # rail of the incline
RAIL = 1.1                                                              # its height, a guess
# The same in BB: heads of the piles, and a piece of the high trestle that still stood ashore.
HEADS = [(170, 320), (360, 316), (470, 312), (600, 307.5), (640, 306)]
BEAM = [(697, 271), (765, 271)]
LAST = 652, 765             # shoreward ends of the piles and of the beam. B has them at bent 14 and the foot of the incline
OUTER = 124, 31             # the last pile of the row, and of three that stood alone beyond it
FRONT = -325.6, 324.5       # where the print leads the track over Front
survey = PUBLIC/'survey'
GRID = np.array([[cos(radians(32.5)), sin(radians(32.5)), 0], [-sin(radians(32.5)), cos(radians(32.5)), 0], [0, 0, 1]])


def turned(q):
    """Axes of the scan: those of the whole picture, turned the short way to MIDDLE."""
    old = np.array(shore.basis(q))
    w, h = shore.SIZE['shore']
    aim = np.array([MIDDLE[0]-w/2, h/2-MIDDLE[1], np.exp(q[6])])@old
    aim /= np.linalg.norm(aim)
    v, c = np.cross(old[2], aim), old[2]@aim
    k = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    return old@(np.eye(3)+k+k@k/(1+c)).T


def whole(q, axes, x, y):
    """Pixels of the whole picture for pixels of the scan."""
    w, h = shore.SIZE['shore']
    f = np.exp(q[6])
    ray = np.stack([x-SIZE[0]/2, SIZE[1]/2-y, np.full(np.shape(x), FOCAL*f)], -1)@axes
    a, b, c = np.moveaxis(ray@np.array(shore.basis(q)).T, -1, 0)
    return w/2+f*a/c, h/2-f*b/c


def detail(x, y):
    a, b, c = np.moveaxis(np.stack([x, y, np.ones(np.shape(x))], -1)@MATCH.T, -1, 0)
    return a/c, b/c


def scan(q, axes, source):
    from PIL import Image
    from scipy.ndimage import map_coordinates
    print_ = np.asarray(Image.open(source).convert('L'), float)
    y, x = np.mgrid[:SIZE[1], :SIZE[0]]+.5
    u, v = detail(*whole(q, axes, x, y))
    assert 0 <= u.min() and u.max() <= print_.shape[1]-1 and 0 <= v.min() and v.max() <= print_.shape[0]-1, (
        'The scan leaves the print', u.min(), u.max(), v.min(), v.max())
    made = map_coordinates(print_, [v, u], order=3, mode='nearest')
    Image.fromarray(np.clip(made, 0, 255).round().astype('uint8')).convert('RGB').save(
        survey/f'{NAME}.jpg', quality=92, optimize=True)


def view(q, axes, points):
    right, up, ahead = axes@(np.asarray(points, float)-q[:3]).T
    f = FOCAL*np.exp(q[6])
    return np.stack([SIZE[0]/2+f*right/ahead, SIZE[1]/2-f*up/ahead], -1)


def record(q, axes, houses):
    """The entry of controls.json, in the terms that verify.py checks."""
    ahead, right = GRID.T@axes[2], GRID.T@axes[0]
    az, tilt = atan2(-ahead[0], ahead[1]), asin(ahead[2])
    level = np.array([cos(az), sin(az), 0])
    roll = atan2(right@np.cross(level, ahead), right@level)
    east, north, up = GRID.T@q[:3]
    # The scan is not a plain enlargement, so carry each pick by the rays.
    spin = axes@np.array(shore.basis(q)).T
    w, h = shore.SIZE['shore']
    f = np.exp(q[6])
    names = {s['id']: s['name'] for s in json.loads((DATA/'register.json').read_text())+registered.sites()}
    marks = []
    for site, picks in shore.PICKS['shore'].items():
        if site not in names:
            continue  # later than 1878, or not found in Peterson's view of that year
        made = shore.corners(houses[site], shore.HOUSES[site][0])
        for key, (x, y) in picks.items():
            a, b, c = spin@[x-w/2, h/2-y, f]
            seen = np.array([SIZE[0]/2+FOCAL*f*a/c, SIZE[1]/2-FOCAL*f*b/c])
            if key not in ENDS or not (0 < seen[0] < SIZE[0] and 0 < seen[1] < SIZE[1]):
                continue
            fit = view(q, axes, [made[key]])[0]
            marks.append(dict(i=-101-len(marks), id=f'pike-{site}-{key}'.lower(), name=f'{site} · {ENDS[key]}',
                              obs=(seen/SIZE).tolist(), fit=(fit/SIZE).tolist(), xyz=[float(v) for v in made[key]],
                              err=float(np.linalg.norm(fit-seen)*900/SIZE[0]), modeled=False, sigma=[None]*3))
    return dict(
        j=NAME, letter=LETTER, title='Pike Street coal wharf · in ruins', station=None, photo=None,
        window=dict(captured_at_lower='1880-01-01', captured_at_upper='1882-12-31'), dated='about 1881',
        library='UW Libraries, Hester 121 · detail from Paul Dorpat', source='https://pauldorpat.com/pikepier-ruins-c1881-web-2/',
        notes='The bare piles at the left are what remained of the coal wharf and its bunker by about 1881. The picture was taken '
              'from the King Street wharf that replaced it. The walk shows it whole, placed by this picture and B. For the bunker '
              'standing, open B and look behind the steamer. The camera was fitted with the roofs above the shore, '
              'so their errors do not test it independently.',
        cam=[float(v) for v in q[:3]], axes=axes.tolist(), lat=float(47.60791294304874+north/111182),
        lng=float(-122.33430300313955+east/75191), alt=float(up+55), az=az, tilt=tilt, roll=roll,
        aspect=SIZE[0]/SIZE[1], fov=degrees(2*atan(SIZE[0]/2/(FOCAL*f))), localFit=True, fit=None,
        rms=float(np.sqrt(np.mean([m['err']**2 for m in marks]))), marks=marks)


def camera(letter, turn=(0, 0, 0), up=0):
    """Pixels of points in a photograph, after a small turn of the camera and a lift."""
    from scipy.spatial.transform import Rotation
    from seattle.viewfinder import photos, sizes
    p, (w, h) = photos[letter], sizes[letter]
    axes, f = Rotation.from_rotvec(turn).as_matrix()@np.array(p['axes']), w/(2*np.tan(np.radians(p['fov']/2)))

    def project(point):
        x, y, z = axes@(np.asarray(point, float)-p['cam']-[0, 0, up])
        return np.array([w/2+f*x/z, h/2-f*y/z])

    def ray(u, v):
        return np.array(p['cam'])+[0, 0, up], np.array([u-w/2, h/2-v, f])@axes
    return project, ray


def wharf():
    """The wharf as a straight line with level decks and even bays, from B and BB together."""
    from scipy.optimize import least_squares, newton
    print('The wharf from B and BB:')
    bb, sight = camera('BB')

    def parts(v):
        x, y, turn, bay, track, deck = v[:6]
        b, ray = camera('B', v[6:9], v[9])

        def at(s, z):
            return np.array([x+cos(turn)*s, y+sin(turn)*s, z])

        # Where the line at height z passes a column of a photograph: the plane of the column cuts it.
        def reach(cast, u, z):
            (o, d), (_, e) = cast(u, 0), cast(u, 100)
            n = np.cross(d, e)
            return n@(o-at(0, z))/(n@(at(1, z)-at(0, z)))

        # The incline runs from Front straight to the end of the trestle. Its foot is where the rail
        # in B comes down to the track, in the upright plane through both ends.
        def climb(s):
            foot = at(s, track)
            across = np.array([foot[1]-FRONT[1], FRONT[0]-foot[0], 0])
            o, d = (np.array(k) for k in zip(*(ray(*p) for p in SLOPE)))
            hits = o+d*(((np.array([*FRONT, 0])-o)@across)/(d@across))[:, None]-[0, 0, RAIL]
            out = np.hypot(*(hits[:, :2]-foot[:2]).T)
            return np.polyfit(out, hits[:, 2], 1), hits

        s = newton(lambda s: climb(s)[0][1]-track, 15*bay+10)
        return at, reach, b, ray, s, climb(s)

    def residual(v, full=False):
        at, reach, b, ray, foot, slope = parts(v)
        bay, track, deck = v[3:6]
        rows = {'bents': [(b(at(bay*i, -45))[0]-u)/.7 for i, u in BENTS.items()],
                'track': [(b(at(reach(ray, u, track), track))[1]-w)/.7 for u, w in TRACK],
                'deck': [(b(at(reach(ray, u, deck), deck))[1]-w)/1.2 for u, w in DECK],
                'heads': [(bb(at(reach(sight, u, deck), deck))[1]-w)/1.5 for u, w in HEADS],
                'beam': [(bb(at(reach(sight, u, track), track))[1]-w)/1.5 for u, w in BEAM],
                'ashore': [(bb(at(14*bay, deck))[0]-LAST[0])/20, (bb(at(foot, track))[0]-LAST[1])/20],
                'camera': [*v[6:9]/.0006, v[9]/.5]}
        return rows if full else np.concatenate(list(rows.values()))
    fit = least_squares(residual, [-556, 275, 0, 6.6, -41, -48.4, 0, 0, 0, 0], loss='soft_l1',
                        x_scale=[10, 10, .1, 1, 1, 1, .001, .001, .001, 1])
    spread = np.sqrt(np.diag(np.linalg.inv(fit.jac.T@fit.jac)))
    v = fit.x
    at, reach, b, ray, foot, (slope, hits) = parts(v)
    print('  cost %.1f,' % fit.cost, ', '.join('%s %.1f' % (k, np.sqrt(np.mean(np.square(r)))) for k, r in residual(v, True).items()), 'of the expected error')
    for name, k, s in ('bearing, degrees', np.degrees(v[2]), np.degrees(spread[2])), ('bay', v[3], spread[3]), ('track', v[4], spread[4]), ('deck', v[5], spread[5]):
        print(f'  {name} {k:.2f} +- {s:.2f}')
    ends = [reach(ray, u, -45) for u in BUNKER]
    for name, s, z in (('foot of the incline', foot, v[4]), ('last pile in B', 14*v[3], v[5]), ('bunker, inner end', ends[1], v[4]), ('bunker, outer end', ends[0], v[4]),
                       ('last pile of the row in BB', reach(sight, OUTER[0], -53), v[5]), ('lone pile in BB', reach(sight, OUTER[1], -53), v[5])):
        print(f'  {name}:', at(s, z).round(1).tolist(), f'{foot-s:.0f} m out')
    print('  spread of the place', spread[:2].round(0), ' incline climbs', slope[0].round(2), 'from its foot, seen up to', hits[-1].round(1).tolist())
    print(f'  The model runs {coal_wharf._n:.0f} m, from {coal_wharf.SHORE} to {coal_wharf.END}')


def main():
    if 'wharf' in sys.argv:
        return wharf()
    cameras, houses, _, _ = shore.solve(shore.PICKS)
    q = cameras['shore']
    axes = turned(q)
    if len(sys.argv) > 1:
        scan(q, axes, sys.argv[1])
    made = record(q, axes, houses)
    file = survey/'controls.json'
    index = json.loads(file.read_text())
    index['photos'] = [p for p in index['photos'] if p['letter'] != LETTER]+[made]
    file.write_text(json.dumps(index, ensure_ascii=False, separators=(',', ':')))
    print(f"{LETTER} at {q[:3].round(1)}, {len(made['marks'])} marks, rms {made['rms']:.2f} px at 900 wide, field {made['fov']:.1f} degrees")
    wharf()


if __name__ == '__main__':
    main()
