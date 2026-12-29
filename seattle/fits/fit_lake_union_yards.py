"""Fences, poles and trees by Lake Union and at the foot of Queen Anne Hill, read off JC, JD, JF, JG and JH.

    python3 -m seattle.fits.fit_lake_union_yards            prints them
    python3 -m seattle.fits.fit_lake_union_yards --write    makes data/later/ground/yards-lake-union.json

A foot is a pixel of the scan, brought to the ground of the walk. A top is a height in the picture over that foot.
"""
import json
import sys

import numpy as np

from seattle.paths import DATA
from seattle.tools.photo_desk import Desk

FILE = DATA/'later/ground/yards-lake-union.json'
TIME = {"built": [1884.75, 1893.5], "start": 1890, "gone": [1893.5, None]}
WHEN = {'JH': {"built": [1893.5, 1902.0], "start": 1899, "gone": [1905.0, None]}, 'JG': {"built": [1890.8, 1893.5], "start": 1890.9}}
# The poles of JG stand on the bed of the lake, so far below the planks.
BELOW = {'JG': 6.5}

# id, name, style, feet, why
FENCES = {
    'JC': [
        ('white-rail', 'Long white rail fence', 'rails', [(560, 528), (705, 542), (815, 553), (900, 560), (1000, 567), (1108, 572)], 'A white fence of three rails runs across the open lots east of the house with the sunburst gable.'),
        ('walk-rail', 'Rail by the walk before the tall white house', 'rails', [(163, 553), (225, 562), (283, 572)], 'A dark rail guards the edge of the walk where it drops to the kitchen stair.'),
        ('walk-rail-east', 'Rail between the two houses', 'rails', [(308, 575), (360, 583), (430, 593)], 'The dark rail goes on along the walk to the next house.'),
        ('sunburst-rail', 'White rail east of the house with the sunburst gable', 'rails', [(542, 580), (590, 594), (637, 606)], 'A white rail falls away from the porch.'),
        ('veranda-rail', 'White rail before the house with the long veranda', 'rails', [(806, 539), (900, 545), (1018, 552)], 'A white fence of three rails closes the yard toward the street.'),
        ('garden-rail', 'White rail along the garden', 'rails', [(1057, 553), (1130, 549), (1196, 544)], 'A white fence of three rails goes on beyond the gate.'),
    ],
    'JD': [
        ('two-rail', 'White rail along the lower walk', 'rails', [(136, 1101), (300, 1083), (430, 1068), (558, 1053)], 'Two white rails on posts follow the walk in front of the garden.'),
        ('corner-rail', 'Rail at the bend of the street', 'rails', [(775, 952), (812, 941), (850, 930)], 'Two rails guard the walk above the bend.'),
        ('path-rail', 'Rail up the path', 'rails', [(885, 748), (935, 728), (985, 708)], 'Two rails climb beside the path to the houses above.'),
        ('white-boards', 'White rail before the barn', 'rails', [(1292, 806), (1360, 800), (1424, 793)], 'A white rail stands before the barn at the street.'),
        ('cable-rail', 'White rail beside the cable street', 'rails', [(1498, 772), (1550, 732), (1600, 694)], 'Two white rails guard the west walk of the street up the hill.'),
        ('west-rail', 'Fence below the wood', 'rails', [(133, 799), (190, 780), (243, 763)], 'A pale fence runs up toward the edge of the wood.'),
    ],
    'JF': [
        ('pales', 'Pales from the white house', 'pickets', [(490, 728), (630, 703), (775, 678)], 'A paling fence leads from the house in the foreground along the lots.'),
    ],
    'JH': [
        ('thomas-pales', 'Dark pales at the northwest corner of Westlake and Thomas', 'pickets', [(1348, 628), (1660, 680), (1990, 750)], 'Dark pales run along the walk of Westlake Avenue in front of the open lot north of Thomas Street.'),
        ('drug-rail', 'White rail beside the drug store', 'rails', [(3, 572), (65, 567), (128, 562)], 'Two white boards on posts close the drop beside the shed.'),
    ],
}
# id, name, arms, [(foot, height of the top in the picture)], why
POLES = {
    'JC': [('poles', 'Poles on the slope', 0, [((712, 622), 496), ((1232, 678), 582)], 'Two bare pale poles stand in the foreground.')],
    'JD': [
        ('poles-lower', 'Poles along the lower street', 1, [((295, 1032), 793), ((820, 1088), 880), ((979, 1040), 772), ((533, 975), 803)], 'Three tall poles stand on the near side of the street, and one on the walk before the white house.'),
        ('poles-bend', 'Poles from the bend to the hill', 0, [((1115, 945), 793), ((1372, 845), 745), ((1484, 805), 708)], 'Three poles follow the cars to the foot of the hill.'),
        ('poles-cable', 'Poles in the cable street', 0, [((1577, 800), 722), ((1647, 795), 702), ((1702, 726), 657)], 'Poles stand in the street that climbs the hill.'),
    ],
}
POLES |= {
    'JG': [('poles', 'Poles of the car line at the Western Mill', 3, [((928, 1012), 210), ((95, 950), 582)], 'A tall pole with crossarms stands across the street from the mill, and a short one beyond it.')],
    'JH': [
        ('poles-west', 'Poles on the west side of Westlake Avenue', 2, [((1227, 692), None), ((897, 575), 82), ((793, 543), 256), ((748, 526), 308), ((718, 516), 350)], 'Poles with two crossarms stand along the west walk. The top of the nearest is cut off by the edge and is set to ten metres.'),
        ('poles-east', 'Poles on the east side of Westlake Avenue', 2, [((143, 573), 110), ((317, 540), 248), ((397, 527), 316)], 'Poles with two crossarms stand along the east walk.'),
    ],
}
PLANTS = {
    'JD': [
        ('wood', 'Firs west of the houses', 'fir', [((x, y), t) for x, y, t in [(110, 760, 668), (150, 752, 660), (190, 748, 655), (228, 742, 662), (262, 730, 664), (300, 722, 668), (330, 712, 660), (130, 725, 652), (175, 720, 650), (215, 715, 655), (250, 706, 650), (290, 700, 655), (320, 694, 652), (455, 705, 655), (470, 690, 652)]],
         'A thick dark wood of young firs stands behind the houses at the left edge.', 'Each place in the wood: only its front edge and its tops are seen.'),
        ('street-tree', 'Leafy tree on the slope', 'tree', [((1726, 872), 722)], 'A broad tree stands alone on the slope below the hill street.', None),
        ('garden-shrubs', 'Shrubs before the white house', 'shrub', [((625, 925), 890), ((685, 930), 895), ((130, 1080), 1035), ((345, 1030), 995), ((385, 1032), 998)], 'Shrubs stand about the porch and beyond the lower walk.', None),
    ],
}


