"""The camera of CR, the Yesler mansion from Third and James, and the garden round the house.

    python3 -m seattle.fits.fit_yesler_mansion             prints the camera, its misses and the garden
    python3 -m seattle.fits.fit_yesler_mansion --write     puts the camera into the captions, and the
                                                           garden into data/later/ground/yards-yesler-mansion.json

Two points of Viewfinder were all that CR had. They put it 42 m too far west with a lens of 20
degrees. Here the corners of the house on the Sanborn map of 1893 give the place across the
picture. The map has no heights, so each line that is level on the house has one height that the
fit may choose. The wall, the walk and the two cable slots of James Street run on lines of the map
at the grade of the street. Upright posts give the tilt, and six points of houses on Jefferson and
the dome of the court house, all measured elsewhere, tie it to the hill.

The photographer worked from a window, so the place is held weakly to the house front of the
Scurrey Block, 616 Third Avenue.

The heights of the garden are read where the picture shows the foot of something whose place the
map has. A smooth surface goes through them, and what stands or lies in the garden is put where
the ray through its foot meets it. See docs/research/yesler-mansion.md.
"""
import json
import sys

import numpy as np
from scipy.optimize import least_squares

from seattle.fits.fit_columbia import pose
from seattle.paths import DATA
from seattle.tools import later_photographs

SIZE = np.array([1300, 939.])
# Name, east and north on the map, a height or the name of a level line, pixels across and down.
CORNERS = [
    ('carriage porch, north west', -65.1, -624.4, 'porch', 527, 462), ('carriage porch, north east', -61.6, -624.4, 'porch', 437, 462),
    ('north porch, north east', -52.3, -629.4, 'porch', 388, 460),
    ('bay, east', -67.4, -627.2, 'porch', 611, 458), ('bay, west', -70, -627.2, 'porch', 673, 462), ('bay, at the wall', -71.8, -629.8, 'porch', 727, 457),
    ('wing, north west', -71.9, -629.1, None, 740, None), ('wing, north east', -65.4, -629.1, None, 606, None),
    ('eave of the wing, west', -72.6, -628.4, 'eave', 745, 333), ('eave of the wing, east', -64.7, -628.4, 'eave', 583, 341),
    ('eave of the corner', -80.9, -629.8, 'eave', 965, 318),
    ('veranda, east', -76.6, -627.2, 'porch', 808, 457), ('north-west corner', -80.2, -630.4, None, 947, None),
    ('west bay, north', -81.8, -631.8, None, 998, None), ('west bay, south', -81.8, -634.4, None, 1027, None), ('part by the tower', -82.2, -641.8, None, 1075, None),
    ('peak of the tower', -81.4, -646.8, 'tower', 1098, 165), ('veranda, south west', -85.4, -648.8, 'porch', 1205, 440),
    ('dome of the court house', 316.6, -840.0, 77.2, 114.2, 147.1), ('portico of the court house', 298.4, -839, 45., 142, None)]
LEVELS = ['eave', 'porch', 'tower']


def row(slope, start, columns):
    return [(u, slope*u+start) for u in columns]


# Lines along the street: north at x = -95 and its slope, how far it may move, pixels.
LINES = [
    ('foot of the wall', -610.8, -.0124, .35, row(.3541, 556.2, (540, 700, 850, 1060))+row(.3273, 568.6, (5, 75, 145))),
    ('top of the wall', -610.8, -.0124, .35, row(.3171, 541.7, (520, 700, 860, 1000, 1200))+row(.299, 539.2, (5, 75, 145))),
    ('kerb', -607.5, -.0149, 1.5, [(5, 608), (120, 649), (240, 692), (360, 738), (480, 784), (600, 829), (720, 873), (860, 925)]),
    ('south slot', -601.55, -.0149, .6, [(0, 740), (100, 788), (200, 835), (300, 888), (400, 938)]),
    ('north slot', -598.45, -.0149, .6, [(0, 868), (110, 938)])]
