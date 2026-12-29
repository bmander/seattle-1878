"""The cameras of five more views of the B. F. Day School and Fremont, of 1900 to about 1908.

    python3 -m seattle.fits.fit_b_f_day_more            the solution
    python3 -m seattle.fits.fit_b_f_day_more FOLDER     the same, and the entries FK and FL of the walk
    python3 -m seattle.fits.fit_b_f_day_more FOLDER later    also FM, FN and FO

FK is the school of 1892 before it was enlarged, from a book of 1900. FL looks up Fremont Avenue from the
low bridge, FM is a postcard from Queen Anne Hill, FN and FO are two prints of one panorama from the north-west slope
of that hill. FOLDER holds the scans as day1900.jpg, imlsmohai-7361.jpg, oakes1907.jpg and panoram-59.jpg. SOURCE names their pages.

The marks are corners of the school as FJ gives them (fit_b_f_day), eaves of the church and the fire station
in the records of the walk, and places on the atlas of 1908: a burner, a mill and stores of that time. Streets are followed over
the ground of the walk. That ground is known on a coarse grid only, so the streets and the height of the eye
over the ground count for little. North 39th Street in FN lies up to 18 m higher than that ground and is left out,
all but its lowest corner. No ground east of Linden Avenue is used.

FM, FN and FO were taken after 1903, where the walk ends. The school, the church and the station of that time stand in the
walk, and they carry these cameras. Most of the other houses in these pictures do not. The three are solved here but are not in
the walk: test/check-time.mjs wants a photograph to open at a date within the years in which it was taken, and
the walk has no such date for them."""
import json
import sys
from math import atan2, cos, radians, sin
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares

from seattle.fits.fit_b_f_day import EAST, LONG, MIDDLE, NORTH, WIDE, school
from seattle.fits.fit_fremont import relief
from seattle.free_camera import entry, project, spread
from seattle.paths import DATA, PUBLIC

HALF = -LONG/2+9.6  # metres north of the middle to the middle of the south half, which is the school of 1892
SOUTH, WEST, OVER = -LONG/2, -WIDE/2, .85
EAVE, STACK = 11.5, 19.8
# What is cut out of each scan, and the width of the picture made from it. Where a camera has no `centre`
# the cut lies evenly around the middle of the whole print, so its axis still goes through the middle.
CUT = dict(FK=((0, 0, 531, 420), 531), FL=((12, 10, 688, 546), 676), FM=((0, 0, 1400, 860), 1400),
           FN=((1222, 515, 3966, 1715), 1600), FO=((3974, 515, 6706, 1715), 1600))
SIZE = {n: (w, round(w*(b-t)/(r-l))) for n, ((l, t, r, b), w) in CUT.items()}


def box(x, y, turn, u, v, z):
    """A corner of a building that stands at x, y, turned by `turn` degrees."""
    a = radians(turn)
    return x+u*cos(a)-v*sin(a), y+u*sin(a)+v*cos(a), z


def church(u, v):
    return box(1635, 4644.9, 135.4, u, v, -19.3)


def station(u, v):
    return box(1801, 4874.7, 58.8, u, v, 2.5)


