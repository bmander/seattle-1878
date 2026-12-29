"""The firs and dead trunks on the skyline of photograph CT, along First Hill and Capitol Hill.

    python3 -m seattle.fits.fit_denny_hotel_east_firs           prints how the tops fit
    python3 -m seattle.fits.fit_denny_hotel_east_firs --write   writes them into data/later/ground/yards-denny-hotel-east.json

The tops are read in the scan, column by column: the highest dark pixel under the sky. The foot of the belt on First Hill
is a light line at v 287, where our ground has its crest, 1000 to 1100 m away. North of it, above Pine, the dark band
reaches down to v 297, the ground from 1050 to 1200 m. At the left edge a light line at v 281 lies under the trees, which is
the ground at about 2000 m. The bare trunks are read one by one.
How deep the belt is, and each tree in it, is a guess. None stands in a street or within 5 m of a house.
"""
import json
import sys

import numpy as np
import shapely

from seattle import later
from seattle.paths import DATA
from seattle.tools.photo_desk import Desk, ground

FILE = DATA/'later/ground/yards-denny-hotel-east.json'
# [u, v of the top] of single bare trunks on Capitol Hill.
TRUNKS = [[21, 231], [34, 222], [51, 233], [53, 230], [75, 233], [84, 235], [90, 223], [94, 219], [102, 220], [134, 221], [140, 224], [146, 219], [149, 226], [157, 242],
          [163, 243], [221, 247], [265, 241], [287, 246], [302, 240], [327, 237], [342, 233], [403, 241], [426, 238]]
# Columns in which something else than a tree meets the sky: houses, and the pole of the hotel.
HOUSES = [[452, 505], [562, 578], [600, 636], [1077, 1092], [1150, 1186], [1352, 1368], [1462, 1500]]


def skyline(desk):
    grey = desk.scan.astype(float).mean(2)
    tops = np.full(1500, np.nan)
    for u in range(3, 1497):
        column = grey[205:300, u-1:u+2].mean(1)
        sky = np.median(column[:12])
        dark = np.flatnonzero((column < sky*.62) & (np.r_[column[1:], column[-1]] < sky*.62))
        if len(dark):
            tops[u] = 205+dark[0]
    for a, b in HOUSES:
        tops[a:b] = np.nan
    good = np.flatnonzero(~np.isnan(tops))
    return np.interp(np.arange(1500), good, tops[good]), grey


def main():
    desk, rng = Desk('CT'), np.random.default_rng(1892)
    tops, _ = skyline(desk)
    taken = [shapely.Polygon(r).buffer(5) for q in later.everything() if q.get('at') and not q.get('x') and 550 < q['at'][0] < 2500 and -700 < q['at'][1] < 600 for r in later.rings(q)[:1] if len(r) > 2]
    for q in json.loads((DATA/'later/ground/streets.json').read_text()):
        if q.get('kind') == 'street' and len(q.get('line', [])) > 1:
            taken.append(shapely.LineString([p[:2] for p in q['line']]).buffer(q.get('width', 20)/2+1))
    taken = shapely.STRtree(taken)

    def stand(u, far):
        ray = desk.axes.T @ [(u-desk.middle[0])/desk.f, 0, 1]
        return desk.cam[:2]+ray[:2]/np.hypot(*ray[:2])*far

    def plant(rows):
        """[x, y, height, wide] for [u, v of the top, how far, width against height], where nothing else stands."""
        tries = np.array([0, 14, -14, 28, -28, 45, -45, 65])
        p = np.array([[stand(u, far+k) for k in tries] for u, _, far, _ in rows])
        z, out = np.array(ground(p.reshape(-1, 2).tolist()), float).reshape(p.shape[:2]), []
        for (u, v, _, wide), places, levels in zip(rows, p, z):
            for at, g in zip(places, levels):
                if not len(taken.query(shapely.Point(at), 'intersects')):
                    high = desk.at(u, v, x=at[0])[2]-g
                    if high > 3:
                        out.append([round(at[0], 1), round(at[1], 1), round(high, 1), round(max(.35, high*wide), 1)])
                    break
        return out

    def belt(u0, u1, step, rows):
        return [[u+rng.uniform(-2.5, 2.5), max(tops[int(np.clip(u, 3, 1496))], 252)+drop+rng.uniform(0, 2), far+rng.uniform(-12, 12), rng.uniform(.4, .6)]
                for drop, far in rows for u in np.arange(u0, u1, step)]

    made = {'G-he-first-hill': ('Young firs on the crest of First Hill', 'fir', plant(belt(642, 1478, 5.5, ((0, 1055), (3, 1015), (1, 1100))))),
            'G-he-brow': ('Firs on the brow above Pine', 'fir', plant(belt(150, 640, 5.5, ((0, 1140), (3, 1080), (1, 1220))))),
            'G-he-capitol-hill': ('Firs on Capitol Hill', 'fir', plant(belt(4, 150, 5, ((0, 2040), (2, 1990))))),
            'G-he-trunks': ('Dead trunks on the hill', 'snag', plant([[u, v, 1130 if u > 150 else 2010, .02] for u, v in TRUNKS]))}
    for key, (_, _, at) in made.items():
        a = np.array(at)
        print(key, len(a), 'high', a[:, 2].min(), np.median(a[:, 2]), a[:, 2].max())
    if '--write' in sys.argv:
        rows = [r for r in json.loads(FILE.read_text()) if r['id'] not in made]
        for key, (name, sort, at) in made.items():
            rows.append(dict(id=key, name=name, kind='plants', sort=sort, at=at, built=[1878.42, 1890.95], start=1879, end=1892.9, gone=[1891, 1893.5],
                             why='CT has them along the whole skyline. The tops are read in the scan.', guessed='each tree, how far off they stand, and the year in which they were cut',
                             sources=['photograph CT', 'docs/research/denny-hotel-east.md']))
        FILE.write_text('[\n'+',\n'.join(json.dumps(r) for r in rows)+'\n]\n')


if __name__ == '__main__':
    main()
