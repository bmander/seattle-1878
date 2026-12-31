"""The gulch behind downtown: the upper creek, from Eighth and Marion to Fourth.

Glover draws it in 1878, with plank bridges on Columbia and Cherry and a trestle on
Jefferson. The Sanborn sheets of 1888 name it, draw both banks and give the depth.
It was filled below James in 1890, by data/later/ground/yards-gulch.json.
The bed and its evidence are in grades.json. town.py and farfield.py cut the same
bed, one into the grid of the town and the other into the relief of First Hill.
"""
from functools import lru_cache
from math import ceil, hypot, sin
import numpy as np
from seattle.grades import grades

record = grades['gulch']
COURSE = np.array(record['course'], float)
WATER = record['water']


@lru_cache(None)
def _legs():
    a, b = COURSE[:-1, :2], COURSE[1:, :2]
    long = np.hypot(*(b-a).T)
    return a, b-a, long, np.r_[0, np.cumsum(long)]


def section(x, y):
    """Distance from the middle of the bed, and there the height of the bed, half its width and the slope of the banks."""
    a, d, long, _ = _legs()
    x, y = np.asarray(x, float)[..., None], np.asarray(y, float)[..., None]
    t = np.clip(((x-a[:, 0])*d[:, 0]+(y-a[:, 1])*d[:, 1])/long**2, 0, 1)
    gap = np.hypot(x-a[:, 0]-t*d[:, 0], y-a[:, 1]-t*d[:, 1])
    k = gap.argmin(-1)
    t = np.take_along_axis(t, k[..., None], -1)
    rows = COURSE[k, 2:]+t*(COURSE[k+1, 2:]-COURSE[k, 2:])
    return gap.min(-1), *np.moveaxis(rows, -1, 0)


def grade(x, y, h):
    """The ground h with the gulch cut into it. It is never raised."""
    gap, bed, half, slope = section(x, y)
    side = bed+np.maximum(0, gap-half)*slope
    # The brow of the bank is worn round over a metre or so.
    over = np.clip(.5+(np.asarray(h)-side)/2.4, 0, 1)
    return h+(side-h)*over-.6*over*(1-over)


def along(s):
    """Place and height of the bed, s metres below the head."""
    at = _legs()[3]
    return [float(np.interp(s, at, COURSE[:, i])) for i in range(3)]


def reach():
    """The part of the course with water in the walkable town, in steps of a metre."""
    at = _legs()[3]
    first, last = at[WATER['from']], at[-1]-WATER['short']
    n = ceil(last-first)
    return [along(first+(last-first)*i/n) for i in range(n+1)]


def near(x, y, room=5.2):
    """Is this cell of the town's grid beside the water? x and y are the middle of the cell."""
    return bool(section(x, y)[0] < room) and x < WATER['east']


def fine(x, y, h):
    """The ground h of the grid with the small channel of the water. The bed takes its true height, which cells of 4 m blur."""
    gap, bed, *_ = section(x, y)
    w = float(np.clip((2.3-gap)/1.4, 0, 1))
    w *= w*(3-2*w)
    return h+w*(float(bed)-.28*float(np.clip((1.0-gap)/.55, 0, 1))-h)


def patch(t, i, j, n=6):
    """A cell beside the water with a finer grid, as in good_help.channel. Its edges keep the triangles of the town."""
    x, y = t.xs[i], t.ys[j]
    dx, dy = t.xs[i+1]-x, t.ys[j+1]-y
    verts, indices, _ = t.bins['base']
    h = []
    for b in range(n+1):
        for a in range(n+1):
            X, Y = x+dx*a/n, y+dy*b/n
            z = round(fine(X, Y, t.land(X, Y)), 3)
            h.append(z)
            k = len(verts)
            verts.append((X, Y, z, 41, 0, 0, 26))
            if a and b:
                indices.extend([k-n-2, k-n-1, k, k-n-2, k, k-1])
    return [x, y, h]


def bridges(land):
    """Decks as [west, south, east, north, half width, height west, height east]. land gives the ground at their ends."""
    rows = []
    for name, q in record['bridges'].items():
        (x, y), (u, v) = q['from'], q['to']
        rows.append((name, [x, y, u, v, q['half'], round(land(x, y)+.2, 3), round(land(u, v)+.2, 3)]))
    return rows