def top(desk, foot, y):
    """The height of the point over a foot that the picture has at the row y."""
    if y is None:
        return 10.0
    zs = foot[2]+np.linspace(0, 25, 501)
    rows = desk.px([[foot[0], foot[1], z] for z in zs])[:, 1]
    return float(np.interp(-y, -rows, zs)-foot[2])


def thomas():
    """The lots along Thomas Street, which climbs west of Westlake Avenue: the feet of the grocery and the cottage in JH."""
    corner, west, south = np.array((497, 1379)), np.array((-.8375, .5455)), np.array((-.5455, -.8375))
    spots = [[*(corner+w*west+s*south).round(1).tolist(), z] for w, z in ((18.5, -37.3), (22, -36.9), (27, -36.5), (33, -36.4), (40, -36.5)) for s in (4, 8, 12)]
    outline = [c for w, s in ((16, .5), (46, .5), (46, 18), (16, 18)) for c in (corner+w*west+s*south).round(1).tolist()]
    return {'id': 'Y-lake-union-thomas', 'name': 'Lots on the south side of Thomas Street west of Westlake Avenue', 'kind': 'yard', 'outline': outline, 'fade': 2.5, 'step': 2, 'spots': spots, 'built': [1884.6, 1890.95], 'start': 1890.5, 'gone': [1903.5, None],
            'why': 'JH shows the walk of Thomas Street climb 1.7 m along the side of the grocery and on to the cottage. The ground of the scene is level there.', 'guessed': 'The year, the depth of the lots, and the ground beyond 24 m from the corner.', 'sources': ['photograph JH', 'docs/research/lake-union.md']}


def rows():
    out = [thomas()]
    for table, kind in ((FENCES, 'fence'), (POLES, 'pole line'), (PLANTS, 'plants')):
        for letter, items in table.items():
            desk = Desk(letter)
            for name, title, sort, points, why, *guess in items:
                row = {'id': f'LU-{letter.lower()}-{name}', 'name': title, 'kind': kind}
                if kind == 'fence':
                    feet = [desk.foot(*p) for p in points]
                    row |= {'style': sort, 'line': [[round(float(c), 1) for c in p[:2]] for p in feet]}
                else:
                    feet = [desk.foot(*p) for p, _ in points]
                    high = [round(top(desk, p, y)+BELOW.get(letter, 0), 1) for p, (_, y) in zip(feet, points)]
                    at = [[round(float(c), 1) for c in p[:2]] for p in feet]
                    row |= {'line': at, 'high': high, 'arms': sort} if kind == 'pole line' else {'sort': sort, 'at': [p+[h] for p, h in zip(at, high)]}
                guessed = ['The years']+[g for g in guess if g]
                out.append(row | TIME | WHEN.get(letter, {}) | {'why': why, 'guessed': ' '.join(g+('' if g.endswith('.') else '.') for g in guessed), 'sources': [f'photograph {letter}']})
    return out


if __name__ == '__main__':
    found = rows()
    text = '[\n'+',\n'.join(json.dumps(r, ensure_ascii=False) for r in found)+'\n]\n'
    if '--write' in sys.argv:
        FILE.write_text(text)
    for r in found:
        print(r['id'], r.get('line') or r.get('at') or r.get('spots'), r.get('high', ''))
