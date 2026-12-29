"""What stands and grows between the houses of the hillside in photograph DD: brush, trees, fences and poles.

    python3 -m seattle.fits.fit_waterfront_cabins_ground <scan>            how much of each
    python3 -m seattle.fits.fit_waterfront_cabins_ground <scan> --write    the same, data/later/ground/yards-waterfront-cabins.json and its fences in fences.json

The scan is Ron Edge's numbered copy, 10000 x 3960 pixels, see fit_kikisoblu.py. Brush is dark on the
print and bare sand is pale. The slope is looked at every 1.9 m, and where a patch of it is dark a shrub
stands. The camera is that of fit_waterfront_cabins.py, and the heights of the slope are those of fit_pike_hill.py."""
import json
import sys

import numpy as np
from PIL import Image
from scipy.interpolate import LinearNDInterpolator

from seattle.fits.fit_waterfront_cabins import meet, pixel, solve
from seattle.paths import DATA

DARK = 74       # tone of a patch, 0 to 255, below which it is brush
STEP = 1.9
WHEN = {'built': [1893.5, 1897.5], 'start': 1893.7, 'gone': [1897.5, None]}
SEEN = {'sources': ['photograph DD', 'https://pauldorpat.com/2017/10/22/seattle-now-and-then-princess-angeline-at-home/']}
# The ground of 1878 south of the slope, down to the wharf: x, y, z.
SOUTH = [(-452, 291, -52.7), (-450, 295, -52.5), (-440, 291, -50.4), (-440, 295, -49.9), (-430, 291, -47.1), (-430, 295, -46.9), (-417, 291, -44.0), (-417, 300, -43.0), (-392, 291, -38.4)]
# Trees: x, a guess but for the first. Then the left and right edge of the crown, its top and the foot, in pixels.
TREES = [(-330, 3130, 3400, 870, 1240), (-330, 3450, 3760, 930, 1320), (-262, 1900, 2110, 465, 700), (-285, -80, 125, 670, 900)]
# Poles: x, a guess, then the column, the top and the foot. The feet of the tall ones are hidden.
POLES = [
    ('Poles on Front Street', 1, [(-315, 3700, 320, None), (-315, 8020, 760, None)]),
    ('Pole above Miles House', 0, [(-245, 1521, 35, None)]),
    ('Poles at Front and Pine', 0, [(-309, 150, 325, None), (-309, 2, 360, None)]),
    ('Pole with one arm at Front and Pine', 1, [(-301, 315, 385, None)]),
    ('Poles at the foot of the bluff', 0, [(-462, 7532, 2860, None), (-462, 6436, 2640, None), (-462, 6136, 2660, None)]),
    ('Poles by the stair of Pike Street', 0, [(-395, 7230, 2000, None), (-395, 6740, 2050, None)]),
]
# Fences of boards: x at either end, or none where the foot is seen on the slope. Then the top and the foot at each point.
FENCES = [
    ('Fence of boards below the Oxford', -341, -341, [(2430, 1185, 1290), (2980, 1205, 1300)]),
    ('Fence of boards on the bluff', None, None, [(2550, 1525, 1620), (3170, 1430, 1500), (3420, 1395, 1470)]),
]


