"""Footprints of the 1888 and 1893 Sanborn maps, traced as sanborn.py traces that of 1884.

    python3 -m seattle.maps.footprints trace 1893             download the map and trace it into data/later/traced/1893.json
    python3 -m seattle.maps.footprints sheet 1893 X0 Y0 X1 Y1 [name]   a part of it with the traced lots, north of the plat up

Every lot is [kind, open, [x, y, x, y, ...]] in metres, in the frame of town.py. Kinds are
f frame, b brick, s stone, i iron. An open one has no solid line around it: a porch, or a stain.
The paper of these years is yellower than that of 1884, but a building has at least
twice its colour, so one threshold parts them.
"""
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor
import json
import subprocess
import sys

import cv2
import numpy as np

from seattle.paths import BUILD, DATA
from seattle.maps import sanborn

folder = DATA/'later/traced'
# Squares of zoom 16 that hold each map: columns and rows to look at.
SPAN = {1884: (range(10494, 10500), range(22884, 22892)), 1888: (range(10484, 10508), range(22870, 22900)), 1893: (range(10484, 10512), range(22868, 22902))}
KINDS = {1888: {'frame': (15, 42, 66), 'brick': (158, 13, 28), 'stone': (75, 115, 24)},
         1893: {'frame': (15, 42, 70), 'brick': (155, 13, 26), 'stone': (75, 115, 24)}}


def use(year):
    sanborn.SOURCE = f'https://storage.googleapis.com/seatimemap/{year}'
    sanborn.cache = BUILD/f'sanborn/{year}'
    if year in KINDS:
        sanborn.KINDS = KINDS[year]
    return year


def drawn(year):
    """Corners of the squares of zoom 19 that show any of the map."""
    def look(at):
        file = BUILD/f'sanborn/{year}/16_{at[0]}_{at[1]}.png'
        if not file.exists():
            file.parent.mkdir(parents=True, exist_ok=True)
            subprocess.run(['curl', '-sS', '-f', '-m', '60', '--retry', '3', '-o', str(file), f'https://storage.googleapis.com/seatimemap/{year}/16/{at[0]}/{at[1]}.png'], capture_output=True)
        image = cv2.imread(str(file)) if file.exists() else None
        if image is None:
            return []
        image = cv2.resize(image, (512, 512), interpolation=cv2.INTER_AREA)
        return [(at[0]*8+i, at[1]*8+j) for i in range(0, 8, 2) for j in range(0, 8, 2)
                if (image[j*64:j*64+128, i*64:i*64+128].max(2) > 60).mean() > .02]
    across, down = SPAN[year]
    with ThreadPoolExecutor(12) as pool:
        return [q for found in pool.map(look, [(i, j) for i in across for j in down]) for q in found]


def square(job):
    year, corner = job
    use(year)
    cv2.setNumThreads(1)
    try:
        return sanborn.square(corner)
    except (AssertionError, cv2.error) as error:
        print(corner, error, file=sys.stderr)
        return []


def trace(year):
    jobs = [(year, q) for q in drawn(year)]
    print(len(jobs), 'squares')
    with ProcessPoolExecutor(6) as pool:
        lots = [lot for found in pool.map(square, jobs, chunksize=8) for lot in found]
    rows = []
    for lot in lots:
        p = np.array(lot['outline'])
        if abs(cv2.contourArea(p.astype('f4'))) < 5:
            continue
        rows.append([lot['kind'][0], int(lot.get('open', False)), p.round(1).ravel().tolist()])
    rows.sort(key=lambda r: (round(np.mean(r[2][::2]), 1), round(np.mean(r[2][1::2]), 1)))
    folder.mkdir(parents=True, exist_ok=True)
    (folder/f'{year}.json').write_text('[\n'+',\n'.join(json.dumps(r, separators=(',', ':')) for r in rows)+'\n]\n')
    print(year, len(rows), 'lots', sum(not r[1] for r in rows), 'closed')


def lots(year):
    return [dict(kind=k, open=bool(o), outline=np.array(p).reshape(-1, 2)) for k, o, p in json.loads((folder/f'{year}.json').read_text())]


def flat(year, x0, y0, x1, y1, wide=1500):
    """The map itself, turned so that y runs up, and the pixels per metre."""
    use(year)
    k = wide/(x1-x0)
    ends = np.array([(x0, y1), (x1, y1), (x0, y0), (x1, y0)], float)
    spots = np.stack(sanborn.pixel(*ends.T), 1)
    first, last = np.floor(spots.min(0)/512).astype(int), np.floor(spots.max(0)/512).astype(int)
    image = sanborn.mosaic(*map(int, first), *map(int, last-first+1))
    size = (int((x1-x0)*k), int((y1-y0)*k))
    turn = cv2.getAffineTransform((spots[:3]-first*512).astype('f4'), np.array([(0, 0), (size[0], 0), (0, size[1])], 'f4'))
    return cv2.warpAffine(image, turn, size, flags=cv2.INTER_AREA), k


def sheet(year, x0, y0, x1, y1, wide=1500):
    image, k = flat(year, x0, y0, x1, y1, wide)
    ink = dict(f=(0, 140, 0), b=(30, 30, 220), s=(220, 90, 0), i=(180, 0, 180))
    for lot in lots(year):
        p = lot['outline']
        if (p.max(0) > (x0, y0)).all() and (p.min(0) < (x1, y1)).all():
            cv2.polylines(image, [((p-(x0, y1))*(k, -k)).round().astype('i4')], True, ink[lot['kind']], 1 if lot['open'] else 2, cv2.LINE_AA)
    return image


if __name__ == '__main__':
    command, year, *rest = sys.argv[1:] or sys.exit(__doc__)
    if command == 'trace':
        trace(int(year))
    elif command == 'sheet':
        name = rest[4] if len(rest) > 4 else f'sheet_{year}'
        (BUILD/'compare').mkdir(parents=True, exist_ok=True)
        path = BUILD/f'compare/{name}.jpg'
        cv2.imwrite(str(path), sheet(int(year), *map(float, rest[:4])))
        print(path)
