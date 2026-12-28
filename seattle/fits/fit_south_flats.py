"""The cameras of six pictures of the flats and trestles south of the town, ES to EX, of 1898 to 1903.

    python3 -m seattle.fits.fit_south_flats                    prints the cameras, the points and the errors
    python3 -m seattle.fits.fit_south_flats --write FOLDER     puts them into data/later/photographs.json too,
                                                               with their scans from ES.jpg to EX.jpg in FOLDER

Run it after fit_beacon_frames. There are three groups, each solved by itself:

canal     ES, ET and EU, Semple's South Canal trestle and the Bay View Brewery. ES looks along Grant Street to the
          town and has the scale from it, and the others hang on the buildings that they share with it.
harbour   EV and EW, two wide views over the flats to Duwamish Head. They hang on the grain elevator and the huts
          on their islands, which EL and EP show too, and EW on the ruined sawmill of Grant Street.
spokane   EX, where Spokane Avenue leaves Grant Street.

EV and EW are held loosely to the ground of the model. The others are not. South of the brewery that ground is of
today, after the canal, the streets and the freeway were cut into the hill. See docs/research/south-flats.md.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.optimize import least_squares

from seattle.free_camera import entry, project, spread
from seattle.paths import PUBLIC
from seattle.tools import later_photographs

SIZE = dict(ES=(768, 627), ET=(768, 713), EU=(768, 665), EV=(768, 432), EW=(768, 305), EX=(700, 548))
DECK = -50.6
# The west side of Grant Street and the middle of Spokane Avenue, as points and ways on the map of the model.
LINES = dict(grant=((-669, -2860), (-1214, -3703), 6.85, DECK), grant2=((-1390, -3795), (-1541.3, -4042.4), 6.85, -49.8),
             bents=((-1390, -3795), (-1541.3, -4042.4), -6.85, -51.5), spokane=((-1480, -3870), (-3376, -2680), 0, DECK))
# A point: its first place, and how far it may go in x and y and in z.
POINTS = {
    'Court house, tip of the dome': ((316.583, -840.042, 77.184), 1.5, 1.5), 'Central School, north tower': ((221.939, -257.162, 52.655), 3, 3),
    'Slaughterhouse, stack': ((-788.1, -2813.6, -33), 6, 20), 'Slaughterhouse, west end of the wharf': ((-793, -2808.3, DECK), 12, 5), 'Grant Street at the end of the map': ((-669, -2860, DECK), 4, 5),
    'White store, roof, south west': ((-1155, -3582, -43.6), 80, 15), 'White store, roof, south east': ((-1149, -3586, -43.6), 80, 15), 'White store, roof, north west': ((-1148, -3572, -43.6), 80, 15),
    'White store, roof, north east': ((-1140, -3570, -43.6), 80, 15), 'White store, foot, south west': ((-1155, -3582, -50.9), 80, 15), 'White store, foot, south east': ((-1149, -3586, -50.9), 80, 15),
    'Brewery tower, eave, west': ((-1091, -3540, -36), 80, 15), 'Brewery tower, eave, south': ((-1082, -3547, -36), 80, 15), 'Brewery tower, eave, east': ((-1075, -3537, -36), 80, 15),
    'Brewery tower, cupola': ((-1068, -3499, -29), 80, 15), 'Ice house, upper eave, west': ((-1116, -3583, -41), 80, 15), 'Ice house, upper eave, south': ((-1110, -3588, -41), 80, 15),
    'Ice house, upper eave, east': ((-1105, -3581, -41), 80, 15), 'Brewery, main block, south west': ((-1099, -3590, -38.5), 80, 15), 'Brewery, main block, foot, south west': ((-1099, -3590, -50.5), 80, 1),
    'Duwamish Head': ((-4080.9, 857.8, -55), 15, 3), 'Grain elevator, roof, left': ((-1535, -1291, -22), 80, 8), 'Grain elevator, roof, right': ((-1480, -1271, -22), 80, 8),
    'Grain elevator, foot, left': ((-1535, -1291, -53), 80, 1.5), 'Grain elevator, foot, right': ((-1480, -1271, -53), 80, 1.5), 'Hut on the near island': ((-2022, -1157, -50), 300, 4),
    'Hut on the far island': ((-2604, -957, -50), 300, 4), 'West Seattle elevator': ((-4231, -445, -33), 600, 10), 'White house by the West Seattle elevator': ((-3915, -355, -45), 600, 8),
    'Ruined sawmill, ridge, west end': ((-418.2, -1798.2, -41.4), .7, .7), 'Two stacks by the bay, left': ((-800, -1100, -30), 400, 20), 'Two stacks by the bay, right': ((-790, -1090, -30), 400, 20),
}
# What the marks say, in pixels of the scans. None is a height that cannot be read. The third number is how blurred it is.
PICKS = dict(
    ES={'Court house, tip of the dome': (578.7, 216.5), 'Central School, north tower': (484, 229.5, 1.5), 'Slaughterhouse, stack': (581.5, None), 'Slaughterhouse, west end of the wharf': (571.5, 272, 3),
        'Grant Street at the end of the map': (694, 275, 3), 'White store, roof, south west': (620.5, 442), 'White store, roof, north west': (628.6, 399.4)},
    ET={'White store, roof, south west': (405.6, 434.2), 'White store, roof, south east': (437, 436), 'White store, roof, north east': (477, 420.3), 'White store, foot, south west': (406.4, 468.9, 1.5),
        'White store, foot, south east': (437.5, 474.4), 'Brewery tower, eave, west': (664.2, 365.3), 'Brewery tower, eave, south': (711.4, 368), 'Brewery tower, eave, east': (725.8, 363.3),
        'Brewery tower, cupola': (702.2, 325.3), 'Ice house, upper eave, west': (605.6, 416.7), 'Ice house, upper eave, south': (640.6, 421.7), 'Ice house, upper eave, east': (657.8, 415.6),
        'Brewery, main block, south west': (703, 409.2), 'Brewery, main block, foot, south west': (701, 503.6, 1.5)},
    EU={'Court house, tip of the dome': (741.5, 236), 'Brewery tower, cupola': (636, 302), 'Brewery tower, eave, west': (618.9, 326.4), 'Brewery tower, eave, south': (648, 326.8),
        'Ice house, upper eave, west': (592.5, 349.2), 'Ice house, upper eave, south': (612, 350.8), 'Ice house, upper eave, east': (618, 348.6), 'Brewery, main block, south west': (648, 343.5)},
    EL={'Grain elevator, roof, left': (95, 214), 'Grain elevator, roof, right': (129.5, 213), 'Grain elevator, foot, left': (95, 235.5), 'Grain elevator, foot, right': (129.5, 235.5),
        'Two stacks by the bay, left': (218.9, 224), 'Two stacks by the bay, right': (228, 225.5)},
    EP={'Grain elevator, roof, left': (150.6, 233.5), 'Grain elevator, roof, right': (165, 233), 'Hut on the near island': (116, 234, 1.5), 'Hut on the far island': (98, None, 1.5),
        'West Seattle elevator': (66, None, 1.5), 'White house by the West Seattle elevator': (93.5, None, 1.5)},
    EV={'Duwamish Head': (423, 130), 'Grain elevator, roof, left': (461.5, 154.5), 'Grain elevator, roof, right': (498, 154.5), 'Grain elevator, foot, left': (461.5, 172), 'Hut on the near island': (315, 155, 1.5),
        'Hut on the far island': (215, 156, 1.5), 'West Seattle elevator': (104.6, None, 1.5), 'White house by the West Seattle elevator': (168.5, None, 1.5), 'Two stacks by the bay, left': (635.5, 170),
        'Two stacks by the bay, right': (644.3, 169.5)},
    EW={'Duwamish Head': (202, 190), 'Grain elevator, roof, left': (224, 204.5), 'Grain elevator, roof, right': (251, 204.5), 'Hut on the near island': (112.3, 208.5, 1.5), 'Hut on the far island': (32, 211, 1.5),
        'Ruined sawmill, ridge, west end': (698.5, 269.5)},
)
# Marks anywhere along a line: the first guess of the way along it in metres, the pixel, and how good it is.
ALONG = dict(
    ES=(('grant', 500, (690, 322), 2), ('grant', 600, (706, 349), 2), ('grant', 700, (728, 385), 2)), ET=(('grant', 800, (560.6, 425.8), 2), ('grant', 750, (612, 404), 2), ('grant', 700, (663.3, 382.8), 2)),
    EX=(('grant2', 250, (20, 340), 2), ('grant2', 100, (175, 344), 2), ('grant2', 50, (350, 347), 2), ('grant2', 0, (600, 352), 2), ('spokane', 450, (385, 238), 2), ('spokane', 240, (340, 254), 3), ('spokane', 140, (300, 273), 4)),
)
GROUPS = dict(canal=('ES', 'ET', 'EU'), harbour=('EV', 'EW'), spokane=('EX',))
GUESS = dict(ES=(-1177, -3619, -35, 1.283, -.065, 0, 938), ET=(-1159, -3762, -10, 1.568, -.1, 0, 925), EU=(-1216, -3885, -12, 1.467, -.07, 0, 939), EV=(-50, -2650, 45, 2.45, -.08, 0, 1420),
             EW=(-82, -2588, 37.5, 2.26, .02, 0, 1052), EX=(-1275, -3920, -20, 2.73, -.09, 0, 890))
# The ground of the model about each first place, its height there and its fall in x and y.
GROUND = dict(ET=(-45.95, .127, -.148), EU=(-36.07, .098, -.074), EV=(40.46, .054, -.029), EW=(35.69, .095, -.043), EX=(-40.05, .13, -.03))
# How far the eye may be from 1.7 m above that ground, or None where it is not held, and the lens in pixels with its error.
STANDS = dict(ES=(None, 930, 60), ET=(None, 930, 60), EU=(None, 930, 60), EV=(2.5, 1400, 400), EW=(2.5, 1000, 400), EX=(None, 890, 150))
UW = 'https://digitalcollections.lib.washington.edu/digital/collection/'
SOURCE = dict(ES=UW+'curtis/id/167', ET=UW+'curtis/id/137', EU=UW+'seattle/id/956', EV=UW+'curtis/id/1496', EW=UW+'kiehl/id/569', EX=UW+'imlsmohai/id/6104')
FIRST = dict(ES=-3301, ET=-3401, EU=-3501, EV=-3601, EW=-3701, EX=-3801)
WORDS = dict(
    ES=dict(title='South Canal · Grant Street and the town from the trestle', dated='1901', library='Asahel Curtis 1771, University of Washington Libraries, PH Coll 482',
            notes='Asahel Curtis stood on the trestle that Eugene Semple built for his canal through Beacon Hill, and looked along Grant Street to the court house on First Hill. The trestle runs out to the left, and a fill '
                  'of sand lies between it and the street. The white store in front stood opposite the Bay View Brewery. The slaughterhouse of Frye and Bruhn smokes at the far end of the bridge.'),
    ET=dict(title='South Canal · the trestle and the Bay View Brewery', dated='1901', library='Asahel Curtis, University of Washington Libraries, PH Coll 482',
            notes='The trestle crosses over Grant Street from the foot of the hill and turns north along the flats. It carried the earth that was washed out of the hill. The brewery is at the right, with a square tower '
                  'and a cupola that Koch does not draw in 1890. ES was taken from the trestle in the middle of this picture.'),
    EU=dict(title='South Canal · the brewery and the flats from the hill', dated='1901', library='Mrs. Frederick Swanstrom Collection, University of Washington Libraries, PH Coll 1177',
            notes='The second part of a panorama. The brewery stands at the right, with the main block of brick behind the white tower. The trestle of the canal shows between the trees. The photographer is not known.'),
    EV=dict(title='Beacon Hill · the flats and Duwamish Head', dated='about 1901', library='Asahel Curtis 3022, University of Washington Libraries, PH Coll 482',
            notes='West Seattle lies across the water, with its grain elevator at the left. The white elevator in the middle stands at the end of the mills south of the town. Rows of piles mark lots that were still under '
                  'water. The place of the camera is good to some 80 metres.'),
    EW=dict(title='Beacon Hill · a panorama of the harbor', dated='about 1900', library='Ambrose Kiehl, University of Washington Libraries, PH Coll 574',
            notes='Ambrose Kiehl caught the harbor against the light. The dark roof at the lower right is the ruined sawmill on the spit beside Grant Street. The library gives 1898 to 1916. The flats are still open here, '
                  'which puts the picture near the first of these years.'),
    EX=dict(title='Spokane Avenue and Grant Street on their trestles', dated='about 1903', library='Webster & Stevens 6528, MOHAI 1983.10.7767',
            notes='Grant Street crosses in front, the Airport Way of today. Spokane Avenue leaves it for West Seattle, and a railroad on its own trestle comes in beside it. Both pass the Seattle Box Works. The place of the '
                  'camera is good to some 40 metres.'),
)


def above(v, p):
    # The height of an eye over the ground of the model.
    z, *fall = GROUND[v]
    return p[2]-z-np.dot(fall, np.subtract(p[:2], GUESS[v][:2]))


def on(line, t):
    (a, b, side, z) = LINES[line]
    a, way = np.array(a, float), np.subtract(b, a)/np.hypot(*np.subtract(b, a))
    out = np.array([way[1], -way[0]]) if way[1] < 0 and line != 'spokane' else np.zeros(2)
    return [*(a+way*t+out*side), z]


def solve(group):
    views = GROUPS[group]
    known = {q['letter']: q for q in later_photographs.stored()}
    others = {v: known[v] for v in ('EL', 'EP') if group == 'harbour'}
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
        if group == 'canal':
            r, t, i = 'White store, roof, ', 'Brewery tower, eave, ', 'Ice house, upper eave, '
            for side in ('south west', 'south east'):
                out.append((P[r+side]-P[f'White store, foot, {side}'])[:2]/.2)
            out += [same(r+'south west', r+'south east', r+'north east'), same(r+'south west', r+'north west'), same(t+'west', t+'south', t+'east'), same(i+'west', i+'south', i+'east'),
                    same('White store, foot, south west', 'White store, foot, south east')]
            out.append((P['Brewery, main block, south west']-P['Brewery, main block, foot, south west'])[:2]/.2)
            # Two storeys and a parapet make 7.4 m, and the store stands square to the street.
            out.append([(P['White store, foot, south west'][2]+50.8)/.4, (P[r+'south west'][2]-P['White store, foot, south west'][2]-7.4)/.4])
            way = np.subtract(*LINES['grant'][1::-1])/np.hypot(*np.subtract(*LINES['grant'][1::-1]))
            out.append([(P[r+'north east']-P[r+'south east'])[:2]@[-way[1], way[0]], (P[r+'south west']-P[r+'south east'])[:2]@way])
            for k in (t, i):
                a, b = (P[k+'west']-P[k+'south'])[:2], (P[k+'east']-P[k+'south'])[:2]
                out.append([a@b/(np.hypot(*a)*np.hypot(*b)+.1)/.05])
        elif group == 'harbour':
            e = 'Grain elevator, '
            for side in ('left', 'right'):
                out.append((P[f'{e}roof, {side}']-P[f'{e}foot, {side}'])[:2]/.3)
            out.append(same(e+'roof, left', e+'roof, right'))
        else:
            p = eyes['EX']
            far = np.r_[p[:2]+np.subtract(*LINES['spokane'][1::-1])*15, p[2]]
            u, v = project(p, [far], SIZE['EX'], (.5, .5))[0]
            # Spokane Avenue runs to the horizon, its end on Grant Street is on the map, and bents of piles stand 4.9 m apart.
            j = project(p, [on('grant2', ways[1]+1)], SIZE['EX'], (.5, .5))[0]
            bents = project(p, [on('bents', ways[3]+k) for k in (20, 24.9)], SIZE['EX'], (.5, .5))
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
    for group in GROUPS:
        eyes, places, picks, report, dev = solve(group)
        every |= {v: (eyes[v], places) for v in eyes}
        for (v, p), d in zip(eyes.items(), dev):
            print(v, 'x y z', p[:3].round(1), '±', d[:3].round(1), *(('above the ground', round(float(above(v, p)), 1)) if v in GROUND else ()), 'yaw tilt roll', p[3:6].round(4), 'lens', round(float(np.degrees(2*np.arctan(SIZE[v][0]/2/p[6]))), 1))
            off = {k: e for (w, k), e in report.items() if w == v}
            size = np.array([np.hypot(*e) for e in off.values()])
            print(f'   {len(off)} marks, half within {np.median(size):.1f} px, worst {size.max():.1f}', {k: e.round(1).tolist() for k, e in off.items() if np.hypot(*e) > 2})
            if folder:
                row = entry(v, p, picks[v], SIZE[v], SOURCE[v], FIRST[v], **WORDS[v])
                stored[v] = row | dict(size=list(SIZE[v]))
                print('  ', row['rms'], 'px at 900 wide')
                with Image.open(Path(folder)/f'{v}.jpg') as im:
                    assert im.size == SIZE[v], im.size
                    im = im.convert('RGB')
                    im.save(PUBLIC/f'survey/later/{v}.jpg', quality=90, optimize=True)
                    im.thumbnail((248, 170))
                    im.save(PUBLIC/f'survey/thumb/{v}.jpg', quality=78)
        for k, at in places.items():
            print(f'   {k:44}', at.round(1))
    if folder:
        later_photographs.write(list(stored.values()))
        later_photographs.recaption()
    return every


if __name__ == '__main__':
    main(sys.argv[2] if sys.argv[1:2] == ['--write'] else None)
