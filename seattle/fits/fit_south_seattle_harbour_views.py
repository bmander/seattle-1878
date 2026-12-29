"""The cameras of FD and FE, two wide views from Beacon Hill over the flats to Duwamish Head, of about 1900 and 1901.

    python3 -m seattle.fits.fit_south_seattle_harbour_views            prints the cameras, the points and the errors
    python3 -m seattle.fits.fit_south_seattle_harbour_views --leave    solves without one mark after the other, some minutes
    python3 -m seattle.fits.fit_south_seattle_harbour_views --write    puts both into data/later/photographs.json

What holds them:

* Duwamish Head and the grain elevator by the bay, which EV and EZ show too, the hut on the near island and the
  ruined sawmill of Grant Street. The cameras of EV and EZ stay as they are. The elevator shows its south end
  as a bright strip, 2.7 pixels wide in FD. So its long front looks east, and it is taken to run due north like the
  rows of piles. Its left mark is the corner between the two.
* Single posts in the water that stand in both pictures: the first and the last of a row of twelve, and six of a long
  row with gaps in it.
* The rows themselves. The plats of the tide lands follow the compass, so each row runs due north or due west. Where it
  runs is solved.
* The hill. The eye is a man's height above the ground of the model, and the water that shows at the lower edge of
  the pictures must not be hidden by the brow. A house and a shed of the map stand there, and the eye is on the far side
  of them.

`hill()` is the ground of the model in July 1893, read from the photo desk.
"""
import json
import sys

import numpy as np
from scipy.interpolate import RectBivariateSpline
from scipy.optimize import least_squares

from seattle.free_camera import axes, entry, project, ray, spread
from seattle.paths import DATA
from seattle.tools import later_photographs
from seattle.tools.later_photographs import GRID

SIZE = dict(FD=(768, 432), FE=(768, 305))
GUESS = dict(FD=(-143, -2524, 32, 2.473, -.078, .01, 1350), FE=(-122, -2512, 33, 2.272, .018, -.008, 1014))
E = 'Grain elevator, '
# A point: its first place, and how far it may go in x and y and in z.
POINTS = {
    'Duwamish Head, at the water': ((-4080.9, 857.8, -54.65), 15, .8), E+'roof, left': ((-1535, -1291, -22), 300, 15), E+'roof, right': ((-1480, -1271, -22), 300, 15),
    E+'foot, left': ((-1535, -1291, -53), 300, 2), E+'foot, right': ((-1480, -1271, -53), 300, 2), 'Hut on the near island': ((-2022, -1157, -50), 300, 3),
    'Ruined sawmill, ridge, west end': ((-418.2, -1798.2, -41.4), .7, .7),
}
# What the marks say, in pixels of the scans. The third number is how blurred it is.
PICKS = dict(
    EV={E+'roof, left': (95, 214), E+'roof, right': (129.5, 213), E+'foot, left': (95, 235.5), E+'foot, right': (129.5, 235.5)},
    EZ={E+'roof, left': (150.6, 233.5), E+'roof, right': (165, 233), 'Hut on the near island': (116, 234, 1.5)},
    FD={'Duwamish Head, at the water': (424.3, 132.7), E+'roof, left': (463.6, 154.8), E+'roof, right': (498.3, 154.8), 'Hut on the near island': (315, 155, 1.5)},
    FE={'Duwamish Head, at the water': (204, 189.7), E+'roof, left': (226, 204.5), E+'roof, right': (251.5, 204.5), 'Hut on the near island': (112.3, 208.5, 1.5),
        'Ruined sawmill, ridge, west end': (698.5, 269.5)},
)
# Posts where they meet the water, in FD and in FE.
POSTS = {
    'First of twelve posts': ((588, 222.5), (312, 254.5)), 'Last of twelve posts': ((639, 237.5), (347, 265)), 'Head of the long double row': ((420, 217), (184, 252)),
    **{f'Post {k} of the western row': (a, b) for k, (a, b) in enumerate((((403.5, 212), (172, 251)), ((387, 212), (158, 251.3)), ((369, 212), (145, 251.7)), ((334, 211.8), (117, 252)), ((328, 211.8), (112, 252.1)), ((315.5, 211.8), (101.5, 252.5))), 1)},
}
# Rows: due north (0) or due west (1), the height or None for the water, the first guess of the east or north, and pixels on it.
ROWS = {
    'Trestle': (0, -51.4, -27, dict(FD=((10, 199.5), (100, 199.8), (200, 200.3), (300, 200.6), (400, 200.8), (440, 201.5)), FE=((20, 245.8), (60, 244.3), (100, 243), (140, 241.8), (200, 239.7)))),
    'Western row': (0, None, 69, dict(FD=((5, 210.5), (120, 211), (250, 211.6), (400, 212)), FE=((20, 254.5), (172, 251)))),
    'Long double row': (1, None, -2069, dict(FD=((447, 243), (496, 278), (545, 311)), FE=((217, 284), (239, 304.5)))),
    'Short row at the left': (1, None, -2118, dict(FD=((384, 254), (414, 286)), FE=((145, 279), (163, 305)))),
    'Twelve posts': (1, None, -1927, dict(FD=((588, 222.5), (612, 229.7), (639, 237.5)), FE=((312, 254.5), (330, 260), (347, 265)))),
}
# Pixels at the lower edge where the pictures show water.
WATER = dict(FD=((60, 325), (200, 325), (330, 310), (420, 315)), FE=((20, 300), (130, 302), (260, 300), (480, 300), (640, 303)))
# The house TF0645 and its shed TF0644 of the map of 1893 stand on the brow, and are not in the way. So they are behind the eye, by so many metres.
BEHIND = ((-128.2, -2544.5), 8), ((-145.3, -2531.7), 3.5)
TIDE, VIEWS = -55, ('FD', 'FE')
UW = 'https://digitalcollections.lib.washington.edu/digital/collection/'
SOURCE, FIRST = dict(FD=UW+'curtis/id/1496', FE=UW+'kiehl/id/569'), dict(FD=-4401, FE=-4501)
HILL = DATA/'later/south-seattle-harbour-hill.json'


