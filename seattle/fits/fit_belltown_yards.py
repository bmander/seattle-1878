"""The ground, the fences and the plants of photograph BU, from its pixels.

    python3 -m seattle.fits.fit_belltown_yards     writes data/later/ground/yards-belltown-1884.json

BU looks south from the west walk of Front Street, see fit_belltown_1884.py. Places are taken in the frame of
the streets there: e metres to the east of the middle of Front Street, s metres to the north of Stewart, both along
the streets, which are turned by 16.3 degrees. A pixel alone gives a direction. The third number is where the
thing stands: `s` for what runs along Virginia, `e` for what runs along Front.
"""
import json

import numpy as np

from seattle.free_camera import ray
from seattle.fits.fit_belltown_1884 import SIZE
from seattle.paths import DATA
from seattle.tools import later_photographs

O, E, N = np.array([-301.7, 508.3]), np.array([.9598, .2807]), np.array([-.2807, .9598])
FILE = DATA/'later/ground/yards-belltown-1884.json'
SEEN = {'built': [1882.85, 1884.54], 'start': 1883.9, 'gone': [1884.55, 1888.27], 'end': 1886.5, 'sources': ['photograph BU', 'docs/research/belltown-1884.md']}


def camera():
    q = next(q for q in later_photographs.stored() if q['letter'] == 'BU')
    turn = np.array(q['axes'])
    return np.array(q['cam']), turn, SIZE[0]/2/np.tan(np.radians(q['fov']/2))


CAM, AXES, FOCAL = camera()


def street(xy):
    d = np.asarray(xy[:2])-O
    return float(d@E), float(d@N)


def plan(e, s):
    return O+e*E+s*N


def at(u, v, e=None, s=None):
    """The point that a pixel shows on the upright plane at an e or an s."""
    way = np.array([(u-SIZE[0]/2)/FOCAL, (SIZE[1]/2-v)/FOCAL, 1])@AXES
    along, want = (E, e) if e is not None else (N, s)
    return CAM+way*(want-(CAM[:2]-O)@along)/(way[:2]@along)


def place(e, s):
    return [round(float(a), 1) for a in plan(e, s)]


# The feet of houses, sheds, fences, stumps and banks: e, s and the elevation.
SPOTS = [
    (-26, 90, -13.1), (-16, 91, -12.7), (-20, 91, -12.9), (-14.5, 80, -12.4), (-14.5, 70, -12.2), (-27, 97, -13.3), (-15, 100, -12.6), (-16, 110, -12), (-36, 100, -14), (-30, 108, -13), (-24, 84, -13.1),
    (-41, 83, -14.6), (-48, 82, -15), (-44, 98, -14.6), (-48, 98, -15.2), (-48, 108, -15.3), (-48, 117, -15), (-38, 116, -13.6), (-23, 116, -12.2), (-30, 72, -14), (-42, 70, -15.2),
    (-14.2, 141, -10.4), (-16, 139, -11.2), (-20, 139, -11.4), (-25, 138, -12), (-30, 138, -12.3), (-36, 138, -12.6), (-46, 138, -14.5), (-13.3, 155, -8.2), (-15, 152, -8.9), (-21, 152, -9.8),
    (-25, 147, -11.3), (-30, 145, -12), (-46, 152, -15), (-15, 166, -9.2), (-25, 166, -11.8), (-40, 166, -14.8),
    # The fill of Virginia west of Front: its edge to the north, its middle, and the rail fence to the south.
    (-13.5, 135, -9.0), (-16.2, 135, -9.1), (-19, 134.5, -9.4), (-22.7, 135, -9.5), (-25.1, 135, -9.75), (-29, 133, -11.2), (-32.2, 133, -11.5), (-36, 132, -12.1), (-44, 131, -13.6), (-52, 128, -15.4),
    (-13.4, 126, -9.8), (-20, 126, -10.2), (-24, 125, -10.6), (-30, 125, -11.5), (-37, 125, -12.7), (-46, 124, -14.1),
    (-13.6, 118, -10.7), (-19.6, 118, -11), (-24, 118, -11.4), (-31.5, 118, -12.2), (-38.5, 118, -13.4), (-48, 118, -14.9),
    # The foot of the fill, the hollow before it and the two mounds of earth beside the walk.
    (-24, 138.5, -11.7), (-28.3, 139, -11.9), (-32, 137, -12.7), (-17, 145, -10.7), (-15.4, 147, -9.7), (-17, 150, -9.8), (-20, 151.5, -10), (-23, 143, -11.6), (-30, 143, -12), (-22, 149.5, -11), (-28, 149, -12),
]


