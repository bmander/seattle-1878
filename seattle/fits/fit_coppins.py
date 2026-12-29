"""The water works of Charles Coppin at Ninth and Columbia, and the seven photographs of it and from its tower.

    python3 -m seattle.fits.fit_coppins            the cameras, the tower, and how far each point is off
    python3 -m seattle.fits.fit_coppins SCANS      the same, and the entries DN to DT and the pose of CL

SCANS is a folder with the prints as they were published. A photograph whose print is not there stays as it is:

    DN  seattle-1679.jpg         University of Washington, SEA1653, 768 x 593
    DO  imlsmohai-1480.jpg       the same negative as a coloured lantern slide, 640 x 550 with its mount
    DP  clip-coppins-2-web.jpg   the works from Ninth and Cherry, in a newspaper column of Paul Dorpat
    DQ  coppins-watertower-seen-i-think-fm-haller-mansion-first-hillweb.jpg
    DR, DS  coppins-north-northeast-pan-web.jpg   two plates by Warner, joined by Ron Edge, 1400 x 419
    DT  3-pan-of-haller-and-lucy-fm-coppins-w-caps-web.jpg

DN, DP and DQ show the tower from three sides. One solution holds their three cameras, the plan of the
works from the Sanborn map of 1893, and the heights of the tower, which no map gives. All heights
share an error of about half a metre. The floor of the gallery is held about 1.1 m below the camera of CL,
which stood on it. That keeps the tower within the error.

CL was taken from the gallery, and DR, DS and DT from the flat roof above it. For DR, DS and DT the corners come from the map of 1893, and
each point has a free height within the error of the ground. CL keeps the points of Viewfinder, and gets
corners of houses on the map in the middle distance, of which only the place across the picture is used.
"""
import json
import sys
from math import atan, cos, degrees, pi, radians, sin
from pathlib import Path
from types import SimpleNamespace

import numpy as np
from PIL import Image
from scipy.optimize import least_squares

from seattle.fits import fit_columbia
from seattle.free_camera import axes, entry, project, spread
from seattle.paths import DATA, PUBLIC
from seattle.tools import later_photographs

DORPAT = 'https://pauldorpat.com/2015/04/18/seattle-now-then-first-hill-row-houses/'
UW = 'https://digitalcollections.lib.washington.edu/digital/collection/'
# File, and the part of it that is kept.
SCAN = dict(DN=('seattle-1679.jpg', None), DO=('imlsmohai-1480.jpg', (14, 13, 626, 508)), DP=('clip-coppins-2-web.jpg', (18, 775, 1186, 1240)),
            DQ=('coppins-watertower-seen-i-think-fm-haller-mansion-first-hillweb.jpg', None), DR=('coppins-north-northeast-pan-web.jpg', (560, 0, 1400, 419)),
            DS=('coppins-north-northeast-pan-web.jpg', (0, 0, 620, 419)), DT=('3-pan-of-haller-and-lucy-fm-coppins-w-caps-web.jpg', (0, 186, 1400, 866)))
SIZE = dict(DN=(768, 593), DO=(612, 495), DP=(1168, 465), DQ=(700, 461), DR=(840, 419), DS=(620, 419), DT=(1400, 680))
# From the print DN to the coloured slide, from 900 matched points, good to half a pixel.
SLIDE = np.array([[.84769, -.01174, 13.763], [.00791, .83261, 8.300], [0, 0, 1]])
EYE = 1.1

# Sizes and places in metres, guess and freedom. Those with x and y are read on the map of 1893.
GUESS = dict(
    tx=(511.6, .4), ty=(-447.7, .4), half=(2.35, .12), skirt_over=(.8, .4), lid_over=(1, .4), eave_r=(2.9, .4),
    house_w=(497.3, .3), house_s=(-444.7, .3), house_n=(-432.45, .3), awn_w=(497.3, .3), awn_e=(515.2, .3), awn_m=(509.5, .4), awn_y=(-430.5, .4),
    lot_x=(477.7, .3), lot_n=(-432.3, .3), lot_x2=(476.9, .3), lot_s=(-504.5, .4),
    h704_w=(482.3, .3), h704_s=(-502, .3), barn_w=(496.2, .3), barn_e=(500.3, .3), barn_s=(-504.8, .3),
    h714_w=(479.5, .3), h714_e=(488.1, .4), h714_s=(-468, .4), h714_n=(-461.8, .4),
    street=(37.6, .5), lawn=(39, 1), low=(37.7, .8), wall=(38.9, 1),
    skirt=(54, 3), lid=(58, 3), rail=(60, 3), eave=(62, 3), crest=(64, 3), rod=(68, 4), awning=(43, 2))