# Posts and corners that stand upright: pixels across, and how far they lean per pixel down.
UPRIGHT = [(156, .015), (275, .010), (304, .0), (533, .024), (627, .026), (672.5, .040), (836, .036), (855, .032), (1080, .042), (1104, .044), (1138, .034), (1209, .028)]
# Roofs on Jefferson Street with heights from other photographs, pixels, and how sharp they are.
HILL = [(123.85, -711.25, -2.45, 58, 350.5, 3, 3), (123.85, -721.4, -2.45, 112, 351.5, 3, 3), (127.4, -714.5, -.5, 72, 339, 6, 3),
        (127.4, -726, -2.7, 137, 356, 8, 3), (61.5, -673, -7.8, 38, 358, 4, 2), (61.5, -687.6, -7.8, 137, 359.5, 4, 2)]
MAP = .4  # metres that a corner of the map may be off
GRADE = .1133  # of James Street from Third to Fourth on the map

PLAN = np.array([c[1:3] for c in CORNERS])
N, K = len(CORNERS), len(LINES)


def parts(q):
    z = dict(zip(LEVELS, q[7:10]))
    heights = np.array([z.get(c[3], c[3] if isinstance(c[3], float) else -15.) for c in CORNERS])
    return q[:7], heights, PLAN+q[10:10+2*N].reshape(-1, 2), q[10+2*N:]


def lens(cam):
    return SIZE[0]/2/np.tan(np.radians(cam[6]/2))


def project(cam, points):
    q = pose(cam)
    x, y, z = np.array(q['axes']) @ (np.atleast_2d(points)-q['cam']).T
    return np.stack([SIZE[0]/2+lens(cam)*x/z, SIZE[1]/2-lens(cam)*y/z], -1)


def ray(cam, u, v):
    return np.array(pose(cam)['axes']).T @ [(u-SIZE[0]/2)/lens(cam), (SIZE[1]/2-v)/lens(cam), 1]


def along(cam, rest):
    """How far each point of a line is off, in pixels down."""
    miss = []
    for k, (_, north, slope, _, points) in enumerate(LINES):
        for u, v in points:
            r = ray(cam, u, v)
            t = (north+rest[k]+slope*(cam[0]+95)-cam[1])/(r[1]-slope*r[0])
            p = cam[:3]+t*r
            miss.append((p[2]-(rest[K+k]+rest[2*K]*(p[0]+95)))*lens(cam)/t)
    return np.array(miss)


def misses(q):
    cam, heights, plan, rest = parts(q)
    uv = project(cam, np.c_[plan, heights])
    r = [(uv[i, j]-c[4+j])/2 for i, c in enumerate(CORNERS) for j in (0, 1) if c[4+j] is not None]
    r += list(((plan-PLAN)/MAP).ravel())+list(along(cam, rest)/2)+[rest[k]/line[3] for k, line in enumerate(LINES)]
    r += [(rest[2*K]-GRADE)/.02, (rest[K+3]-rest[K+4])/.05, rest[K+3]+29.5, (q[9]+7)/.8]
    for u, lean in UPRIGHT:
        top = cam[:3]+np.array(pose(cam)['axes']).T @ [(u-SIZE[0]/2)/40, 0, 30]
        a, b = project(cam, [top, top-[0, 0, 4]])
        r.append(((b[0]-a[0])/(b[1]-a[1])-lean)/.01)
    for x, y, z, u, v, su, sv in HILL:
        a, b = project(cam, (x, y, z))[0]
        r += [(a-u)/su, (b-v)/sv]
    return np.array(r+[(cam[1]+589.6)/.8])


def solve():
    q = np.r_[-99., -586.3, -18.4, -1.942, -.047, -.0225, 54, -15.4, -20.4, -7.5, np.zeros(2*N+K), [-29.3]*K, GRADE]
    scale = np.r_[1, 1, 1, .01, .01, .01, 1, 1, 1, 1, np.full(2*N, .3), np.full(2*K, .5), .01]
    s = least_squares(misses, q, loss='soft_l1', x_scale=scale, max_nfev=300)
    return s.x, np.sqrt(np.abs(np.diag(np.linalg.pinv(s.jac.T @ s.jac)))), s.cost


# ---- the garden. Heights of its ground at places of the map. The first rows are seen in CR.
SEEN = [
    (-104, -612, -28.95), (-96, -612, -27.75), (-88.3, -612, -26.9), (-80, -612, -25.8), (-71, -612, -24.8), (-65.5, -612.4, -24.05), (-59, -612, -23.2), (-55, -612.2, -22.75), (-50.7, -612.2, -22.2), (-45, -612.2, -21.5),  # just below the coping
    (-75.4, -611.6, -25.75), (-75.4, -614.5, -25.2), (-63, -611.6, -24.35), (-63, -614, -23.95),  # in the two gates
    (-73.4, -629, -25.0), (-79.6, -625.6, -25.1), (-85.2, -630.8, -26.15), (-85.2, -636, -26.3), (-88.6, -639, -26.0),  # at the foot of the house
    (-70.2, -625.8, -24.2), (-65.8, -623, -24.25), (-60.8, -623, -24.0), (-55, -628.3, -23.6)]
