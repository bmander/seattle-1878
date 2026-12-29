"""The ground, the fences, the stumps and the brush at Second and Virginia, from photograph IA of 1882.

    python3 -m seattle.fits.fit_belltown_second      writes data/later/ground/yards-belltown-second.json

IA is Watkins's plate 5226. Its camera stands in the line of Stewart Street, 27.7 m high, so that street was not cut
through the brow of Denny Hill yet. The ground below the lower edge of the picture cannot reach above the sight
lines of that edge, and the feet of fences, houses and of the road give heights beyond it. The model of 1878 has
the slope four to eight metres too high there, for it draws a straight line between the heights printed in 1893.

e counts metres east of the middle of Front Street, s metres north of the middle of Stewart, along the streets.
Pixels are those of the scan, 768 wide.
"""
import json

import numpy as np
from scipy.interpolate import RBFInterpolator
from shapely.geometry import Point, Polygon

from seattle.paths import DATA

FILE = DATA/'later/ground/yards-belltown-second.json'
O, E, N = np.array([-301.7, 508.3]), np.array([.9598, .2807]), np.array([-.2807, .9598])
PHOTO = next(q for q in json.loads((DATA/'later/photographs.json').read_text())['photos'] if q['letter'] == 'IA')
(WIDE, HIGH), EYE, AXES = PHOTO['size'], np.array(PHOTO['cam']), np.array(PHOTO['axes'])
FOCAL = WIDE/2/np.tan(np.radians(PHOTO['fov']/2))
SEEN = {'built': [1878.42, 1882.85], 'start': 1881.5, 'gone': [1882.85, 1888.27], 'end': 1886.6, 'sources': ['photograph IA', 'docs/research/belltown-1882.md']}
RING = [(64, 30), (90, 24), (140, 20), (200, 22), (222, 60), (222, 150), (190, 196), (150, 212), (112, 206), (92, 176), (70, 150), (60, 110)]
SPOTS = [
    # Below the camera: under the sight lines of the lower edge.
    (90, 30, 7.8), (110, 30, 12.8), (125, 30, 16.2), (140, 30, 18.8), (154, 30, 19.8), (170, 30, 18.6),
    (85, 45, 5.5), (110, 45, 10.2), (130, 45, 13.6), (150, 45, 14.6), (170, 45, 15.2), (195, 45, 18.5),
    (84, 78, 0), (109, 78, 3.7), (123, 78, 4.8), (139, 78, 5.6), (154, 78, 6.5), (164, 78, 7.2), (180, 78, 9), (203, 78, 12),
    (80, 100, -3.8), (98, 100, -2.8), (114, 100, -1.8), (135, 100, -.6), (154, 100, .6), (167, 100, 1.4), (185, 100, 3.5), (205, 102, 6.5),
    # The road, the picket fence, the cottage, its closet and its sheds.
    (98, 110, -2.1), (98, 120, -1.9), (98, 131, -1.7), (98, 144, -1.4), (108.9, 127.7, -1.8), (116.8, 127.7, -1.1), (122.5, 127.7, -.8), (126.8, 127.7, .2), (108.9, 145.6, -1.2),
    (113, 134, -1.5), (121.4, 134, -1.6), (134, 126, .1), (125, 145, -.5), (155, 118, 1.6), (172, 128, 3), (200, 128, 5.6), (84, 125, -3.6),
    # The rail and the pickets behind it, and the fence at the white house.
    (126.4, 152, -1), (131.9, 152, -.9), (135.7, 152, -.7), (142.6, 152, .9), (172, 152, 3.6), (200, 152, 5.2),
    (105.6, 181.5, -.6), (110.9, 181.5, -.3), (117.6, 181.5, 0), (124.2, 181.5, .2), (130.7, 181.5, .5), (137.2, 181.5, .7), (141.7, 181.5, 1.1), (165, 181.5, 3.6),
    (124.7, 200, 2.7), (131.8, 200, 3.1), (138.8, 200, 4),
]
GROUND = RBFInterpolator([[*(O+e*E+s*N)] for e, s, _ in SPOTS], [z for *_, z in SPOTS], kernel='linear', smoothing=.05)


def place(e, s):
    return [round(float(v), 1) for v in O+e*E+s*N]


def street(p):
    d = np.asarray(p[:2])-O
    return float(d@E), float(d@N)


def ray(u, v):
    return np.array([(u-WIDE/2)/FOCAL, (HIGH/2-v)/FOCAL, 1])@AXES


def at(u, v, s):
    """The point of a sight line so many metres north of Stewart, as e and height."""
    way = ray(u, v)
    p = EYE+way*((s-(EYE[:2]-O)@N)/(way[:2]@N))
    return street(p)[0], float(p[2])


def foot(u, v):
    """Where a sight line meets the ground through the spots, as a place and how far away."""
    far = np.linspace(50, 230, 1200)
    points = EYE+ray(u, v)*far[:, None]
    below = np.nonzero(points[:, 2] < GROUND(points[:, :2]))[0]
    return (points[below[0]], far[below[0]]) if len(below) else (None, None)