# Name, place, pixel of the scan, and its error across and up.
MARKS = dict(
    FK=[
        ('south-west corner, course over the basement', school(WEST, SOUTH, 0), (51.5, 311), (1, 1)),
        ('south-east corner, course over the basement', school(-WEST, SOUTH, 0), (402.5, 293.5), (1, 1)),
        ('north-east corner, course over the basement', school(-WEST, SOUTH+19.2, 0), (491.5, 302), (1.2, 9)),
        ('eave, south-west corner', school(WEST-OVER, SOUTH-OVER, EAVE), (33.5, 169.5), (1.2, 1)),
        ('eave, south-east corner', school(-WEST+OVER, SOUTH-OVER, EAVE), (405, 110), (1.5, 1)),
        ('eave, north-east corner', school(-WEST+OVER, SOUTH+19.2+OVER, EAVE), (500, 169), (1.5, 1.5)),
        ('west chimney', school(WEST+1.3, HALF, STACK), (137, 91.5), (1.5, 2)),
        ('east chimney', school(-WEST-1.3, HALF, STACK), (431.5, 29), (1.5, 2)),
        ('eastern three windows, head of the lower ones', school(-WEST-7, SOUTH, 4.3), (309.5, 234.5), (2.5, 1)),
        ('eastern three windows, sill of the lower ones', school(-WEST-7, SOUTH, 1.1), (311, 283), (3, 1)),
        ('eastern three windows, head of the upper ones', school(-WEST-7, SOUTH, 9.1), (307.5, 161), (2.5, 1)),
        ('eastern three windows, sill of the upper ones', school(-WEST-7, SOUTH, 6.1), (309, 206), (3, 1)),
        ('eastern three windows, right end, head of the lower ones', school(-WEST-1.8, SOUTH, 4.3), (373, 228), (3, 1)),
        ('western three windows, head of the lower ones', school(WEST+1.8, SOUTH, 4.3), (68.5, 257), (2.5, 1)),
        ('western three windows, head of the upper ones', school(WEST+1.8, SOUTH, 9.1), (67, 194.5), (2.5, 1)),
        ('western three windows, sill of the upper ones', school(WEST+1.8, SOUTH, 6.1), (67, 233.5), (3, 1)),
        ('western three windows, sill of the lower ones', school(WEST+1.8, SOUTH, 1.1), (69, 297), (3, 1)),
        ('east side, first pair of windows, head of the lower ones', school(-WEST, SOUTH+1.9, 4.3), (412, 230), (2.5, 1.5)),
        ('east side, second pair of windows, sill of the lower ones', school(-WEST, SOUTH+8.8, 1.1), (446.5, 286), (2.5, 1.5)),
        ('east side, second pair of windows, head of the upper ones', school(-WEST, SOUTH+8.8, 9.1), (446, 172), (2.5, 1.5)),
        ('peak over the south door', school(0, SOUTH-3, 5.9), (178, 207.5), (3, 3)),
    ],
    FL=[
        ('Baptist church, eave, west corner', church(7.7, 9.5), (401, 299), (3, 5)),
        ('Baptist church, eave, south corner', church(-5.5, 9.5), (436, 299), (3, 5)),
        ('Baptist church, top of the tower', (1644.2, 4647.1, -7.5), (434, 273.5), (3, 5)),
        ('school, eave, south-west corner', school(WEST-OVER, SOUTH-OVER, EAVE), (348.5, 286.5), (2.5, 1.5)),
        ('school, eave, south-east corner', school(-WEST+OVER, SOUTH-OVER, EAVE), (388.5, 287), (2.5, 1.5)),
        ('school, west chimney', school(WEST+1.3, HALF, STACK), (351, 277), (2.5, 1.5)),
        ('school, east chimney', school(-WEST-1.3, HALF, STACK), (386, 275), (2.5, 1.5)),
        ('foot of the burner, from the atlas of 1908', (1436, 4369.5, -50.5), (504, 398), (3, 3)),
        ('store on Fremont Avenue, top of the south corner', (1437.3, 4431.3, -43), (254, 350), (3, 3)),
    ],
    FM=[
        ('Baptist church, eave, west corner', church(7.7, 9.5), (944, 263), (4, 6)),
        ('Baptist church, eave, south corner', church(-5.5, 9.5), (1012, 264), (4, 6)),
        ('Baptist church, top of the tower', (1644.2, 4647.1, -7.5), (1010.5, 212), (4, 8)),
        ('fire station, eave, south-west corner', station(-6.4, 8.7), (961, 181), (5, 5)),
        ('fire station, eave, south-east corner', station(-6.4, -8.7), (1036, 181), (20, 5)),
        ('school, eave, south-west corner', school(WEST-OVER, SOUTH-OVER, EAVE), (881.5, 148.5), (4, 1.5)),
        ('school, eave, south-east corner', school(-WEST+OVER, SOUTH-OVER, EAVE), (978, 148.5), (4, 1.5)),
        ('school, west chimney', school(WEST+1.3, HALF, STACK), (888.5, 124.5), (4, 1.5)),
        ('school, east chimney', school(-WEST-1.3, HALF, STACK), (971, 126), (4, 1.5)),
        ('foot of the burner, from the atlas of 1908', (1436, 4369.5, -50.5), (899, 570), (4, 8)),
        ('foot of the stores, from the atlas of 1908', (1424, 4411.5, -49.8), (614, 548), (5, 6)),
    ],
    FN=[
        ('school, south-west chimney', school(WEST+1.3, HALF, STACK), (3880, 726.5), (2, 2)),
        ('school, north-west chimney', school(WEST+1.3, -HALF, STACK), (3767.5, 726.5), (2, 2)),
        ('school, south-east chimney', school(-WEST-1.3, HALF, STACK), (3893.5, 727.5), (8, 2)),
        ('school, north-east chimney', school(-WEST-1.3, -HALF, STACK), (3783, 727.5), (8, 2)),
        ('school, eave, south-west corner', school(WEST-OVER, SOUTH-OVER, EAVE), (3929, 759), (3, 2)),
        ('school, inner corner of the south half, sill of the upper windows', school(WEST, SOUTH+19.2, 6.1), (3843, 777), (2, 2)),
        ('school, south half, sill of the upper windows', school(WEST, SOUTH+3, 6.1), (3911, 777), (6, 2)),
        ('corner of 39th Street and Second Avenue Northwest, from the atlas of 1908', (1200, 5330, None), (3555, 1065), (12, 15)),
    ],
    FO=[
        ('fire station, eave, north-west corner', station(6.4, 8.7), (4279, 805), (4, 4)),
        ('fire station, eave, south-west corner', station(-6.4, 8.7), (4339, 806), (4, 4)),
        ('Baptist church, eave, north corner', church(5.5, -9.5), (5405, 897), (4, 8)),
        ('Baptist church, eave, west corner', church(5.5, 9.5), (5479, 897), (6, 8)),
        ('car barn, north corner, from the atlas of 1908', (1329, 4876, None), (5552, 1064), (10, 10)),
        ('car barn, west corner, from the atlas of 1908', (1279, 4818, None), (5962, 1064), (8, 10)),
        ('Methodist church, spire', (1754.2, 4536.7, 0), (5481, 847), (6, 400)),
    ])