def box(s, east, north, over, z):
    return s.tx+east*(s.half+over), s.ty+north*(s.half+over), z


def brim(s, camera, side, z):
    """The corner of the eight-sided eave farthest left (-1) or right (1) in the picture."""
    ring = [(s.tx+s.eave_r*cos(pi/8+i*pi/4), s.ty+s.eave_r*sin(pi/8+i*pi/4), z) for i in range(8)]
    u = project(camera, ring, (1000, 1000))[:, 0]
    return ring[int(np.argmax(u*side))]


def tower(name, over, z, *picks):
    """Corners of the skirt or the lid. Picks are east, north, pixel, error."""
    way = {(-1, 1): 'north-west', (1, 1): 'north-east', (-1, -1): 'south-west', (1, -1): 'south-east'}
    return {f'{name}, {way[e, n]}': (lambda s, c, e=e, n=n: box(s, e, n, getattr(s, over) if over else 0, getattr(s, z)-(0 if over else 2)), at, w) for e, n, at, w in picks}


def place(x, y, z):
    return lambda s, c: tuple(getattr(s, k) if isinstance(k, str) else k for k in (x, y, z))


def eaves(left, right, w):
    return {'gallery eave, left': (lambda s, c: brim(s, c, -1, s.eave), left, w), 'gallery eave, right': (lambda s, c: brim(s, c, 1, s.eave), right, w)}


SEEN = dict(
    DN={**tower('skirt', 'skirt_over', 'skirt', (-1, 1, (378, 230), 1), (1, 1, (320.5, 246), 1), (-1, -1, (458, 239.5), 1)),
        **tower('lid', 'lid_over', 'lid', (-1, 1, (377, 148.5), 1), (1, 1, (321, 176.5), 1), (-1, -1, (457, 168), 1)),
        **tower('tower wall', None, 'lid', (-1, 1, (379, None), 1), (1, 1, (336.5, None), 1), (-1, -1, (441.5, None), 1)),
        **eaves((339, 114.5), (436.5, 121), 1.7),
        'house, south-west corner': (place('house_w', 'house_s', 42), (502, None), 1),
        'awning, foot of the corner post': (place('awn_w', 'awn_y', 'street'), (223, 497), 1.5), 'awning, west corner': (place('awn_w', 'awn_y', 'awning'), (228.5, 343), 2),
        'awning, middle': (place('awn_m', 'awn_y', 'awning'), (123, 366), 2.5), 'awning, foot of the middle post': (lambda s, c: (s.awn_m, s.awn_y, s.street+.3), (121, 484.5), 2.5),
        'awning, foot of the last post': (lambda s, c: (s.awn_e, s.awn_y, s.street+.5), (90, 483), 2.5), 'balcony at the corner': (place('house_w', 'house_n', 'awning'), (291, 340), 2),
        'wall of the yard, corner': (place('lot_x', 'lot_n', 'lawn'), (670, 474), 2), 'wall of the yard, at the house': (lambda s, c: (s.house_w-1, s.lot_n, s.lawn), (300, 466), 2)},
    DP={**tower('skirt', 'skirt_over', 'skirt', (-1, 1, (430.5, 172.5), 1), (1, -1, (518, 173.5), 1), (-1, -1, (470, 166.5), 1.2)),
        **tower('lid', 'lid_over', 'lid', (-1, 1, (432, 127.5), 1), (1, -1, (520, 129.5), 1), (-1, -1, (470, 119.5), 1.2)),
        **tower('tower wall', None, 'lid', (-1, -1, (470, None), 1), (-1, 1, (440.5, None), 1.5), (1, -1, (509, None), 1)),
        **eaves((444.5, 90), (507, 91), 1.5),
        'wall at Cherry, top': (place('lot_x2', 'lot_s', 'wall'), (757, 352), 2), 'wall at Cherry, foot': (place('lot_x2', 'lot_s', 'low'), (757, 382), 2),
        'wall at Columbia, top': (place('lot_x', 'lot_n', 'lawn'), (45, 320), 3), 'wall at Columbia, foot': (lambda s, c: (s.lot_x, s.lot_n, s.street-.4), (45, 330), 3),
        '704 Ninth, south-west': (place('h704_w', 'h704_s', 42), (742, None), 3), 'barn, south-west': (place('barn_w', 'barn_s', 40), (1007, None), 2),
        'barn, south-east': (place('barn_e', 'barn_s', 40), (1046, None), 2), '714 Ninth, south-west': (place('h714_w', 'h714_s', 40), (261, None), 2),
        '714 Ninth, south-east': (place('h714_e', 'h714_s', 40), (373, None), 3), '714 Ninth, north-west': (place('h714_w', 'h714_n', 40), (213, None), 3)},
    DQ={**tower('skirt', 'skirt_over', 'skirt', (-1, -1, (245, 297), 1), (1, 1, (376.5, 298), 1)), **tower('lid', 'lid_over', 'lid', (-1, -1, (244, 228), 1), (1, 1, (378, 228), 1)),
        **tower('tower wall', None, 'lid', (-1, -1, (260, None), .8), (1, -1, (297, None), .8), (1, 1, (361.5, None), .8)),
        **eaves((261.5, 173), (361, 173), 1), 'crest of the roof': (place('tx', 'ty', 'crest'), (311.5, 145), 1.5), 'rail of the gallery': (place('tx', 'ty', 'rail'), (311.5, 214), 1.5),
        'top of the rod': (place('tx', 'ty', 'rod'), (311.5, 75), 1.5)})
