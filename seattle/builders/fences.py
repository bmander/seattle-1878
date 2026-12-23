"""Fences of the gardens and yards, from fences.json.

streetscape.py draws them. It also leaves out the rows of "instead", older
fences that a photograph contradicts.

    python3 -m seattle.builders.fences     lines that run into a house, a walk or a roadway
"""
from functools import lru_cache
from math import hypot
from random import Random
import gzip
import json
from seattle.paths import DATA, PUBLIC

GATE = 1.5
FAR = 215  # Nobody walks within 60 m of the ground beyond.


@lru_cache(None)
def book():
    return json.loads((DATA/'fences.json').read_text())


def pieces(row):
    """Its straight runs, cut at the gates."""
    for (x, y), (u, v) in zip(row['line'], row['line'][1:]):
        length = hypot(u-x, v-y)
        way = (u-x)/length, (v-y)/length
        cuts = []
        for a, b in row.get('gates', []):
            along = (a-x)*way[0]+(b-y)*way[1]
            aside = abs((b-y)*way[0]-(a-x)*way[1])
            if aside < .5 and 0 < along < length:
                cuts.append(along)
        start = 0
        for at in [*sorted(cuts), None]:
            end = length if at is None else at-GATE/2
            if end-start > .3:
                yield x+way[0]*start, y+way[1]*start, x+way[0]*end, y+way[1]*end
            start = end+GATE


@lru_cache(None)
def campus():
    """Heights of the University grounds, on the grid of src/terrain.js."""
    import numpy as np
    raw = gzip.decompress((PUBLIC/'grounds.bin').read_bytes())
    end = raw.index(b'\n')+1
    grid = np.full((252, 201), np.nan)
    for part in json.loads(raw[:end])['parts']:
        n = part['count']
        v = np.frombuffer(raw, 'u1', 10*n, end).reshape(10, n)
        end += 10*n+4*part['indices']
        p = (v[:6:2]+v[1:6:2]*256.).T*part['step']+part['origin']
        x, y, z = p[v[6] == 25].T
        i, j = np.round((x+71)/.9).astype(int), np.round((y+111)*251/226).astype(int)
        grid[j, i] = z
    return grid


def ground(t):
    """The ground a fence stands on: the grounds, the town, or the hill beyond it."""
    from seattle.houses import distant

    def height(x, y):
        if -71 <= x < 109 and -111 <= y < 115:
            a, b = (x+71)/.9, (y+111)*251/226
            i, j = int(a), int(b)
            a, b = a-i, b-j
            z = campus()
            return z[j, i]*(1-max(a, b))+z[j, i+1]*max(0, a-b)+z[j+1, i]*max(0, b-a)+z[j+1, i+1]*min(a, b)
        # North of Pike the town's grid ends at the top of the bank.
        west, south, _, north = t.apron
        bank = x < t.xs[0] and y > 345 and not (west <= x and south <= y <= north)
        return distant(x, y) if x > t.xs[-1] or bank else t.land(x, y)
    return height


def sheet(t, x, y, u, v, row):
    """A fence of the far lots, without its posts and seams."""
    height, n = ground(t), max(1, round(hypot(u-x, v-y)/6))
    foot = [(x+(u-x)*j/n, y+(v-y)*j/n) for j in range(n+1)]
    foot = [(a, b, height(a, b)-.12) for a, b in foot]
    t.chunk()
    for p, q in zip(foot, foot[1:]):
        t.face(row['paint'], p, q, (*q[:2], q[2]+row['height']+.12), (*p[:2], p[2]+row['height']+.12), ao=23)


def build(t):
    # Numbers of their own, so that the boards of the streets keep theirs.
    kept, t.street.rng = t.street.rng, Random(187867)
    for row in book()['fences']:
        for piece in pieces(row):
            if min(piece[0], piece[2]) > FAR:
                with t.owners.of('fence', each=True):
                    sheet(t, *piece, row)
                continue
            t.street.panel(*piece, row['paint'], row['kind'], row['height'], ground(t), far=True)
    t.street.rng = kept
    t.chunk()


def check():
    import numpy as np
    from seattle.maps.glover import standing
    from seattle.houses import baked, corners
    problems = 0
    parts = [(key, p if len(p) > 4 else [*p, 0]) for key, s in standing().items() for p in s['parts']]
    roads = [(np.array(a), np.array(b), r['name']) for r in json.loads((PUBLIC/'survey/streets.json').read_text())['roads']
             for a, b in zip(r.get('axis', []), r.get('axis', [])[1:])]
    for row in book()['fences']:
        found = {}
        for x, y, u, v in pieces(row):
            for s in np.linspace(0, 1, max(2, int(hypot(u-x, v-y)/.25))):
                p = np.array([x+(u-x)*s, y+(v-y)*s])
                for key, part in parts:
                    if hypot(*(p-part[:2])) < 30:
                        q = corners(part)-part[:2]
                        w, d = (q[1]-q[0])/part[2], (q[3]-q[0])/part[3]
                        a, b = part[2]/2-abs((p-part[:2])@w), part[3]/2-abs((p-part[:2])@d)
                        if min(a, b) > -.05:
                            found[key] = max(found.get(key, 0), round(min(a, b), 2))
                for a, b, name in roads:
                    k = np.clip((p-a)@(b-a)/((b-a)@(b-a)), 0, 1)
                    if (off := hypot(*(p-a-k*(b-a)))) < 9.9:
                        found['street '+name] = max(found.get('street '+name, 0), round(10-off, 1))
                for a, b, c, d, wide in baked()['walks']:
                    a, b = np.array([a, b]), np.array([c, d])
                    k = np.clip((p-a)@(b-a)/((b-a)@(b-a)), 0, 1)
                    if hypot(*(p-a-k*(b-a))) < wide/2+.4:
                        found['a walk'] = round(float(hypot(*(p-a-k*(b-a)))), 2)
        # "meets" names what the photograph itself shows the fence to touch.
        found = {k: v for k, v in found.items() if k not in row.get('meets', [])}
        if found:
            problems += 1
            print(row['name'], found)
    print(len(book()['fences']), 'fences,', problems, 'to look at')


if __name__ == '__main__':
    check()
