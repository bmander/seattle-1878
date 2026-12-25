"""One year for the start and one for the end of every later building, where its record has only bounds.

    python3 -m seattle.later_years          write data/later/years.json, 30 s, after a change to data/later/records or chronology
    python3 -m seattle.later_years check    buildings that still share their ground in the same years

A record often says no more than that a house came between two maps. All of them at the middle of
that span would raise the town in four or five jumps. So a year within the bounds is drawn for each,
more of them in the years in which the town grew fast. A row of like houses gets one year. A house
on the ground of an older one waits until that is gone, and an old one without a known end leaves
when its successor comes. The same holds for the sites of 1878 whose end is a guess: years.json
carries their new ends too, and chronology.py takes them over.

A record with `was` is a building of 1878 in its later years. The model of 1878 is the finer one, so
it stands to its own end and the record takes over on that day, with the first year of the old one as
a third number for the inspector. Where nothing is left for the record, years.json holds null.
"""
from collections import defaultdict
from functools import lru_cache
from math import cos, hypot, sin
import gzip
import json
import sys
import zlib

import numpy as np
from shapely import STRtree
from shapely.geometry import Polygon
from shapely.ops import unary_union

from seattle.paths import DATA, PUBLIC
from seattle import later

path = DATA/'later/years.json'
# People in Seattle. 1880 and 1890 are the census, the others are rough and only shape the guesses.
GROWTH = np.array([(1878, 3000), (1880.45, 3533), (1882, 5000), (1883.5, 7500), (1885.5, 9700), (1886.5, 11000), (1888.27, 19000), (1889.43, 28000),
                   (1890.45, 42837), (1891.5, 47500), (1892.5, 51000), (1893.6, 53000)], float)
FIRE = 1889.43
FOREVER = 9999
# A week, the least that a building stands. years.json has two decimals, and a shorter life can round to none.
WEEK = .02


def chance(key):
    return zlib.crc32(key.encode())/2**32


def draw(key, a, b):
    """A year between a and b, the likelier the more the town grew in it."""
    low, high = np.interp([a, b], *GROWTH.T)
    return float(np.interp(low+(high-low)*chance(key), GROWTH[:, 1], GROWTH[:, 0])) if high > low else a+(b-a)*chance(key)


def sites():
    """Buildings of 1878: id, shape, start, end, bounds of the end, whether the end is a guess."""
    for site in json.load(gzip.open(PUBLIC/'coast/index.gz'))['inventory']:
        life = site.get('life')
        if not life:
            continue
        boxes = []
        for x, y, w, d, a, *shear in site['parts']:
            k = shear[0] if shear else 0
            boxes.append(Polygon([(x+u*cos(a)-(v+u*k)*sin(a), y+u*sin(a)+(v+u*k)*cos(a)) for u, v in ((-w/2, -d/2), (w/2, -d/2), (w/2, d/2), (-w/2, d/2))]))
        gone = life.get('gone') or [None, None]
        end = life['end'] if life.get('end') is not None and life['end'] < later.END else FOREVER
        yield dict(id=site['id'], shape=unary_union(boxes), start=life['start'], first=[life['start']]*2, last=[gone[0] or life['start']+.5, gone[1] or FOREVER],
                   end=end, loose_start=False, loose_end='end' in life.get('guess', ()) and end != FIRE and bool(gone[1]), site=True)


def opened(key, a, b, no, yes):
    """Narrower bounds for a guess, so that a photograph opens on what somebody saw in it.

    `no` and `yes` are the lists of seen.json for a building on this and on that side of the date."""
    for row, best in pictures():
        # A little after the picture, so that no rounding brings it back.
        if key in row.get(no, ()) and a <= best < b-.05:
            a = best+.05
        if key in row.get(yes, ()) and a < best < b:
            b = best
    return a, b


