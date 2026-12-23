"""E. S. Glover's bird's-eye view of Seattle, 1878, tied to the map.

    python3 -m seattle.maps.glover crop 4600 3000 5400 3500   part of the print, enlarged, with streets, our buildings and the census
    python3 -m seattle.maps.glover where 4870 3230            place in the town of a point on the ground in the print
    python3 -m seattle.maps.glover sheet -330 -510 -110 -310  map of a part of the town: 1884 lots, our buildings, data/houses/ and the census
    python3 -m seattle.maps.glover status [area]              which drawn buildings have a model, and which do not
    python3 -m seattle.maps.glover pictures                   a small picture of the print for every record in data/houses/
    python3 -m seattle.maps.glover ties                       how well the street corners agree

The print is in the Library of Congress, https://www.loc.gov/item/75696660/.
It is downloaded to build/glover/. Pixels are those of the full scan, 9536 wide.

The print sets the scope: every building drawn on it is to stand in the model.
It is the weakest source for what stood there. Photographs come first, then
documents of the time, then the 1884 map. See houses.py.

data/glover/ties.json and ties_<area>.json hold street corners marked on the print by hand. A camera
through them, bent to meet each one, gives the place of anything drawn.

The census, data/glover/<area>.json, lists every building drawn, once:

    {"id": "N12", "at": [px, py],      middle of its foot on the ground
     "what": "two storeys, gable to the street, porch",
     "is": "S274"}                     its site in register.json or data/houses/

"is" may also be "absent", with "why" and "source", where a better source shows
that no such building stood there in 1878. Without "is" it is still to be done.
"""
from functools import lru_cache
from math import hypot
import json
import subprocess
import sys

import numpy as np
from seattle.paths import BUILD, DATA, PUBLIC

folder = DATA/'glover'
cache = BUILD/'glover'
SOURCE = 'https://tile.loc.gov/image-services/iiif/service:gmd:gmd428:g4284:g4284s:pm009730/full/full/0/default.jpg'


@lru_cache(None)
def scan():
    import cv2
    path = cache/'full.jpg'
    if not path.exists():
        cache.mkdir(parents=True, exist_ok=True)
        subprocess.run(['curl', '-sfL', '-m', '180', '-o', path, SOURCE], check=True)
    return cv2.imread(str(path))


def ties(what):
    """Streets or corners from ties.json and from the file of each area, ties_<area>.json."""
    return {k: v for path in sorted(folder.glob('ties*.json')) for k, v in json.loads(path.read_text()).get(what, {}).items()}


@lru_cache(None)
def streets():
    """Centre lines by name: those of the model, continued as the plats run."""
    lines = {r['name']: np.array(r['points'], float) for r in json.loads((PUBLIC/'survey/streets.json').read_text())['roads']}
    return lines | {k: np.array(v, float) for k, v in ties('streets').items()}


def corner(a, b, reach=700):
    """Where two streets meet, each continued past its ends."""
    def longer(p):
        d, e = p[0]-p[1], p[-1]-p[-2]
        return np.vstack([p[0]+d/hypot(*d)*reach, p, p[-1]+e/hypot(*e)*reach])
    one, two = longer(streets()[a]), longer(streets()[b])
    for p, q in zip(one, one[1:]):
        for r, s in zip(two, two[1:]):
            m = np.array([q-p, r-s]).T
            if abs(np.linalg.det(m)) > 1e-6:
                t, u = np.linalg.solve(m, r-p)
                if 0 <= t <= 1 and 0 <= u <= 1:
                    return p+t*(q-p)
    raise ValueError(f'{a} does not meet {b}')


def outskirts():
    """Streets and cleared land beyond the surveyed streets, for the ground of the viewer.
    From ground_<area>.json: {"roads": {"Ninth": ["Spring", "Mill"], "a lane": [[x, y], …]}, "cleared": [[[x, y], …]]}.
    A street of streets() runs between two others. "Fifth 2" is a second stretch of Fifth."""
    roads, cleared = [], []
    for path in sorted(folder.glob('ground_*.json')):
        plan = json.loads(path.read_text())
        for name, ends in plan.get('roads', {}).items():
            street = name.rstrip(' 0123456789')
            if isinstance(ends[0], str):
                line = streets()[street]
                a, b = [corner(street, e) if isinstance(e, str) else np.array(e) for e in ends]
                way = (line[-1]-line[0])/hypot(*(line[-1]-line[0]))
                a, b = sorted((a, b), key=lambda p: p@way)
                ends = [a, *[p for p in line if a@way < p@way < b@way], b]
            roads.append(dict(name=name, points=np.round(ends, 1).tolist(), width=5))
        cleared += plan.get('cleared', [])
    return dict(roads=roads, cleared=cleared)