def hill():
    q = json.loads(HILL.read_text())
    z = np.array(q['z'], float)
    return RectBivariateSpline(q['x0']+q['step']*np.arange(len(z)), q['y0']+q['step']*np.arange(len(z[0])), z)


def ground_of(ground, p, pixel, size):
    """How far the ray of a pixel stays above the hill, at the least."""
    way = ray(p, pixel, size)
    way = way/np.hypot(*way[:2])
    far = np.arange(6, 300, 4.)
    return float((p[2]+way[2]*far-ground.ev(p[0]+way[0]*far, p[1]+way[1]*far)).min())


def solve(leave=(), stand=True):
    """`leave` names marks that do not count, as (letter, name). `stand` holds the eyes to the hill."""
    known, ground = {q['letter']: q for q in later_photographs.stored()}, hill()
    names, posts, rows = list(POINTS), list(POSTS), list(ROWS)
    start, free = np.array([POINTS[k][0] for k in names], float), np.array([(POINTS[k][1], POINTS[k][1], POINTS[k][2]) for k in names], float)
    n = 14, 14+start.size, 14+start.size+2*len(posts)

    def old(q, at):
        c = (np.asarray(at)-q['cam'])@np.array(q['axes']).T
        w, h = q['size']
        f = w/2/np.tan(np.radians(q['fov'])/2)
        return np.array([w/2+f*c[0]/c[2], h/2-f*c[1]/c[2]])

    def split(q):
        return dict(FD=q[:7], FE=q[7:14]), q[n[0]:n[1]].reshape(-1, 3), q[n[1]:n[2]].reshape(-1, 2), q[n[2]:-2], q[-2:]

    def misses(q, report=None):
        eyes, at, stand_at, lines, tide = split(q)
        out, place = [], dict(zip(names, at))

        def say(letter, name, e, blur=1):
            if report is not None:
                report.setdefault((letter, name), []).append(np.atleast_1d(e).round(1).tolist())
            if (letter, name) not in leave:
                out.extend(np.atleast_1d(e)/blur)
        for v, marks in PICKS.items():
            for k, (a, b, *blur) in marks.items():
                got = project(eyes[v], place[k], SIZE[v])[0] if v in eyes else old(known[v], place[k])
                say(v, k, got-(a, b), *blur)
        for k, xy in zip(posts, stand_at):
            for v, z, seen in zip(VIEWS, tide, POSTS[k]):
                say(v, k, project(eyes[v], [*xy, z], SIZE[v])[0]-seen)
        for k, line in zip(rows, lines):
            axis, height, _, seen = ROWS[k]
            for v, z in zip(VIEWS, tide):
                p, z = eyes[v], z if height is None else height
                for pixel in seen[v]:
                    way = ray(p, pixel, SIZE[v])
                    on = GRID[:2, :2].T@(p[:2]+way[:2]*(z-p[2])/way[2])
                    on[axis] = line
                    ahead = on+np.eye(2)[1-axis]*5
                    a, b = project(p, [[*GRID[:2, :2]@on, z], [*GRID[:2, :2]@ahead, z]], SIZE[v])
                    along = (b-a)/np.hypot(*(b-a))
                    say(v, k, (pixel-a)@(along[1], -along[0]))
        out.extend(((at-start)/free).ravel())
        out.extend((tide-TIDE)/.7)
        for side in ('left', 'right'):
            out.extend((place[E+'roof, '+side]-place[E+'foot, '+side])[:2]/.3)
        out.append((place[E+'roof, left'][2]-place[E+'roof, right'][2])/.2)
        out.append((place[E+'roof, left']-place[E+'roof, right'])[:2]@GRID[:2, 0]/2)
        for v, p in eyes.items():
            out.append(p[5]/.02)
            if stand:
                out.append((p[2]-ground.ev(*p[:2])-1.7)/1.5)
                out.extend(min(0, np.subtract(p[:2], at)@[np.cos(p[3]), np.sin(p[3])]-room) for at, room in BEHIND)
                out.extend(min(0, ground_of(ground, p, w, SIZE[v])-.3)/.7 for w in WATER[v])
        return report if report is not None else np.nan_to_num(np.array(out, float), nan=1e3)

    first = []
    for k in posts:
        p = np.array(GUESS['FD'], float)
        way = ray(p, POSTS[k][0], SIZE['FD'])
        first.extend(p[:2]+way[:2]*(TIDE-p[2])/way[2])
    q0 = np.r_[GUESS['FD'], GUESS['FE'], start.ravel(), first, [ROWS[k][2] for k in rows], TIDE, TIDE]
    scale = np.r_[np.tile([20, 20, 5, .05, .03, .02, 50], 2), np.full(start.size+len(first), 5.), np.full(len(rows), 20.), 1, 1]
    found = least_squares(misses, q0, x_scale=scale, loss='soft_l1', max_nfev=80)
    eyes, at, stand_at, lines, tide = split(found.x)
    places = dict(zip(names, at)) | {k: np.array([*xy, tide[0]]) for k, xy in zip(posts, stand_at)}
    return eyes, places, dict(zip(rows, lines)), tide, misses(found.x, {}), spread(found)[:14].reshape(2, 7), found.cost