def rows():
    out = []

    def add(id, name, kind, why, guessed=None, **more):
        out.append({'id': id, 'name': name, 'kind': kind} | more | {k: v for k, v in SEEN.items() if k not in more} | {'why': why} | ({'guessed': guessed} if guessed else {}))
    lots = dict(gone=[1893.5, None])
    ring = [(-12.4, 60), (-12.4, 172), (-30, 178), (-54, 172), (-60, 140), (-60, 80), (-50, 60), (-30, 56)]
    add('Y-belltown-1884', 'Lots at Front and Virginia', 'yard', 'The ground of 1878 lies up to six metres too low here. The spots are the feet of the houses, fences and stumps in photograph BU, and the rough fill of Virginia Street west of Front. The foot of 1725 Front agrees with the view from the shore of 1881. '
        'Nothing tells of filling outside the streets, so the ground keeps this height.', 'the ground between the spots, what lies behind the camera, and the date', outline=[a for e, s in ring for a in place(e, s)], fade=9, step=2,
        spots=[[*place(e, s), z] for e, s, z in SPOTS], **lots)
    del out[-1]['end']
    bare = [(-12.4, -40), (-12.4, 176), (-75, 176), (-85, 60), (-90, -40)]
    add('O-belltown-1884', 'The bluff west of Front Street in photograph BU', 'bare', 'BU looks over this ground, and no firs stand on it. What grew here is given one by one.', 'the end', outline=[a for e, s in bare for a in place(e, s)])

    def fence(id, name, style, line, why, guessed):
        add('N-belltown-'+id, name, 'fence', why, guessed, style=style, line=[place(e, s) for e, s in line])
    fence('virginia', 'Picket fence on the south side of Virginia', 'pickets', [(-13.5, 117.4), (-48.2, 117.4)], 'White pickets run down along the fill of Virginia Street from Front to the corner of the lots in BU.', 'where it ends at Front')
    fence('lots-1725', 'Board fence behind the lots of Front Street', 'low boards', [(-48.3, 82.3), (-48.3, 117.2)], 'Dark upright boards run from the stable to the corner at Virginia in BU.', 'their height')
    fence('lot-1723', 'Board fence between 1725 and 1723 Front', 'low boards', [(-26.2, 83.5), (-48.3, 82.6)], 'Old pale boards of uneven length stand before the stable in BU.', 'where the fence begins behind the house')
    fence('lot-1719', 'Board fence behind 1719 Front', 'low boards', [(-29, 66), (-41, 66)], 'A second fence of pale boards stands behind the first in BU, before the barn.', 'how far behind')
    # Rows of the scan: middle, foot, top, and the s or the e where it stands. Width in pixels.

    def plants(id, name, sort, rows, why, guessed):
        got = []
        for u, foot, top, where, wide in rows:
            low, high = at(u, foot, **where), at(u, top, **where)
            left, right = at(u-wide/2, foot, **where), at(u+wide/2, foot, **where)
            got.append([round(float(low[0]), 1), round(float(low[1]), 1), round(float(high[2]-low[2]), 1), round(float(np.hypot(*(right-left)[:2])), 1)])
        add('G-belltown-'+id, name, 'plants', why, guessed, sort=sort, at=got)
    plants('snags-1884', 'Burnt trunks at Virginia', 'snag', [
        (1040, 605, 490, dict(s=136.5), 18), (1130, 628, 535, dict(s=138), 26), (1175, 600, 480, dict(s=138), 26), (1052, 600, 430, dict(s=134), 7), (1255, 540, 483, dict(s=112), 12), (588, 360, 316, dict(s=20), 3), (600, 350, 308, dict(s=20), 6), (845, 446, 415, dict(s=72), 11)],
        'Burnt and broken trunks stand below the fill of Virginia and on the bluff in BU.', 'how far away they stand')
    plants('stumps-1884', 'Stumps at Virginia', 'stump', [(885, 630, 573, dict(s=137), 20), (1390, 630, 548, dict(s=140), 40), (1235, 625, 598, dict(s=140), 5), (1340, 620, 590, dict(s=140), 8), (1170, 610, 560, dict(s=139), 60)],
           'Stumps stand below the fill of Virginia in BU.', 'how far away they stand')
    plants('trees-1884', 'Round trees on the bluff', 'tree', [(645, 385, 355, dict(s=20), 32), (725, 372, 352, dict(s=0), 42), (515, 340, 312, dict(s=-25), 52), (825, 442, 400, dict(s=70), 26), (862, 445, 422, dict(s=74), 14), (375, 330, 298, dict(s=-60), 22)],
           'Low round trees stand on the bluff in BU.', 'how far away they stand')
    brush = [(u, foot, foot-h, dict(s=s), 1.4*h) for u, foot, h, s in (
        (700, 600, 42, 141), (730, 602, 40, 141), (755, 604, 34, 141), (790, 606, 30, 141), (840, 606, 36, 141), (870, 604, 30, 141), (610, 606, 18, 142), (650, 618, 30, 144), (680, 625, 30, 144), (560, 612, 16, 143),
        (255, 588, 18, 143), (285, 596, 22, 144), (320, 608, 22, 146), (345, 620, 20, 147), (900, 640, 22, 142), (950, 650, 24, 142), (1010, 640, 26, 141), (1060, 650, 24, 142), (1120, 660, 24, 142), (1190, 670, 24, 143), (1260, 680, 24, 143),
        (1330, 690, 26, 143), (1380, 700, 26, 143), (760, 660, 24, 145), (830, 680, 26, 146), (980, 690, 26, 146), (1100, 700, 26, 146), (1240, 720, 28, 147), (1360, 740, 28, 148), (520, 650, 22, 147), (450, 620, 14, 144),
        (445, 398, 22, 60), (470, 398, 28, 60), (495, 398, 26, 60), (520, 402, 22, 60), (580, 404, 34, 46), (430, 440, 10, 88), (660, 462, 22, 88), (740, 468, 14, 88), (600, 380, 30, 25), (825, 445, 22, 72), (960, 470, 14, 60), (1080, 495, 14, 60), (1120, 500, 12, 60))]
    plants('brush-1884', 'Brush at Virginia', 'shrub', brush, 'Brush grows along the walk, at the foot of the fill and on the lots in BU.', 'the place and the height of each plant')
    return out


if __name__ == '__main__':
    made = rows()
    FILE.write_text('[\n'+',\n'.join(json.dumps(r, ensure_ascii=False) for r in made)+'\n]\n')
    for r in made:
        print(r['id'], len(r.get('at', r.get('spots', r.get('line', [])))))
        if r['kind'] == 'plants':
            print('   ', r['at'][:9])