@lru_cache(None)
def ground(kind):
    """Rings of ground_town.json: "logged", or "open" and "thicket", below."""
    return json.loads((folder/'ground_town.json').read_text())[kind]


@lru_cache(None)
def logged():
    """Bare hillside with stumps and trunks and no green trees, in J, S and T. "logged" in ground_town.json.
    "open" is cleared ground without a living fir and "thicket" the low trees by the
    University, both in the plates of 1882 from Denny Hill (fit_hill.py). The other two
    thickets are the gulch (gulch.py), dark on the print and behind trees in T."""
    return ground('logged')


def places(names):
    return np.array([corner(*k.split(' & ')) if ' & ' in k else json.loads(k) for k in names])


class Tie:
    """A plane camera through the marked corners and a smooth correction."""
    def __init__(self, leave=None):
        import cv2
        marks = {k: v for k, v in ties('corners').items() if k != leave}
        self.names, self.town, self.print = list(marks), places(marks), np.array(list(marks.values()), float)
        self.plane = cv2.findHomography(self.town, self.print, cv2.RANSAC, 60)[0]
        self.back = np.linalg.inv(self.plane)
        self.bend = self.spline(self.town, self.print-self.through(self.plane, self.town))

    @staticmethod
    def through(m, p):
        q = np.c_[np.reshape(p, (-1, 2)), np.ones(len(np.reshape(p, (-1, 2))))]@m.T
        return q[:, :2]/q[:, 2:]

    @staticmethod
    def kernel(p, q):
        d = np.linalg.norm(p[:, None]-q[None], axis=2)/100
        return np.exp(-(d/2.2)**2)

    def spline(self, at, gaps, stiff=.15):
        w = np.linalg.solve(self.kernel(at, at)+stiff*np.eye(len(at)), gaps)
        return lambda p: self.kernel(np.reshape(p, (-1, 2)), at)@w

    def pixel(self, p):
        """Print pixels of places on the ground."""
        return self.through(self.plane, p)+self.bend(p)

    def place(self, q):
        """Places on the ground of print pixels."""
        q = np.reshape(np.asarray(q, float), (-1, 2))
        p = self.through(self.back, q)
        for _ in range(12):
            p = self.through(self.back, q-self.bend(p))
        return p


@lru_cache(None)
def tie():
    return Tie()


def census(area=None):
    rows = []
    for path in sorted(folder.glob('*.json')):
        if not path.stem.startswith(('ties', 'ground')) and area in (None, path.stem):
            rows += [r | {'area': path.stem} for r in json.loads(path.read_text())]
    assert len({r['id'] for r in rows}) == len(rows), 'two entries of the census share an id'
    return rows


def standing():
    """Footprints of the model by site: the register, then data/houses/."""
    from seattle.houses import sites
    rows = {s['id']: s for s in json.loads((DATA/'register.json').read_text()) if s.get('parts')}
    return rows | {s['id']: s for s in sites()}


def ring(part):
    from seattle.houses import corners
    return corners(part)


def label(image, text, spot, colour, size=.45):
    import cv2
    spot = tuple(int(v) for v in spot)
    cv2.putText(image, text, spot, 0, size, (255, 255, 255), 3, cv2.LINE_AA)
    cv2.putText(image, text, spot, 0, size, colour, 1, cv2.LINE_AA)


def dense(line, step=8):
    return np.concatenate([a+(b-a)*np.linspace(0, 1, max(2, int(hypot(*(b-a))/step)))[:, None] for a, b in zip(line, line[1:])])


