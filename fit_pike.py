"""BB. The ruins of the Pike Street coal wharf, seen from the King Street wharf about 1881.

    python3 fit_pike.py                 solve the camera and write its record
    python3 fit_pike.py detail.jpg      also make the scan again from the print below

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
from pathlib import Path
import json
import sys

import numpy as np

import coal_wharf
import fit_belltown as shore
import houses as registered

LETTER, NAME = 'BB', 'pike-ruins'
MATCH = np.array([[4.28398867, -.0170069376, -1416.98709],
                  [-.0121081555, 4.24188599, -480.846016],
                  [3.43610514e-5, -1.58175308e-5, 1]])
MIDDLE = 518.4, 165.8       # of the scan, on the whole picture
SIZE = 1564, 408            # of the scan
FOCAL = 4.18                # of the scan, as a multiple of that of the whole picture
ENDS = {'P': 'peak', 'Wr': 'west end of the ridge', 'Er': 'east end of the ridge',
        'Sr': 'south end of the ridge', 'Nr': 'north end of the ridge'}
# Ends of the wharf: pixels of the detail and of B, both read by eye. At the outer end
# that is the top of the last pile here and the top of the bunker in B.
WHARF = {'outer end': ((127, 345), (890, 322)), 'shore end': ((668, 320), (1350, 345))}
here = Path(__file__).resolve().parent
survey = here/'public/survey'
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
    names = {s['id']: s['name'] for s in json.loads((here/'register.json').read_text())+registered.sites()}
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
              'from the King Street wharf that replaced it. The walk shows it whole, as Glover drew it in 1878. For the bunker '
              'standing, open B and look behind the steamer. The camera was fitted with the roofs above the shore, '
              'so their errors do not test it independently.',
        cam=[float(v) for v in q[:3]], axes=axes.tolist(), lat=float(47.60791294304874+north/111182),
        lng=float(-122.33430300313955+east/75191), alt=float(up+55), az=az, tilt=tilt, roll=roll,
        aspect=SIZE[0]/SIZE[1], fov=degrees(2*atan(SIZE[0]/2/(FOCAL*f))), localFit=True, fit=None,
        rms=float(np.sqrt(np.mean([m['err']**2 for m in marks]))), marks=marks)


def wharf(q):
    """Where the ends of the wharf cross in this view and in B, against the model."""
    from viewfinder import photos, sizes
    b, (w, h) = photos['B'], sizes['B']
    ends = {}
    for name, (here_, there) in WHARF.items():
        x, y, z = np.linalg.solve(MATCH, [*here_, 1])
        sw, sh = shore.SIZE['shore']
        d = np.array([x/z-sw/2, sh/2-y/z, np.exp(q[6])])@np.array(shore.basis(q))
        e = np.array([there[0]-w/2, h/2-there[1], w/(2*np.tan(np.radians(b['fov']/2)))])@np.array(b['axes'])
        s, t = np.linalg.solve(np.c_[d[:2], -e[:2]], np.array(b['cam'][:2])-q[:2])
        ends[name] = q[:3]+s*d
        print(f'{name}: {ends[name][0]:.0f} {ends[name][1]:.0f}, at {ends[name][2]:.1f} m here and {b["cam"][2]+t*e[2]:.1f} m in B')
    a, b = ends.values()
    print(f'about {np.hypot(*(a-b)[:2]):.0f} m between them. The model runs {coal_wharf._n:.0f} m, from {coal_wharf.SHORE} to {coal_wharf.END}')


def main():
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
    wharf(q)


if __name__ == '__main__':
    main()
