"""The narrow gauge lines that the engines of src/engines/engines.js run on.

Each line is one track from end to end, as points of world x, y and the top of
the rail, in the direction that its engine faces. bay.py, peninsula.py,
beacon.py and coal_wharf.py draw the rails. The walk drives on the same points.
The lake railway also has a yard at each end, so that its engine can turn and
get behind her cars. No source shows either yard. They are a guess.
"""
from math import cos, hypot, pi

# Tracks of the King Street yard, east and north of Mill and Commercial, traced from AS.
# The lead to the trestle and the crossover are the easiest curves that clear the
# sheds and the engine house. No photograph shows either.
LEAD = [(96.8, -380.2), (113, -381.6), (124, -388.5), (130.5, -399), (132.8, -409)]
SIDING = [(-24, -380.2), (1.6, -381.4), (44.1, -380.9), (96.8, -380.2)]
THROUGH = [(-24, -372.6), (-2.6, -377.3), (20.9, -377), (56.7, -375.9), (93, -374.8), (161, -375.3)]
DECK = -51.16
CROSSOVER = [(56.7, -375.9), (76, -377.4), (96.8, -380.2)]

# The yards of the lake railway, in metres along the line from the outer end of the landing.
# A loop leaves the line at its first number and comes back at its second. Beyond the loop
# lies the turntable. The loop on Pike begins behind the two wheels that V shows in the street
# (glover/ground_yards.json). Cars are filled along the stage and handed to the rope on the kip.
PIER = 60  # the landing, out from the shore
YARDS = dict(
    lake=dict(loop=(14, 76), table=6.5, stage=(28, 58)),
    pike=dict(loop=(1797, 1858), table=1865, kip=(1869.5, 1898)),
    apart=3.0, lead=20, radius=4.0, limits=(2.5, 1898))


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


class Track:
    """A line of the railway, by metres along it. Points are world x, y and the top of the rail."""

    def __init__(self, points):
        self.points = points
        self.arc = [0]
        for a, b in zip(points, points[1:]):
            self.arc.append(self.arc[-1]+hypot(b[0]-a[0], b[1]-a[1]))

    def at(self, s):
        i = max(1, next((i for i, a in enumerate(self.arc) if a >= s), len(self.arc)-1))
        k = (s-self.arc[i-1])/(self.arc[i]-self.arc[i-1])
        return tuple(a+(b-a)*k for a, b in zip(self.points[i-1], self.points[i]))

    def near(self, x, y):
        """Metres along the line of the point that lies nearest to a place."""
        return min(zip(self.points, self.arc), key=lambda q: hypot(q[0][0]-x, q[0][1]-y))[1]


def loop(line, ends, ground):
    """The second track of a yard, on the left of the line, over easy curves at both ends."""
    a, b = ends
    points, rise, n = [], [], round((b-a)/2)
    for i in range(n+1):
        s = a+(b-a)*i/n
        out = (1-cos(pi*min(1, (s-a)/YARDS['lead'], (b-s)/YARDS['lead'])))/2
        (x, y, z), p, q = line.at(s), line.at(s-1), line.at(s+1)
        k = YARDS['apart']*out/hypot(q[0]-p[0], q[1]-p[1])
        u, v = x-(q[1]-p[1])*k, y+(q[0]-p[0])*k
        points.append((u, v, z))
        rise.append((ground(u, v, z)-z)*out)
    # The gang packs the ties over the worst of the ground.
    return [(u, v, z+(sum(rise[max(0, i-3):i+4])/7 if 0 < i < n else 0)) for i, (u, v, z) in enumerate(points)]


def level(points, middle, reach):
    """A turntable needs the rails at both of its edges at one height."""
    line = Track(points)
    z = line.at(middle)[2]
    ease = lambda s: min(1, max(0, (abs(s-middle)-reach)/6))
    return [(x, y, z+(h-z)*ease(s)) for (x, y, h), s in zip(points, line.arc)]


def wharf(main):
    """Where the rope takes the cars: from the kip over Front, down the incline and out to the end."""
    from seattle.builders import coal_wharf
    line, start = Track(main), YARDS['pike']['kip'][0]
    return [line.at(start), *(p for p, s in zip(line.points, line.arc) if s > start+1),
            *((x, y, z+.1) for x, y, z in coal_wharf.INCLINE[1:]), (*coal_wharf.END, coal_wharf.TRACK+.1)]


def routes(coal, lake, woods, street, ground):
    """The three lines, the loops of the lake railway and the way of its rope.
    The first four arguments are the pieces of bay.lines. ground(x, y, z) is the top of a
    rail laid on the ground at a place beside one at height z."""
    from seattle.grades import grades
    from seattle.builders.pioneer_place import world
    first = [tuple(p) for p in grades['beacon_hill']['first_trestle']['points']]
    deck = DECK+.17
    lead = smooth([*LEAD, *first[:2]])[:-5]
    trestle = spline(first, 4)

    def on(points, z):
        return [(*world(u, v), z) for u, v in points]
    yard = [p for p in smooth(THROUGH) if -20 < p[0] < 56]+smooth(CROSSOVER)[:-1]
    out = on(lead, deck)+on(trestle, deck)
    main = [*coal, *on(yard, deck), *out]
    siding = [*reversed(out), *reversed(on(smooth(SIDING)[:-1], deck))]
    lines = dict(mines=main, town=siding, lake=[*woods, *lake[1:], *street[1:]])

    def tidy(points):
        kept = [points[0]]
        for p in points[1:]:
            if hypot(p[0]-kept[-1][0], p[1]-kept[-1][1]) > .8:
                kept.append(p)
        return [[round(float(v), 3) for v in p] for p in kept]
    lines['lake'] = tidy(level(tidy(lines['lake']), YARDS['pike']['table'], YARDS['radius']+1))
    track = Track(lines['lake'])
    lines.update(lakeLoop=loop(track, YARDS['lake']['loop'], ground), pikeLoop=loop(track, YARDS['pike']['loop'], ground),
                 wharf=wharf(lines['lake']))
    return {name: tidy(points) for name, points in lines.items()}