def crop(x0, y0, x1, y1, plain=False, wide=1500):
    """Enlarge a part of the print. Red: streets of the map, with their names.
    Blue: our buildings. Green dots: census entries that are done, magenta: open."""
    import cv2
    k = min(3, wide/(x1-x0))
    image = cv2.resize(scan()[y0:y1, x0:x1], None, fx=k, fy=k, interpolation=cv2.INTER_CUBIC if k > 1 else cv2.INTER_AREA)
    at = lambda q: ((np.asarray(q)-(x0, y0))*k).round().astype(int)
    if not plain:
        for name, line in streets().items():
            q = tie().pixel(dense(line))
            cv2.polylines(image, [at(q)], False, (60, 60, 255), 1, cv2.LINE_AA)
            inside = q[(q > (x0+20, y0+20)).all(1) & (q < (x1-90, y1-10)).all(1)]
            if len(inside):
                label(image, name, at(inside[len(inside)//2]), (0, 0, 220))
        for key, site in standing().items():
            for part in site['parts']:
                q = tie().pixel(ring(part))
                if (q.max(0) > (x0, y0)).all() and (q.min(0) < (x1, y1)).all():
                    cv2.polylines(image, [at(q)], True, (220, 90, 0), 1, cv2.LINE_AA)
                    label(image, key, at(q.mean(0)), (190, 70, 0), .35)
        for r in census():
            if x0 < r['at'][0] < x1 and y0 < r['at'][1] < y1:
                colour = (40, 150, 0) if r.get('is') else (200, 0, 200)
                cv2.circle(image, at(r['at']), 4, colour, -1)
                label(image, r['id'], at(r['at'])+(5, 4), colour, .35)
    step = 100 if x1-x0 < 1500 else 200
    for v in range(-(-x0//step)*step, x1, step):
        cv2.line(image, (int((v-x0)*k), 0), (int((v-x0)*k), 7), (0, 0, 0), 1)
        label(image, str(v), ((v-x0)*k+2, 12), (0, 0, 0), .4)
    for v in range(-(-y0//step)*step, y1, step):
        cv2.line(image, (0, int((v-y0)*k)), (7, int((v-y0)*k)), (0, 0, 0), 1)
        label(image, str(v), (2, (v-y0)*k-2), (0, 0, 0), .4)
    return image


def sheet(x0, y0, x1, y1, wide=1500):
    """A map with north up. Grey: 1884 lots with their storeys and lettering.
    Blue: the register. Orange: data/houses/. Dots: the census where the print puts it."""
    import cv2
    from seattle.maps.sanborn import lots
    k = min(10, wide/(x1-x0))
    image = np.full((int((y1-y0)*k), int((x1-x0)*k), 3), 255, 'u1')
    at = lambda p: ((np.asarray(p)-(x0, y1))*(k, -k)).round().astype(int)
    hues = {'frame': (190, 240, 250), 'brick': (200, 195, 245), 'stone': (240, 215, 190), 'iron': (205, 215, 205)}
    near = lambda p: (p.max(0) > (x0, y0)).all() and (p.min(0) < (x1, y1)).all()
    for lot in lots():
        p = np.array(lot['outline'])
        if near(p):
            if not lot.get('open'):
                cv2.fillPoly(image, [at(p)], hues[lot['kind']])
            cv2.polylines(image, [at(p)], True, (150, 150, 150), 1)
            if 'storeys' in lot:
                label(image, f"{lot['storeys']} {lot.get('label', '')[:16]}", at(p.mean(0))-(20, 0), (120, 120, 120), .32)
    for name, line in streets().items():
        cv2.polylines(image, [at(dense(line))], False, (60, 60, 255), 1)
        q = [p for p in dense(line) if x0+5 < p[0] < x1-15 and y0+3 < p[1] < y1-3]
        if q:
            label(image, name, at(q[len(q)//2]), (0, 0, 220))
    from seattle.houses import records
    for key, site in standing().items():
        for part in site['parts']:
            if near(ring(part)):
                colour = (0, 120, 240) if key in records() else (220, 90, 0)
                cv2.polylines(image, [at(ring(part))], True, colour, 2)
                label(image, key, at(part[:2])-(12, -4), colour, .4)
    for r in census():
        p = tie().place(r['at'])[0]
        if near(p[None]):
            colour = (40, 150, 0) if r.get('is') else (200, 0, 200)
            cv2.circle(image, at(p), 3, colour, -1)
            label(image, r['id'], at(p)+(4, -3), colour, .32)
    for v in range(int(-(-x0//20)*20), int(x1), 20):
        label(image, str(v), at((v, y0))-(0, 3), (0, 0, 0), .33)
    for v in range(int(-(-y0//20)*20), int(y1), 20):
        label(image, str(v), at((x0, v))+(2, 0), (0, 0, 0), .33)
    return image


def status(area=None):
    """Count the census and list what does not add up. Return the open and broken entries."""
    models = standing()
    rows = census(area)
    trouble, count = [], {}
    owners = {}
    for r in rows:
        state = 'open' if not r.get('is') else 'absent' if r['is'] == 'absent' else 'modelled'
        count.setdefault(r['area'], {}).setdefault(state, []).append(r['id'])
        if state == 'open':
            trouble.append(f'{r["id"]} is open: {r.get("what", "")}')
        elif state == 'absent' and not (r.get('why') and r.get('source') in ('photograph', 'document', 'map')):
            trouble.append(f'{r["id"]} is absent without a reason and a better source')
        elif state == 'modelled':
            if r['is'] not in models:
                trouble.append(f'{r["id"]} is {r["is"]}, which does not exist')
                continue
            owners.setdefault(r['is'], []).append(r['id'])
            p = tie().place(r['at'])[0]
            away = min(hypot(*(p-part[:2]))-max(part[2:4])/2 for part in models[r['is']]['parts'])
            if away > 60 and not r.get('why'):
                trouble.append(f'{r["id"]} lies {away:.0f} m from {r["is"]}: say "why" or look again')
    for site, ids in owners.items():
        if len(ids) > 1 and not all(r.get('why') for r in rows if r['id'] in ids[1:]):
            trouble.append(f'{site} answers for {" ".join(ids)}: say "why" on all but the first')
    print('\n'.join(trouble))
    for name, states in count.items():
        n = sum(map(len, states.values()))
        done = len(states.get('modelled', []))
        print(f'{name:12} {n:4} drawn, {done} modelled, {len(states.get("absent", []))} absent, {len(states.get("open", []))} open')
    return trouble


def pictures():
    """A small picture of the print for every house that has a place on it."""
    import cv2
    from seattle.houses import records
    out = PUBLIC/'survey/print'
    out.mkdir(parents=True, exist_ok=True)
    wanted = {k: r['print'] for k, r in records().items() if 'print' in r}
    for old in out.glob('S*.jpg'):
        if old.stem not in wanted:
            old.unlink()
    for key, (x, y) in wanted.items():
        x, y = int(x), int(y)-20
        cut = scan()[max(0, y-70):y+70, max(0, x-95):x+95]
        cv2.imwrite(str(out/(key+'.jpg')), cut, [cv2.IMWRITE_JPEG_QUALITY, 72])
    print(len(wanted), 'pictures')


if __name__ == '__main__':
    command, *rest = sys.argv[1:] or ['status']
    if command in ('crop', 'sheet'):
        import cv2
        plain = 'plain' in rest
        numbers = [int(float(v)) for v in rest if v.lstrip('-').replace('.', '').isdigit()]
        (BUILD/'compare').mkdir(parents=True, exist_ok=True)
        path = BUILD/f'compare/{command}_{"_".join(map(str, numbers))}.jpg'
        cv2.imwrite(str(path), crop(*numbers, plain) if command == 'crop' else sheet(*numbers))
        print(path)
    elif command == 'where':
        print(tie().place([float(v) for v in rest]).round(1).tolist())
    elif command == 'status':
        sys.exit(1 if status(*rest) else 0)
    elif command == 'pictures':
        pictures()
    elif command == 'ties':
        t = tie()
        for name, town, mark in zip(t.names, t.town, t.print):
            without = Tie(name).place(mark)[0]
            print(f'{name:24} off by {hypot(*(t.place(mark)[0]-town)):5.1f} m, {hypot(*(without-town)):5.1f} m when left out')
    else:
        sys.exit(__doc__)
