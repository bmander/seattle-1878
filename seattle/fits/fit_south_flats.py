"""The cameras of four pictures of the flats and trestles south of the town, FC to FF, of about 1900 to 1903.

    python3 -m seattle.fits.fit_south_flats                    prints the cameras, the points and the errors
    python3 -m seattle.fits.fit_south_flats --write FOLDER     puts them into data/later/photographs.json too,
                                                               with their scans from FC.jpg to FF.jpg in FOLDER
    python3 -m seattle.fits.fit_south_flats --row spokane      puts the camera of one group there, and leaves the scans

Run it after fit_bay_view and fit_beacon_frames. There are three groups, each solved by itself:

canal     FC, the Bay View Brewery and the flats from the hill. The buildings stay where fit_bay_view has them.
harbour   FD and FE, two wide views over the flats to Duwamish Head. They hang on the grain elevator and the huts
          on their islands, which EV and EZ show too, and FE on the ruined sawmill of Grant Street.
spokane   FF, where Spokane Avenue leaves Grant Street. It takes the spacing of the posts and piles along Grant Street
          and the line of the avenue on Baist's map of 1908. What is left out of the fit is printed beside it.

FD and FE are held loosely to the ground of the model. The others are not. South of the brewery that ground is of
today, after the canal, the streets and the freeway were cut into the hill. See docs/research/south-flats.md.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.optimize import least_squares

from seattle.fits import fit_bay_view
from seattle.free_camera import entry, project, spread
from seattle.paths import PUBLIC
from seattle.tools import later_photographs

SIZE = dict(FC=(768, 665), FD=(768, 432), FE=(768, 305), FF=(700, 548))
# The west side of Grant Street, as points and a way on the map of the model.
LINES = dict(grant2=((-1390, -3795), (-1541.3, -4042.4), 6.85, -49.8))
# Marks anywhere along such a line, which no camera of the harbour uses now.
ALONG = {}
# A point: its first place, and how far it may go in x and y and in z.
POINTS = {
    'Duwamish Head': ((-4080.9, 857.8, -55), 15, 3), 'Grain elevator, roof, left': ((-1535, -1291, -22), 80, 8), 'Grain elevator, roof, right': ((-1480, -1271, -22), 80, 8),
    'Grain elevator, foot, left': ((-1535, -1291, -53), 80, 1.5), 'Grain elevator, foot, right': ((-1480, -1271, -53), 80, 1.5), 'Hut on the near island': ((-2022, -1157, -50), 300, 4),
    'Hut on the far island': ((-2604, -957, -50), 300, 4), 'West Seattle elevator': ((-4231, -445, -33), 600, 10), 'White house by the West Seattle elevator': ((-3915, -355, -45), 600, 8),
    'Ruined sawmill, ridge, west end': ((-418.2, -1798.2, -41.4), .7, .7), 'Two stacks by the bay, left': ((-800, -1100, -30), 400, 20), 'Two stacks by the bay, right': ((-790, -1090, -30), 400, 20),
}
# What the marks say, in pixels of the scans. None is a height that cannot be read. The third number is how blurred it is.
PICKS = dict(
    EV={'Grain elevator, roof, left': (95, 214), 'Grain elevator, roof, right': (129.5, 213), 'Grain elevator, foot, left': (95, 235.5), 'Grain elevator, foot, right': (129.5, 235.5),
        'Two stacks by the bay, left': (218.9, 224), 'Two stacks by the bay, right': (228, 225.5)},
    EZ={'Grain elevator, roof, left': (150.6, 233.5), 'Grain elevator, roof, right': (165, 233), 'Hut on the near island': (116, 234, 1.5), 'Hut on the far island': (98, None, 1.5),
        'West Seattle elevator': (66, None, 1.5), 'White house by the West Seattle elevator': (93.5, None, 1.5)},
    FD={'Duwamish Head': (423, 130), 'Grain elevator, roof, left': (461.5, 154.5), 'Grain elevator, roof, right': (498, 154.5), 'Grain elevator, foot, left': (461.5, 172), 'Hut on the near island': (315, 155, 1.5),
        'Hut on the far island': (215, 156, 1.5), 'West Seattle elevator': (104.6, None, 1.5), 'White house by the West Seattle elevator': (168.5, None, 1.5), 'Two stacks by the bay, left': (635.5, 170),
        'Two stacks by the bay, right': (644.3, 169.5)},
    FE={'Duwamish Head': (202, 190), 'Grain elevator, roof, left': (224, 204.5), 'Grain elevator, roof, right': (251, 204.5), 'Hut on the near island': (112.3, 208.5, 1.5), 'Hut on the far island': (32, 211, 1.5),
        'Ruined sawmill, ridge, west end': (698.5, 269.5)},
)
# FF. The west side of the deck of Grant Street, the posts of its rail in the middle of the picture and at the left, with the
# number of posts lost between them, and the bents of piles under its east side. All as pixels across the scan.
POSTS, POSTS_LEFT, LOST = (308.2, 319.9, 333.9, 346.4, 359.3, 371.2, 383.1, 395.1), (11.9, 19.4, 30.3, 40.2, 51.3, 61.2, 72.2, 82.3, 93.2, 103.5, 113.9), 17
BENTS = (387.1, 414.5, 441.1, 468.4, 496.3, 522.1, 549.1, 576.8, None, 633.4, 661.9)
RAIL, EDGE_FAR, EDGE_NEAR = ((62, 340.5), (345, 344.7), (500, 347.5)), ((345, 351), (480, 352.5)), ((345, 368), (480, 371))
# The middle of the avenue beyond its bend, in the scan and on the map of 1908, and the shore of West Seattle at its end.
AVENUE, AVENUE_MAP, FAR_SHORE = ((300, 270), (325, 262.5), (348, 255.5)), ((-1469.2, -3836.9), (-1746.2, -3666.6)), ((-3375.5, -2680, -54.65), 207)
# Two rows of single piles in the water, by their feet. Each has equal steps, and the way of the avenues on the map of 1908.
NEAR_ROW, FAR_ROW, ROW_WAY = ((389, 280), (423, 280), (459, 280), (496, 280), (531, 280), (570, 280), (605, 280), (644, 280)), tuple((u, 250) for u in (430, 452, 474, 497, 521, 545, 569, 595, 620, 644, 668)), 58.3
BENT, WATER, TRESTLE = 4.877, -54.65, -50.9
# The map of 1908 lies some 20 m too far north here. Its blocks by Newell's mill show it, beside those of 1893 on which the mill stands.
AVENUE_MAP = tuple((x-10.5, y-17) for x, y in AVENUE_MAP)
# On the map of 1908 and seen in FF, but not in the fit: a place, and the pixel. None where only one way can be read.
LEFT_OUT = {
    'Seattle Box Company, south corner of its last shed': ((-1809.8, -3704.6, WATER), (287, 244)), 'Northern Pacific, left': ((-2022, -3551, TRESTLE), (None, 226.8)),
    'Northern Pacific, right': ((-1887.8, -3337.1, TRESTLE), (None, 225)), 'First Avenue South, left': ((-2302.2, -3628.3, TRESTLE), (None, 220)),
    'First Avenue South, right': ((-2027.8, -3219.2, TRESTLE), (None, 219.3)), 'Railroad, where it leaves the avenue': ((-1900, -3530, TRESTLE), (422, 232)),
    'Railroad, where it bends to the avenue': ((-1538.5, -3784.3, TRESTLE), (335, 280)), 'Railroad, where it meets Grant Street': ((-1400.8, -3809.7, TRESTLE), (632, 350)),
}
LEFT_OUT = {k: ((x-10.5, y-17, z), seen) for k, ((x, y, z), seen) in LEFT_OUT.items()}
GROUPS = dict(harbour=('FD', 'FE'))
GUESS = dict(FD=(-50, -2650, 45, 2.45, -.08, 0, 1420),
             FE=(-82, -2588, 37.5, 2.26, .02, 0, 1052))
# The ground of the model about each first place, its height there and its fall in x and y.
GROUND = dict(FD=(40.46, .054, -.029), FE=(35.69, .095, -.043))
# How far the eye may be from 1.7 m above that ground, or None where it is not held, and the lens in pixels with its error.
STANDS = dict(FD=(2.5, 1400, 400), FE=(2.5, 1000, 400))
UW = 'https://digitalcollections.lib.washington.edu/digital/collection/'
SOURCE = dict(FC=UW+'seattle/id/956', FD=UW+'curtis/id/1496', FE=UW+'kiehl/id/569', FF=UW+'imlsmohai/id/6104')
FIRST = dict(FC=-4301, FD=-4401, FE=-4501, FF=-4601)
WORDS = dict(
    FC=dict(title='Bay View Brewery and the flats from the hill', dated='about 1902', library='Mrs. Frederick Swanstrom Collection, University of Washington Libraries, PH Coll 1177',
            notes='The second part of a panorama from Beacon Hill, looking north. The brewery stands at the right, with its malt house in white boards and the high cellars behind the long ones. The trestle of the South Canal '
                  'shows between the trees. The earth that was washed out of the hill has made land of the flats before it. The photographer is not known, and the library has 1901. The place of the camera is good to some 45 metres.'),
    FD=dict(title='Beacon Hill · the flats and Duwamish Head', dated='about 1901', library='Asahel Curtis 3022, University of Washington Libraries, PH Coll 482',
            notes='West Seattle lies across the water, with its grain elevator at the left. The white elevator in the middle stands at the end of the mills south of the town. Rows of piles mark lots that were still under '
                  'water. The place of the camera is good to some 80 metres.'),
    FE=dict(title='Beacon Hill · a panorama of the harbor', dated='about 1900', library='Ambrose Kiehl, University of Washington Libraries, PH Coll 574',
            notes='Ambrose Kiehl caught the harbor against the light. The dark roof at the lower right is the ruined sawmill on the spit beside Grant Street. The library gives 1898 to 1916. The flats are still open here, '
                  'which puts the picture near the first of these years.'),
    FF=dict(title='Spokane Avenue and Grant Street on their trestles', dated='about 1903', library='Webster & Stevens 6528, MOHAI 1983.10.7767',
            notes='Grant Street crosses in front, the Airport Way of today. Spokane Avenue leaves it for West Seattle, and a railroad on its own trestle comes in beside it. Both pass the Seattle Box Works. The map of 1908 '
                  'has the box works and both roads. The place of the camera is good to some 25 metres along Grant Street.'),
)


# FC. Name, building, place on the sheet of 1904, height and pixel, and how blurred it is. The hat of the ventilator is lost against the hill.
BREWERY = (
    ('Box on the malt house, south west', 'malt', (1030, 1160), 'box_top', (593.2, 350), 1), ('Box on the malt house, south east', 'malt', (1090, 1167), 'box_top', (611.5, 351.2), 1),
    ('Box on the malt house, north east', 'malt', (1097, 1110), 'box_top', (618, 348.8), 1), ('Tower, south west', 'malt', (1060, 920), 'tower_top', (619.6, 326.6), 1),
    ('Tower, south east', 'malt', (1132, 929), 'tower_top', (645.4, 328.3), 1), ('Tower, north east', 'malt', (1138, 882), 'tower_top', (650.3, 326.5), 1),
    ('Ventilator of the kiln', 'malt', (1089, 818), 'ventilator', (637.3, 306), (1, 4)), ('Cellars, south west', 'cellar', (1190, 1185), 'cellar_top', (650, 343.8), 1),
    ('Cellars, south east', 'cellar', (1365, 1210), 'cellar_top', (714.3, 348), 1), ('High cellars, south west', 'cellar', (1226, 938), 'high_cellar_top', (680.3, 312.5), (1, 2)),
    ('High cellars, south east', 'cellar', (1406, 962), 'high_cellar_top', (740.3, 313), (1, 2)), ('High cellars, north east', 'cellar', (1419, 873), 'high_cellar_top', (747, 312.5), (1.5, 2)))
COURT_HOUSE = ('Court house, tip of the dome', (316.583, -840.042, 77.184), (741.5, 236), 1.5)
# The far shore, taken 3000 m off, gives the horizon: pixels on it, good to 5.
SHORE = ((80, 283), (400, 281))


def brewery():
    """FC by itself, from the buildings of fit_bay_view and the court house."""
    size = dict(zip(fit_bay_view.K, fit_bay_view.Fit().solve().found.x[24:]))

    def place(part, at, height):
        x, y = fit_bay_view.on_sheet(*at)
        turn = size['malt_turn']*(y-5) if part == 'malt' else 0
        return fit_bay_view.in_walk((x+size[part+'_x']-turn, y+size[part+'_y'], size[height]))
    rows = [(name, place(part, at, height), seen, blur) for name, part, at, height, seen, blur in BREWERY]+[COURT_HOUSE]
    at, seen, blur = np.array([r[1] for r in rows]), np.array([r[2] for r in rows]), np.array([np.broadcast_to(r[3], 2) for r in rows])

    def off(q):
        return project(q, at, SIZE['FC'], (.5, q[7]))-seen

    def misses(q):
        far = []
        for u, v in SHORE:
            way = q[3]-np.arctan((u-SIZE['FC'][0]/2)/q[6])
            far.append((project(q, [q[0]+3000*np.cos(way), q[1]+3000*np.sin(way), -54.5], SIZE['FC'], (.5, q[7]))[0][1]-v)/5)
        return np.r_[(off(q)/blur).ravel()/1.5, q[5]/.02, q[4]/.05, (q[7]-.45)/.2, far]
    found = min((least_squares(misses, [-1130, -3830, z, 1.467, 0, 0, 939, .45], x_scale=[20, 20, 5, .05, .03, .02, 50, .1], loss='soft_l1', max_nfev=500) for z in (-20, 10)), key=lambda r: r.cost)
    return found.x[:7], (.5, float(found.x[7])), {r[0]: (r[1], r[2]) for r in rows}, {('FC', r[0]): e for r, e in zip(rows, off(found.x))}, spread(found)[:7]


def avenue():
    """FF by itself. The unknowns after the camera are where the first post and bent stand, how far apart the posts are, the top of the rail,
    the step of the single piles, and for each of their two rows its distance from the origin and its first pile."""
    size, (a, b, wide, _) = SIZE['FF'], LINES['grant2']
    a, way = np.array(a, float), np.subtract(b, a)/np.hypot(*np.subtract(b, a))
    out = np.array([way[1], -way[0]])
    # Half of the deck of 13.7 m. The outer piles stand .6 m in from its edge.
    wide = abs(wide)

    def spot(t, z, side):
        return [*(a+way*t+out*side), z]

    def seen(q, at):
        return project(q[:7], at, size, (.5, .5))

    def level(q, u, z, side):
        # Where the edge of the deck crosses a column of the scan.
        t = np.linspace(-60, 200, 400)
        at = seen(q, [spot(k, z, side) for k in t])
        return np.interp(-u, -at[:, 0], at[:, 1])

    def beside(q, pixel):
        # How far a pixel is from the line of the avenue.
        (x0, y0), (x1, y1) = seen(q, [[*p, -51.2] for p in AVENUE_MAP])
        return ((pixel[0]-x0)*(y1-y0)-(pixel[1]-y0)*(x1-x0))/np.hypot(x1-x0, y1-y0)

    def places(q):
        first, apart, bent, top = q[7:11]
        n = len(POSTS)
        rows = [(f'Grant Street, post of the rail, {i+1}', spot(first+apart*(n-1-i), top, wide), u) for i, u in enumerate(POSTS)]
        rows += [(f'Grant Street, post of the rail, {n+i+1}', spot(first+apart*(n-1+LOST+len(POSTS_LEFT)-1-i), top, wide), u) for i, u in enumerate(POSTS_LEFT)]
        return rows, [(f'Grant Street, bent of piles, {i+1}', spot(bent+BENT*(len(BENTS)-1-i), -52.5, .6-wide), u) for i, u in enumerate(BENTS) if u]

    def single(q):
        turn = np.radians(ROW_WAY)
        along, across = np.array([np.cos(turn), np.sin(turn)]), np.array([-np.sin(turn), np.cos(turn)])
        return [[[*(across*q[k]+along*(q[k+1]+q[11]*i)), WATER] for i in range(len(row))] for k, row in ((12, NEAR_ROW), (14, FAR_ROW))]

    def misses(q):
        posts, bents = places(q)
        e = [((seen(q, at)-row)/[.8, 1.2]).ravel() for at, row in zip(single(q), (NEAR_ROW, FAR_ROW))]
        e += [(seen(q, [r[1] for r in rows])[:, 0]-[r[2] for r in rows])/blur for rows, blur in ((posts, .7), (bents, 1))]
        e += [[(level(q, u, q[10], wide)-v) for u, v in RAIL], [(level(q, u, -51.545, wide)-v)/1.2 for u, v in EDGE_FAR], [(level(q, u, -51.9, -wide)-v)/2 for u, v in EDGE_NEAR]]
        e += [[beside(q, p)/4 for p in AVENUE], [(seen(q, [FAR_SHORE[0]])[0][1]-FAR_SHORE[1])/2.5, q[5]/.02, (q[6]-890)/200, (q[10]+50.45)/.2]]
        return np.concatenate(e)
    found = least_squares(misses, [-1270, -3880, -20, 2.80, -.095, -.02, 790, 27, 2.6, -22, -50.4, 14.6, -631, -3998, -452, -4000], x_scale=[20, 20, 5, .05, .03, .02, 50, 5, .2, 5, .3, .3, 10, 10, 10, 10], loss='soft_l1', max_nfev=300)
    q = found.x
    posts, bents = places(q)
    # Both numbers of a mark are wanted for the desk. The height of a post and of a pile is read off the line it stands on.
    picks = {name: (at, (u, float(np.interp(u, *np.transpose(RAIL))))) for name, at, u in posts}
    report = {('FF', name): np.array([seen(q, [at])[0][0]-u, 0]) for name, at, u in posts+bents}
    for name, at, row in zip(('near', 'far'), single(q), (NEAR_ROW, FAR_ROW)):
        for i, (a, b) in enumerate(zip(at, row)):
            picks[f'Pile in the water, {name} row, {i+1}'] = a, b
            report['FF', f'Pile in the water, {name} row, {i+1}'] = seen(q, [a])[0]-b
    print('   posts', round(q[8], 2), 'm apart, single piles', round(q[11], 2), 'm apart')
    report |= {('FF', f'Spokane Avenue at {p[0]}'): np.array([beside(q, p), 0]) for p in AVENUE}
    return q, picks, report, spread(found)[:7]


def left_out(p, where=LEFT_OUT):
    """What the camera makes of the marks that were not in its fit, in pixels."""
    return {k: [None if b is None else round(float(a-b), 1) for a, b in zip(project(p, [at], SIZE['FF'], (.5, .5))[0], pixel)] for k, (at, pixel) in where.items()}


def above(v, p):
    # The height of an eye over the ground of the model.
    z, *fall = GROUND[v]
    return p[2]-z-np.dot(fall, np.subtract(p[:2], GUESS[v][:2]))


def on(line, t):
    (a, b, side, z) = LINES[line]
    a, way = np.array(a, float), np.subtract(b, a)/np.hypot(*np.subtract(b, a))
    out = np.array([way[1], -way[0]])
    return [*(a+way*t+out*side), z]


def solve(group):
    views = GROUPS[group]
    known = {q['letter']: q for q in later_photographs.stored()}
    others = {v: known[v] for v in ('EV', 'EZ') if group == 'harbour'}
    names = sorted({k for v in (*views, *others) for k in PICKS.get(v, ())})
    start, free = np.array([POINTS[k][0] for k in names], float).reshape(-1, 3), np.array([(POINTS[k][1], POINTS[k][1], POINTS[k][2]) for k in names], float).reshape(-1, 3)
    along = [(v, *mark) for v in views for mark in ALONG.get(v, ())]

    def old(q, at):
        c = (np.asarray(at)-q['cam'])@np.array(q['axes']).T
        w, h = q['size']
        f = w/2/np.tan(np.radians(q['fov'])/2)
        return np.c_[w/2+f*c[:, 0]/c[:, 2], h/2-f*c[:, 1]/c[:, 2]]

    def split(q):
        n = 7*len(views)
        return dict(zip(views, q[:n].reshape(-1, 7))), q[n:n+3*len(names)].reshape(-1, 3), q[n+3*len(names):]

    def misses(q, report=None):
        eyes, at, ways = split(q)
        out = []
        for v in (*views, *others):
            marks = PICKS.get(v, {})
            if marks:
                place = at[[names.index(k) for k in marks]]
                for k, (a, b, *blur), (x, y) in zip(marks, marks.values(), old(others[v], place) if v in others else project(eyes[v], place, SIZE[v], (.5, .5))):
                    e = np.array([x-a, 0 if b is None else y-b])
                    if report is not None:
                        report[v, k] = e
                    out.append(e/(blur or [1])[0]*[1, .25 if 'wharf' in k or 'end of the map' in k else 1])
        for t, (v, line, _, at_, good) in zip(ways, along):
            e = project(eyes[v], [on(line, t)], SIZE[v], (.5, .5))[0]-at_
            if report is not None:
                report[v, f'{line} at {at_[0]}'] = e
            out.append(e/good)
        if report is not None:
            return report
        out += [((at-start)/free).ravel()]
        for v, p in eyes.items():
            height, lens, loose = STANDS[v]
            out.append([p[5]/.02, (p[6]-lens)/loose] + ([(above(v, p)-1.7)/height] if height else []))
        P = dict(zip(names, at))
        same = lambda *k: [(P[a][2]-P[b][2])/.2 for a, b in zip(k, k[1:])]
        if group == 'harbour':
            e = 'Grain elevator, '
            for side in ('left', 'right'):
                out.append((P[f'{e}roof, {side}']-P[f'{e}foot, {side}'])[:2]/.3)
            out.append(same(e+'roof, left', e+'roof, right'))
        return np.nan_to_num(np.concatenate([np.ravel(o) for o in out]), nan=1e3)

    scale = np.r_[np.tile([20, 20, 5, .05, .03, .02, 50], len(views)), np.full(start.size, 5.), np.full(len(along), 50.)]
    found = least_squares(misses, np.r_[np.array([GUESS[v] for v in views], float).ravel(), start.ravel(), [m[2] for m in along]], x_scale=scale, loss='soft_l1', max_nfev=120)
    eyes, at, ways = split(found.x)
    places = dict(zip(names, at))
    picks = {v: {k: (places[k], mark[:2]) for k, mark in PICKS.get(v, {}).items() if mark[1] is not None} for v in views}
    words = dict(grant='Grant Street, west side', grant2='Grant Street, west side')
    count = {}
    for t, (v, line, _, at_, _) in zip(ways, along):
        count[v, line] = count.get((v, line), 0)+1
        picks[v][f'{words[line]}, {count[v, line]}'] = (on(line, t), at_)
    return eyes, places, picks, misses(found.x, {}), spread(found)[:7*len(views)].reshape(-1, 7)


def main(folder=None, only=None):
    stored = {q['letter']: q for q in later_photographs.stored()}
    every = {}
    for group in ([only] if only else ['canal', *GROUPS, 'spokane']):
        centre = None
        if group == 'canal':
            p, centre, marks, report, dev = brewery()
            eyes, places, picks, dev = dict(FC=p), {k: at for k, (at, _) in marks.items()}, dict(FC=marks), [dev]
        elif group == 'spokane':
            p, marks, report, dev = avenue()
            eyes, places, picks, dev = dict(FF=p), {}, dict(FF=marks), [dev]
            print('FF, not in the fit:', left_out(p))
        else:
            eyes, places, picks, report, dev = solve(group)
        every |= {v: (eyes[v], places) for v in eyes}
        for (v, p), d in zip(eyes.items(), dev):
            print(v, 'x y z', p[:3].round(1), '±', d[:3].round(1), *(('above the ground', round(float(above(v, p)), 1)) if v in GROUND else ()), 'yaw tilt roll', p[3:6].round(4), 'lens', round(float(np.degrees(2*np.arctan(SIZE[v][0]/2/p[6]))), 1))
            off = {k: e for (w, k), e in report.items() if w == v}
            size = np.array([np.hypot(*e) for e in off.values()])
            print(f'   {len(off)} marks, half within {np.median(size):.1f} px, worst {size.max():.1f}', {k: e.round(1).tolist() for k, e in off.items() if np.hypot(*e) > 2})
            if folder or only:
                row = entry(v, p, picks[v], SIZE[v], SOURCE[v], FIRST[v], centre, **WORDS[v])
                stored[v] = row | dict(size=list(SIZE[v]))
                print('  ', row['rms'], 'px at 900 wide')
                if not folder:
                    continue
                with Image.open(Path(folder)/f'{v}.jpg') as im:
                    assert im.size == SIZE[v], im.size
                    im = im.convert('RGB')
                    im.save(PUBLIC/f'survey/later/{v}.jpg', quality=90, optimize=True)
                    im.thumbnail((248, 170))
                    im.save(PUBLIC/f'survey/thumb/{v}.jpg', quality=78)
        for k, at in places.items():
            print(f'   {k:44}', np.round(at, 1))
    if folder or only:
        later_photographs.write(list(stored.values()))
        later_photographs.recaption()
    return every


if __name__ == '__main__':
    main(*{'--write': (sys.argv[2:3] or [None])[:1], '--row': [None, *sys.argv[2:3]]}.get(sys.argv[1] if sys.argv[1:] else '', ()))