GUESSED = [
    (-109, -612, -30.0), (-39.5, -613, -20.85), (-51, -630, -23.4), (-50, -640, -24.2), (-50, -648.5, -25.0), (-60, -650, -25.2), (-68, -652.5, -25.6), (-77, -652, -26), (-86, -650, -26.4),
    (-110, -622, -30.3), (-110, -640, -30.7), (-110, -660, -31.5), (-110, -682, -33.4), (-95, -683, -31.9), (-75, -683.5, -30.7), (-55, -684, -29.2), (-40, -684, -27.3), (-51, -672, -28.0),
    (-80, -666, -28.9), (-62, -666, -28.1), (-39.5, -630, -21.2), (-39.5, -640, -22), (-39.5, -650, -23.6), (-39.5, -660, -24.8), (-39.5, -670, -25.9), (-97, -632, -28.0), (-99, -650, -28.7)]
# What grows: the foot, the row of its top, how wide it is in pixels, and metres that it is
# brought nearer, for one whose foot would else come out under the veranda.
TREES = [('two trees by Fourth', [(92, 536, 380, 112), (175, 534, 373, 130)]),
         ('the leaning tree', [(762, 640, 415, 125)]), ('trees before the veranda', [(872, 625, 445, 98), (1058, 648, 430, 200, 1.6)]),
         ('young trees behind the wall', [(588, 697, 600, 42), (628, 708, 640, 30), (697, 720, 660, 40), (770, 745, 640, 62), (740, 730, 660, 24), (797, 752, 680, 22),
                                          (858, 765, 700, 26), (928, 785, 742, 16), (985, 806, 738, 36), (1115, 835, 745, 20), (1192, 702, 620, 62), (259, 565, 530, 16)])]
SHRUBS = [('the dark bush by the gate', [(670, 668, 600, 66)]), ('bushes by Fourth', [(50, 522, 480, 70), (20, 535, 505, 60), (130, 555, 515, 60), (175, 575, 545, 45), (380, 520, 472, 70)]),
          ('bushes on the bank of the drive', [(300, 556, 532, 24), (318, 560, 538, 20), (338, 566, 544, 24), (355, 570, 548, 20), (372, 574, 550, 22), (400, 576, 555, 26), (430, 582, 560, 26)]),
          ('plants along the upper path', [(900, 652, 640, 14), (940, 657, 645, 14), (985, 661, 648, 14), (1030, 662, 650, 14), (1075, 661, 648, 14), (1120, 658, 645, 14), (1165, 653, 640, 14), (1135, 697, 668, 26)]),
          ('plants along the lower path', [(870, 675, 664, 14), (905, 682, 672, 14), (950, 688, 678, 14), (1000, 695, 684, 14), (1050, 702, 690, 14), (1100, 707, 695, 14), (1150, 708, 696, 14), (1200, 708, 695, 14)]),
          ('the round flower bed', [(815, 714, 703, 22), (840, 722, 709, 22), (870, 730, 716, 22), (900, 733, 720, 22), (890, 718, 706, 22), (860, 712, 700, 22)]),
          ('the oval bed', [(445, 612, 602, 18), (468, 606, 596, 18), (495, 607, 597, 18), (472, 598, 575, 10)])]
# Light edges of paths and beds.
EDGES = [('edge of the upper path', [(880, 640), (930, 655), (1000, 662), (1060, 663), (1120, 660), (1200, 650)]),
         ('edge of the path at the foot of the house', [(1060, 652), (1110, 643), (1160, 632), (1210, 620)]),
         ('edge of the lower path', [(790, 667), (860, 675), (920, 687), (1000, 697), (1060, 706), (1110, 710), (1220, 709)]),
         ('edge of the drive by the gate', [(562, 678), (600, 672), (640, 662)]),
         ('edge of the footpath, east', [(262, 612), (330, 600), (400, 588), (480, 575)])]


