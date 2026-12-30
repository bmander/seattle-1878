"""The land between the houses: plank walks beyond the surveyed streets, plants
where photographs show them, and outlines of worn and rough ground.

data/glover/ground_yards.json holds them all, each with the photograph it is from.
Run by town.py. Every group draws from a seed of its own, so a change to one
leaves the others, the streets and the houses as they are.
"""
from functools import lru_cache
from math import ceil, cos, floor, hypot, pi, sin
from random import Random
import json

import numpy as np

from seattle.paths import DATA, PUBLIC
from seattle import houses
from seattle import trees

# The width of a crown for its height, and the room it needs beside a wall.
REACH = 61    # src/city.js lets nobody walk farther east
CROWN = {'Fir': .17, 'Young': .3, 'Fruit': .31, 'Maple': .31, 'Alder': .31, 'Brush': .5, 'Stump': .5, 'Log': .1, 'Snag': .05}


@lru_cache(None)
def book():
    return json.loads((DATA/'glover/ground_yards.json').read_text())


def outlines():
    """Worn ground, along lines, and rough ground, in rings, for src/outskirts.js."""
    return dict(worn=[{k: r[k] for k in ('points', 'width', 'wear')} for r in book()['worn']],
                rough=[{k: r[k] for k in ('ring', 'dark')} for r in book()['rough']], skyline=skyline())


@lru_cache(1)
def skyline():
    """The edge of the northern hill in AY: the eye, and rows of bearing and slope."""
    from seattle.cameras import Camera
    row = book()['skyline']
    camera = Camera(row['photo'])
    u, v = np.array(row['points'], float).T
    ray = np.array([np.ravel(camera.rays(np.array([a]), np.array([b]))[1]) for a, b in zip(u, v)])
    rim = np.c_[np.arctan2(ray[:, 1], ray[:, 0]), ray[:, 2]/np.hypot(ray[:, 0], ray[:, 1])]
    return dict(eye=[round(float(c), 2) for c in camera.position], rim=[[round(float(a), 5), round(float(b), 5)] for a, b in rim[::-1]])


def under(x, y, z):
    """The height z of a tree top, no higher than that edge. The page has the same in horizon.js."""
    (a, b, c), rim = skyline().values()
    turn, slope = np.array(rim).T
    way = np.arctan2(y-b, x-a)
    if y < 420 or not turn[0] <= way <= turn[-1]:
        return z
    return min(z, float(c+np.interp(way, turn, slope)*np.hypot(x-a, y-b)))


def walks(t):
    """Plank walks. Beyond Fifth, where nobody can walk, they are a strip of the same pale colour."""
    from seattle.builders.fences import ground
    height = ground(t)
    kept, t.street.rng = t.street.rng, Random(187869)
    for row in book()['walks']:
        for (x, y), (u, v) in zip(row['line'], row['line'][1:]):
            if min(x, u) < REACH:
                t.street.boards(x, y, u, v, row['width'])
                continue
            n = ceil(hypot(u-x, v-y)/6)
            a, b = row['width']/2*(v-y)/hypot(u-x, v-y), row['width']/2*(x-u)/hypot(u-x, v-y)
            spot = lambda j, s: (p := x+(u-x)*j/n+a*s, q := y+(v-y)*j/n+b*s, height(p, q)+.14)
            t.chunk()
            with t.owners.of('walk', each=True):
                for j in range(n):
                    t.face(22, spot(j, -1), spot(j+1, -1), spot(j+1, 1), spot(j, 1), ao=27)
    t.street.rng = kept
    t.chunk()


def debris(t):
    """Uprooted stumps, logs and wheels that a photograph shows in a street."""
    from seattle.builders.fences import ground
    height = ground(t)
    for row in book()['debris']:
        rng = Random(row['name'])
        for x, y, z, u, v, w, r in ((x, y, height(x, y), u, v, height(u, v), r) for x, y, u, v, r in row['logs']):
            t.chunk(x, y, 1)
            t.pole(rng.choice((22, 23)), (x, y, z+r*.7), (u, v, w+r*.7), r, r*.8, 7)
        for x, y, tall, turn in row['stumps']:
            z = height(x, y)
            t.chunk(x, y, 1)
            # The trunk lies on its side and the plate of roots stands up at its foot.
            along, across = (cos(turn), sin(turn)), (-sin(turn), cos(turn))
            middle = tall*.42
            t.pole(23, (x+along[0]*tall*.9, y+along[1]*tall*.9, z+tall*.2), (x, y, z+middle), tall*.17, tall*.24, 7)
            for i in range(9):
                a, reach = i*2*pi/9+rng.uniform(-.25, .25), tall*rng.uniform(.42, .6)
                side, up = cos(a)*reach, max(-middle*.95, sin(a)*reach)
                back = tall*rng.uniform(.05, .3)
                t.pole(22 if i % 3 else 16, (x, y, z+middle),
                       (x-along[0]*back+across[0]*side, y-along[1]*back+across[1]*side, z+middle+up), tall*.09, tall*.025, 5)
            t.block(x, y, tall*.7, tall*.7)
        for x, y, wide in row['wheels']:
            # Seen almost full face from the camera of V, so each stands across its view.
            z, r = height(x, y), wide/2
            t.chunk(x, y, 1)
            side = .82, .57
            rim = [(x+side[0]*r*cos(i*pi/7), y+side[1]*r*cos(i*pi/7), z+r+r*sin(i*pi/7)) for i in range(14)]
            for i, spot in enumerate(rim):
                t.pole(22, rim[i-1], spot, .045, None, 4)
                t.pole(22, (x, y, z+r), spot, .025, None, 4)
            t.pole(16, (x-side[1]*.14, y+side[0]*.14, z+r), (x+side[1]*.14, y-side[0]*.14, z+r), .1, None, 6)
    t.chunk()


