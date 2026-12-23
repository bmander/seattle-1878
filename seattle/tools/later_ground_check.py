"""The ground of the waterfront: a look at it on the maps, and a search for mistakes.

    python3 -m seattle.tools.later_ground_check                      check data/later/ground/waterfront.json and railways.json
    python3 -m seattle.tools.later_ground_check look 1893 x0 y0 x1 y1 [name] [bare|south]
                                                       the Sanborn map with the decks and rails of its year on it.
                                                       `south` takes and draws metres east and north of Mill and Commercial
    python3 -m seattle.tools.later_ground_check koch year px py px py [name]   the same on a part of Koch's view
"""
import json
import sys

import cv2
import numpy as np
from seattle.paths import BUILD, DATA

PARTS = 'waterfront', 'railways'
DATE = {1884: 1884.6, 1888: 1888.27, 1893: 1893.5}
ORIGIN, C, S = np.array([-361.81, -586.67]), np.cos(np.radians(-32.5)), np.sin(np.radians(-32.5))
SOUTH = np.array([[C, S], [-S, C]])  # rows: one metre east, one metre north on the Mill Street grid


def world(p):
    return ORIGIN+np.asarray(p, float)@SOUTH


def local(p):
    return (np.asarray(p, float)-ORIGIN)@SOUTH.T


def records():
    found = []
    for part in PARTS:
        path = DATA/f'later/ground/{part}.json'
        if path.exists():
            found += json.loads(path.read_text())
    return found


def life(r):
    """First and last year, from the best dates or the middle of the bounds."""
    def when(best, bounds, far):
        if best in r:
            return r[best]
        known = [b for b in r.get(bounds) or [] if b is not None]
        if not known:
            return far
        if len(known) == 1:
            return far if bounds == 'gone' and r[bounds][1] is None else known[0]
        return sum(known)/2
    return when('start', 'built', -9e9), when('end', 'gone', 9e9)


def stands(r, year):
    a, b = life(r)
    return a <= year < b


def shape(r):
    if 'outline' in r:
        return np.array(r['outline'], float).reshape(-1, 2)
    return np.array(r['line'], float)[:, :2]


INK = dict(deck=(200, 60, 0), rail=(0, 0, 230), water=(200, 200, 0), pole=(160, 0, 160), wall=(0, 120, 0), fill=(0, 140, 200))


def draw(image, to, year, names=True):
    for r in records():
        if not stands(r, year):
            continue
        p = to(shape(r))
        if p.max(0).min() < 0 or p[:, 0].min() > image.shape[1] or p[:, 1].min() > image.shape[0]:
            continue
        ink = INK.get(r['kind'].split()[0], (0, 160, 0))
        q = np.round(p*8).astype('i4')
        cv2.polylines(image, [q], 'outline' in r, ink, 2, cv2.LINE_AA, 3)
        if names:
            c = np.clip(p, 0, (image.shape[1]-60, image.shape[0]-5)).mean(0).astype(int)
            cv2.putText(image, r['id'], tuple(map(int, c-(20, 0))), 0, .45, (255, 255, 255), 3, cv2.LINE_AA)
            cv2.putText(image, r['id'], tuple(map(int, c-(20, 0))), 0, .45, ink, 1, cv2.LINE_AA)


def ground(year, x0, y0, x1, y1, south=False, wide=1500, bare=False, step=None):
    """A piece of the map with a grid of metres. `year` 0 is blank paper."""
    from seattle.maps import footprints, sanborn
    k = wide/(x1-x0)
    size = int(wide), int((y1-y0)*k)
    back = world if south else np.asarray
    ends = np.array(back(np.array([(x0, y1), (x1, y1), (x0, y0), (x1, y0)], float)))
    if year:
        footprints.use(year)
        spots = np.stack(sanborn.pixel(*ends.T), 1)
        z = 1 if k > 1.2 else .25
        first, last = np.floor(spots.min(0)/512).astype(int), np.floor(spots.max(0)/512).astype(int)
        image = sanborn.mosaic(*map(int, first), *map(int, last-first+1))
        turn = cv2.getAffineTransform((spots[:3]-first*512).astype('f4'), np.array([(0, 0), (size[0], 0), (0, size[1])], 'f4'))
        image = cv2.warpAffine(image, turn, size, flags=cv2.INTER_AREA)
        blank = image.max(2) < 3
        image[blank] = 235
    else:
        image = np.full((size[1], size[0], 3), 245, 'u1')
    step = step or next(s for s in (10, 20, 50, 100, 200, 500, 1000) if s*k >= 70)
    for v in np.arange(np.ceil(x0/step)*step, x1, step):
        a = int((v-x0)*k)
        cv2.line(image, (a, 0), (a, size[1]), (150, 150, 150), 1)
        cv2.putText(image, f'{v:.0f}', (a+2, 12), 0, .42, (0, 0, 200), 1, cv2.LINE_AA)
    for v in np.arange(np.ceil(y0/step)*step, y1, step):
        b = int((y1-v)*k)
        cv2.line(image, (0, b), (size[0], b), (150, 150, 150), 1)
        cv2.putText(image, f'{v:.0f}', (2, b-3), 0, .42, (0, 0, 200), 1, cv2.LINE_AA)
    if not bare:
        draw(image, lambda p: ((local(p) if south else p)-(x0, y1))*(k, -k), DATE.get(year, year or 1893.4))
    return image