# Streets on the maps, the pixels where they are seen, and the error of such a pixel.
AVENUE = [(1513, 4528), (1560, 4623), (2050, 5417)]
STREETS = dict(
    FL=[('Fremont Avenue', AVENUE, [(288, 302), (287, 322), (303, 340)], 4)],
    FM=[('Fremont Avenue', AVENUE, [(755, 165), (744, 200), (728, 240), (718, 275), (711, 330), (728, 380)], 6),
        ('Fremont Avenue by the bridge', [(1350, 4277), (1513, 4528)], [(710, 500), (700, 540), (683, 600)], 8),
        ('Linden Avenue', [(1773, 4790), (2096, 5281)], [(1078, 195), (1100, 222)], 20)],
    FO=[('North 36th Street', [(1541, 4764), (1640, 4666)], [(5290, 930), (5262, 975)], 15),
        ('North 35th Street', [(1330, 4920), (1480, 4740), (1560, 4623)], [(5700, 940), (5650, 985)], 15)])
SCALE = {n: w/(c[2]-c[0]) for n, (c, w) in CUT.items()}


def pixels(n, at):
    """Pixels of a scan as pixels of the picture made from it."""
    return (np.array(at, float)-CUT[n][0][:2])*SCALE[n]


def drape(ground, line, step=6):
    p = np.concatenate([a+(b-a)*np.linspace(0, 1, max(2, int(np.hypot(*(b-a))/step)))[:, None] for a, b in zip(np.array(line, float), np.array(line, float)[1:])])
    return np.c_[p, ground(*p.T)]


def beside(q, line, at, size):
    """How far each pixel lies beside a line in space, to the left or the right of it."""
    w = project(q, line, size)
    a, b = w[:-1], w[1:]
    out = []
    for p in at:
        t = np.clip(((p-a)*(b-a)).sum(1)/np.maximum(((b-a)**2).sum(1), 1e-9), 0, 1)
        d = p-(a+t[:, None]*(b-a))
        k = np.argmin((d**2).sum(1))
        s = b[k]-a[k]
        out.append(np.hypot(*d[k])*(1 if d[k]@[-s[1], s[0]] >= 0 else -1))
    return np.array(out)


def places(n, ground):
    """The marks of a picture in space. One without a height stands on the ground."""
    return np.array([(*p[:2], ground(*p[:2])[0] if p[2] is None else p[2]) for _, p, *_ in MARKS[n]], float)


def offsets(n, q, ground, centre=(.5, .5)):
    """What is left at each mark and each street, in errors of its reading."""
    m = MARKS[n]
    d = project(q, places(n, ground), SIZE[n], centre)-pixels(n, [a[2] for a in m])
    parts = [(d/[a[3] for a in m]/SCALE[n]).ravel()]
    for _, line, at, err in STREETS.get(n, ()):
        parts.append(beside(q, drape(ground, line), pixels(n, at), SIZE[n])/err/SCALE[n])
    return np.concatenate(parts)


