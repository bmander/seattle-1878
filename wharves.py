"""The wharves south of Yesler's and the planked ground behind Commercial Street.

The outlines come from the map of 1884, which names the longest one Harrington
& Smith's Wharf. Glover's print of 1878 already draws the same two wharves with
their sheds, the slip between them and the planking from Mill to Main. The basin
and the railway that the map adds came later.

Two photographs test them, T of about 1880 and AC of about 1881. Their sight
lines meet the south edge of the southern wharf within 3 m of the map in both,
and its neck within 2 m. They change the map in two places. The slip runs 42 m
farther east, to the back of the sheds, as Glover draws it, and the head of the
southern wharf stands 6 m farther out with its south-west corner cut back.
The height is that of the sheds in T, about a metre below Yesler's wharf. The
edges in AC agree with it to about .3 m.

The gear is of the kind that T, AC and Peiser's views of Harrington's wharf of
1881 and 1882 show: a heavy timber along the edge, mooring piles, sawn lumber
and stacked wood. The two gangways and the pile at the barn stand where T has
them. The other places are chosen.

Positions are metres east and north on the Mill Street grid, as in pioneer_place.
"""
from math import atan2, ceil
from random import Random

from pioneer_place import world

HIGH, LOW, BED = -51.6, -52.55, -55.6
STREET = -41  # the west edge of the ground of Commercial Street
# west, east, south, north. No two overlap.
DECKS = [
    [-111, STREET, -43.8, -24.5],      # behind the shops of Yesler's wharf
    [-65, STREET, -62.2, -43.8],       # the alley at the head of the basin
    [-104.5, STREET, -72.7, -62.2],
    [-84, STREET, -112.3, -72.7],      # Washington Street and the lots north of it
    [-229.3, -84, -83.5, -72.7],       # Harrington & Smith's wharf
    [-229.3, -177.7, -72.7, -64.2],
    [-177.7, -150.5, -72.7, -69.3],
    [-186, -84, -112.3, -102.3],       # the wharf south of the slip
    [-230, -186, -142, -102.3],
    [-219.5, -186, -150, -142],
    [-111.6, -79, -131.3, -122.5],     # the lots south of Washington, round a pool
    [-111.6, -89.5, -122.5, -112.3],
    [-79, STREET, -148.6, -112.3],
    [-98.9, -79, -148.6, -139.2],
    [-88, STREET, -184, -148.6],
]
# Sawn lumber: middle east and north, courses, turned across the wharf.
LUMBER = [(-218.5, -128.5, 7, True), (-160, -105, 9, False), (-150.5, -105, 6, False), (-131, -81, 10, False),
          (-122, -81, 13, False), (-112, -76, 8, False), (-203, -69, 11, False), (-83, -141.5, 7, False)]
# Split wood in stacks: middle, length east, length north.
WOOD = [(-139.5, -75.3, 5, 1.3), (-190, -69.5, 6, 1.3), (-118, -110.2, 4.5, 1.3), (-61, -120, 1.3, 5)]
# Gangways to the water: top and foot. T has both.
STEPS = [((-113.5, -112.4), (-124, -118)), ((-97, -148.7), (-108, -153.5))]


def height(u, v):
    """Down from the street and from Yesler's wharf in short ramps."""
    from_street = min(1, max(0, (STREET-u)/16))
    from_wharf = min(1, max(0, (-26-v)/6)) if v > -43.8 else 1
    return HIGH+(LOW-HIGH)*min(from_street, from_wharf)


def cuts(a, b, marks):
    """The ends of a deck and the marks inside it."""
    return [a, *[m for m in sorted(marks) if a < m < b], b]