def surface(spots):
    """The smooth surface that src/later/ground/plan.js draws through the spots."""
    p = np.array(spots, float)
    near = lambda x, y: np.sqrt((x[..., None]-p[:, 0])**2+(y[..., None]-p[:, 1])**2+16)
    a = np.ones((len(p)+1,)*2)
    a[:-1, :-1], a[-1, -1] = near(p[:, 0], p[:, 1]), 0
    w = np.linalg.solve(a, np.r_[p[:, 2], 0])
    return lambda x, y: near(np.asarray(x, float), np.asarray(y, float)) @ w[:-1]+w[-1]


def foot(cam, height, u, v):
    """Where the ray through a pixel meets the garden."""
    r = ray(cam, u, v)
    r /= np.linalg.norm(r)
    s = np.arange(20, 130, .02)
    way = cam[:3]+s[:, None]*r
    return way[np.argmax(way[:, 2] < height(way[:, 0], way[:, 1]))]


def tall(cam, at, v):
    """Height of what stands there and ends at a row."""
    r, flat = ray(cam, project(cam, at)[0][0], v), np.hypot(*(at-cam[:3])[:2])
    return cam[2]+r[2]/np.hypot(*r[:2])*flat-at[2]


def garden(cam):
    height = surface(SEEN+GUESSED)
    grown = {}
    for sort, groups in (('tree', TREES), ('shrub', SHRUBS)):
        for name, plants in groups:
            rows = []
            for u, v, top, wide, *nearer in plants:
                p = foot(cam, height, u, v)
                if nearer:
                    p -= nearer[0]*np.r_[p[:2]-cam[:2], 0]/np.hypot(*p[:2]-cam[:2])
                rows.append([round(float(c), 1) for c in (*p[:2], max(.35, tall(cam, p, top)), wide*np.linalg.norm(p-cam[:3])/lens(cam))])
            grown[name] = sort, rows
    lines = {name: [foot(cam, height, *e) for e in points] for name, points in EDGES}
    return grown, {n: ([[round(float(c), 1) for c in p[:2]] for p in l], [round(float(height(p[0], p[1]))+.12, 2) for p in l]) for n, l in lines.items()}


# The coping: the row of the photograph from Fourth to the last pixel at Third.
COPING = [(-37.9, -20.3), (-50.7, -21.9), (-60, -23.05), (-65, -23.65), (-71.1, -24.5), (-80, -25.55), (-88.3, -26.65), (-96, -27.5), (-104, -28.7), (-110.5, -30.0)]