def span(t, row, land, posts):
    """Planks on stringers. Over a deep hollow they rest on braced bents."""
    x, y, u, v, half, a, b = row
    long = hypot(u-x, v-y)
    p, q = (u-x)/long, (v-y)/long
    def at(s, w, z):
        return x+p*s-q*w, y+q*s+p*w, a+(b-a)*s/long+z
    n = round(long/.3)
    for i in range(n):
        s, e = long*i/n+.006, long*(i+1)/n-.006
        o = half+.07*((i*7) % 5-2)/2
        top = [at(s, -o, 0), at(e, -o, 0), at(e, o, 0), at(s, o, 0)]
        t.face(22, *top)
        t.face(22, *[(*k[:2], k[2]-.09) for k in top[::-1]])
        for i0, i1 in ((0, 1), (2, 3)):
            m, k = top[i0], top[i1]
            t.face(22, (*m[:2], m[2]-.09), (*k[:2], k[2]-.09), k, m)
    for w in (-half+.35, 0, half-.35):
        t.pole(16, at(0, w, -.26), at(long, w, -.26), .16, N=4)
    for side in (-1, 1):
        t.pole(16, at(0, side*(half-.08), .07), at(long, side*(half-.08), .07), .09, N=4)
    if not posts:
        return
    # Glover draws posts under the roadway, and a rail on the side of the hollow.
    count = ceil(long/4.6)
    for i in range(1, count):
        s = long*i/count
        cap = at(s, 0, -.42)
        feet = []
        for w in (-half+.35, 0, half-.35):
            splay = w*(1+max(0, cap[2]-land(*cap[:2]))*.035)
            foot = at(s, splay, 0)
            z = land(*foot[:2])-.3
            if cap[2]-z > .5:
                t.pole(39, (*foot[:2], z), at(s, w, -.5), .15, .13, 6)
                feet.append((foot, z, w))
        t.pole(16, at(s, -half-.15, -.42), at(s, half+.15, -.42), .15, N=4)
        if len(feet) == 3 and cap[2]-min(z for _, z, _ in feet) > 2.6:
            (f, z, w), _, (g, k, o) = feet
            low = max(z, k)+.5
            t.pole(16, (*f[:2], low), at(s, o, -.6), .07, N=4)
            t.pole(16, (*g[:2], low), at(s, w, -.6), .07, N=4)
    posts = ceil(long/2.4)
    for side in (-1, 1):
        for i in range(posts+1):
            t.pole(16, at(long*i/posts, side*half, -.2), at(long*i/posts, side*half, 1.02), .06, N=4)
        for z in (.52, 1.02):
            t.pole(16, at(0, side*half, z), at(long, side*half, z), .055, N=4)


def build(t, indices):
    """Finer cells along the water, the water itself and the bridges."""
    from seattle.houses import distant
    t.rotate()
    t.chunk()
    cells = [patch(t, i, j) for i, j in indices]
    line = reach()
    sides = []
    for i, (x, y, z) in enumerate(line):
        (a, b, _), (c, d, _) = line[max(0, i-1)], line[min(len(line)-1, i+1)]
        long = hypot(c-a, d-b)
        w = .52+.1*sin(i*.9)+.06*sin(i*2.3)
        p, q = -(d-b)/long*w, (c-a)/long*w
        sides.append(((x-p, y-q, z-.13), (x+p, y+q, z-.13)))
    for (a, b), (c, d) in zip(sides, sides[1:]):
        t.face(49, a, c, d, b, ao=100, uv=True)
    decks = []
    for name, row in bridges(lambda x, y: t.land(x, y) if x <= t.xs[-1] else distant(x, y)):
        span(t, row, t.land, name == 'Jefferson')
        decks.append(row)
        x, y, u, v, half, *_ = row
        if name == 'Jefferson':
            for side in (-1, 1):
                t.place['boxes'].append([(x+u)/2, (y+v)/2+side*half, u-x, .12, float(np.arctan2(v-y, u-x))])
    # Fourth is drawn as solid ground. The water goes under it in a box of planks.
    x, y, z = along(_legs()[3][-1])
    u, v, _ = along(_legs()[3][-1]-2)
    long = hypot(x-u, y-v)
    p, q = (x-u)/long, (y-v)/long
    side = lambda s, w: (x+p*(COURSE[-1, 3]+s)-q*w, y+q*(COURSE[-1, 3]+s)+p*w)
    for w in (-.85, .85):
        t.pole(16, (*side(-1.2, w), z-.4), (*side(-1.2, w), z+1.25), .16, N=4)
        t.pole(16, (*side(-1.2, w), z+1.1), (*side(2.5, w), z+1.1), .16, N=4)
    for z0 in (1.1, 1.35):
        t.pole(16, (*side(-1.2, -1.2), z+z0), (*side(-1.2, 1.2), z+z0), .14, N=4)
    t.face(19, (*side(-.9, -.8), z-.4), (*side(-.9, .8), z-.4), (*side(-.9, .8), z+1.05), (*side(-.9, -.8), z+1.05))
    t.place['gulch'] = dict(cells=cells, bridges=decks, filled=record['filled'],
                            profile=[[round(c, 3) for c in p] for p in line],
                            course=[[round(c, 3) for c in p[:3]] for p in COURSE.tolist()])
