"""What photographs of the years before 1884 show growing, from data/planting.json.

The records have the form of the plants and the open ground in data/later/ground:

    {"id": "WA0001", "kind": "plants", "sort": "tree", "at": [[x, y, height], [x, y, height, width], …], …}
    {"id": "WA0002", "kind": "bare", "outline": [x, y, …], "start": 1872.6, "end": 1875, …}

A plant may have a fifth number, the metres of bare trunk below its crown. `foot` lists the height of
the ground under each plant, for banks and far hills that the grid of the town does not hold. `start` and `end` are
the years in which the scene has it. Without them they are the middles of `built` and `gone`, and
with null for the last year of `gone` nobody knows when it went.

Records are drawn as they are, but not in a house, in a street or on a wharf: those are printed and
left out. On `bare` ground nothing stands that a rule or the first scatter put there. If a photograph
of 1878 or a later one shows it open, such plants are left out for good or go in that year. If only older
ones do, they come after them. With `of` a record speaks of those kinds only, such as firs on a ridge
that had brush and stumps.
"""
from functools import lru_cache
import json

from seattle.paths import DATA

WALK = 1878.45
# The kinds of foliage.py.
KIND = {'street': 'Maple', 'alder': 'Alder', 'shrub': 'Brush', 'snag': 'Snag', 'stump': 'Stump', 'log': 'Log'}


@lru_cache(1)
def book():
    path = DATA/'planting.json'
    return [r for r in json.loads(path.read_text()) if not r.get('x')] if path.exists() else []


def life(record):
    """First and last year, None for a last one that nobody knows."""
    start, end = record.get('start'), record.get('end')
    if start is None:
        a, b = record['built']
        start = b if a is None else (a+b)/2
    if end is None and record.get('gone') and record['gone'][1]:
        end = sum(record['gone'])/2
    return start, end


@lru_cache(1)
def open_ground():
    from shapely.geometry import Polygon
    from shapely.prepared import prep
    rows = []
    for r in book():
        if r['kind'] == 'bare':
            ring = Polygon(list(zip(r['outline'][::2], r['outline'][1::2])))
            rows.append((prep(ring), ring.bounds, *life(r), r.get('of')))
    return rows


def rings():
    """The open ground for the page, as the first year and x, y, x, y, …"""
    return [[round(life(r)[0], 2), *r['outline']] for r in book() if r['kind'] == 'bare']


@lru_cache(None)
def shut(x, y, what=None):
    """Until when and from when on photographs show no plants of the rules at a place, or none of a kind."""
    from shapely.geometry import Point
    until, since = None, None
    for ring, (a, b, c, d), start, end, of in open_ground():
        if of and what not in of:
            continue
        if a <= x <= c and b <= y <= d and ring.contains(Point(x, y)):
            if end is not None and end <= WALK:
                until = max(until or end, end)
            else:
                since = min(since or start, start)
    return until, since


def closed(x, y, what=None):
    """Whether nothing of a rule belongs here in any year: it was seen open by the time of the walk."""
    since = shut(round(float(x), 2), round(float(y), 2), what)[1]
    return since is not None and since <= WALK


def kind(record, tall):
    sort = record['sort']
    if sort == 'tree':
        return 'Fruit' if tall < 7.5 else 'Maple'
    if sort == 'fir':
        return 'Fir' if tall >= 9 else 'Young'
    return KIND[sort]


def build(t, free):
    """The rows of foliage.py for the records and the life of each. free(x, y, room) says what is in the way."""
    from seattle.builders.fences import ground
    height, rows, lives, spots = ground(t), [], [], {}
    for r in book():
        if r['kind'] != 'plants':
            continue
        for i, (x, y, tall, *more) in enumerate(r['at']):
            wide, low = [*more, 0, 0][:2]
            why = free(x, y)
            if why:
                print('PLANTING', r['id'], [x, y], why)
                continue
            # A tree that takes over from a younger one stands a hand beside it, for the page
            # knows a tree by its spot.
            x, y = round(float(x), 1), round(float(y), 1)
            while spots.get((x, y), life(r)) != life(r):
                x = round(x+.1, 1)
            spots[x, y] = life(r)
            z, turn = r['foot'][i] if 'foot' in r else float(height(x, y)), round((abs(x)*1.7+abs(y)*.9) % 6.28, 1)
            what = kind(r, tall)
            if low and what in ('Fir', 'Young', 'Maple', 'Fruit', 'Alder'):
                rows.append(['Snag', x, y, round(z, 2), round(tall*.93, 1), turn])
                lives.append(life(r))
            rows.append([what, x, y, round(z+low, 2), round(tall-low, 1), turn]+([0, wide] if wide else []))
            lives.append(life(r))
    return rows, lives


def check():
    ids = set()
    for r in json.loads((DATA/'planting.json').read_text()):
        name = r['id']
        assert name.startswith('WA') and name not in ids, name
        ids.add(name)
        assert r['kind'] in ('plants', 'bare') and r['why'] and r['sources'] and r['guessed'], name
        assert r['built'][1] and (r['built'][0] is None or r['built'][0] <= r['built'][1]), name
        start, end = life(r)
        assert (r['built'][0] or 1700) <= start <= r['built'][1] and (end is None or end > start), name
        if r.get('gone') and end is not None:
            assert r['gone'][0] <= end <= (r['gone'][1] or 9999), name
        if r['kind'] == 'plants':
            assert r['sort'] in ('tree', 'fir', *KIND) and all(3 <= len(p) <= 5 and .2 < p[2] < 75 for p in r['at']), name
            assert len(r.get('foot', r['at'])) == len(r['at']), name
        else:
            assert len(r['outline']) >= 6 and len(r['outline']) % 2 == 0, name
    print(len(ids), 'records of planting.json,', sum(len(r.get('at', ())) for r in book()), 'plants')


if __name__ == '__main__':
    check()
