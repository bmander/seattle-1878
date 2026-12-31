"""Denny Hall of the university: its place, its direction and its scale from DL, and four photographs of it.

    python3 -m seattle.fits.fit_denny_hall_uw            the hall in DL, and the cameras of LE, LF, LG and LH
    python3 -m seattle.fits.fit_denny_hall_uw FOLDER     the same, and the entries of the walk

fit_denny_hall.py is about another building, the dining hall of the Hotel Denny.

The plan and the heights are those of the sheets of the architect, Charles W. Saunders, of 19 April 1894. All lengths of
the building are pixels of the scan of the front (UW Libraries, ac 1300): u from the middle of the front to the right,
v into the building from the front wall of its two ends, z up from the main floor. The model in
src/later/landmarks/denny-hall.js uses the same.

DL looks south-west from the belfry over the chimneys of the hall itself. The camera of DL is known from the far shores, so
the chimneys tell how the hall stands and how high the lens was over its main floor. A wider print of the same
negative (UW seattle 1369) has a chimney more on the left. Its middle is not the middle of DL, and the lens is taken to
have pointed there.

FOLDER holds the scans of the University of Washington as seattle-4600.jpg, uwcampus-1438.jpg, seattle-4599.jpg and
peiser-3.jpg."""
import json
import sys
from math import cos, degrees, radians, sin
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares

from seattle.fits.fit_brooklyn import relief
from seattle.free_camera import entry, project, spread
from seattle.paths import DATA, PUBLIC

# ---- how the hall stands in the scene
SHEET = .01804*.92                    # metres to a pixel of the sheet, as in src/later/styles.js
MIDDLE = 586                          # v of the ridge and of the belfry
GROUND = -137                         # z of the ground before the front
BELFRY, TURN = (4648.8, 3706.2), 11.5  # x and y of the belfry, and degrees of the front to the left of the x axis
FLOOR = 4.1                           # height of the main floor in the scene


def scene(points):
    """Places of the sheet in metres of the scene."""
    u, v, z = np.atleast_2d(np.asarray(points, float)).T*SHEET
    v = v-MIDDLE*SHEET
    c, s = cos(radians(TURN)), sin(radians(TURN))
    return np.c_[BELFRY[0]+u*c-v*s, BELFRY[1]+u*s+v*c, FLOOR+z]


def camera(q):
    """A camera of the sheet in the scene."""
    return np.r_[scene(q[:3])[0], q[3]+radians(TURN), q[4:6], q[6]]


# ---- DL. Corners of the chimney tops: the far left, far right, near right and near left of each.
SIZE_DL, LENS = np.array((850, 549)), np.array((313, 208))
TOPS = [(63.75, 478.75), (158.75, 478), (156.75, 496.75), (58, 497.5), (335.75, 478.75), (430, 478.75), (436.75, 497), (338.75, 497),
        (509.25, 480), (777, 480), (828.75, 515), (535, 517)]
FINIAL = 249.25


def tops(q):
    over, up, narrow, u0, u1, v0, v1, high = q
    rows = []
    for a, b in ((418-narrow, 496-narrow), (682+narrow, 760+narrow)):
        rows += [(-1496-over, a-over, 1106+up), (-1496-over, b+over, 1106+up), (-1432+over, b+over, 1106+up), (-1432+over, a-over, 1106+up)]
    return np.array(rows+[(u0, v0, high), (u0, v1, high), (u1, v1, high), (u1, v0, high), (-1494, 589, 1026)], float)


def from_belfry():
    """The camera of DL with its lens where the wide print has it, in the scene and then in the sheet."""
    e = next(p for p in json.loads((DATA/'later/photographs.json').read_text())['photos'] if p['letter'] == 'DL')
    at, seen = np.array([m['xyz'] for m in e['marks']]), np.array([m['obs'] for m in e['marks']])*SIZE_DL
    eye, middle = np.array(e['cam']), LENS/SIZE_DL

    def far(q):
        return np.r_[((project(np.r_[eye+q[4:7], q[:4]], at, SIZE_DL, middle)-seen)/3).ravel(), q[4:7]/[4, 4, 1]]
    a = least_squares(far, [radians(-174), radians(-5), 0, 1628, 0, 0, 0], x_scale=[.05, .05, .02, 100, 4, 4, 1], loss='soft_l1').x
    guess = np.array([(5, 4), (0, 6), (0, 5), (-916, 10), (-840, 10), (730, 15), (912, 15), (1233, 6), (a[1], .002)])

    def near(q):
        d = project(np.r_[q[1:4], q[0], q[12], a[2:4]], tops(q[4:12]), SIZE_DL, middle)-[*TOPS, (FINIAL, 0)]
        d[-1, 1] = 0
        return np.r_[d.ravel(), (q[4:]-guess[:, 0])/guess[:, 1]]
    r = least_squares(near, [3.1, 0, 600, 1450, *guess[:, 0]], x_scale=[.05, 50, 50, 50, *guess[:, 1]])
    return a, eye+a[4:7], r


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
            notes='The new building from the south-east, with George Kinnear in a buggy before the steps. His son Charles A. Kinnear took the picture.'),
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
    path = DATA/'later/photographs.json'
    photos = [q for q in json.loads(path.read_text())['photos'] if q['letter'] not in WORDS]+rows
    path.write_text('{"photos": [\n'+',\n'.join('  '+json.dumps(q, ensure_ascii=False) for q in photos)+'\n]}\n')
    print({r['letter']: r['rms'] for r in rows}, 'errors at 900 wide')


def main():
    ground = relief()
    a, eye, r = from_belfry()
    q, sd = r.x, spread(r)
    turn = degrees(a[0]-q[0]) % 360
    print(f'DL stands {np.round(eye, 1).tolist()}. In the hall it stands {np.round(q[1:4]).tolist()} +- {np.round(sd[1:4]).tolist()} of the sheet, {np.sqrt(np.mean(r.fun[:26]**2)):.1f} px')
    print(f'The front is turned by {turn:.1f} degrees +- {degrees(sd[0]):.1f}')
    here = q[1]*SHEET, (q[2]-MIDDLE)*SHEET
    c, s = cos(radians(turn)), sin(radians(turn))
    print(f'The belfry stands {eye[0]-here[0]*c+here[1]*s:.1f}, {eye[1]-here[0]*s-here[1]*c:.1f}')
    g = ground(*BELFRY)
    print(f'The ground of the walk there is {g:.1f} high, so a pixel of the sheet is {(eye[2]-g)/(q[3]-GROUND):.5f} m, and with an error of 1.4 m in these heights {1.4/(q[3]-GROUND):.5f} more or less')
    found = {n: solve(n) for n in PHOTOS}
    for n, (t, d, at, px) in found.items():
        eye = camera(t.x[:7])
        print(n, eye.round(3).tolist(), f'{np.sqrt(np.mean(d**2)):.1f} px, {eye[2]-ground(*eye[:2]):.1f} m over the ground', dict(zip(PHOTOS[n]['free'], t.x[7:].round().tolist())))
    return found


if __name__ == '__main__':
    found = main()
    if sys.argv[1:]:
        write(found, Path(sys.argv[1]))