def plants(t, made):
    """Plants of the groups and the single trees, in the rows of foliage.py.

    They keep out of houses, streets, walks and fences, and out of the
    sightline of every point measured in a photograph."""
    from seattle.builders.fences import book as fences, ground
    from seattle.builders.foliage import Index, gap, inside
    from seattle.builders import coal_wharf, planted
    from seattle.maps import glover
    height = ground(t)
    round_box = lambda r, m: (min(r[0][0], r[1][0])-m, min(r[0][1], r[1][1])-m, max(r[0][0], r[1][0])+m, max(r[0][1], r[1][1])+m)
    lots = [tuple(r[:4]) for r in t.footprints]+[tuple(p[:4]) for s in [*houses.sites(), *json.loads((DATA/'register.json').read_text())]
                                                 for p in s.get('parts') or ()]
    built = Index(lots, lambda r: (r[0]-r[2]/2-9, r[1]-r[3]/2-9, r[0]+r[2]/2+9, r[1]+r[3]/2+9))
    lines = [(p, q, r['width']/2+1.6) for r in glover.outskirts()['roads'] for p, q in zip(r['points'], r['points'][1:])]
    # Streets of the map, and the walks inside them.
    lines += [(p[:2], q[:2], 10.1) for r in t.street.roads.values() for p, q in zip(r['axis'], r['axis'][1:])]
    lines += [((a, b), (c, d), w/2+.3) for a, b, c, d, w in t.street.walks]
    lines += [(p, q, r['width']/2+.3) for r in book()['walks'] for p, q in zip(r['line'], r['line'][1:])]
    lines += [(p, q, .15) for r in fences()['fences'] for p, q in zip(r['line'], r['line'][1:])]
    lines += [((a, b), (c, d), .15) for _, _, a, b, c, d in t.street.fences]
    lines += [(p[:2], q[:2], 1.6) for p, q in zip(coal_wharf.INCLINE, coal_wharf.INCLINE[1:])]
    ways = Index(lines, lambda r: round_box(r, 16))
    photos = json.loads((PUBLIC/'survey/controls.json').read_text())['photos']
    seen = Index([(p['cam'], m['xyz']) for p in photos for m in p['marks']], lambda r: round_box(r, 5))
    taken, rows = {}, []
    for _, x, y, _, h, *_ in made:
        taken.setdefault((floor(x/8), floor(y/8)), []).append((x, y, 1))
    for x, y, *_ in trees.campus():
        taken.setdefault((floor(x/8), floor(y/8)), []).append((x, y, 1))

    def plant(kind, x, y, h, turn):
        if planted.closed(x, y, kind):
            return
        wide = CROWN[kind]*h if kind != 'Log' else h/2
        if any(abs(x-a) < w/2+.5+wide*.8 and abs(y-b) < d/2+.5+wide*.8 for a, b, w, d in built.near(x, y)):
            return
        if any(gap(x, y, p, q) < w+.2+wide*.6 for p, q, w in ways.near(x, y)):
            return
        cell = floor(x/8), floor(y/8)
        if any(hypot(x-a, y-b) < .62*(min(wide, 2.5)+w) for i in (-1, 0, 1) for j in (-1, 0, 1) for a, b, w in taken.get((cell[0]+i, cell[1]+j), ())):
            return
        if any(l <= x <= r and a <= y <= b for l, r, a, b, *_ in t.strand['decks']):
            return
        z = height(x, y)
        if not np.isfinite(z) or z < houses.TIDE+1.5:
            return
        if kind in ('Fir', 'Young', 'Fruit', 'Maple', 'Alder'):
            h = trees.fit(x, y, h, wide, z)
            if h < .9:
                return
        for cam, mark in seen.near(x, y):
            u, v = mark[0]-cam[0], mark[1]-cam[1]
            k = ((x-cam[0])*u+(y-cam[1])*v)/(u*u+v*v or 1)
            if 0 < k < 1.02 and abs((x-cam[0])*v-(y-cam[1])*u)/hypot(u, v) < wide+.5 and cam[2]+k*(mark[2]-cam[2]) < z+h+.5:
                return
        taken.setdefault(cell, []).append((x, y, min(wide, 2.5)))
        rows.append([kind, round(float(x), 1), round(float(y), 1), round(float(z), 2), round(float(h), 1), round(turn, 1)])

    for mark in book()['landmarks']:
        for i, (kind, x, y, h, low) in enumerate(mark['rows']):
            z, turn = height(x, y), i*1.7 % 6.28
            taken.setdefault((floor(x/8), floor(y/8)), []).append((x, y, 2.5))
            if low:
                rows.append(['Snag', x, y, round(float(z), 2), round(h*.93, 1), round(turn, 1)])
            rows.append([kind, x, y, round(float(z+low), 2), round(h-low, 1), round(turn, 1)])
    for i, (kind, x, y, h) in enumerate(book()['trees']):
        plant(kind, x, y, h, i*2.4 % 6.28)
    for group in book()['groups']:
        ring, step, rng = group['ring'], group['step'], Random(group['name'])
        xs, ys = zip(*ring)
        for i in range(ceil((max(xs)-min(xs))/step)):
            for j in range(ceil((max(ys)-min(ys))/step)):
                x, y = min(xs)+(i+rng.random())*step, min(ys)+(j+rng.random())*step
                what, size, turn = rng.random(), rng.random(), rng.uniform(0, 2*pi)
                if not inside(x, y, ring):
                    continue
                for kind, share, low, high in group['mix']:
                    if what < share:
                        plant(kind, x, y, low+(high-low)*size, turn)
                        break
                    what -= share
    return rows
