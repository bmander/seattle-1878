"""The buildings of the university beside Denny Hall, from photographs and from the outlines of today.

    python3 -m seattle.fits.fit_campus_uw            the cameras, the heights, and the ties of the atlas of 1908
    python3 -m seattle.fits.fit_campus_uw FOLDER     the same, and the entries of LI and LJ in the walk
    python3 -m seattle.fits.fit_campus_uw firs       the firs of LI, LJ and LE, from the entries in the walk

Each building has a frame of its own in metres: u along the front to the right, v into the building, z up. `at` and `turn` put it
in the scene. Lewis Hall, Clark Hall, Science Hall and the Observatory still stand, and their places and plans are those of their
outlines in OpenStreetMap. A photograph then gives its own camera and the heights, which are the names among the marks.
The models are in src/later/landmarks/uw-campus.js.

The Observatory is an exception. Its outline of today is twice as long as the front in the photographs. Only the eight-sided foot of
its tower is kept as a measure, with the direction of the walls. The lengths in the model are those of the fit times .88, which gives
the foot of the tower the width that it has in the outline without the edge of its balcony.

The gymnasium, the first water tower and the assay laboratory are gone. The atlas of 1908 has the gymnasium and three wooden buildings near the
Observatory. `ties` puts them in the scene, with an error of about ten metres. The length of the gymnasium on it is the scale of LJ.

FOLDER holds the scans of the University of Washington as uwcampus-1492.jpg and uwcampus-1605.jpg."""
import sys
from math import cos, radians, sin
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares

from seattle.fits.fit_denny_hall_uw import UW, save
from seattle.free_camera import axes, entry, project

F, G = -5.8, -5.5  # the front walls of Lewis Hall and Clark Hall
PHOTOS = dict(
    lewis=dict(scan='curtis-1384', size=(768, 542), at=(4877.65, 3607.8), turn=280.8, first=[-10, -45, 0, 1.35, .05, 0, 900],
               free=dict(eave=10.5, hip=13, ridge=16, bay=-6, tip=15, gable=16, base=1), marks=[
                   ((-19.7, F, 0), (170, 365)), ((19.7, F, 0), (676, 365)), ((-19.7, F, 'eave-.5'), (173, 195)), ((19.7, F, 'eave-.5'), (675, 242)),
                   (('-hip', 0, 'ridge'), (238, 119)), (('hip', 0, 'ridge'), (572, 168)), ((-7.35, 'bay', 'tip'), (371, 136)), ((7.35, 'bay', 'tip'), (551, 162)),
                   ((0, F, 'gable'), (470, 129)), ((-19.7, F, '-base'), (170, 386)), ((19.7, F, '-base'), (676, 376))]),
    clark=dict(scan='uwcampus-1492', size=(640, 545), at=(4834.2, 3475.7), turn=221.9, first=[-40, -45, 1, 1., .05, 0, 700],
               free=dict(eave=10, hip=18, ridge=16, bay=-5.6, tip=15, gable=15, base=1, mid=7.3, dormer=-6, end=14), hold=dict(bay=.5), marks=[
                   ((-23.7, G, 0), (201, 299)), ((23.7, G, 0), (521, 288)), ((-23.7, G, 'eave-.4'), (201, 178)), ((23.7, G, 'eave-.4'), (521, 211)),
                   ((-23.7, 5.8, 'eave-.4'), (137, 191)), ((-23.7, G, '-base'), (201, 312)), ((23.7, G, '-base'), (521, 297)), (('-hip', .2, 'ridge'), (218, 125)),
                   (('hip', .2, 'ridge'), (461, 159)), (('-mid', 'bay', 'tip'), (343, 138)), (('mid', 'bay', 'tip'), (441, 155)), ((0, 'dormer', 'gable'), (399, 142)),
                   ((-24.5, .1, 'end'), (158, 142))]),
    gymnasium=dict(scan='uwcampus-1605', size=(640, 460), at=(4958.3, 3805.9), turn=240.5, front=-34, first=[25, -45, 1.6, 2., .02, 0, 480],
                   free=dict(nave=12, half=19.7, long=65.6, shoulder=9, top=13, step=4, aisle=5, eave=8, ridge=12), hold=dict(half=1.5, long=3), marks=[
                       (('-nave', 0, 0), (139, 300)), (('nave', 0, 0), (309, 302)), (('half', 0, 0), (368, 302)), (('-half', 0, 0), (100, 299)), (('half', 'long', 0), (575, 299)),
                       (('-nave', 0, 'shoulder'), (139, 203)), (('nave', 0, 'shoulder'), (312, 187)), (('-step', 0, 'top'), (190, 153)), (('step', 0, 'top'), (252, 143)),
                       (('half', 0, 'aisle'), (368, 241)), (('half', 'long', 'aisle'), (571, 266)), (('-half', 0, 'aisle'), (100, 251)), (('nave', 0, 'eave'), (318, 213)),
                       (('nave', 'long', 'eave'), (527, 249)), ((0, 'long', 'ridge'), (476, 205))]),
    observatory=dict(scan='uwcampus-35607', size=(768, 536), at=(4721., 3907.2), turn=57., first=[-3, -16, 0, 1.45, .05, 0, 800],
                     free=dict(south=5, deep=5, cornice=3.5, base=1.2, top=5, drum=2.2, wall=5.7, dome=8.5), marks=[
                         (('-south', -1.8, 0), (139, 455)), (('-south', 'deep-1.8', 0), (93, 452)), (('-south', -1.8, 'cornice'), (138, 287)), (('-south', -1.8, '-base'), (140, 511)),
                         (('-south', -1.8, 'top'), (134, 223)), (('-south', 'deep-1.8', 'top'), (78, 266)), (('-south', 'deep-1.8', 'cornice'), (76, 316)), ((4., -3.6, 0), (505, 450)),
                         ((6.7, -3.6, 0), (573, 452)), ((4., -3.6, 'cornice'), (505, 303)), ((6.7, -3.6, 'cornice'), (572, 307)), ((2.2, -1.8, 0), (425, 448)),
                         ((2.2, -1.8, 'cornice'), (420, 300)), ((2.2, -1.8, '-base'), (420, 505)), ((5.35, -.6, 'dome'), (470, 76)), (('5.35-drum', -.6, 'wall'), (384, 183)),
                         (('5.35+drum', -.6, 'wall'), (573, 181))]),
)
# Pixels of the atlas of 1908, 1700 to 1.0297 km, for what still stands, and what it alone has.
ATLAS = dict(denny=(556.8, 597.2), science=(376.4, 755.3), lewis=(953.4, 527.6), clark=(999.7, 777.4), observatory=(501, 249))
TODAY = dict(denny=(4628.1, 3704.2), science=(4479.2, 3674.4), lewis=(4877.1, 3607.8), clark=(4834.1, 3474.5), observatory=(4718.2, 3909.1))
ALONE = {'gymnasium': (918.5, 209), 'water tower': (556, 153), 'wooden building 1': (435, 453), 'wooden building 2': (449, 488), 'wooden building 3': (451, 526)}