def records(cam):
    life = {'built': [1888.27, 1893.4], 'start': 1891.3, 'gone': [1893.5, None]}
    base = {'sources': ['photograph CR', 'docs/research/yesler-mansion.md'], 'guessed': 'the year'}
    top = lambda x: round(float(np.interp(-x, [-a for a, _ in COPING], [b for _, b in COPING])), 2)
    wall = lambda i, name, line, posts, why, level=None, **more: {'id': f'M-yesler-wall-{i}', 'name': name, 'kind': 'wall', 'surface': 'stone', 'width': .5, 'line': line,
                                                                  'level': level or [top(x) for x, _ in line], **({'posts': posts} if posts else {}), **life, 'why': why, **base, **more}
    # The walk of James ends where the wall begins, and the lawn begins in the middle of the wall.
    walk = lambda x: -610.45-.0149*(x+112)
    inside = [-110.95, round(walk(-111)+.06, 2), -37.95, round(walk(-38)+.06, 2), -38.1, -640, -38.45, -660, -38.9, -684.7, -111.5, -683.8, -111.05, -640]
    round_ = [-111, -610.0, -37.3, -610.9, -38.3, -685.3, -112, -684.4]
    spots = [list(s) for s in SEEN+GUESSED]
    at = lambda x: [x, round(walk(x)-.12, 2)]
    on_map = 'The map of 1893 writes that the block is bounded by a stone retaining wall. '
    out = [
        {'id': 'M-yesler-block-early', 'name': 'Ground of the Yesler block', 'kind': 'yard', 'outline': round_, 'spots': spots, 'fade': 14, 'step': 8, 'level': -26, 'bank': 1.5,
         'built': [1883.2, 1884.6], 'start': 1884.38, 'gone': [1888.27, 1893.4], 'end': 1891.3,
         'why': 'The ground at the foot of the house, as CR has it, let down to the old slope at the streets, for no wall is known before 1893.', 'sources': base['sources'], 'guessed': 'all but the foot of the north and west sides'},
        {'id': 'M-yesler-block', 'name': 'Garden of the Yesler block', 'kind': 'yard', 'outline': inside, 'spots': spots, 'walled': True, 'step': 1.5, 'level': -26, 'bank': 1.5, **life,
         'why': 'The lawn lies level with the coping of the wall on James. Its heights are read in CR at the coping, in the two gates and at the foot of the house.', **base,
         'guessed': 'the year, and the heights south and west of the house and along Fourth'},
        {'id': 'M-yesler-bare', 'name': 'Garden of the Yesler block', 'kind': 'bare', 'outline': [-111, -610.5, -37.5, -611.4, -38.5, -684.8, -112, -684], 'built': [1883.2, 1884.6], 'start': 1884.38, 'gone': [1893.5, None],
         'why': 'What grew here is recorded from CR.', 'sources': base['sources']},
        wall('james-east', 'Stone wall on James, from Fourth to the small gate', [at(-37.9), at(-50.7), at(-58.9), [-60.4, -611.7], [-61.1, -612.5]], [23.55],
             on_map+'CR shows it of rough stone in courses under a light coping, a metre high on the side of the walk. It turns in at the gate and ends at a white pier.'),
        wall('james-middle', 'Stone wall on James, between the gates', [[-63.1, -612.7], [-63.4, -611.9], at(-64.4), at(-71), [-72.4, -611.5], [-73.0, -612.0], [-73.3, -612.8]], [.05, 11.65],
             on_map+'It curves in at both ends to the piers of the gates.'),
        wall('james-west', 'Stone wall on James, from the drive to Third', [[-76.9, -613.3], [-77.2, -612.3], [-78.2, -611.5], at(-79.6), at(-96), at(-104), at(-109.4), [-110.9, -611.6]], [.05],
             on_map+'The corner at Third is out of the picture. A photograph of 1901 (imlsmohai 2848) has broad stone steps there, which are not drawn.'),
        wall('third', 'Stone wall on Third', [[-110.9, -611.6], [-111, -630], [-111, -640], [-111.2, -660], [-111.5, -683.8]], None, on_map+'A photograph from Third and Jefferson (seattle 2842) shows it, about 1.5 m high.',
             [-30.0, -30.6, -30.8, -31.6, -33.4], guessed='the year and the height'),
        wall('jefferson', 'Stone wall on Jefferson', [[-111.5, -683.8], [-95, -684], [-75, -684.2], [-55, -684.5], [-38.9, -684.7]], None, on_map.strip(), [-33.4, -31.8, -30.6, -29.1, -27.2], guessed='the year and the height'),
        wall('fourth', 'Stone wall on Fourth', [[-38.9, -684.7], [-38.6, -670], [-38.5, -660], [-38.4, -650], [-38.2, -640], [-38.1, -630], [-38.0, -622], [-37.9, -611.5]], None, on_map.strip(),
             [-27.2, -25.7, -24.4, -22.7, -21.0, -20.2, -19.9, -20.3], guessed='the year and the height'),
        {'id': 'M-yesler-poles', 'name': 'Poles at the kerb of James', 'kind': 'pole line', 'line': [[-66.9, -607.3], [-71.9, -607.3]], 'high': [10.2, 7.0], 'arms': 0, **life,
         'why': 'A dark pole and a lower one, painted white, stand at the edge of the raised walk.', **base}]
    lawn = surface(SEEN+GUESSED)
    # Two corners at the walk with its height, the ends of the walls, and the two piers.
    for i, name, west, east, ends in (
            ('carriage', 'Ground before the carriage gate', (-79.7, -26.72), (-70.9, -25.55), [(-72.5, -611.55), (-73.15, -612.2), (-73.3, -613.0), (-76.9, -613.4), (-77.25, -612.3)]),
            ('small', 'Ground before the small gate', (-64.5, -24.73), (-58.8, -24.02), [(-60.6, -611.9), (-61.1, -612.6), (-63.1, -612.8), (-63.4, -611.9)])):
        ring = np.array([(west[0], walk(west[0])+.2), (east[0], walk(east[0])+.2), *ends])
        piers = [p for p in ends if p[1] < -612.55]
        known = np.array([(*ring[0], west[1]), (*ring[1], east[1]), *((x, y, float(lawn(x, y))+.03) for x, y in piers)])
        slope = np.linalg.lstsq(np.c_[known[:, :2], np.ones(len(known))], known[:, 2], rcond=None)[0]
        out.append({'id': f'M-yesler-gate-{i}', 'name': name, 'kind': 'fill', 'surface': 'gravel', 'outline': ring.round(2).ravel().tolist(), 'level': (np.c_[ring, np.ones(len(ring))] @ slope).round(2).tolist(), **life,
                    'why': 'Outside the piers the ground runs down to the walk, below the ends of the walls.', **base})
    grown, edges = garden(cam)
    for k, (name, (sort, at)) in enumerate(grown.items()):
        out.append({'id': f'M-yesler-plants-{k+1}', 'name': name[0].upper()+name[1:], 'kind': 'plants', 'sort': sort, 'at': at,
                    **({'built': [1884.6, 1888.27], 'start': 1885.5, 'gone': [1893.5, None]} if name in ('two trees by Fourth', 'the leaning tree', 'trees before the veranda') else life),
                    'why': 'They stand in CR. The foot of each is seen, and the ground gives its distance.' if len(at) > 1 else 'It stands in CR. Its foot is seen, and the ground gives its distance.', **base, 'guessed': 'the year they were planted'})
    for k, (name, (line, level)) in enumerate(edges.items()):
        out.append({'id': f'M-yesler-edge-{k+1}', 'name': name[0].upper()+name[1:], 'kind': 'wall', 'surface': 'stone', 'width': .22, 'height': .15, 'line': line, 'level': level, **life,
                    'why': 'A low light edging in CR.', **base})
    return out


