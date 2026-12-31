"""Denny Hall of the university: its place and height, the camera of DL in its belfry, and four photographs of it.

    python3 -m seattle.fits.fit_denny_hall_uw            the hall in DL, and the cameras of LE, LF, LG and LH
    python3 -m seattle.fits.fit_denny_hall_uw belfry     the same, and the camera of DL in the walk
    python3 -m seattle.fits.fit_denny_hall_uw FOLDER     the same, and the entries of the four in the walk

fit_denny_hall.py is about another building, the dining hall of the Hotel Denny.

The plan and the heights are those of the sheets of the architect, Charles W. Saunders, of 19 April 1894. All lengths of
the building are pixels of the scan of the front (UW Libraries, ac 1300): u from the middle of the front to the right,
v into the building from the front wall of its two ends, z up from the main floor. The model in
src/later/landmarks/denny-hall.js uses the same.

The hall still stands. Its place, its direction and its size are those of its outline in OpenStreetMap (way 30861157). The outline is
75.4 m long over the round ends, where the sheet at an eighth of an inch to the foot would have 77.1.

DL looks south-west from the belfry over the chimneys of the hall itself. fit_brooklyn_1908.py had its camera 20 m too far north-east,
from a place of the hall that was wrong by 18 m. It also had Lake Union flat, but the walk lowers it by the curve of the earth, 1.7 m
at the bridge. Here the chimneys hold the camera to the hall, and the shores and the three houses in the atlas of 1908 turn it. The skyline
and the bridge are left out, since their places came from the old camera. The lens comes out shorter by a fifteenth, and the houses
of the atlas fall where the picture has them, sideways to 1 to 9 pixels. Their feet come out some 8 pixels low, or 2 m. The ground there
was perhaps higher then. The bridge was not solved again: its span is some 7 pixels to the left in the walk and its deck stands 1.7 m too high
over the lake. A wider print of the same negative (UW seattle 1369) has a chimney more on
the left. DL is a piece of it, and the lens is taken to have pointed at the middle of that print. The height of the main floor
comes out of this too.

FOLDER holds the scans of the University of Washington as seattle-4600.jpg, uwcampus-1438.jpg, seattle-4599.jpg and
peiser-3.jpg."""
import json
import sys
from math import cos, degrees, radians, sin
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares

from seattle.fits import fit_brooklyn as first
from seattle.fits.fit_brooklyn_1908 import EDGES, WORDS as OLD
from seattle.free_camera import entry, project, spread
from seattle.paths import DATA, PUBLIC

# ---- how the hall stands in the scene
SHEET = .0178                         # metres to a pixel of the sheet, as in src/later/styles.js
MIDDLE = 586                          # v of the ridge and of the belfry
GROUND = -137                         # z of the ground before the front
BELFRY, TURN = (4628.9, 3703.5), 12.0  # x and y of the belfry, and degrees of the front to the left of the x axis
FLOOR = 3.9                           # height of the main floor in the scene


def scene(points, turn=TURN, floor=FLOOR):
    """Places of the sheet in metres of the scene."""
    u, v, z = np.atleast_2d(np.asarray(points, float)).T*SHEET
    v = v-MIDDLE*SHEET
    c, s = cos(radians(turn)), sin(radians(turn))
    return np.c_[BELFRY[0]+u*c-v*s, BELFRY[1]+u*s+v*c, floor+z]


def camera(q):
    """A camera of the sheet in the scene."""
    return np.r_[scene(q[:3])[0], q[3]+radians(TURN), q[4:6], q[6]]


# ---- DL. Corners of the chimney tops: the far left, far right, near right and near left of each.
SIZE_DL, LENS = np.array((850, 549)), np.array((308.6, 207))
TOPS = [(63.75, 478.75), (158.75, 478), (156.75, 496.75), (58, 497.5), (335.75, 478.75), (430, 478.75), (436.75, 497), (338.75, 497),
        (509.25, 480), (777, 480), (828.75, 515), (535, 517)]
FINIAL = 249.25
# The houses of the atlas, and how well their corners are known in pixels, across and up.
HOUSES = {'farmhouse': (5, 10), 'italianate': (5, 10), 'hipped': (6, 10)}


def tops(q):
    over, up, narrow, u0, u1, v0, v1, high = q
    rows = []
    for a, b in ((418-narrow, 496-narrow), (682+narrow, 760+narrow)):
        rows += [(-1496-over, a-over, 1106+up), (-1496-over, b+over, 1106+up), (-1432+over, b+over, 1106+up), (-1432+over, a-over, 1106+up)]
    return np.array(rows+[(u0, v0, high), (u0, v1, high), (u1, v1, high), (u1, v0, high), (-1494, 589, 1026)], float)


