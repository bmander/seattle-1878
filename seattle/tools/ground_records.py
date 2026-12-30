"""Checks streets.json, carlines.json, fences.json, corners.json, cleared.json, pike-hill.json,
yards.json and every yards-*.json.

    python3 -m seattle.tools.ground_records          the checks
    python3 -m seattle.tools.ground_records --list   the houses of 1893 that stand in a street

Needs shapely and numpy. Ends with an error if a rule is broken."""
import json
import math
import sys

from shapely.geometry import LineString, Polygon
from shapely.strtree import STRtree
from seattle.paths import DATA

HERE = DATA/'later/ground'
KNOWN = json.loads((HERE/'instreet.json').read_text())
KINDS = {'street', 'rail', 'deck', 'fill', 'cleared', 'forest', 'park', 'cemetery', 'orchard', 'water', 'yard', 'fence', 'board fence', 'growth', 'plants', 'bare', 'wild', 'pole line', 'wall'}
STYLES = {'low pickets', 'pickets', 'boards', 'low boards', 'rails', 'hedge'}
SORTS = {'tree', 'shrub', 'fir', 'snag', 'stump', 'street', 'stone', 'mast', 'grass', 'fern', 'bramble', 'weeds'}


def bounds(r, bad):
    for k in ('built', 'gone'):
        b = r.get(k)
        if not isinstance(b, list) or len(b) != 2:
            bad.append(f"{r['id']}: no {k}")
        elif None not in b and b[0] > b[1]:
            bad.append(f"{r['id']}: {k} runs backwards")
    if r['built'][0] and r['gone'][1] and r['built'][0] > r['gone'][1]:
        bad.append(f"{r['id']}: gone before it was built")
    if not r.get('why'):
        bad.append(f"{r['id']}: no why")


def shape(r, bad):
    if r['kind'] == 'plants':
        if r.get('sort') not in SORTS or not r.get('at') or not all(3 <= len(p) <= 4 and 0 < p[2] <= 70 and (len(p) == 3 or 0 <= p[3] < 39) for p in r['at']):
            bad.append(f"{r['id']}: sort, or a plant that is not [x, y, height, width]")
    elif 'line' in r:
        l = r['line']
        if len(l) < 2 or any(math.dist(a, b) < .5 for a, b in zip(l, l[1:])):
            bad.append(f"{r['id']}: a point is given twice")
        elif not LineString(l).is_simple:
            bad.append(f"{r['id']}: the line crosses itself")
        for a, b, c in zip(l, l[1:], l[2:]):
            u, v = (b[0]-a[0], b[1]-a[1]), (c[0]-b[0], c[1]-b[1])
            if u[0]*v[0]+u[1]*v[1] < -.35*math.hypot(*u)*math.hypot(*v):
                bad.append(f"{r['id']}: turns back at {b}")
        if isinstance(r.get('level'), list) and len(r['level']) != len(l):
            bad.append(f"{r['id']}: level does not fit the line")
    elif r['kind'] == 'growth':
        if r.get('style') not in ('tree', 'shrub') or not r['plants'] or any(len(p) != 3 or not .2 < p[2] < 30 for p in r['plants']):
            bad.append(f"{r['id']}: style or plants")
    else:
        o = r['outline']
        if len(o) % 2 or len(o) < 6 or not Polygon(list(zip(o[::2], o[1::2]))).is_valid:
            bad.append(f"{r['id']}: the outline is not a plain polygon")


def standing(streets):
    """Houses of 1893 with more than 10 m2 and 12 % of their floor in a street of that year."""
    traced = json.loads((HERE.parent/'traced'/'1893.json').read_text())
    P = [Polygon(list(zip(t[2][::2], t[2][1::2]))).buffer(0) for t in traced]
    tree, out = STRtree(P), {}
    for r in streets:
        if r['gone'][0] is not None and r['gone'][0] < 1893.5:
            continue
        b = LineString(r['line']).buffer(r['width']/2, cap_style=2)
        for k in tree.query(b):
            a = P[k].intersection(b).area
            if a > 10 and a > .12*P[k].area:
                out.setdefault(int(k), []).append(r['id'])
    return out


