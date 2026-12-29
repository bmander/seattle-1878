"""The brush on the slope in the foreground of photograph BE, from its pixels.

    node test/photo-desk.mjs &                     for the ground west of Front
    python3 -m seattle.fits.fit_belltown_slope     writes the plants G-belltown-brush and G-belltown-west in yards-belltown-1882.json

THICK is the outline of the brush in the scan. The ground under it is the one through the spots of the yard
Y-belltown-slope. Plants are strewn over that ground, denser near the camera, and stay where their foot falls in THICK
and not in OPEN, the paths and the bare spots. WEST is the logged ground beyond Front Street, where the walk
of the model gives the ground. The photograph gives the ground they cover and about how high they are.
It does not give each plant.
"""
import json

import numpy as np
from scipy.interpolate import RBFInterpolator
from shapely.geometry import Point, Polygon

from seattle.paths import DATA
from seattle.tools.photo_desk import Desk

FILE = DATA/'later/ground/yards-belltown-1882.json'
THICK = [(0, 880), (100, 838), (190, 850), (225, 812), (290, 800), (350, 790), (400, 752), (520, 722), (640, 694), (720, 676), (840, 612), (900, 604), (1000, 606), (1080, 600), (1190, 612), (1230, 625), (1300, 615), (1400, 625), (1400, 1500), (0, 1500)]
WEST = [(0, 425), (60, 402), (130, 400), (200, 392), (300, 420), (350, 420), (440, 425), (470, 445), (455, 480), (330, 508), (0, 508)]
OPEN = [[(1270, 770), (1310, 740), (1360, 700), (1400, 680), (1400, 705), (1350, 745), (1290, 785)], [(1190, 650), (1290, 620), (1320, 640), (1230, 740), (1190, 720)]]
# Tall bushes before 124 Blanchard: middle, foot and top in the scan.
TALL = [(1290, 612, 548), (1322, 612, 528), (1352, 618, 545), (1385, 620, 540), (1130, 612, 572), (1180, 640, 600)]


def main():
    photo = next(q for q in json.loads((DATA/'later/photographs.json').read_text())['photos'] if q['letter'] == 'BE')
    (wide, high), eye, axes = photo['size'], np.array(photo['cam']), np.array(photo['axes'])
    focal = wide/2/np.tan(np.radians(photo['fov']/2))
    lines = FILE.read_text().split('\n')
    records = [json.loads(line.rstrip(',')) for line in lines if line.startswith('{')]
    spots = np.array(next(r for r in records if r['id'] == 'Y-belltown-slope')['spots'])
    ground = RBFInterpolator(spots[:, :2], spots[:, 2], kernel='linear', smoothing=.1)

    def seen(p):
        a, b, c = axes@(np.asarray(p)-eye)
        return (wide/2+focal*a/c, high/2-focal*b/c, c) if c > 1 else None

    def foot(u, v):
        way = np.array([(u-wide/2)/focal, (high/2-v)/focal, 1])@axes
        far = np.linspace(4, 90, 860)
        points = eye+way*far[:, None]
        below = np.nonzero(points[:, 2] < ground(points[:, :2]))[0]
        return (points[below[0]], far[below[0]]) if len(below) else None
    thick, bare, luck, plants = Polygon(THICK), [Polygon(p) for p in OPEN], np.random.default_rng(1882), []
    for u, low, top in TALL:
        p, far = foot(u, low)
        plants.append([*p[:2], (low-top)/focal*far, (low-top)/focal*far*1.1])
    tries = np.column_stack([luck.uniform(-400, -305, 60000), luck.uniform(820, 915, 60000)])
    kept = np.zeros((0, 2))
    for (x, y), z in zip(tries, ground(tries)):
        s = seen((x, y, z))
        if not s or not 5 < s[2] < 80 or not thick.contains(Point(s[:2])) or not -60 < s[0] < 1460 or any(q.contains(Point(s[:2])) for q in bare):
            continue
        apart = .75+.012*s[2]
        if len(kept) and np.min(np.hypot(*(kept-(x, y)).T)) < apart:
            continue
        kept = np.vstack([kept, (x, y)])
        tall = luck.uniform(.35, .75)*(.7 if s[2] < 14 else 1)
        plants.append([x, y, tall, tall*luck.uniform(1.9, 2.6)])
    desk, west, far = Desk('BE'), Polygon(WEST), []
    while len(far) < 260:
        pixel = luck.uniform((0, 392), (470, 508))
        if west.contains(Point(pixel)) and (p := desk.foot(*pixel)) is not None:
            tall = luck.uniform(.4, 1.1)
            far.append([*p[:2], tall, tall*luck.uniform(1.6, 2.6)])
    for name, rows in (('G-belltown-brush', plants), ('G-belltown-west', far)):
        mine = next(r for r in records if r['id'] == name)
        mine['at'] = [[round(float(v), 1) for v in p] for p in rows]
        text = json.dumps(mine, ensure_ascii=False)
        lines = [text+(',' if line.endswith(',') else '') if f'"id": "{name}"' in line else line for line in lines]
        print(name, len(rows), 'plants')
    FILE.write_text('\n'.join(lines))


if __name__ == '__main__':
    main()
