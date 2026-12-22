"""The wharves south of Yesler's and the planked ground behind Commercial Street.

The outlines come from the map of 1884, which names the longest one Harrington
& Smith's Wharf. Glover's print of 1878 already draws the same two wharves with
their sheds, the slip between them and the planking from Mill to Main. The basin
and the railway that the map adds came later. The heads of the wharves follow the
sheds that stand on them. The height is that of the sheds measured in T, about a
metre below Yesler's wharf. It is an estimate.

Positions are metres east and north on the Mill Street grid, as in pioneer_place.
"""
from math import ceil

from pioneer_place import world

HIGH, LOW, BED = -51.6, -52.55, -55.6
STREET = -41  # the west edge of the ground of Commercial Street
# west, east, south, north. No two overlap.
DECKS = [
    [-111, STREET, -43.8, -24.5],      # behind the shops of Yesler's wharf
    [-65, STREET, -62.2, -43.8],       # the alley at the head of the slip
    [-104.5, STREET, -72.7, -62.2],
    [-126.3, STREET, -112.3, -72.7],   # Washington Street and the lots north of it
    [-229.3, -126.3, -83.5, -72.7],    # Harrington & Smith's wharf
    [-229.3, -177.7, -72.7, -64.2],
    [-177.7, -150.5, -72.7, -69.3],
    [-186, -126.3, -112.3, -102.3],    # the wharf south of it
    [-224, -186, -150, -102.3],
    [-111.6, -79, -131.3, -122.5],     # the lots south of Washington, round a pool
    [-111.6, -89.5, -122.5, -112.3],
    [-79, STREET, -148.6, -112.3],
    [-98.9, -79, -148.6, -139.2],
    [-88, STREET, -184, -148.6],
]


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
        for (a, c), (b, d) in ((p, q) for p, q in zip([(west, south), (east, south), (east, north), (west, north)],
                                                     [(east, south), (east, north), (west, north), (west, south)])):
            n = max(1, ceil((abs(b-a)+abs(d-c))/3.4))
            for i in range(n):
                u, v = a+(b-a)*(i+.5)/n, c+(d-c)*(i+.5)/n
                out = {(1, 0): (0, -1), (0, 1): (1, 0), (-1, 0): (0, 1), (0, -1): (-1, 0)}[((b > a)-(b < a), (d > c)-(d < c))]
                if u > STREET-.5 or over(u+out[0], v+out[1]) or v > -26:
                    continue
                u, v = u-out[0]*.35, v-out[1]*.35
                t.chunk(*world(u, v), 1)
                t.pole(39, (*world(u, v), BED), (*world(u, v), height(u, v)-.1), .2, .17, 6)
    t.chunk()


def over(u, v):
    return any(a < u < b and c < v < d for a, b, c, d in DECKS)