# The Haller house stands at 786, -583. How far DQ was from the tower cannot be told from the lens.
HOLD = dict(DN=lambda p, s: [p[5]/.03, (p[2]-s.street-1)/.8], DP=lambda p, s: [p[5]/.03, (p[2]-s.low-1.5)/.8],
            DQ=lambda p, s: [p[5]/.02, p[4]/.05, (p[0]-783)/6, (p[1]+583)/6, (p[2]-66)/4])
START = dict(DN=(464, -414, 38.2, -.61, .18, 0, 880), DP=(466, -513, 39, 1.08, .05, 0, 1000), DQ=(783, -583, 66, 2.68, -.03, 0, 3500))

# Corners seen from the tower: place on the map, height and its freedom, pixel of the published print and its error.
FROM = dict(
    DR=[('lot at Terry and Columbia, corner', (576.6, -413.6), 39.6, .4, (1096, 398), 2), ('804 Terry, south-west', (588.9, -400.9), 40.6, .8, (1055, 342), 2),
        ('804 Terry, north-west', (588.9, -392.4), None, 0, (997, None), 2), ('804 Terry, porch south-west', (587.4, -400.9), 40.2, .8, (1048, 344), 2.5),
        ('804 Terry, porch north-west', (587.4, -390.7), 40.2, .8, (980, 332), 2.5), ('row on Marion, south-west', (593.6, -357.3), 40.3, .8, (839, 281), 2),
        ('row on Marion, north-west', (593.6, -342.8), 40.3, .8, (781, 271), 2), ('row on Marion, south-east', (614, -357.5), None, 0, (920, None), 3),
        ('1016 Columbia, south-west', (619.4, -408.7), 41, .8, (1213, 306), 2), ('1016 Columbia, north-west', (619.4, -400.7), None, 0, (1161, None), 2),
        ('lot at the alley, corner', (613.1, -413.6), 40.6, .6, (1232, 312), 4),
        ('Ranke house, porch south-west', (589.9, -276.4), 39.7, .8, (578, 244.5), 4), ('1014 Marion, south-west', (619.6, -307.1), 41.1, .8, (775, 237.5), 2),
        ('1014 Marion, north-west', (619.7, -303.4), None, 0, (762.5, None), 3), ('house behind 1014 Marion, south-west', (622.3, -281), 40.9, .8, (720.5, 225.5), 2),
        ('house behind 1014 Marion, north-west', (622.6, -274.6), None, 0, (704.5, None), 2), ('1015 Madison, south-west', (620.2, -258.6), 41, .8, (664.5, 222), 3),
        ('Carkeek house, south-west', (688.9, -274), 44, .8, (885, 201), 2.5), ('Carkeek house, tower north-west', (689, -269.6), None, 0, (876, None), 3),
        ('Lowman house, south-east', (691.1, -361.6), None, 0, (1135.5, None), 4), ('1110 Columbia, north-west', (702.1, -397.2), None, 0, (1292.5, None), 3),
        ('1110 Columbia, south-west', (701.9, -408.4), 44.1, .8, (1341, 231.5), 3), ('Boren and Columbia, walk on the west', (654.7, -417), 41, .6, (1329, 276), 4),
        ('Boren and Columbia, walk on the east', (669.7, -417), 41.8, .6, (1350.5, 262), 4)],
    DS=[('Ninth and Marion, north-east', (479.6, -318.8), 33.5, 1.2, (33, 322), 4), ('Terry and Marion, north-west', (557.4, -319.3), 40, 1, (505, 285), 4),
        ('Terry and Marion, north-east', (577.5, -319.7), 40.5, 1, (612, 276), 4), ('house on Marion, porch south-east', (543.5, -308.5), 39.5, 1.5, (408, 271), 2.5),
        ('house on Marion, porch south-west', (530, -308.4), 39.5, 1.5, (335, 269), 4), ('house on Marion, west wall', (526.7, -306), None, 0, (313, None), 4),
        ('Ranke house, porch south-west', (589.9, -276.4), 39.7, .8, (578, 245), 4), ('house at Terry and Madison, south-east', (602.6, -219.8), 40.6, .8, (538, 219), 3),
        ('house at Terry and Madison, south-west', (587.6, -220), None, 0, (491, None), 3), ('Ninth and Madison, south-east', (479.6, -241), 29.6, 1.2, (109, 261), 4)],
    # Out to the Haller house, 300 m away. The heights of the streets are those printed at the crossings in 1893.
    DT=[('1002 Cherry, north-west', (580.6, -489.3), 39.8, .7, (305, 645), 3), ('1002 Cherry, south-west', (580.5, -499.8), 39.8, .7, (463, 604), 4),
        ('lot at Terry and Cherry, corner', (575, -526.5), 39.8, .4, (785, 543), 3), ('alley south of Cherry', (611.3, -527.2), 41, .8, (481.7, 466.7), 3),
        ('fence of the lawn, at the alley', (611.3, -563.5), 41, 1, (739.3, 420), 4), ('fence of the lawn, at Terry', (574.5, -563.5), 39.8, .6, (1026, 459), 4),
        ('board fence at Terry', (574.2, -582), 39.8, .6, (1110, 432), 4), ('Boren and Cherry, south-west', (653.1, -527.6), 42.7, .5, (245, 405), 6),
        ('Boren and James, south-east', (671.2, -621.8), 44.6, .5, (686.7, 315), 5), ('1105 Cherry, south-west', (692.4, -554.4), 45.5, 1.5, (282.3, 328), 3),
        ('1120 Jefferson, north-east', (726, -672.2), None, 0, (660.7, None), 4), ('1120 Jefferson, north-west', (713.5, -672.2), None, 0, (700, None), 4),
        ('1120 Jefferson, south-west', (713.6, -683.9), None, 0, (733, None), 4), ('water tower on Broadway', (726.2, -721), None, 0, (795, None), 4),
        ('Campbell house, south-west', (729.5, -649.4), None, 0, (582.7, None), 4), ('1104 James, south-west', (681.9, -596.3), None, 0, (540, None), 3),
        ('1014 James, north-west', (622.3, -582.2), 41.9, 1.5, (761.7, 380), 3), ('1014 James, south-west', (622.3, -586.2), 41.9, 1.5, (785, 366), 3),
        ('1014 James, north-east', (631.6, -582.2), None, 0, (705.7, None), 4), ('1010 James, rear corner', (607.3, -584.3), None, 0, (863, None), 3),
        ('1008 James, rear corner', (596, -584.3), None, 0, (951.7, None), 4), ('1008 James, north-west', (593.1, -589.1), None, 0, (984, None), 3),
        ('1008 James, south-west', (593.1, -595.3), None, 0, (1013, None), 3), ('506 Terry, north-east', (603.2, -668.9), 42.2, 1.5, (1170, 338), 5),
        ('506 Terry, tower', (586, -669.5), None, 0, (1281.7, None), 4), ('923 Cherry, north-east', (552.2, -529.6), 39.4, 1, (1081, 578), 4),
        ('923 Cherry, north-west', (545, -531.5), None, 0, (1198, None), 5), ('919 Cherry, north-west', (536.3, -532.2), None, 0, (1346, None), 5),
        ('Haller house, south-west', (779.3, -590.3), None, 0, (219, None), 4)])