def tell(eyes, dev):
    ground = hill()
    for (v, p), d in zip(eyes.items(), dev):
        print(v, 'x y z', p[:3].round(1), '±', d[:3].round(1), 'above the ground', round(float(p[2]-ground.ev(*p[:2])), 1), 'yaw tilt roll', p[3:6].round(4), 'lens', round(float(np.degrees(2*np.arctan(SIZE[v][0]/2/p[6]))), 1),
              'the lowest rays pass the brow by', [round(ground_of(ground, p, w, SIZE[v]), 1) for w in WATER[v]])


def main(what=None):
    eyes, places, rows, tide, report, dev, cost = solve()
    tell(eyes, dev)
    for v in VIEWS:
        size = {k: float(np.max([np.hypot(*np.resize(e, 2)*([1, 1] if len(e) == 2 else [1, 0])) for e in es])) for (w, k), es in report.items() if w == v}
        print(f'   {v}: {len(size)} marks, half within {np.median(list(size.values())):.1f} px, worst {max(size.values()):.1f}', {k: e for (w, k), e in report.items() if w == v})
    print('   water', tide.round(2), 'rows', {k: round(float(e), 1) for k, e in rows.items()})
    for k, at in places.items():
        print(f'   {k:36}', np.round(at, 1))
    free = solve(stand=False)
    print('Without the hill:')
    tell(free[0], free[5])
    if what == '--leave':
        for k in sorted({k for w, k in report if w in VIEWS}):
            for v in VIEWS:
                if (v, k) in report:
                    q = solve({(v, k)})
                    print(f'   without {v} {k:32} it is missed by', q[4][v, k], 'and the eyes are at', *(p[:3].round(0) for p in q[0].values()), flush=True)
    if what == '--write':
        stored = {q['letter']: q for q in later_photographs.stored()}
        for v in VIEWS:
            picks = {k: (places[k], mark[:2]) for k, mark in PICKS[v].items()} | {k: (np.array([*places[k][:2], tide[VIEWS.index(v)]]), POSTS[k][VIEWS.index(v)]) for k in POSTS}
            words = {k: stored[v][k] for k in ('title', 'dated', 'library', 'notes')}
            stored[v] = entry(v, eyes[v], picks, SIZE[v], SOURCE[v], FIRST[v], **words | WORDS[v]) | dict(size=list(SIZE[v]))
            print('  ', v, stored[v]['rms'], 'px at 900 wide')
        later_photographs.write(list(stored.values()))
        later_photographs.recaption()


WORDS = dict(
    FD=dict(notes='West Seattle lies across the water, with its grain elevator at the left. The white elevator in the middle stands at the end of the mills south of the town. Rows of piles mark lots that were still under '
                  'water. The place of the camera is good to some 10 metres.'),
    FE=dict(notes='Ambrose Kiehl caught the harbor against the light. The dark roof at the lower right is the ruined sawmill on the spit beside Grant Street. The library gives 1898 to 1916. The flats are still open here, '
                  'which puts the picture near the first of these years. The place of the camera is good to some 15 metres.'),
)

if __name__ == '__main__':
    main(sys.argv[1] if sys.argv[1:] else None)