def main():
    q, error, cost = solve()
    cam, heights, plan, rest = parts(q)
    uv = project(cam, np.c_[plan, heights])
    print('cost', round(cost, 1), 'camera', *cam.round(5), '+-', *error[:7].round(3))
    print('levels', dict(zip(LEVELS, q[7:10].round(2))), 'lines at x = -95', *rest[K:2*K].round(2), 'grade', rest[2*K].round(4))
    for i, c in enumerate(CORNERS):
        print(f'  {c[0]:28s}', *(f'{uv[i, j]-c[4+j]:6.1f}' if c[4+j] is not None else '     -' for j in (0, 1)), '  on the map', *(plan-PLAN)[i].round(2))
    off = along(cam, rest)
    for name, *_, points in LINES:
        print(' ', name, *off[:len(points)].round(1))
        off = off[len(points):]
    print('  hill', *[(project(cam, h[:3])[0]-h[3:5]).round(1).tolist() for h in HILL])
    found = records(cam)
    for r in found:
        print(' ', r['id'], r['name'], r.get('at') or r.get('line') or '')
    if '--write' not in sys.argv:
        return
    path = DATA/'later/captions.json'
    captions = json.loads(path.read_text())
    captions['CR']['pose'] = {'cam': cam[:3].round(3).tolist(), 'az': round(cam[3], 6), 'tilt': round(cam[4], 6), 'roll': round(cam[5], 6), 'fov': round(cam[6], 4)}
    path.write_text('{\n'+',\n'.join(f'{json.dumps(k)}: {json.dumps(v, ensure_ascii=False)}' for k, v in captions.items())+'\n}\n')
    # The corners stand in the photograph as marks. Those of Viewfinder are left out in the captions.
    photos = later_photographs.stored()
    for q in photos:
        if q['letter'] == 'CR':
            at = np.c_[plan, heights].round(3)
            at[[c[0].startswith('dome') for c in CORNERS], 2] = 79.6  # the finial, solved later with the court house
            q['marks'] = [m for m in q['marks'] if m['i'] > -9101]+[
                dict(i=-9101-i, id=f'cr-{i+1}', name=c[0], xyz=at[i].tolist(), obs=[round(c[4]/SIZE[0], 5), round(c[5]/SIZE[1], 5)], modeled=False) for i, c in enumerate(CORNERS) if c[5] is not None]
    later_photographs.write(photos)
    later_photographs.recaption()
    (DATA/'later/ground/yards-yesler-mansion.json').write_text('[\n'+',\n'.join(json.dumps(r, ensure_ascii=False) for r in found)+'\n]\n')


if __name__ == '__main__':
    main()
