"""The cameras of four pictures of the flats and trestles south of the town, FC to FF, of about 1900 to 1903.

    python3 -m seattle.fits.fit_south_flats                    prints the cameras, the points and the errors
    python3 -m seattle.fits.fit_south_flats --write FOLDER     puts them into data/later/photographs.json too,
                                                               with their scans from FC.jpg to FF.jpg in FOLDER

Run it after fit_bay_view and fit_beacon_frames. There are three groups, each solved by itself:

canal     FC, the Bay View Brewery and the flats from the hill. The buildings stay where fit_bay_view has them.
harbour   FD and FE, two wide views over the flats to Duwamish Head. They hang on the grain elevator and the huts
          on their islands, which EV and EZ show too, and FE on the ruined sawmill of Grant Street.
spokane   FF, where Spokane Avenue leaves Grant Street.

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
DECK = -50.6
# The west side of Grant Street and the middle of Spokane Avenue, as points and ways on the map of the model.
LINES = dict(grant2=((-1390, -3795), (-1541.3, -4042.4), 6.85, -49.8),
             bents=((-1390, -3795), (-1541.3, -4042.4), -6.85, -51.5), spokane=((-1480, -3870), (-3376, -2680), 0, DECK))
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
# Marks anywhere along a line: the first guess of the way along it in metres, the pixel, and how good it is.
ALONG = dict(
    FF=(('grant2', 250, (20, 340), 2), ('grant2', 100, (175, 344), 2), ('grant2', 50, (350, 347), 2), ('grant2', 0, (600, 352), 2), ('spokane', 450, (385, 238), 2), ('spokane', 240, (340, 254), 3), ('spokane', 140, (300, 273), 4)),
)
GROUPS = dict(harbour=('FD', 'FE'), spokane=('FF',))
GUESS = dict(FD=(-50, -2650, 45, 2.45, -.08, 0, 1420),
             FE=(-82, -2588, 37.5, 2.26, .02, 0, 1052), FF=(-1275, -3920, -20, 2.73, -.09, 0, 890))
# The ground of the model about each first place, its height there and its fall in x and y.
GROUND = dict(FD=(40.46, .054, -.029), FE=(35.69, .095, -.043), FF=(-40.05, .13, -.03))
# How far the eye may be from 1.7 m above that ground, or None where it is not held, and the lens in pixels with its error.
STANDS = dict(FD=(2.5, 1400, 400), FE=(2.5, 1000, 400), FF=(None, 890, 150))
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
            notes='Grant Street crosses in front, the Airport Way of today. Spokane Avenue leaves it for West Seattle, and a railroad on its own trestle comes in beside it. Both pass the Seattle Box Works. The place of the '
                  'camera is good to some 40 metres.'),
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


def above(v, p):
    # The height of an eye over the ground of the model.
    z, *fall = GROUND[v]
    return p[2]-z-np.dot(fall, np.subtract(p[:2], GUESS[v][:2]))


def on(line, t):
    (a, b, side, z) = LINES[line]
    a, way = np.array(a, float), np.subtract(b, a)/np.hypot(*np.subtract(b, a))
    out = np.array([way[1], -way[0]]) if line != 'spokane' else np.zeros(2)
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
        else:
            p = eyes['FF']
            far = np.r_[p[:2]+np.subtract(*LINES['spokane'][1::-1])*15, p[2]]
            u, v = project(p, [far], SIZE['FF'], (.5, .5))[0]
            # Spokane Avenue runs to the horizon, its end on Grant Street is on the map, and bents of piles stand 4.9 m apart.
            j = project(p, [on('grant2', ways[1]+1)], SIZE['FF'], (.5, .5))[0]
            bents = project(p, [on('bents', ways[3]+k) for k in (20, 24.9)], SIZE['FF'], (.5, .5))
            out.append([(u-478)/10, (v-193)/3, (np.dot(np.subtract(on('grant2', ways[1])[:2], (-1452, -3897)), (-.522, -.853)))/12, *(j-(178, 347))/4, (np.hypot(*(bents[1]-bents[0]))-27.5)/2.2])
        return np.nan_to_num(np.concatenate([np.ravel(o) for o in out]), nan=1e3)

    scale = np.r_[np.tile([20, 20, 5, .05, .03, .02, 50], len(views)), np.full(start.size, 5.), np.full(len(along), 50.)]
    found = least_squares(misses, np.r_[np.array([GUESS[v] for v in views], float).ravel(), start.ravel(), [m[2] for m in along]], x_scale=scale, loss='soft_l1', max_nfev=120)
    eyes, at, ways = split(found.x)
    places = dict(zip(names, at))
    picks = {v: {k: (places[k], mark[:2]) for k, mark in PICKS.get(v, {}).items() if mark[1] is not None} for v in views}
    words = dict(grant='Grant Street, west side', grant2='Grant Street, west side', spokane='Spokane Avenue, middle')
    count = {}
    for t, (v, line, _, at_, _) in zip(ways, along):
        count[v, line] = count.get((v, line), 0)+1
        picks[v][f'{words[line]}, {count[v, line]}'] = (on(line, t), at_)
    return eyes, places, picks, misses(found.x, {}), spread(found)[:7*len(views)].reshape(-1, 7)


def main(folder=None):
    stored = {q['letter']: q for q in later_photographs.stored()}
    every = {}
    for group in ('canal', *GROUPS):
        centre = None
        if group == 'canal':
            p, centre, marks, report, dev = brewery()
            eyes, places, picks, dev = dict(FC=p), {k: at for k, (at, _) in marks.items()}, dict(FC=marks), [dev]
        else:
            eyes, places, picks, report, dev = solve(group)
        every |= {v: (eyes[v], places) for v in eyes}
        for (v, p), d in zip(eyes.items(), dev):
            print(v, 'x y z', p[:3].round(1), '±', d[:3].round(1), *(('above the ground', round(float(above(v, p)), 1)) if v in GROUND else ()), 'yaw tilt roll', p[3:6].round(4), 'lens', round(float(np.degrees(2*np.arctan(SIZE[v][0]/2/p[6]))), 1))
            off = {k: e for (w, k), e in report.items() if w == v}
            size = np.array([np.hypot(*e) for e in off.values()])
            print(f'   {len(off)} marks, half within {np.median(size):.1f} px, worst {size.max():.1f}', {k: e.round(1).tolist() for k, e in off.items() if np.hypot(*e) > 2})
            if folder:
                row = entry(v, p, picks[v], SIZE[v], SOURCE[v], FIRST[v], centre, **WORDS[v])
                stored[v] = row | dict(size=list(SIZE[v]))
                print('  ', row['rms'], 'px at 900 wide')
                with Image.open(Path(folder)/f'{v}.jpg') as im:
                    assert im.size == SIZE[v], im.size
                    im = im.convert('RGB')
                    im.save(PUBLIC/f'survey/later/{v}.jpg', quality=90, optimize=True)
                    im.thumbnail((248, 170))
                    im.save(PUBLIC/f'survey/thumb/{v}.jpg', quality=78)
        for k, at in places.items():
            print(f'   {k:44}', np.round(at, 1))
    if folder:
        later_photographs.write(list(stored.values()))
        later_photographs.recaption()
    return every


if __name__ == '__main__':
    main(sys.argv[2] if sys.argv[1:2] == ['--write'] else None)