def view(year, x0, y0, x1, y1):
    """A part of Koch's view with the records on it. The tie is for the ground: a deck lies a few pixels higher."""
    from seattle.maps import koch
    image = koch.crop(x0, y0, x1, y1, True)
    k = image.shape[1]/(x1-x0)
    def to(p):
        close = np.concatenate([a+(b-a)*np.linspace(0, 1, 2)[:, None] for a, b in zip(p, p[1:])] or [p])
        return (koch.tie().pixel(close)-(x0, y0))*k
    draw(image, to, year)
    return image


def check():
    """Print what looks wrong. True if anything is broken, not only odd."""
    from shapely.geometry import LineString, Polygon
    from shapely.strtree import STRtree
    from shapely.ops import unary_union
    rows, wrong, odd, seen = records(), [], [], set()
    for r in rows:
        i, bad = r['id'], lambda text: wrong.append(f"{r['id']}: {text}")
        if i in seen:
            bad('id twice')
        seen.add(i)
        for field in ('built', 'gone', 'why', 'sources', 'name', 'start'):
            if field not in r:
                bad(f'no {field}')
        for field in ('built', 'gone'):
            a, b = r[field]
            if None not in (a, b) and a > b:
                bad(f'{field} runs backwards')
        start, end = r['start'], r.get('end')
        inside = lambda t, pair: (pair[0] is None or t >= pair[0]) and (pair[1] is None or t <= pair[1])
        if not inside(start, r['built']) or end is not None and (not inside(end, r['gone']) or end <= start):
            bad('start or end outside its bounds')
        if end is None and r['gone'][1] is not None:
            bad('goes, but has no end')
        p = shape(r)
        if isinstance(r.get('level'), list) and len(r['level']) != len(p):
            bad('levels do not match the points')
        if r['kind'] == 'deck':
            q = Polygon(p)
            if not q.is_valid or not q.exterior.is_simple:
                bad('outline crosses itself')
            elif not q.exterior.is_ccw:
                bad('outline runs clockwise')
        elif not LineString(p).is_simple:
            bad('line crosses itself')
        elif len(p) > 2:
            d = np.diff(p, axis=0)
            turn = np.degrees(np.abs((np.diff(np.arctan2(d[:, 1], d[:, 0]))+np.pi) % (2*np.pi)-np.pi))
            if turn.max() > 50:
                k = int(turn.argmax())
                odd.append(f"{i}: turns {turn.max():.0f} degrees at {p[k+1].round().tolist()}")
    decks = [(r, Polygon(shape(r)).buffer(0)) for r in rows if r['kind'] == 'deck']
    rails = [(r, LineString(shape(r))) for r in rows if r['kind'] == 'rail']
    for n, (a, p) in enumerate(decks):
        for b, q in decks[n+1:]:
            if abs(a['level']-b['level']) < 3 and p.intersects(q) and max(a['start'], b['start']) < min(a.get('end') or 9e3, b.get('end') or 9e3):
                area = p.intersection(q).area
                if area > 2:
                    wrong.append(f"{a['id']} and {b['id']} share {area:.0f} m²")
    for r, line in rails:
        if r.get('trestle') or 'level' not in r:
            continue
        when = r['start']+.01, 1893.5 if r.get('end') is None else r['end']-.01
        for year in when:
            under = unary_union([q for d, q in decks if stands(d, year) and abs(d['level']-np.mean(r['level'])) < 1.5])
            off = line.difference(under.buffer(1))
            if off.length > 5:
                odd.append(f"{r['id']} in {year:.2f}: {off.length:.0f} m off any deck, about {np.round(off.interpolate(.5, normalized=True).coords[0]).tolist()}")
    houses = [Polygon(np.reshape(t[2], (-1, 2))).buffer(-.6) for t in json.loads((DATA/'later/traced/1893.json').read_text())]
    tree = STRtree(houses)
    for r, line in rails:
        if stands(r, 1893.5):
            hits = [houses[k] for k in tree.query(line, 'intersects')]
            deep = [h for h in hits if h.intersection(line).length > 1.5]
            if deep:
                odd.append(f"{r['id']}: through {len(deep)} buildings of 1893, first about {np.round(deep[0].centroid.coords[0]).tolist()}")
    print(*(f'WRONG {t}' for t in wrong), *(f'look  {t}' for t in odd), sep='\n')
    print(f'{len(decks)} decks, {len(rails)} rails: {len(wrong)} wrong, {len(odd)} to look at')
    return bool(wrong)


if __name__ == '__main__':
    command, *rest = sys.argv[1:] or ['check']
    words = [w for w in rest if not w.lstrip('-').replace('.', '').isdigit()]
    numbers = [float(w) for w in rest if w not in words]
    name = next((w for w in words if w not in ('bare', 'south')), 'ground')
    out = BUILD/f'compare/{name}.jpg'
    out.parent.mkdir(parents=True, exist_ok=True)
    if command == 'look':
        cv2.imwrite(str(out), ground(int(numbers[0]), *numbers[1:5], south='south' in words, bare='bare' in words, wide=int(numbers[5]) if len(numbers) > 5 else 1500))
        print(out)
    elif command == 'koch':
        year, *spot = numbers
        cv2.imwrite(str(out), view(year, *map(int, spot[:4])))
        print(out)
    elif command == 'check':
        sys.exit(1 if check() else 0)
    else:
        sys.exit(__doc__)