def solve(off, first, scale):
    return least_squares(off, first, x_scale=scale, loss='soft_l1', max_nfev=800, diff_step=1e-5)


def main():
    ground = relief()
    over = lambda q: q[2]-ground(*q[:2])[0]
    cams, centres = {}, {}

    def tell(n, r, q):
        print(n, np.round(q, 3).tolist(), '+-', spread(r)[:3].round(1).tolist(), f'{over(q):.1f} m over the ground')
        d = project(q, places(n, ground), SIZE[n], centres.get(n, (.5, .5)))-pixels(n, [a[2] for a in MARKS[n]])
        for a, w in zip(MARKS[n], d*900/SIZE[n][0]):
            if np.hypot(*w) > 4:
                print('  ', a[0], w.round(1).tolist())
        for name, line, at, _ in STREETS.get(n, ()):
            print('  ', name, (beside(q, drape(ground, line), pixels(n, at), SIZE[n])*900/SIZE[n][0]).round(1).tolist())
        cams[n] = q

    # FK. The plate stood level and its lens was raised, so the middle of the lens is free. So is the top of the
    # chimneys: this is the building before the work of 1901.
    stacks = np.array(['chimney' in m[0] for m in MARKS['FK']])
    at, seen, err = (np.array([m[k] for m in MARKS['FK']], float) for k in (1, 2, 3))

    def first(q):
        p = at.copy()
        p[stacks, 2] += q[9]
        return np.r_[((project(q[:7], p, SIZE['FK'], q[7:9])-seen)/err).ravel(), q[4]/.02, q[5]/.02, (q[7]-.5)/.1, q[9]/2]
    eye = np.array(school(30, -70, 1))
    d = np.array(school(0, -15, 5))-eye
    r = solve(first, [*eye, atan2(d[1], d[0]), 0, 0, 500, .5, .75, 0], [5, 5, 1, .05, .02, .01, 80, .1, .1, 1])
    centres['FK'] = tuple(float(v) for v in r.x[7:9])
    MARKS['FK'] = [(m[0], (*m[1][:2], m[1][2]+r.x[9]*k), *m[2:]) for m, k in zip(MARKS['FK'], stacks)]
    tell('FK', r, r.x[:7])
    off = r.x[:2]-MIDDLE
    print(f'   middle of the lens {np.round(r.x[7:9], 3).tolist()}, chimneys {STACK+r.x[9]:.1f} m over the course, eye {off@EAST:.0f} m east and {off@NORTH:.0f} m north of the middle of the school')

    # FL and FM.
    for n, start, stand in (('FL', [1330, 4250, -46, .97, .07, 0, 1230], (4, 4)), ('FM', [1240, 4076, -16, 1.04, -.057, .02, 3390], (10, 15))):
        def one(q):
            return np.r_[offsets(n, q, ground), q[5]/.006, (over(q)-stand[0])/stand[1]]
        r = solve(one, start, [30, 30, 5, .05, .02, .01, 80])
        tell(n, r, r.x)

    # FN and FO, two prints from one eye and one lens.
    def two(q):
        return np.r_[q[:6], q[9]], np.r_[q[:3], q[6:9], q[9]]

    def both(q):
        a, b = two(q)
        return np.r_[offsets('FN', a, ground), offsets('FO', b, ground), q[5]/.01, q[8]/.01, (over(q)-4)/4]
    r = solve(both, [573, 5461, -26, -.12, -.038, 0, -.637, -.037, 0, 5300*SCALE['FN']], [50, 50, 5, .05, .02, .01, .05, .02, .01, 150])
    for n, q in zip(('FN', 'FO'), two(r.x)):
        tell(n, r, q)
    return cams, centres