def solve(p):
    names, px = list(p['free']), np.array([m[1] for m in p['marks']], float)

    def places(q):
        s = dict(zip(names, q[7:]))
        return np.array([[eval(c, {}, s) if isinstance(c, str) else c for c in m[0]] for m in p['marks']], float)

    def misses(q):
        held = [(q[7+names.index(n)]-p['free'][n])/w for n, w in p.get('hold', {}).items()]
        return np.r_[(project(q[:7], places(q), p['size'])-px).ravel(), held, q[5]/.02]
    r = least_squares(misses, [*p['first'], *p['free'].values()], x_scale=[5, 5, 2, .1, .05, .02, 100]+[1]*len(names), loss='soft_l1', f_scale=3, max_nfev=600)
    at = places(r.x)
    return r.x[:7], dict(zip(names, r.x[7:].round(2).tolist())), at, px, project(r.x[:7], at, p['size'])-px


def hit(p, size, pixel, axis, value):
    """Where the ray of a pixel meets a plane of the building. The windows were measured with this."""
    d = np.array([(pixel[0]-size[0]/2)/p[6], (size[1]/2-pixel[1])/p[6], 1])@axes(p)
    k = 'uvz'.index(axis)
    return p[:3]+d*(value-p[k])/d[k]


def scene(p, points, floor):
    u, v, z = np.atleast_2d(np.asarray(points, float)).T
    v, c, s = v+p.get('front', 0), cos(radians(p['turn'])), sin(radians(p['turn']))
    return np.c_[p['at'][0]+u*c-v*s, p['at'][1]+u*s+v*c, floor+z]


def ties():
    """The atlas in the scene, turned and scaled, without a stretch."""
    def flat(points):
        return np.array([x-1j*y for x, y in points])
    a, b = np.linalg.lstsq(np.c_[flat(ATLAS.values()), np.ones(len(ATLAS))], np.array([x+1j*y for x, y in TODAY.values()]), rcond=None)[0]
    off = a*flat(ATLAS.values())+b-[x+1j*y for x, y in TODAY.values()]
    return dict(zip(ATLAS, np.abs(off).round(1).tolist())), {n: (round(q.real, 1), round(q.imag, 1)) for n, q in zip(ALONE, a*flat(ALONE.values())+b)}