def from_belfry(ground):
    """The camera of DL, its marks, the turn of the hall and the height of its floor."""
    e = next(p for p in json.loads((DATA/'later/photographs.json').read_text())['photos'] if p['letter'] == 'DL')
    marks = {m['name']: (np.array(m['xyz']), np.array(m['obs'])*SIZE_DL, np.array(next(b for a, b in HOUSES.items() if m['name'].startswith(a))))
             for m in e['marks'] if m['name'].startswith(tuple(HOUSES))}
    at, seen, good = (np.array([m[k] for m in marks.values()]) for k in range(3))
    guess = np.array([(5, 4), (0, 6), (0, 5), (-916, 10), (-840, 10), (730, 15), (912, 15), (1233, 6), (TURN, .6), (FLOOR, .3)])
    line, pick = first.shores()
    line[:, 2] -= (line[:, :2]**2).sum(1)/first.BEND
    first.SIZE = first.SIZE | dict(DL=tuple(2*LENS))  # so that its middle is where the lens points

    def misses(q):
        p = q[:7]
        near = project(p, scene(tops(q[7:15]), *q[15:]), 2*LENS)-[*TOPS, (FINIAL, 0)]
        near[-1, 1] = 0
        shore = [np.nan_to_num(first.crossing(p, line, pick[k], [u for u, _ in row])[1]-[v for _, v in row], nan=60)/2 for k, (row, _) in EDGES.items()]
        return np.r_[near.ravel(), ((project(p, at, 2*LENS)-seen)/good).ravel(), *shore, (q[7:]-guess[:, 0])/guess[:, 1], p[5]/.02]
    r = least_squares(misses, [*BELFRY, 29, radians(-170), -.05, 0, 1520, *guess[:, 0]], x_scale=[1, 1, 1, .02, .02, .02, 50, *guess[:, 1]], loss='soft_l1', max_nfev=300)
    p = r.x[:7]
    shore = {f'{words} {i+1}': (a, b) for k, (row, words) in EDGES.items() for i, (a, b) in enumerate(zip(first.crossing(p, line, pick[k], [u for u, _ in row])[0], row))}
    return r, shore | {n: m[:2] for n, m in marks.items()}, misses(r.x)[:26].reshape(-1, 2)


# ---- the photographs. 'x' stands for a depth the sheets do not give; it is solved with the camera.
def on(points, origin=(0, 0), scale=1.):
    return [(p, (origin[0]+x*scale, origin[1]+y*scale)) for p, (x, y) in points]