# DR, DS and DT look from the flat roof above the gallery, which has a rail of its own. With their heights free
# they come out at 64.6 ± .8, 64 ± 2.2 and 64.3 ± 1. An eye on that roof is at 63.9, and one in the gallery at 58.6.
ROOF = .4
YAW = dict(DR=28, DS=83, DT=-38)

# CL: corner, east and north, about how high, pixels from the left of the scan.
NEAR = [('tenements, south-east', 318.5, -346.5, 28, 543), ('tenements, south-west', 299.7, -346.5, 28, 463), ('tenements, north-east', 318.5, -337.8, 28, 614),
        ('cottage on Columbia, south-east', 331.7, -348.1, 24, 604), ('cottage on Columbia, south-west', 324.7, -348.1, 24, 566), ('810 Seventh, south-east', 292.3, -380.4, 18, 122),
        ('house at the alley, south-east', 319.1, -315.1, 24, 796), ('house at the alley, south-west', 314.1, -315.1, 24, 771), ('house at the alley, north-east', 319.1, -308.6, 24, 845),
        ('Eighth and Marion, south-east', 353, -311.6, 24, 1018), ('Eighth and Marion, south-west', 345.5, -311.6, 24, 972), ('911 Eighth, south-east', 358.7, -278.7, 24, 1290)]