@lru_cache(None)
def pictures():
    best = json.loads((DATA/'chronology/cameras.json').read_text())
    return [(row, best[letter]['best']) for letter, row in json.loads((DATA/'chronology/seen.json').read_text()).items() if letter in best]


def rows():
    """Every building with its bounds. Loose dates are those that nobody has set."""
    result = list(sites())
    known = {q['id'] for q in result}
    records = [r for r in later.everything() if not r.get('x') and (r.get('outline') or r.get('at') and r.get('size'))]
    for r in records:
        a, b = r.get('built') or [None, None]
        if a is None or b is None:
            a = b = a if b is None else b
        if a is None:
            a = b = later.span(r)[0]
        c, d = r.get('gone') or [None, None]
        given = r.get('start')
        start = given if given is not None else a if b-a < .02 else None
        end = r.get('end') if r.get('end') is not None else FOREVER if d is None else d if c is None or d-c < .02 else None
        guessed = r.get('guessed') or []
        result.append(dict(id=r['id'], shape=later.solid(unary_union([later.solid(p) for p in later.rings(r)])), first=[a, b], last=[c if c is not None else a, d if d is not None else FOREVER],
                           start=start, end=end, loose_start=start is None, loose_end=end is None, site=False,
                           soft=given is not None and 'start' in guessed, size=r.get('size'), kind=r['kind'], was=r.get('was', ())))
    assert len(known)+len(records) == len(result)
    return result


def alike(all):
    """Rows of like houses, side by side and of one span, are of one year."""
    houses = [q for q in all if not q['site'] and q['loose_start'] and q['size'] and min(q['size']) > 4]
    group = {q['id']: q['id'] for q in houses}
    def root(i):
        while group[i] != i:
            i = group[i]
        return i
    tree = STRtree([q['shape'].centroid for q in houses])
    for q in houses:
        for n in tree.query(q['shape'].centroid.buffer(15)):
            p = houses[n]
            if p['id'] < q['id'] and p['first'] == q['first'] and p['kind'] == q['kind'] and np.abs(np.subtract(sorted(p['size']), sorted(q['size']))).max() < .8:
                a, b = sorted((root(p['id']), root(q['id'])))
                group[b] = a
    return {i: root(i) for i in group}


def pairs(all, least=.25):
    """Buildings that take a quarter or more of each other's ground, the earlier one first."""
    tree = STRtree([q['shape'] for q in all])
    for i, q in enumerate(all):
        for n in tree.query(q['shape']):
            p = all[n]
            if n <= i or p['site'] and q['site']:
                continue
            shared = q['shape'].intersection(p['shape']).area
            if shared > least*min(q['shape'].area, p['shape'].area) and shared > 3:
                a, b = sorted((q, p), key=lambda r: (not r['site'], r['last'][0]+min(r['last'][1], 1895), sum(r['first'])))
                yield a, b, shared/min(q['shape'].area, p['shape'].area)