A, B = ((330, 320), 1/2.1), ((980, 440), .5)
PHOTOS = dict(
    LE=dict(size=(1984, 1616), first=[2985, -4498, -370, 2.02, .15, .02, 2319], free=dict(cone=-108, c=-152, g=-154, ap=283), loose=5, marks=[
        *on([((956, 0, 534), (165, 590)), ((956, 0, 361), (165, 755)), ((1378, 0, 361), (527, 738)), ((1378, 0, 534), (529, 566)), ((956, 0, 61), (157, 1040)),
             ((1378, 0, 61), (520, 1032)), ((1494, 0, 61), (632, 1040)), ((1494, 93, 534), (657, 583)), ((1494, 93, 361), (657, 752)), ((1494, 197, 361), (677, 755)),
             ((1494, 532, 531), (784, 650)), ((1494, 643, 463), (803, 710)), ((833, 261, 1233), (203, 52)), ((933, 261, 1233), (247, 47)), ((933, 484, 1233), (300, 83)),
             ((1396, 417, 1113), (710, 137)), ((1490, 417, 1113), (755, 135)), ((1716, 'ap', 61), (920, 1048)), ((1716, 'ap', 245), (920, 875))], *B),
        *on([((-128, 461, 1350), (893, 338)), ((128, 717, 1350), (1168, 378)), ((0, 589, 1824), (1046, 22)), ((-671, 'cone', 1069), (235, 500)), ((671, 'cone', 1069), (1246, 375)),
             ((-326, 'c', 529), (427, 925)), ((-326, 'c', 361), (423, 1080)), ((-150, 'c', 361), (545, 1074)), ((-88, 'c', 529), (605, 912)), ((87, 'c', 361), (728, 1066)),
             ((151, 'c', 529), (790, 900)), ((328, 'c', 361), (917, 1054)), ((248, 'g', 1050), (886, 408)), ((-248, 'g', 1050), (507, 462)), ((0, 'g', 1155), (700, 340))], *A),
        ((-1378, 0, 534), (235.6, 793.6)), ((-1378, 0, 61), (226.9, 975.9))]),
    LF=dict(size=(640, 440), first=[-313, -4402, -297, 1.499, .169, 0, 713], free=dict(t=-300, c=-157, g=-184, b=493), loose=3, marks=on(
        [((-1378, 0, 534), (241, 516)), ((-956, 0, 361), (409, 586)), ((-1378, 0, 61), (240, 709)), ((-956, 0, 61), (410, 709)), ((956, 0, 534), (1178, 523)),
         ((1378, 0, 361), (1334, 590)), ((956, 0, 61), (1180, 707)), ((1378, 0, 61), (1337, 708)), ((-711, 't', 534), (503, 490)), ((-611, 't', 361), (546, 568)),
         ((611, 't', 534), (1066, 496)), ((711, 't', 361), (1106, 570)), ((-326, 'c', 529), (671, 507)), ((-150, 'c', 361), (743, 578)), ((-88, 'c', 529), (770, 507)),
         ((87, 'c', 361), (839, 578)), ((151, 'c', 529), (866, 507)), ((328, 'c', 361), (934, 578)), ((-248, 'g', 1050), (703, 298)), ((248, 'g', 1050), (904, 301)),
         ((-128, 'b', 1365), (741, 266)), ((128, 'b', 1365), (831, 266)), ((0, 589, 1824), (783, 130)), ((-1494, 0, 592), (191, 486)), ((1494, 0, 592), (1382, 494))], scale=.4)),
    LG=dict(size=(1512, 1250), first=[5099, -996, -269, 2.681, .139, 0, 1680], free={}, loose=5, marks=on(
        [((1494, 93, 534), (503, 463)), ((1494, 197, 361), (562, 577)), ((1494, 93, 61), (498, 760)), ((1494, 197, 61), (557, 762)), ((1494, 532, 531), (755, 488)),
         ((1494, 643, 463), (807, 525)), ((1494, 533, 631), (752, 428)), ((1494, 645, 631), (812, 432)), ((0, 586, 1824), (527, 70)), ((671, -99, 1069), (285, 260)),
         ((-671, -99, 1069), (163, 405)), ((462, 2524, 534), (1338, 637)), ((462, 2628, 361), (1368, 707)), ((462, 2206, 361), (1231, 700)), ((462, 2310, 534), (1263, 628)),
         ((462, 2024, 361), (1168, 697)), ((462, 2524, 61), (1339, 830)), ((462, 2206, 61), (1231, 827)), ((1113, 0, 361), (366, 600)), ((1378, 0, 361), (427, 580)),
         ((1494, 417, 1106), (682, 157)), ((1494, 760, 1106), (875, 183))], (120, 170), 1/1.4)),
    LH=dict(size=(640, 538), first=[-4520, 4531, -111, -.706, .145, 0, 716], free={}, loose=3, marks=on(
        [((257, 2764, 534), (98, 366)), ((257, 2764, 61), (97, 545)), ((-257, 2764, 361), (173, 418)), ((-257, 2764, 61), (172, 542)), ((-462, 2628, 534), (264, 342)),
         ((-462, 2524, 61), (301, 542)), ((-462, 2310, 534), (382, 354)), ((-462, 2206, 61), (415, 544)), ((-462, 2128, 534), (441, 361)), ((-462, 1845, 61), (528, 546)),
         ((0, 2300, 1083), (302, 168)), ((0, 586, 1824), (773, 52)), ((-1141, 1222, 61), (888, 543)), ((-1193, 1222, 534), (901, 362)), ((-1494, 1067, 361), (1008, 420)),
         ((-1494, 963, 61), (1031, 540))], (20, 130), .4)),
)


def solve(name):
    p = PHOTOS[name]
    free, px = p['free'], np.array([m[1] for m in p['marks']])

    def places(q):
        s = dict(zip(free, q[7:]))
        return np.array([[s[c] if isinstance(c, str) else c for c in m[0]] for m in p['marks']], float)

    def off(q):
        return (project(q[:7], places(q), p['size'])-px).ravel()
    r = least_squares(off, [*p['first'], *free.values()], x_scale=[100, 100, 50, .1, .05, .02, 100]+[50]*len(free), loss='soft_l1', f_scale=p['loose'], max_nfev=400)
    return r, off(r.x).reshape(-1, 2), places(r.x), px