def main():
    p = solve()
    ground = json.loads((DATA/'later/ground/pike-hill.json').read_text())
    hill = next(r for r in ground if r['id'] == 'Y-pike-hill')
    spots = np.array(hill['spots']+[list(q) for q in SOUTH], float)
    height = LinearNDInterpolator(spots[:, :2], spots[:, 2])

    def land(u, v):
        """Where the line of a pixel meets the slope."""
        return next(x for x in np.arange(-470, -341, .25) if (q := meet(p, x, u, v))[2] <= height(x, q[1]))

    houses = []
    for f in sorted((DATA/'later/records').glob('*.json')):
        for r in json.loads(f.read_text()):
            if isinstance(r, dict) and 'size' in r and -480 < r['at'][0] < -330 and 290 < r['at'][1] < 450 and (r.get('end') or 3000) > 1894.4 and (r.get('start') or 0) < 1894.4:
                t = np.radians(r.get('turn', 0))
                houses.append((*r['at'], r['size'][0]/2, r['size'][1]/2, np.cos(t), np.sin(t)))
    Image.MAX_IMAGE_PIXELS = None
    scan = np.asarray(Image.open(next(a for a in sys.argv[1:] if a != '--write')).convert('L'), float)
    rng, shrubs = np.random.default_rng(1893), []
    for x in np.arange(-468, -341, STEP):
        for y in np.arange(292, 446, STEP):
            x1, y1 = x+rng.uniform(-.9, .9), y+rng.uniform(-.9, .9)
            z = float(height(x1, y1))
            if np.isnan(z) or -416 < x1 < -394.5:      # West Street
                continue
            if -397 < x1 < -375 and abs(y1-320.9) < 2.2 or -397 < x1 < -387 and abs(y1-391.8) < 1.6:      # the stairs
                continue
            if any(abs((x1-a)*c+(y1-b)*s) < w+1 and abs((y1-b)*c-(x1-a)*s) < d+1 for a, b, w, d, c, s in houses):
                continue
            u, v = pixel(p, [(x1, y1, z+.6)])[0]
            if not (30 < u < 8900 and v < 3300):
                continue
            patch = scan[int(v)-22:int(v)+22, int(max(u-30, 0)):int(u)+30]
            if patch.mean() < DARK:
                shrubs.append([round(float(x1), 1), round(float(y1), 1), round(float(np.clip(.8+(DARK-patch.mean())/28+rng.uniform(-.2, .4), .7, 2.4)), 1), round(float(rng.uniform(1.6, 2.8)), 1)])
    # Along the walk of Front Street the brush stands as high as the planks.
    for y in np.arange(395, 446, 1.7):
        for x in (-343, -338, -333):
            x1, y1 = x+rng.uniform(-1, 1), y+rng.uniform(-.6, .6)
            u, v = pixel(p, [(x1, y1, -15)])[0]
            if 1290 < u < 2560:      # Miles House
                continue
            z = float(np.interp(y1, [395, 420, 430, 440, 450], [-17.6, -16., -16.9, -16.4, -15.9]))
            high = meet(p, x1, u, np.interp(u, [-300, 300, 400, 1290], [905, 930, 1000, 1100])+rng.uniform(0, 30))[2]-z
            if high > .7:
                shrubs.append([round(float(x1), 1), round(float(y1), 1), round(float(min(high, 4)), 1), round(float(rng.uniform(2.2, 3.2)), 1)])
    out = [
        {'id': 'O-waterfront-cabins', 'kind': 'bare', 'name': 'The hillside in photograph DD', 'outline': [-486, 486, -486, 398, -472, 372, -464, 330, -444, 303, -341, 303, -341, 486], 'built': [1878.4, 1878.5], 'start': 1878.5, 'gone': [1894.4, None],
         'why': 'DD looks over this slope. What grows on it is given one by one, and it has no garden fence of pickets.', 'guessed': 'that this was so in the years before', **SEEN},
        {'id': 'G-waterfront-brush', 'kind': 'plants', 'sort': 'shrub', 'name': 'Brush on the hillside', 'at': shrubs, **WHEN,
         'why': f'Brush is dark in DD and bare sand is pale. One stands wherever a patch of the slope of about 1 m is darker than {DARK} of 255.', 'guessed': 'the size of each one, and what grows behind the roofs', **SEEN},
    ]
    # A short fence of white pickets stands on the bluff between cabins 6 and 7.
    line = [[round(float(x), 1), round(float(meet(p, x, u, v)[1]), 1)] for u, v in ((3386, 1760), (3580, 1765)) for x in [land(u, v)]]
    out.append({'id': 'F-waterfront-pickets', 'kind': 'fence', 'style': 'pickets', 'name': 'White pickets on the bluff', 'line': line, **WHEN, 'why': 'DD shows them over the brush.', **SEEN})
    # Pike Street runs on past Front Street as a bare grade, with a walk on its north side, and ends at a fence of rails.
    ends = [(-316, 7300, 1645), (-374, 7345, 1868)]
    line = [[x, round(float(meet(p, x, u, v)[1]), 1)] for x, u, v in ends]
    level = [round(float(meet(p, x, u, v)[2]), 1) for x, u, v in ends]
    out.append({'id': 'R-waterfront-pike', 'kind': 'street', 'name': 'Pike Street', 'now': 'Pike Street', 'line': line, 'level': level, 'width': 16, 'surface': 'dirt', 'walks': [2.4, 2.4], 'rail': [0, 60], **WHEN,
                'why': 'DD shows the bare grade from its head to its foot, the walk with a rail on its north side, and another strip like a walk on the south.', 'guessed': 'how far west it runs, but for the head of the stair on the map of 1893, and the height of the slope between its ends', **SEEN})
    line = [[-375, round(float(meet(p, -375, u, v)[1]), 1)] for u, v in ((7130, 1862), (7740, 1888))]
    out.append({'id': 'F-waterfront-rails', 'kind': 'fence', 'style': 'rails', 'name': 'Rails at the end of Pike Street', 'line': line, **WHEN, 'why': 'DD shows it.', **SEEN})
    trees = []
    for x, a, b, top, foot in TREES:
        y0, z0 = meet(p, x, a, foot)[1:]
        y1, z1 = meet(p, x, b, top)[1:]
        trees.append([x, round(float(y0+y1)/2, 1), round(float(z1-z0), 1), round(float(y0-y1), 1)])
    out.append({'id': 'G-waterfront-trees', 'kind': 'plants', 'sort': 'tree', 'name': 'Trees on Front Street and Second', 'at': trees, **WHEN,
                'why': 'Two round trees stand at the walk of Front Street before Our Home, and one rises behind Miles House.', 'guessed': 'how far off each one stands', **SEEN})
    for k, (name, arms, poles) in enumerate(POLES):
        line, high = [], []
        for x, u, top, _ in poles:
            y, z = meet(p, x, u, top)[1:]
            z0 = float(height(x, y)) if x < -340 else np.interp(y, [280, 317, 400, 417, 433, 447], [-22.5, -21.5, -15., -13.2, -11.9, -11.4]) if x < -300 else -7.
            line.append([x, round(float(y), 1)])
            high.append(round(float(z+52.6 if np.isnan(z0) else z-z0), 1))
        if len(line) == 1:    # a line needs two places, and the second is only a stub in the ground
            line.append([line[0][0]+.5, line[0][1]])
            high.append(.1)
        out.append({'id': f'V-waterfront-{k+1}', 'kind': 'pole line', 'name': name, 'line': line, 'high': high, 'arms': arms, **WHEN,
                    'why': 'DD shows them. Their feet are hidden.', 'guessed': 'how far off they stand', **SEEN})
    for k, (name, x0, x1, line) in enumerate(FENCES):
        us = [q[0] for q in line]
        at = [meet(p, float(np.interp(u, [us[0], us[-1]], [x0, x1])) if x0 else land(u, low), u, top) for u, top, low in line]
        out.append({'id': f'F-waterfront-{k+1}', 'kind': 'board fence', 'name': name, 'line': [[round(float(q[0]), 1), round(float(q[1]), 1)] for q in at], 'level': [round(float(q[2]), 2) for q in at], 'foot': .1, **({} if x0 else {'paint': 'grey'}), **WHEN,
                    'why': 'DD shows its top and its foot.', **({'guessed': 'how far off it stands'} if x0 else {}), **SEEN})
    print(len(shrubs), 'shrubs', trees)
    for r in out[3:]:
        print(r['id'], r['name'], r.get('line'), r.get('high') or r.get('level'))
    if '--write' in sys.argv:
        fences = [r for r in out if r['kind'] == 'board fence']
        (DATA/'later/ground/yards-waterfront-cabins.json').write_text('[\n'+',\n'.join(json.dumps(r) for r in out if r not in fences)+'\n]\n')
        file = DATA/'later/ground/fences.json'
        rows = [q.rstrip(',') for q in file.read_text().split('\n') if q.startswith('{') and '"id": "F-waterfront-' not in q]
        file.write_text('[\n'+',\n'.join([*rows, *map(json.dumps, fences)])+'\n]\n')


if __name__ == '__main__':
    main()