SURVEY, ACROSS = .6, .35


def from_tower():
    """The camera of CL, with the points of Viewfinder and the corners NEAR."""
    q = next(q for q in later_photographs.stored() if q['letter'] == 'CL')
    size = np.array(q['size'], float)
    marks, seen = np.array([m['xyz'] for m in q['marks']]), np.array([m['obs'] for m in q['marks']])*size
    # The point 187 is a chimney of the university that Viewfinder has 40 m off.
    free = np.array([[0, 0] if m['i'] == 187 else [SURVEY, SURVEY] for m in q['marks']])
    flat, u = np.array([c[1:4] for c in NEAR], float), np.array([c[4] for c in NEAR], float)

    def errors(p):
        now = fit_columbia.pose(p)
        return np.concatenate([((fit_columbia.project(now, size, marks)-seen)*free).ravel(), ACROSS*(fit_columbia.project(now, size, flat)[:, 0]-u)])

    t = least_squares(errors, [508.8, -445.6, 58.2, 1.4839, -.0459, -.0158, 46.39], x_scale=[1, 1, 1, .01, .01, .01, .5], loss='soft_l1')
    now = fit_columbia.pose(t.x)
    return t.x, spread(t), dict(zip([c[0] for c in NEAR], fit_columbia.project(now, size, flat)[:, 0]-u))


def solve_tower(eye):
    names, keys = list(SEEN), list(GUESS)

    def split(q):
        return dict(zip(names, q[:21].reshape(3, 7))), SimpleNamespace(**dict(zip(keys, q[21:])))

    def errors(q):
        cameras, s = split(q)
        r = [(s.lid-eye+EYE)/.3]
        for n, p in cameras.items():
            for at, (u, v), w in SEEN[n].values():
                a = project(p, at(s, p), SIZE[n])[0]
                r += [(a[0]-u)/w, 0 if v is None else (a[1]-v)/w]
            r += HOLD[n](p, s)
        return np.array([*r, *((getattr(s, k)-a)/b for k, (a, b) in GUESS.items())])

    start = np.r_[START['DN'], START['DP'], START['DQ'], [a for a, _ in GUESS.values()]]
    scale = np.r_[np.tile([3, 3, 1, .05, .05, .02, 100], 3), np.full(len(keys), .5)]
    scale[20] = 400
    t = least_squares(errors, start, loss='soft_l1', x_scale=scale, max_nfev=600)
    cameras, s = split(t.x)
    return cameras, s, *split(spread(t)), {n: {k: (np.array(at(s, cameras[n])), pixel) for k, (at, pixel, _) in SEEN[n].items()} for n in names}


