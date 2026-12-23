"""The narrow gauge lines that the engines of src/engines/engines.js run on.

Each line is one track from end to end, as points of world x, y and the top of
the rail, in the direction that its engine faces. bay.py, peninsula.py,
beacon.py and coal_wharf.py draw the rails. The walk drives on the same points.
"""
from math import hypot

# Tracks of the King Street yard, east and north of Mill and Commercial, traced from AS.
# The lead to the trestle and the crossover are the easiest curves that clear the
# sheds and the engine house. No photograph shows either.
LEAD = [(96.8, -380.2), (113, -381.6), (124, -388.5), (130.5, -399), (132.8, -409)]
SIDING = [(-24, -380.2), (1.6, -381.4), (44.1, -380.9), (96.8, -380.2)]
THROUGH = [(-24, -372.6), (-2.6, -377.3), (20.9, -377), (56.7, -375.9), (93, -374.8), (161, -375.3)]
DECK = -51.16
CROSSOVER = [(56.7, -375.9), (76, -377.4), (96.8, -380.2)]


def beside(line, offsets):
    """A line to the left of another, by so much at each point of it."""
    result = []
    for i, ((u, v, z), l) in enumerate(zip(line, offsets)):
        a, b = line[max(0, i-1)], line[min(i+1, len(line)-1)]
        n = hypot(b[0]-a[0], b[1]-a[1])
        result.append((u-(b[1]-a[1])/n*l, v+(b[0]-a[0])/n*l, z))
    return result


def wharf_track(way, side):
    """The coal wharf ends in two tracks. The one on a side of the middle, from the switch out."""
    far = [p for p in way if p[0] < -226.9]
    # The points part over three lengths of rail.
    return beside(far, [side*1.75*(0, .25, .75, 1)[min(i, 3)] for i in range(len(far))])


def smooth(knots, step=5):
    """A line through the knots, bent evenly at each of them."""
    line = []
    for i, (a0, b0) in enumerate(zip(knots, knots[1:])):
        before, after = knots[max(0, i-1)], knots[min(i+2, len(knots)-1)]
        n = max(1, round(hypot(a0[0]-b0[0], a0[1]-b0[1])/step))
        for j in range(n):
            f = j/n
            line.append(tuple(.5*(2*a+(b-c)*f+(2*c-5*a+4*b-d)*f*f+(3*a-c-3*b+d)*f**3)
                              for c, a, b, d in zip(before, a0, b0, after)))
    return line+[tuple(knots[-1])]


def spline(knots, step):
    import numpy as np
    from scipy.interpolate import CubicSpline
    knots = np.array(knots, float)
    arc = np.r_[0, np.cumsum(np.hypot(*np.diff(knots, axis=0).T))]
    return [tuple(p) for p in CubicSpline(arc, knots)(np.linspace(0, arc[-1], round(arc[-1]/step)))]


def routes(coal, lake, woods, street):
    """The three lines. The arguments are the pieces of bay.lines."""
    from seattle.grades import grades
    from seattle.builders.pioneer_place import world
    first = [tuple(p) for p in grades['beacon_hill']['first_trestle']['points']]
    deck = DECK+.17
    lead = smooth([*LEAD, *first[:2]])[:-5]
    trestle = spline(first, 4)

    def level(points, z):
        return [(*world(u, v), z) for u, v in points]
    yard = [p for p in smooth(THROUGH) if -20 < p[0] < 56]+smooth(CROSSOVER)[:-1]
    out = level(lead, deck)+level(trestle, deck)
    main = [*coal, *level(yard, deck), *out]
    siding = [*reversed(out), *reversed(level(smooth(SIDING)[:-1], deck))]
    lines = dict(mines=main, town=siding, lake=[*woods, *lake[1:], *street[1:]])

    def tidy(points):
        kept = [points[0]]
        for p in points[1:]:
            if hypot(p[0]-kept[-1][0], p[1]-kept[-1][1]) > .8:
                kept.append(p)
        return [[round(float(v), 3) for v in p] for p in kept]
    return {name: tidy(points) for name, points in lines.items()}