UW = 'https://digitalcollections.lib.washington.edu/digital/collection/'
SCANS = dict(LE='seattle-4600', LF='uwcampus-1438', LG='seattle-4599', LH='peiser-3')
WORDS = dict(
    LE=dict(title='Denny Hall from the east', dated='11 June 1898', library='UW Libraries, Seattle 4600',
            notes='The Administration Building of the State University, by Charles W. Saunders, three years after it opened. Students stand in the belfry. '
                  'The grass is not mown and there is no lawn yet. The model follows the sheets of the architect of 1894, and this photograph shows where the builders left them.'),
    LF=dict(title='The front of Denny Hall', dated='1895', library='UW Libraries, Campus Photographs 1438',
            notes='The new building from the south-east, with George Kinnear in a buggy before the steps. The note on its back says that Chas. D. Kinnear took it.'),
    LG=dict(title='Denny Hall from the north-east', dated='11 June 1898', library='UW Libraries, Seattle 4599',
            notes='The round end of the building with its glass roof, and the long wing behind. It was taken on the same day as LE.'),
    LH=dict(title='The back of Denny Hall', dated='1 May 1901', library='UW Libraries, Peiser 3',
            notes='Theodore Peiser stood north-west of the building, among firs of the old forest. The wing reaches towards him on the left.'),
)


def write(found, folder):
    """Pictures and entries of the walk."""
    from PIL import Image
    rows = []
    for k, (n, words) in enumerate(WORDS.items()):
        r, d, at, px = found[n]
        size = PHOTOS[n]['size']
        collection, number = SCANS[n].split('-')
        picks = {}
        for (place, _), a, b, e in zip(PHOTOS[n]['marks'], at, px, d):
            if not any(isinstance(c, str) for c in place):
                picks[f'corner {len(picks)+1}'] = (tuple(scene(a)[0]), tuple(b))
        q = entry(n, camera(r.x[:7]), picks, size=size, source=f'{UW}{collection}/id/{number}', first=-16801-100*k, **words)
        with Image.open(folder/f'{SCANS[n]}.jpg') as im:
            im = im.convert('RGB').crop((0, 0, *size))
            im.thumbnail((1500, 1500))
            im.save(PUBLIC/f'survey/later/{n}.jpg', quality=88, optimize=True)
            q['size'] = im.size
            im.thumbnail((248, 170))
            im.save(PUBLIC/f'survey/thumb/{n}.jpg', quality=78)
        rows.append(q)
    save({q['letter']: q for q in rows})


def save(rows):
    path = DATA/'later/photographs.json'
    photos = json.loads(path.read_text())['photos']
    old = {q['letter'] for q in photos}
    photos = [rows.get(q['letter'], q) for q in photos]+[q for n, q in rows.items() if n not in old]
    path.write_text('{"photos": [\n'+',\n'.join('  '+json.dumps(q, ensure_ascii=False) for q in photos)+'\n]}\n')
    print({n: q['rms'] for n, q in rows.items()}, 'errors at 900 wide')


def main():
    ground = first.relief()
    r, marks, near = from_belfry(ground)
    sd, p = spread(r), r.x[:7]
    print('DL', p.round(3).tolist(), '+-', sd[:3].round(1).tolist(), f'the chimneys are {np.sqrt(np.mean(near**2)):.1f} px off')
    for name, (at, pixel) in marks.items():
        print('  ', name, (project(p, at, 2*LENS)[0]-pixel).round(1).tolist())
    print(f'The hall is turned by {r.x[15]:.1f} degrees +- {sd[15]:.1f}, its floor is {r.x[16]:.1f} high +- {sd[16]:.1f}, and the ground of the walk there {ground(*BELFRY):.1f}')
    found = {n: solve(n) for n in PHOTOS}
    for n, (t, d, at, px) in found.items():
        eye = camera(t.x[:7])
        print(n, eye.round(3).tolist(), f'{np.sqrt(np.mean(d**2)):.1f} px, {eye[2]-ground(*eye[:2]):.1f} m over the ground', dict(zip(PHOTOS[n]['free'], t.x[7:].round().tolist())))
    return found, (p, marks)


if __name__ == '__main__':
    found, (p, marks) = main()
    if sys.argv[1:] == ['belfry']:
        save(dict(DL=entry('DL', p, marks, size=tuple(SIZE_DL.tolist()), source=first.ARTICLE, first=-1101, centre=tuple(LENS/SIZE_DL), **OLD['DL']) | dict(size=SIZE_DL.tolist())))
    elif sys.argv[1:]:
        write(found, Path(sys.argv[1]))