# The height of z = 0 of each frame in the scene: the ground of the walk, or of its level yard, and the foot of the walls.
FLOORS = dict(clark=-5.23, gymnasium=1.3)
WORDS = dict(
    LI=('clark', dict(title='Clark Hall, the women’s dormitory', dated='about 1900', library='UW Libraries, Campus Photographs 1492',
                      notes='The new dormitory for the women of the university, in the clearing below Denny Hall, with the old forest behind it. The caption says 1900. '
                            'The building still stands, so its plan is known, and the photograph gives its heights and windows.')),
    LJ=('gymnasium', dict(title='The gymnasium and armory of the university', dated='about 1900', library='UW Libraries, Campus Photographs 1605',
                          notes='Anders Beer Wilse photographed the wooden hall from the south-west. Cadets drilled before it. It is gone, and its place comes from the atlas of 1908, '
                                'to about ten metres. The model has its proportions from this photograph.')),
)


def write(found, folder):
    from PIL import Image

    from seattle.paths import PUBLIC
    rows = {}
    for k, (letter, (n, words)) in enumerate(WORDS.items()):
        p, (cam, _, at, px, _) = PHOTOS[n], found[n]
        eye = np.r_[scene(p, cam[:3], FLOORS[n])[0], cam[3]+radians(p['turn']), cam[4:]]
        picks = {f'corner {i+1}': (tuple(a), tuple(b)) for i, (a, b) in enumerate(zip(scene(p, at, FLOORS[n]), px))}
        collection, number = p['scan'].split('-')
        rows[letter] = entry(letter, eye, picks, size=p['size'], source=f'{UW}{collection}/id/{number}', first=-17201-100*k, **words)
        with Image.open(folder/f"{p['scan']}.jpg") as im:
            im = im.convert('RGB').crop((0, 0, *p['size']))
            im.save(PUBLIC/f'survey/later/{letter}.jpg', quality=88, optimize=True)
            rows[letter]['size'] = im.size
            im.thumbnail((248, 170))
            im.save(PUBLIC/f'survey/thumb/{letter}.jpg', quality=78)
    save(rows)


# Firs over and beside the buildings: the pixel of the top and how far off each is taken to be, in metres. Their feet are hidden or
# lie on ground that the picture does not show, so the distance is a guess, a little beyond the building.
FIRS = dict(
    LE=dict(size=(1984, 1616), at=[(1718, 895, 175), (1795, 930, 190), (1866, 790, 160), (1900, 960, 200), (1940, 905, 180), (108, 905, 120)]),
    LI=dict(size=(640, 545), at=[(68, 95, 96), (86, 105, 108), (113, 197, 130), (134, 200, 138), (167, 125, 150), (533, 236, 150), (547, 240, 158), (556, 245, 165)]),
    LJ=dict(size=(640, 460), at=[(112, 101, 100), (148, 120, 118), (91, 222, 112), (134, 215, 135), (326, 160, 165), (364, 160, 170), (383, 161, 172), (431, 142, 158), (464, 78, 150),
                                 (508, 134, 160), (528, 219, 172), (547, 224, 176)]),
)


def firs():
    """Rows [x, y, height] of the firs of each picture."""
    import json

    from seattle.fits import fit_brooklyn as first
    from seattle.free_camera import ray
    from seattle.paths import DATA
    ground = first.relief()
    photos = {q['letter']: q for q in json.loads((DATA/'later/photographs.json').read_text())['photos']}
    rows = {}
    for letter, p in FIRS.items():
        q, rows[letter] = photos[letter], []
        turn, focal = np.array(q['axes']), p['size'][0]/2/np.tan(radians(q['fov'])/2)
        for u, v, far in p['at']:
            d = np.array([(u-p['size'][0]/2)/focal, (p['size'][1]/2-v)/focal, 1])@turn
            top = np.array(q['cam'])+d*far/np.hypot(*d[:2])
            rows[letter].append([round(float(c), 1) for c in (*top[:2], top[2]-ground(*top[:2]))])
    path = DATA/'later/ground/yards-university.json'
    made = [dict(id=f'G-university-firs-{letter.lower()}', kind='plants', sort='fir', at=at, built=[1859, 1878.42], gone=[1903.5, None],
                 why=f'Tall firs of the old forest behind the building in photograph {letter}. Their direction and their tops are from the picture.',
                 guessed='How far away they are, and with it how high', sources=[f'photograph {letter}']) for letter, at in rows.items()]
    kept = [r for r in json.loads(path.read_text()) if not r['id'].startswith('G-university-firs-')]
    path.write_text('[\n'+',\n'.join(json.dumps(r, ensure_ascii=False) for r in kept+made)+'\n]\n')
    print(rows)


def main():
    found = {n: solve(p) for n, p in PHOTOS.items()}
    for n, (cam, free, _, _, off) in found.items():
        print(n, cam.round(2).tolist(), f'{np.sqrt(np.mean(off**2)):.1f} px', free)
    off, there = ties()
    print('The atlas is off by', off, 'm. It has', there)
    return found


if __name__ == '__main__':
    found = main()
    if sys.argv[1:] == ['firs']:
        firs()
    elif sys.argv[1:]:
        write(found, Path(sys.argv[1]))
