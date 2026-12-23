"""Augustus Koch's bird's-eye view of Seattle, drawn about December 1890, tied to the map.

    python3 -m seattle.maps.koch crop 6500 4900 7700 5700 [plain]   part of the view with streets, data/later/records and the census
    python3 -m seattle.maps.koch around -315 -130 [120]             the part that shows a place in the scene, so many metres around
    python3 -m seattle.maps.koch where 7083 5458                    place in the scene of a point on the ground in the view
    python3 -m seattle.maps.koch pixel -314 -130                    pixel of a place on the ground
    python3 -m seattle.maps.koch ties                               how well the street corners agree, by region

In a crop red is a street with its name of 1891, orange a corner that ties the view to the
map, blue the foot of a building in data/later/records, green a building in the census.

    data/koch/ties.json      corners and landmarks marked on the view
    data/koch/streets.json   centre lines of the streets, with the names of then and now
    data/koch/legend.json    the numbers and letters of the legend and where they stand
    data/koch/extent.json    the built ground that he draws, by district, with a count of buildings
    data/koch/<area>.json    the census, one row for each building he draws

The view is in the Library of Congress, https://www.loc.gov/resource/g4284s.pm009750/.
The scan is downloaded to build/koch/ and cut into tiles there. Pixels are those of the
full scan, 15389 x 10416.
"""
from functools import lru_cache
from math import hypot
import json
import subprocess
import sys

import numpy as np
from seattle.paths import BUILD, DATA

folder = DATA/'koch'
cache = BUILD/'koch'
SOURCE = 'https://tile.loc.gov/storage-services/service/gmd/gmd428/g4284/g4284s/pm009750.jp2'
WIDE, HIGH, TILE = 15389, 10416, 1024
DRAWN = 1890.95


def tiles():
    """Cut the scan into squares, at full size and at a quarter of it."""
    import cv2
    if (cache/'done').exists():
        return
    cache.mkdir(parents=True, exist_ok=True)
    source = cache/'koch.jp2'
    if not source.exists():
        part = cache/'koch.part'
        subprocess.run(['curl', '-sfL', '-m', '600', '--retry', '3', '-o', part, SOURCE], check=True)
        part.rename(source)
    image = cv2.imread(str(source))
    assert image is not None and image.shape == (HIGH, WIDE, 3), 'the scan is not the one expected'
    for scale in (1, 4):
        if scale > 1:
            image = cv2.resize(image, None, fx=1/scale, fy=1/scale, interpolation=cv2.INTER_AREA)
        for y in range(0, image.shape[0], TILE):
            for x in range(0, image.shape[1], TILE):
                cv2.imwrite(str(cache/f'{scale}_{x//TILE}_{y//TILE}.jpg'), image[y:y+TILE, x:x+TILE], [cv2.IMWRITE_JPEG_QUALITY, 94])
    (cache/'done').touch()


@lru_cache(40)
def tile(scale, i, j):
    import cv2
    return cv2.imread(str(cache/f'{scale}_{i}_{j}.jpg'))