def main():
    bad, ids = [], set()
    files = {n: json.loads((HERE/f'{n}.json').read_text()) for n in ('streets', 'carlines', 'fences', 'cleared', 'pike-hill', *sorted(p.stem for p in HERE.glob('yards*.json')))}
    for rows in files.values():
        for r in rows:
            if r['id'] in ids:
                bad.append(f"{r['id']}: the id is used twice")
            ids.add(r['id'])
            if r['kind'] not in KINDS:
                bad.append(f"{r['id']}: kind {r['kind']}")
            bounds(r, bad)
            shape(r, bad)
    for r in (r for n, rows in files.items() if n.startswith('yards') or n == 'pike-hill' for r in rows):
        if r.get('spots'):
            if any(len(p) != 3 for p in r['spots']) or len({(p[0], p[1]) for p in r['spots']}) < len(r['spots']):
                bad.append(f"{r['id']}: spots")
        elif r['kind'] == 'growth':
            pass
        elif r['kind'] == 'rail':
            if 'line' not in r or not r.get('gauge') or 'level' not in r:
                bad.append(f"{r['id']}: line, gauge or level")
        elif r['kind'] == 'deck':
            if r.get('stairs') and (len(r['line']) != 2 or len(r['level']) != 2):
                bad.append(f"{r['id']}: stairs go straight from one level to another")
        elif r['kind'] == 'fence':
            if r.get('style') not in STYLES or 'line' not in r:
                bad.append(f"{r['id']}: style or line")
        elif r['kind'] == 'pole line':
            if len(r.get('high', r['line'])) != len(r['line']):
                bad.append(f"{r['id']}: high does not fit the line")
        elif r['kind'] == 'fill':
            if 'outline' not in r or isinstance(r.get('level'), list) and 2*len(r['level']) != len(r['outline']):
                bad.append(f"{r['id']}: outline, or one level for each of its points")
        elif r['kind'] == 'wall':
            if r.get('surface') not in (None, 'stone') or not isinstance(r.get('level'), (int, float, list)) and not r.get('height'):
                bad.append(f"{r['id']}: surface, or neither level nor height")
        elif r['kind'] == 'wild':
            if not r.get('per') or any(k not in SORTS or len(v) != 3 or not 0 < v[0] <= 150 or not 0 < v[1] <= v[2] < 30 for k, v in r['per'].items()):
                bad.append(f"{r['id']}: per, which is how many on 100 square metres and from what height to what")
        elif r['kind'] == 'bare':
            if not isinstance(r.get('start'), (int, float)) or 'outline' not in r:
                bad.append(f"{r['id']}: start or outline")
        elif r['kind'] != 'plants' and (r['kind'] != 'yard' or not isinstance(r.get('level'), (int, float)) or r.get('bank') != 0 and not .5 <= r.get('bank', 1.5) <= 5):
            bad.append(f"{r['id']}: kind, level or bank")
    for r in files['streets']:
        if str(r.get('was')).startswith('R-') and r['was'] not in ids:
            bad.append(f"{r['id']}: replaces {r['was']}, which is not here")
        if r['surface'] not in ('plank', 'dirt', 'brick', 'path') or not (1.5 if r['surface'] in ('path', 'plank') else 5) <= r['width'] <= 31 or len(r['walks']) != 2:
            bad.append(f"{r['id']}: surface, width or walks")
        # Paving that came later, on a stretch of the line or a strip along it.
        long = sum(math.dist(a, b) for a, b in zip(r['line'], r['line'][1:]))
        for p in r.get('paved', []):
            bounds({'id': f"{r['id']}, paved", 'gone': [None, None], **p}, bad)
            (a, b), (c, d) = p.get('along', [0, long]), p.get('across', [0, 1])
            if p.get('surface') != 'brick' or not p.get('sources') or not 0 <= a < b <= long+.1 or not -r['width']/2 <= c < d <= r['width']/2:
                bad.append(f"{r['id']}: what it was paved with, its sources, along or across")
        # A street with a bank is cut to its level, and lots are cut with it.
        lots = r.get('lots', [0, 0])
        if 'bank' in r and (not isinstance(r.get('level'), list) or not .5 <= r['bank'] <= 5) or len(lots) != 2 or not all(0 <= d <= 21 for d in lots) or any(lots) and 'bank' not in r:
            bad.append(f"{r['id']}: bank or lots")
    for r in files['fences']:
        if not isinstance(r.get('level'), (int, float, list)) and not r.get('height'):
            bad.append(f"{r['id']}: neither level nor height")
    for c in json.loads((HERE/'corners.json').read_text()):
        if len(c) != 5 or abs(-55+float(c[4])*.3048-c[2]) > 7:
            bad.append(f'corner {c}')
    now = standing(files['streets'])
    for k, names in now.items():
        if str(k) not in KNOWN:
            bad.append(f"{', '.join(names)}: house {k} of traced/1893.json stands in it")
    if '--list' in sys.argv:
        for k, names in now.items():
            print(k, KNOWN.get(str(k), 'not known'), *names)
    print({n: len(v) for n, v in files.items()}, len(now), 'shapes in streets, all known' if not bad else '')
    print('\n'.join(bad))
    sys.exit(bool(bad))


if __name__ == '__main__':
    main()