def build(t):
    t.rotate()
    rand = Random(188041)
    ramp = [STREET-i*4 for i in range(5)]
    for west, east, south, north in DECKS:
        us, vs = cuts(west, east, ramp), cuts(south, north, [-32, -30, -28, -26])
        at = lambda u, v, drop=0: (*world(u, v), height(u, v)-drop)
        t.chunk()
        for a, b in zip(us, us[1:]):
            for c, d in zip(vs, vs[1:]):
                t.face(43, at(a, c), at(b, c), at(b, d), at(a, d), ao=25)
        rim = [(u, south) for u in us]+[(east, v) for v in vs[1:]]+[(u, north) for u in us[-2::-1]]+[(west, v) for v in vs[-2::-1]]
        for p, q in zip(rim, rim[1:]):
            t.face(43, at(*p, .42), at(*q, .42), at(*q), at(*p), ao=25)
        # Piles stand along the edges over the water. Those inside are out of sight.
        # A heavy timber lies on the deck above them, and some rise to hold a line.
        for (a, c), (b, d) in (((west, south), (east, south)), ((east, south), (east, north)),
                               ((east, north), (west, north)), ((west, north), (west, south))):
            n = max(1, ceil((abs(b-a)+abs(d-c))/2.6))
            out = {(1, 0): (0, -1), (0, 1): (1, 0), (-1, 0): (0, 1), (0, -1): (-1, 0)}[((b > a)-(b < a), (d > c)-(d < c))]
            for i in range(n):
                u, v = a+(b-a)*(i+.5)/n, c+(d-c)*(i+.5)/n
                if u > STREET-.5 or over(u+out[0], v+out[1]) or v > -26:
                    continue
                x, y = u-out[0]*.35, v-out[1]*.35
                t.chunk(*world(x, y), 1)
                foot, top = (*world(x+rand.uniform(-.2, .2), y+rand.uniform(-.2, .2)), BED), height(u, v)
                t.pole(39, foot, (*world(x, y), top-.1), .2, .17, 6)
                long = ((b-a)/n/2, (d-c)/n/2)
                beam(t, 22, (u-out[0]*.2-long[0], v-out[1]*.2-long[1]), (u-out[0]*.2+long[0], v-out[1]*.2+long[1]), top, .3, .24)
                if i % 4 == 2 and u < -84:
                    x, y = u+out[0]*.22, v+out[1]*.22
                    rise = 2.6 if u < -229.5 and v < -100 else rand.uniform(.8, 1.2)
                    t.pole(39, (*world(x, y), BED), (*world(x, y), top+rise), .21, .17, 7)
    gear(t)
    t.chunk()


def beam(t, m, a, b, z, wide, high):
    """A timber on the deck from a to b."""
    n = ((b[0]-a[0])**2+(b[1]-a[1])**2)**.5
    u, v = -(b[1]-a[1])/n*wide/2, (b[0]-a[0])/n*wide/2
    low, top = [[(*world(p[0]+k*u, p[1]+k*v), h) for p, k in ((a, -1), (b, -1), (b, 1), (a, 1))] for h in (z, z+high)]
    t.face(m, *top)
    for i in range(4):
        t.face(m, low[i-1], low[i], top[i], top[i-1])


def gear(t):
    """What lies on the decks."""
    x, y = world(0, 0)
    turn = atan2(world(1, 0)[1]-y, world(1, 0)[0]-x)
    rand = Random(188042)
    for u, v, courses, across in LUMBER:
        t.rotate(*world(u, v), turn+(1.5708 if across else 0)+rand.uniform(-.03, .03))
        a, b = world(u, v)
        z = height(u, v)
        t.block(a, b, 5.6, 1.5)
        t.chunk(a, b, 1)
        for k in (-2, 2):
            t.box(22, a+k, b, z, .15, 1.5, .14)
        for i in range(courses):
            t.box(rand.choice([20, 22, 23, 24, 18]), a+rand.uniform(-.2, .2), b, z+.14+i*.1, 5.6, 1.5, .088)
        t.chunk(a, b, 2)
        for i in range(4):
            t.box(rand.choice([22, 23, 20]), a+rand.uniform(-.6, .6), b-.55+.37*i, z+.14+courses*.1, 5.4, .3, .06)
    for u, v, long, deep in WOOD:
        t.rotate(*world(u, v), turn)
        a, b = world(u, v)
        z = height(u, v)
        t.block(a, b, long, deep)
        t.chunk(a, b, 1)
        # The billets lie across the stack and show their ends.
        n, east = round(max(long, deep)/.31), long > deep
        for i in range(n):
            s = -max(long, deep)/2+(i+.5)*.31
            for j in range(4):
                p = (.29, deep-rand.uniform(0, .2)) if east else (long-rand.uniform(0, .2), .29)
                t.box(rand.choice([22, 23, 20, 39]), a+(s if east else 0), b+(0 if east else s), z+j*.31, *p, .29)
    t.rotate()
    for (a, b), (c, d) in STEPS:
        n = ((c-a)**2+(d-b)**2)**.5
        u, v = -(d-b)/n*.55, (c-a)/n*.55
        z, foot = height(a-.5, b), -54.75
        t.chunk(*world(a, b), 1)
        for k in (-1, 1):
            t.pole(22, (*world(a+k*u, b+k*v), z), (*world(c+k*u, d+k*v), foot), .1, .1, 4)
        for i in range(1, 22):
            s = i/22
            e, f, h = a+(c-a)*s, b+(d-b)*s, z+(foot-z)*s+.09
            q = .11*(c-a)/n, .11*(d-b)/n
            t.face(22, *[(*world(e+j*q[0]+k*u, f+j*q[1]+k*v), h) for j, k in ((-1, -1), (1, -1), (1, 1), (-1, 1))])


def over(u, v):
    return any(a < u < b and c < v < d for a, b, c, d in DECKS)