def solve_slide(p):
    """The slide is DN again. The eye stays, and the lens and its aim follow from the picture."""
    size, off = SIZE['DO'], np.array(SCAN['DO'][1][:2])
    grid = np.array([(u, v) for u in np.linspace(40, 730, 7) for v in np.linspace(40, 560, 6)])
    way = np.c_[(grid-np.array(SIZE['DN'])/2)*[1, -1]/p[6], np.ones(len(grid))]
    points = p[:3]+60*way@axes(p)
    to = np.c_[grid, np.ones(len(grid))]@SLIDE.T
    to = to[:, :2]/to[:, 2:]-off
    t = least_squares(lambda a: (project(np.r_[p[:3], a], points, size)-to).ravel(), np.r_[p[3:6], p[6]*.84], x_scale=[.01, .01, .01, 10])
    return np.r_[p[:3], t.x], float(np.sqrt(np.mean(t.fun**2)))


def solve_roof(n, s):
    eye = s.crest+EYE
    points, off = FROM[n], np.array((SCAN[n][1] or (0, 0))[:1]+(0,))

    def at(q):
        return [np.array([*xy, 45 if z is None else z+d]) for (_, xy, z, *_), d in zip(points, q[7:])]

    def errors(q):
        r = []
        for x, (*_, (u, v), w) in zip(at(q), points):
            a = project(q[:7], x, SIZE[n])[0]+off
            r += [(a[0]-u)/w, 0 if v is None else (a[1]-v)/w]
        held = [d/(p[3] or 1) for d, p in zip(q[7:], points)]
        return np.array([*r, *held, (q[0]-s.tx)/1.6, (q[1]-s.ty)/1.6, (q[2]-eye)/ROOF, q[5]/.02])

    best = min((least_squares(errors, np.r_[s.tx, s.ty, eye, radians(YAW[n]+turn), -.1, 0, f, np.zeros(len(points))], loss='soft_l1',
                              x_scale=np.r_[2, 2, 1, .05, .05, .02, 80, np.ones(len(points))], max_nfev=150)
                for f in (500, 700, 1000, 1400) for turn in (-15, 0, 15)), key=lambda t: t.cost)
    return best.x[:7], spread(best)[:7], {k: (x, (u-off[0], v)) for x, (k, *_, (u, v), _) in zip(at(best.x), points)}


WORDS = dict(
    DN=dict(title='The Coppins Water Works', dated='1890 to 1893', library='UW Libraries, SEA1653', source=UW+'seattle/id/1679',
            notes='Charles Coppin dug a well at Ninth and Columbia and pumped its water into the tank at the top of this tower. His family lived in the house around it. The wind wheel '
                  'has lost most of its blades, and by now a steam engine drives the pump. The photographer stood in the crossing of the two streets. The tower was measured from this '
                  'picture, DP and DQ, so it fits by itself. The Museum of History and Industry has another print of the negative. The library has '
                  '1890, but the pipes and the wheel are missing in the views from the tower, so it is taken to be a little later.'),
    DO=dict(title='The Coppins Water Works in colour', dated='1890 to 1893', library='MOHAI, 2002.3.430', source=UW+'imlsmohai/id/1480',
            notes='A lantern slide coloured by hand from the negative of DN. The colours are those of the painter of the slide, who may never have seen the works.'),
    DP=dict(title='The Coppins Water Works from Ninth and Cherry', dated='after 1893', library='from Paul Dorpat, The Seattle Times, 14 September 1986', source=DORPAT, near=3,
            notes='A clipping of a newspaper column. Shops with false fronts stand on Ninth, where the map of 1893 has none, and the wind wheel is gone. The timeline ends '
                  'in 1893 and shows that year. The house at the right is 704 Ninth.'),
    DQ=dict(title='The tower of the Coppins Water Works from the Haller house', dated='between 1890 and 1900', library='from Paul Dorpat', source=DORPAT,
            notes='The tower from the south-east, over the roofs. Dorpat thinks it was taken from the house of Granville Haller at Minor and James, and the bearing agrees. Behind the tower, '
                  'at the left, is the brick Central School. One of the two pipes of the tower is gone.'),
    DR=dict(title='From the water tower · east over Terry', dated='about 1891', library='Warner 304, from Paul Dorpat and Ron Edge', source=DORPAT, near=4.5,
            notes='Arthur C. Warner stood on the flat roof over the gallery of the Coppins Water Works. The house at the corner of the fenced lot is 804 Terry. The row on Marion stands behind '
                  'the open block. This is the right part of a panorama that Ron Edge joined. The University of Washington has a print of the plate.'),
    DS=dict(title='From the water tower · north to Marion', dated='about 1891', library='A. C. Warner, from Paul Dorpat and Ron Edge', source=DORPAT, near=4.5,
            notes='The left part of the same panorama, from the same roof. The empty block below, between Ninth and Terry, had a picket fence around it.'),
    DT=dict(title='From the water tower · south-east to the Haller house', dated='about 1891', library='from Paul Dorpat', source=DORPAT, near=4.5,
            notes='Taken from the flat roof over the gallery. The street that comes in at the left is Cherry, the one that crosses it is Terry, and James lies beyond. The names were lettered on the '
                  'print by Carrie Campbell Coe, who lived nearby. The house of Granville Haller is the large one at the left, and the stack behind its tower is that of the Union Trunk Line, whose cars '
                  'ran from March 1891. The cottage on the lawn gave way to a larger house by 1893.'))