def scan(x0, y0, x1, y1, scale=1):
    """Pixels x0 to x1 and y0 to y1 of the view, or of the view at a quarter with scale=4."""
    tiles()
    x0, y0 = max(0, x0), max(0, y0)
    rows = [np.hstack([tile(scale, i, j) for i in range(x0//TILE, min(WIDE//scale-1, x1-1)//TILE+1)]) for j in range(y0//TILE, min(HIGH//scale-1, y1-1)//TILE+1)]
    a, b = x0//TILE*TILE, y0//TILE*TILE
    return np.vstack(rows)[y0-b:y1-b, x0-a:x1-a]


@lru_cache(None)
def streets():
    """Centre lines of 1891 by name: {"name", "modern", "points"}."""
    return json.loads((folder/'streets.json').read_text())


@lru_cache(None)
def ties():
    return json.loads((folder/'ties.json').read_text())


def through(m, p):
    p = np.reshape(np.asarray(p, float), (-1, 2))
    q = np.c_[p, np.ones(len(p))]@m.T
    return q[:, :2]/q[:, 2:]


# A plane camera fitted once, to the ties of every district together.
# Koch's view is no true perspective, and one fitted to downtown alone puts West Seattle behind the camera.
PLANE = np.array([[1.29114, -1.25464, 7471.57],
                  [-0.46174, -0.13759, 4383.55],
                  [5.92401e-05, 6.19878e-05, 1.0]])


class Tie:
    """A plane camera through the marked corners and a thin plate bent to meet them.
    The plate is laid over the print, where a metre far off counts for less than one near by."""
    def __init__(self, rows=None, stiff=.01):
        rows = ties() if rows is None else rows
        self.town, self.print = (np.array([r[k] for r in rows], float) for k in ('at', 'px'))
        self.plane = PLANE
        self.back = np.linalg.inv(self.plane)
        flat = through(self.plane, self.town)
        self.flat, self.gaps, self.stiff = flat/1000, self.print-flat, stiff
        self.weights = np.linalg.solve(self.system(), np.vstack([self.gaps, np.zeros((3, 2))]))

    @staticmethod
    def kernel(p, q):
        d = ((p[:, None]-q[None])**2).sum(2)
        return d*np.log(d+1e-12)/2

    def system(self):
        n = len(self.flat)
        side = np.c_[np.ones(n), self.flat]
        return np.block([[self.kernel(self.flat, self.flat)+self.stiff*np.eye(n), side], [side.T, np.zeros((3, 3))]])

    def bend(self, p):
        return self.kernel(p, self.flat)@self.weights[:len(self.flat)]+np.c_[np.ones(len(p)), p]@self.weights[len(self.flat):]

    def misses(self):
        """How far in metres each corner falls from its place when the others alone make the tie."""
        whole, inverse, gaps = self.weights, np.linalg.inv(self.system()), []
        for i, (at, px) in enumerate(zip(self.town, self.print)):
            self.weights = whole-np.outer(inverse[:, i]/inverse[i, i], whole[i])
            gaps.append(hypot(*(self.place(px)[0]-at)))
        self.weights = whole
        return gaps

    def pixel(self, p):
        """Pixels of places on the ground."""
        q = through(self.plane, p)
        return q+self.bend(q/1000)

    def place(self, q):
        """Places on the ground of pixels."""
        q = np.reshape(np.asarray(q, float), (-1, 2))
        near = ((q[:, None]-self.print[None])**2).sum(2).argmin(1)
        f = through(self.plane, self.town)[near]+q-self.print[near]
        for _ in range(12):
            gap = q-f-self.bend(f/1000)
            east, south = ((self.bend((f+d)/1000)-self.bend((f-d)/1000))/2+d for d in np.eye(2))
            turn = east[:, 0]*south[:, 1]-east[:, 1]*south[:, 0]
            turn = np.where(abs(turn) < .05, .05, turn)
            step = np.c_[gap[:, 0]*south[:, 1]-gap[:, 1]*south[:, 0], east[:, 0]*gap[:, 1]-east[:, 1]*gap[:, 0]]/turn[:, None]
            f = f+step*np.minimum(1, 300/np.maximum(np.hypot(*step.T), 1e-9))[:, None]
        return through(self.back, f)


@lru_cache(None)
def tie():
    return Tie()


def feet():
    """Outlines on the ground of the recorded buildings that stood when Koch drew."""
    found = []
    for path in sorted((DATA/'later/records').glob('*.json')):
        for r in json.loads(path.read_text()):
            built, gone = r.get('built') or [0, 0], r.get('gone') or [None, None]
            if (built[0] or 0) > DRAWN or (gone[-1] or 9999) < DRAWN or 'koch' in r and r['koch'] is None:
                continue
            if r.get('outline'):
                found.append((r['id'], [np.reshape(r['outline'], (-1, 2))]))
            elif r.get('at') and r.get('size'):
                t = np.radians(r.get('turn', 0))
                turn = np.array([[np.cos(t), np.sin(t)], [-np.sin(t), np.cos(t)]])
                parts = [[0, 0, *r['size']]]+[w[:4] for w in r.get('wings', [])]
                found.append((r['id'], [np.array([(u-w/2, v-d/2), (u+w/2, v-d/2), (u+w/2, v+d/2), (u-w/2, v+d/2)])@turn+r['at']
                                        for u, v, w, d in parts]))
    return found


def census():
    """Buildings counted on the view, as (id, pixel)."""
    rows = []
    for path in sorted(folder.glob('*.json')):
        if path.stem not in ('ties', 'streets', 'legend', 'extent'):
            rows += [(r.get('id', ''), r['at']) for r in json.loads(path.read_text()) if isinstance(r, dict) and r.get('at')]
    return rows


def label(image, text, spot, colour, size=.45):
    import cv2
    spot = tuple(int(v) for v in spot)
    cv2.putText(image, text, spot, 0, size, (255, 255, 255), 3, cv2.LINE_AA)
    cv2.putText(image, text, spot, 0, size, colour, 1, cv2.LINE_AA)


def dense(line, step=12):
    line = np.array(line, float)
    return np.concatenate([a+(b-a)*np.linspace(0, 1, max(2, int(hypot(*(b-a))/step)))[:, None] for a, b in zip(line, line[1:])])


def crop(x0, y0, x1, y1, plain=False, wide=1500):
    """Enlarge a part of the view."""
    import cv2
    x0, y0, x1, y1 = max(0, x0), max(0, y0), min(WIDE, x1), min(HIGH, y1)
    k = min(3, wide/(x1-x0))
    part = scan(x0//4, y0//4, x1//4, y1//4, 4) if k < .25 else scan(x0, y0, x1, y1)
    size = (round((x1-x0)*k), round((y1-y0)*k))
    image = cv2.resize(part, size, interpolation=cv2.INTER_CUBIC if k > 1 else cv2.INTER_AREA)
    at = lambda q: ((np.asarray(q)-(x0, y0))*k).round().astype(int)
    if not plain:
        for street in streets():
            q = tie().pixel(dense(street['points']))
            q[(abs(q) > 1e5).any(1)] = 1e5
            for a in np.split(q, np.flatnonzero(np.hypot(*np.diff(q, axis=0).T) > 400)+1):
                cv2.polylines(image, [at(a)], False, (60, 60, 255), 1, cv2.LINE_AA)
            inside = q[(q > (x0+20, y0+20)).all(1) & (q < (x1-90, y1-10)).all(1)]
            if len(inside):
                label(image, street['name'], at(inside[len(inside)//2]), (0, 0, 220), .4)
        seen = lambda q: x0 < q[0] < x1 and y0 < q[1] < y1
        rows = feet()
        if rows:
            spots = tie().pixel([parts[0].mean(0) for _, parts in rows])
            for (name, parts), spot in zip(rows, spots):
                if seen(spot):
                    for part in parts:
                        cv2.polylines(image, [at(tie().pixel(part))], True, (255, 90, 0), 1, cv2.LINE_AA)
                    if k > .9:
                        label(image, name, at(spot), (200, 60, 0), .35)
        for name, spot in census():
            if seen(spot):
                cv2.circle(image, at(spot), 3, (60, 160, 0), -1, cv2.LINE_AA)
                if k > 1.2:
                    label(image, str(name), at(spot)+(4, -3), (40, 120, 0), .35)
        for t in ties():
            if x0 < t['px'][0] < x1 and y0 < t['px'][1] < y1:
                cv2.circle(image, at(t['px']), 4, (0, 170, 255), 2, cv2.LINE_AA)
    step = 100 if x1-x0 <= 2000 else 200
    for v in range(-(-x0//step)*step, x1, step):
        cv2.line(image, (int((v-x0)*k), 0), (int((v-x0)*k), 7), (0, 0, 0), 1)
        label(image, str(v), ((v-x0)*k+2, 12), (0, 0, 0), .4)
    for v in range(-(-y0//step)*step, y1, step):
        cv2.line(image, (0, int((v-y0)*k)), (7, int((v-y0)*k)), (0, 0, 0), 1)
        label(image, str(v), (2, (v-y0)*k-2), (0, 0, 0), .4)
    return image


def picture(name, *args):
    import cv2
    (BUILD/'compare').mkdir(parents=True, exist_ok=True)
    path = BUILD/f'compare/{name}.jpg'
    cv2.imwrite(str(path), crop(*args))
    print(path)


if __name__ == '__main__':
    command, *rest = sys.argv[1:] or sys.exit(__doc__)
    numbers = [float(v) for v in rest if v.lstrip('-').replace('.', '').isdigit()]
    if command == 'crop':
        spot = [int(v) for v in numbers]
        picture('koch_'+'_'.join(map(str, spot)), *spot, 'plain' in rest)
    elif command == 'around':
        x, y, reach = (numbers+[100])[:3]
        ring = tie().pixel([(x+reach*np.cos(t), y+reach*np.sin(t)) for t in np.linspace(0, 6.28, 24)])
        a, b = ring.min(0).astype(int), ring.max(0).astype(int)
        picture(f'koch_around_{x:.0f}_{y:.0f}', *a, *b, 'plain' in rest)
    elif command == 'where':
        print(tie().place(numbers).round(1).tolist())
    elif command == 'pixel':
        print(tie().pixel(numbers).round().astype(int).tolist())
    elif command == 'ties':
        off = {}
        for r, gap in zip(ties(), tie().misses()):
            off.setdefault(r['region'], []).append((gap, r['name']))
        for region, gaps in off.items():
            d = [g[0] for g in gaps]
            print(f'{region:16} {len(d):4} corners, when left out: median {np.median(d):4.0f} m, worst {max(d):4.0f} m at {max(gaps)[1]}')
    else:
        sys.exit(__doc__)