MOHAI = 'https://digitalcollections.lib.washington.edu/digital/collection/imlsmohai/id/7361'
OAKES = 'https://pauldorpat.com/2014/06/07/seattle-now-then-the-lake-union-dam-washout/'
PANORAMA = 'https://digitalcollections.lib.washington.edu/digital/collection/panoram/id/59'
SOURCE = dict(FK='https://commons.wikimedia.org/wiki/File:Seattle_-_B.F._Day_School_-_1900.jpg', FL=MOHAI, FM=OAKES, FN=PANORAMA, FO=PANORAMA)
FILE = dict(FK='day1900', FL='imlsmohai-7361', FM='oakes1907', FN='panoram-59', FO='panoram-59')
AFTER = 'The model beside it stops at 1903, some years before this picture. The school, the church and the fire station stand in both. Most of the smaller houses in the picture are not in the model. '
WORDS = dict(
    FK=dict(title='The B. F. Day School of 1892', dated='1900', library='“Seattle and the Orient”, 1900, page 111',
            notes='From a book that The Times Printing Company published in 1900, edited by Alfred D. Bowen. It does not name the photographer. '
                  'This is the school as John Parkinson built it in 1892, seen from the south-east. The long front with the porch looks south. '
                  'In 1901 the building became the south half of a larger one with its front on Linden Avenue. '
                  'Commons says of the pictures in this book that they were cleaned up, and that the backgrounds and chimneys of some were altered. The empty sky behind the school may be such a change. '
                  'The peak of the porch stands higher in the picture than in the model.'),
    FL=dict(title='Fremont Avenue from the low bridge', dated='about 1903', library='MOHAI, “Looking north on Fremont Avenue”',
            notes='The museum dates it about 1892. We read it as about 1903. The church with the tower is the Baptist one, which was dedicated in March 1901, and Paul Dorpat has the same photograph with the lettering Fremont, 1903. '
                  'The school is the roof with two chimneys on the sky line, left of the middle. The round tower with the pointed roof is the burner of the mill, of brick. The model has a tank on posts near its place.'),
    FM=dict(title='Fremont from Queen Anne Hill', dated='about 1907', library='Oakes postcard, by way of Paul Dorpat',
            notes='A postcard by Oakes with the number 538. Paul Dorpat dates it about 1907. '+AFTER +
                  'The school is on the crest right of the middle, with the fire station and the Baptist church below it. Fremont Avenue climbs the hill left of them. '
                  'Tall firs stand behind the school. The burner of the mill and its neighbours are placed by the atlas of 1908.'),
    FN=dict(title='The B. F. Day School and Fremont from the west', dated='about 1908', library='UW Libraries, PH Coll 900.SCV5a-b',
            notes='One print of a panorama of several, from the north-west slope of Queen Anne Hill. The library dates it about 1908 and does not name the photographer. '+AFTER +
                  'The school stands at the right end, with its west side to us. The bank below it is brush with a path. '
                  'In front is the outlet of Lake Union, where the ship canal was dug later. The next print is FO.'),
    FO=dict(title='Fremont and Wallingford from the west', dated='about 1908', library='UW Libraries, PH Coll 900.SCV5a-b',
            notes='The print to the right of FN in the same panorama. '+AFTER +
                  'The fire station is the building with the hipped roof near the left end, close to the sky line. The Baptist church is the large white hall a little right of the middle, at the top of a street. '
                  'The long low building below it is the car barn of the Seattle Electric Company on the atlas of 1908. We have not identified the church with the pointed spire. '
                  'Tall firs stand along the ridge behind the houses.'),
)


LATER = 'FM', 'FN', 'FO'


def write(cams, centres, folder, later=False):
    """Pictures and entries of the walk, those from after its end only when asked."""
    from PIL import Image
    Image.MAX_IMAGE_PIXELS = None
    ground = relief()
    rows = []
    for k, (n, words) in enumerate(WORDS.items()):
        if n in LATER and not later:
            continue
        picks = {m[0]: (tuple(p), tuple(pixels(n, m[2]))) for m, p in zip(MARKS[n], places(n, ground)) if max(m[3]) < 50}
        r = entry(n, cams[n], picks, size=SIZE[n], source=SOURCE[n], first=-5101-100*k, centre=centres.get(n), **words)
        with Image.open(folder/f'{FILE[n]}.jpg') as im:
            im = im.convert('RGB').crop(CUT[n][0])
            if im.size != SIZE[n]:
                im = im.resize(SIZE[n], Image.LANCZOS)
            im.save(PUBLIC/f'survey/later/{n}.jpg', quality=88, optimize=True)
            r['size'] = im.size
            im.thumbnail((248, 170))
            im.save(PUBLIC/f'survey/thumb/{n}.jpg', quality=78)
        rows.append(r)
    path = DATA/'later/photographs.json'
    photos = [q for q in json.loads(path.read_text())['photos'] if q['letter'] not in WORDS]+rows
    path.write_text('{"photos": [\n'+',\n'.join('  '+json.dumps(q, ensure_ascii=False) for q in photos)+'\n]}\n')
    print({r['letter']: r['rms'] for r in rows}, 'errors at 900 wide')


if __name__ == '__main__':
    found = main()
    if sys.argv[1:]:
        write(*found, Path(sys.argv[1]), 'later' in sys.argv[2:])