FIRST = dict(DN=-1301, DO=-1351, DP=-1401, DQ=-1451, DR=-1501, DS=-1551, DT=-1601)


def write(folder, cameras, made, pose):
    rows = []
    for n, p in cameras.items():
        file, cut = SCAN[n]
        if not (folder/file).exists():
            continue
        with Image.open(folder/file) as im:
            im = im.convert('RGB').crop(cut or (0, 0, *im.size))
        assert im.size == SIZE[n], (n, im.size)
        im.save(PUBLIC/f'survey/later/{n}.jpg', quality=92, optimize=True)
        im.thumbnail((248, 170))
        im.save(PUBLIC/f'survey/thumb/{n}.jpg', quality=80)
        words = dict(WORDS[n])
        whole = {k: a for k, a in made[n].items() if a[1][1] is not None}
        rows.append({**entry(n, p, whole, size=SIZE[n], first=FIRST[n], source=words.pop('source'), **words), 'size': SIZE[n]})
        print(n, 'error at 900 wide', rows[-1]['rms'])
    path = DATA/'later/photographs.json'
    new, old = {q['letter']: q for q in rows}, json.loads(path.read_text())['photos']
    old = [new.pop(q['letter'], q) for q in old]
    path.write_text('{"photos": [\n'+',\n'.join('  '+json.dumps(q, ensure_ascii=False) for q in [*old, *new.values()])+'\n]}\n')

    file = DATA/'later/captions.json'
    captions = json.loads(file.read_text())
    x, y, z, az, tilt, roll, fov = pose.tolist()
    captions['CL']['pose'] = dict(cam=np.round([x, y, z], 3).tolist(), az=round(az, 6), tilt=round(tilt, 6), roll=round(roll, 6), fov=round(fov, 4))
    file.write_text('{\n'+',\n'.join(f'{json.dumps(k)}: {json.dumps(c, ensure_ascii=False)}' for k, c in captions.items())+'\n}\n')
    later_photographs.recaption()


def main():
    np.set_printoptions(suppress=True)
    pose, sd, off = from_tower()
    print('CL', pose.round(4), '±', sd.round(3))
    print('  ', {k: round(float(e), 1) for k, e in off.items()})
    cameras, s, sds, sizes, made = solve_tower(pose[2])
    errors = dict(sds)
    cameras['DO'], rms = solve_slide(cameras['DN'])
    made['DO'] = {}
    for k, (x, (u, v)) in made['DN'].items():
        if v is not None:
            a = SLIDE@[u, v, 1]
            made['DO'][k] = x, tuple(a[:2]/a[2]-SCAN['DO'][1][:2])
    for n in FROM:
        cameras[n], errors[n], made[n] = solve_roof(n, s)
    cameras = dict(sorted(cameras.items()))
    for n, p in cameras.items():
        print(n, p.round(3), '±', errors[n].round(2) if n in errors else rms, 'fov', round(degrees(2*atan(SIZE[n][0]/2/p[6])), 1))
        for k, (x, (u, v)) in made[n].items():
            a = project(p, x, SIZE[n])[0]
            print(f'   {k:36}{a[0]-u:7.1f}'+('' if v is None else f'{a[1]-v:7.1f}'))
    print('\n'.join(f'{k:12}{a:9.2f} ± {getattr(sizes, k):.2f}' for k, a in vars(s).items()))
    if len(sys.argv) > 1:
        write(Path(sys.argv[1]), cameras, made, pose)


if __name__ == '__main__':
    main()