# Middle, foot and top of a thing in the scan, and how wide it is in pixels.
STUMPS = [(351, 375, 361, 8), (369, 270, 262, 5), (524, 247, 231, 6), (538, 257, 240, 5), (550, 312, 290, 5), (573, 270, 250, 6), (621, 272, 257, 5), (687, 258, 240, 7), (703, 262, 246, 5), (629, 398, 357, 5), (547, 285, 268, 4), (425, 318, 304, 4), (242, 268, 261, 3), (263, 291, 273, 4), (171, 292, 280, 4), (640, 330, 318, 6), (740, 330, 318, 5), (660, 352, 342, 7), (600, 345, 334, 6)]
SNAGS = [(532, 266, 178, 9), (523, 340, 298, 8), (276, 356, 305, 3.5), (314, 348, 322, 5)]
# Brush: outlines in the scan where it grows thick, and where the ground is open.
THICK = [[(0, 372), (60, 368), (110, 356), (165, 332), (214, 306), (262, 296), (240, 320), (215, 345), (218, 412), (0, 412)],
         [(218, 352), (262, 350), (330, 352), (430, 358), (512, 352), (520, 412), (218, 412)],
         [(520, 330), (600, 315), (768, 300), (768, 412), (520, 412)],
         [(400, 282), (440, 276), (520, 286), (520, 300), (400, 302)], [(452, 312), (518, 312), (520, 345), (455, 345)]]
OPEN = [[(0, 365), (90, 352), (150, 326), (210, 290), (252, 262), (262, 268), (232, 296), (180, 332), (110, 368), (20, 412), (0, 412)]]


def rows():
    out = []

    def add(id, name, kind, why, guessed, **more):
        out.append({'id': id, 'name': name, 'kind': kind} | more | SEEN | {'why': why, 'guessed': guessed})
    add('Y-belltown-second', 'The hollow at Second and Virginia', 'yard',
        'The camera of IA looks down into a hollow here. The spots are feet of fences, houses and of the road, and the ground under the lower edge of the picture. The heights printed in 1888 and 1893 lie three to four metres higher, so the crossing was filled between.',
        'the ground between the spots, the slope just below the camera, and when it was filled', outline=[a for e, s in RING for a in place(e, s)], fade=14, step=2, spots=[[*place(e, s), z] for e, s, z in SPOTS])
    ring = [(70, 24), (140, 12), (205, 10), (250, 90), (280, 230), (262, 262), (112, 240), (108, 176), (62, 150), (56, 90)]
    add('O-belltown-second', 'The hill between Stewart and Lenora in photograph IA', 'bare', 'IA looks over this ground. It was cleared, and no firs stand on it.', 'the end', outline=[a for e, s in ring for a in place(e, s)])

    def fence(id, name, style, line, why, guessed):
        add('N-belltown-'+id, name, 'fence', why, guessed, style=style, line=[place(e, s) for e, s in line])
    fence('cottage', 'White pickets before the cottage at Virginia', 'low pickets', [(108.9, 145.8), (108.9, 127.7), (127, 127.7)], 'White pickets run along Second Street and down the south side of the yard in IA.', 'how far the corner stands from the camera')
    fence('cottage-rail', 'Rail behind the cottage at Virginia', 'rails', [(126, 152), (143, 152)], 'A thin rail on posts runs up the hill from the closet in IA.', 'how far away it stands')
    fence('gable-cottage', 'Pickets before the second house on Second', 'low pickets', [(105.6, 181.2), (142, 181.2)], 'Dark pickets run up the hill before the second house in IA.', 'how far away they stand')
    fence('white-house', 'Pickets at the house S673', 'low pickets', [(118.5, 200), (139, 200)], 'Dark pickets run up the hill beside the white house in IA.', 'how far away they stand')

    def plants(id, name, sort, seen, why):
        got = []
        for u, low, top, wide in seen:
            p, far = foot(u, low)
            if p is None:
                print('no ground under', id, u, low)
                continue
            got.append([round(float(p[0]), 1), round(float(p[1]), 1), round(float((low-top)/FOCAL*far), 1), round(float(max(.4, wide/FOCAL*far)), 1)])
        add('G-belltown-'+id, name, 'plants', why, 'how far away they stand, by a few metres', sort=sort, at=got)
    plants('second-stumps', 'Stumps on the hill at Virginia', 'stump', STUMPS, 'Stumps of the forest stand all over the hill in IA. The clear ones are given.')
    plants('second-snags', 'Burnt trunks on the hill at Virginia', 'snag', SNAGS, 'Dead trunks stand on the hill in IA, two of them black.')
    luck, thick, bare, kept, brush = np.random.default_rng(5226), [Polygon(p) for p in THICK], [Polygon(p) for p in OPEN], np.zeros((0, 2)), []
    while len(brush) < 520:
        pixel = luck.uniform((0, 270), (WIDE, HIGH))
        if not any(q.contains(Point(pixel)) for q in thick) or any(q.contains(Point(pixel)) for q in bare):
            continue
        p, far = foot(*pixel)
        if p is None or (len(kept) and np.min(np.hypot(*(kept-p[:2]).T)) < 1.1):
            continue
        e, s = street(p)
        if (108 < e < 137 and 125 < s < 146) or not (62 < e < 220):
            continue
        kept = np.vstack([kept, p[:2]])
        tall = luck.uniform(.4, 1.1)
        brush.append([round(float(p[0]), 1), round(float(p[1]), 1), round(tall, 1), round(tall*luck.uniform(1.6, 2.4), 1)])
    add('G-belltown-second-brush', 'Brush on the hill at Virginia', 'plants', 'Low brush covers the hill among the stumps in IA.', 'each single plant. The photograph shows where the brush is thick', sort='shrub', at=brush)
    return out


if __name__ == '__main__':
    made = rows()
    FILE.write_text('[\n'+',\n'.join(json.dumps(r, ensure_ascii=False) for r in made)+'\n]\n')
    for r in made:
        print(r['id'], len(r.get('at', r.get('spots', r.get('line', [])))), r['at'][:20] if r['id'] in ('G-belltown-second-stumps', 'G-belltown-second-snags') else '')