def work():
    all = rows()
    same = alike(all)
    for q in all:
        if q['loose_start']:
            q['start'] = draw(same.get(q['id'], q['id']), *opened(q['id'], *q['first'], 'not yet', 'there'))
        if q['loose_end'] and not q['site']:
            q['end'] = draw(q['id']+' end', *opened(q['id'], *q['last'], 'there', 'gone'))
            if q['end'] <= q['start']:
                q['end'] = max(q['last'][0], min(q['last'][1], q['start']+.5))
    after = defaultdict(list)
    before = defaultdict(list)
    met = [(a, b, share) for a, b, share in pairs(all)]
    for a, b, _ in met:
        # Only where the one can follow the other. Two that stand together by all we know are for `check`.
        if a['last'][0] <= b['first'][1]+.02:
            after[a['id']].append(b)
            before[b['id']].append(a)
    by = {q['id']: q for q in all}
    for i, olds in before.items():
        new = by[i]
        fixed = [q['end'] for q in olds if not q['loose_end'] and q['end'] <= new['first'][1]]
        if (new['loose_start'] or new.get('soft')) and fixed and new['start'] < max(fixed):
            new['start'] = min(new['first'][1], max(fixed)+.05+.6*chance(i+' after')*(new['first'][1]-max(fixed) > .1))
            new['moved'] = True
    for i, news in after.items():
        old = by[i]
        if old['loose_end']:
            come = min(q['start'] for q in news)
            old['end'] = max(old['last'][0], min(old['last'][1], come-.02-.25*chance(i+' gap')))
            old['moved'] = True
    for i, olds in before.items():
        new = by[i]
        gone = [q['end'] for q in olds if q['end'] <= new['first'][1]+.02]
        if (new['loose_start'] or new.get('soft')) and gone and new['start'] < max(gone):
            new['start'] = min(new['first'][1], max(gone))
            new['moved'] = True
    for q in all:
        if q['loose_start'] and q['start'] >= q['end']:
            q['start'] = q['first'][0]+(q['end']-q['first'][0])*.8*chance(q['id'])
    # Where a guess fell on the very day of the picture that shows the building. The walk lets a
    # building without a known end go on the last day on which it was seen.
    for q in all:
        if q['site']:
            continue
        seen = q['last'][0]
        if q['loose_start'] and q['end'] == FOREVER and seen < later.END and round(q['start'], 2) >= seen and seen-WEEK >= q['first'][0] and not q.get('moved'):
            q['start'] = seen-WEEK
        if q['loose_end'] and q['end'] < q['start']+WEEK <= q['last'][1]:
            q['end'] = q['start']+WEEK
    # Last, since the ends of the sites have to be settled.
    for q in all:
        olds = [by[i] for i in q.get('was', ()) if i in by and by[i]['start'] < by[i]['end']]
        if not olds:
            continue
        end = max(o['end'] for o in olds)
        if end > q['start'] or (q['loose_start'] or q.get('soft')) and end >= q['first'][0]:
            q['start'], q['taken'] = end, True
            q['since'] = min(o['start'] for o in olds)
            q['out'] = q['end']-end < .05
            for old in before.get(q['id'], ()):
                if old['loose_end'] and old['last'][0] <= end < old['end'] and old['id'] not in q['was']:
                    old['end'], old['moved'] = end, True
    return all, [(a, b, share) for a, b, share in met if not (a.get('out') or b.get('out'))]


def written(all):
    result = {}
    for q in all:
        if q.get('out'):
            result[q['id']] = None
            continue
        start = round(q['start'], 2) if q.get('taken') or not q['site'] and (q['loose_start'] or q.get('soft') and q.get('moved')) else None
        end = round(q['end'], 2) if q['loose_end'] and (not q['site'] or q.get('moved')) and q['end'] < FOREVER else None
        if start is not None or end is not None:
            result[q['id']] = [start, end]+([round(q['since'], 2)] if q.get('taken') else [])
    return result


if __name__ == '__main__':
    all, met = work()
    if sys.argv[1:] == ['check']:
        left = 0
        for a, b, share in met:
            both = min(a['end'], b['end'])-max(a['start'], b['start'])
            if both > .05:
                left += 1
                print(f"{a['id']} {a['start']:.2f}-{a['end']:.2f}, {b['id']} {b['start']:.2f}-{b['end']:.2f}: share {share:.0%}")
        print(left, 'pairs share their ground')
    else:
        years = written(all)
        path.write_text('{\n'+',\n'.join(f'"{k}":{json.dumps(v)}' for k, v in sorted(years.items()))+'\n}\n')
        print(len(years), 'buildings have years drawn for them,', sum(q.get('taken', 0) and not q.get('out') for q in all), 'follow their model of 1878 and',
              sum(q.get('out', 0) for q in all), 'have no years after it')
        starts = np.array([q['start'] for q in all if not q['site'] and not q.get('taken')])
        for year in range(1878, 1894):
            print(year, ((starts >= year) & (starts < year+1)).sum(), end='; ')
        print()
