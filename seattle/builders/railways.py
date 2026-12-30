"""The narrow gauge lines that the engines of src/engines/engines.js run on.

Each line is one track from end to end, as points of world x, y and the top of
the rail, in the direction that its engine faces. bay.py, peninsula.py,
beacon.py and coal_wharf.py draw the rails. The walk drives on the same points.
The lake railway also has a yard at each end, so that its engine can turn and
get behind her cars. No source shows either yard. They are a guess.
yard_1878() has the tracks at King Street once more as one set of rails, each track
once, for an engine that may take any of them.
"""
from math import atan2, cos, hypot, pi, sin

# Tracks of the King Street yard, east and north of Mill and Commercial, traced from AS.
# The lead to the trestle and the crossover are the easiest curves that clear the
# sheds and the engine house. No photograph shows either.
LEAD = [(96.8, -380.2), (113, -381.6), (124, -388.5), (130.5, -399), (132.8, -409)]
SIDING = [(-24, -380.2), (1.6, -381.4), (44.1, -380.9), (96.8, -380.2)]
NORTH = [(-2, -374.6), (32, -373.7), (100, -372.6), (161, -375.3)]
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


# The yard at King Street as one set of rails. AS of 1880 gives the siding, the through track and
# the north track, and AQ of 1883 the tracks on the low deck. What joins them in 1878 is a guess: a
# ladder close to the one of AS but with its switches apart from one another, the way out on to the
# low deck, and the turntable. The engine house of 1880 (S420) took the place of the table.
# All of this is in metres of the district, along u from west to east.
LADDER = -4, 44      # from the siding to the main line
LINK = 69.5, 96.5    # from the through track to the north track
ROAD = dict(at=115, radius=32, turn=35, run=15.5)  # from the through track to the middle of the turntable
TABLE = 6            # its radius. The A. A. Denny is 10.4 m long
FORK = 3             # the corner of the north track where the way to the low deck begins
THROAT = -20.5, -369.9, -1, .36  # a place on that way and its direction, between the main line and the raised coal track
LOW = 7              # the corner of the middle track on the low deck where the way out reaches it
LOW_SIDES = {'low-north': (-1, 8, 13, None), 'low-south': (1, 10, 15, 26)}  # side, the corners where it leaves the middle track, has its own and ends


def bend(a, b, step=3):
    """An easy curve from one place to another. Each is x, y and the direction of the track there."""
    (x, y, p, q), (u, v, r, s) = a, b
    n, m, long = hypot(p, q), hypot(r, s), hypot(u-x, v-y)
    p, q, r, s = p/n*long, q/n*long, r/m*long, s/m*long
    k = round(long/step)
    return [tuple(f*f*(3-2*f)*(d-c)+c+(f**3-2*f*f+f)*g+(f**3-f*f)*h for c, d, g, h in ((x, u, p, r), (y, v, q, s)))
            for f in (i/k for i in range(k+1))]


def passing(line, u):
    """Where a track passes a distance east, and its direction there."""
    a, b = next((a, b) for a, b in zip(line, line[1:]) if min(a[0], b[0]) <= u <= max(a[0], b[0]))
    return u, a[1]+(b[1]-a[1])*(u-a[0])/(b[0]-a[0]), b[0]-a[0], b[1]-a[1]


def corner(line, i):
    """The same at one of its corners."""
    a, b = line[max(0, i-1)], line[min(i+1, len(line)-1)]
    return *line[i][:2], b[0]-a[0], b[1]-a[1]


def table_road(line):
    """The way to the turntable, and the middle of it."""
    x, y, p, q = passing(line, ROAD['at'])
    way, r, n = atan2(q, p), ROAD['radius'], round(ROAD['turn']/5)
    points = [(x, y)]
    for i in range(1, n+1):
        a = way-ROAD['turn']*pi/180*i/n
        points.append((x+r*(sin(way)-sin(a)), y-r*(cos(way)-cos(a))))
    x, y = points[-1]
    middle = tuple(round(v, 3) for v in (x+cos(a)*ROAD['run'], y+sin(a)*ROAD['run']))
    long = hypot(middle[0]-x, middle[1]-y)
    return points+[(x+(middle[0]-x)*k, y+(middle[1]-y)*k) for k in (.45*(1-TABLE/long), 1-TABLE/long)], middle


def low_tracks():
    """The three tracks on the low deck of the coal wharf, from the yard out. AQ has their number."""
    from seattle.builders.peninsula import YARD_DECK, low_way
    lower = [(*p, YARD_DECK) for p in low_way()]
    return {k: beside(lower, [3.2*k]*len(lower)) for k in (-1, 0, 1)}


def yard_1878():
    """The tracks beside the main line, each from the main track that it leaves, and the turntable.
    `lay` is the part that is ours, which peninsula.py draws. It draws the rest at any rate."""
    from seattle.builders.peninsula import YARD_DECK, coal_way
    siding, through = smooth(SIDING), smooth(THROUGH)
    north = smooth(NORTH)
    low = low_tracks()
    flat = lambda points: [(*p[:2], YARD_DECK) for p in points]
    ladder = flat(bend(passing(siding, LADDER[0]), passing(through, LADDER[1])))
    link = flat(bend(passing(through, LINK[0]), passing(north, LINK[1])))
    x, y, p, q = corner(north, FORK)
    out = flat(bend((x, y, -p, -q), THROAT)[:-1]+bend(THROAT, corner(low[0], LOW), 5))
    road, middle = table_road(through)
    rows = {
        'siding': dict(name='Yard siding', points=siding[::-1]),
        'through': dict(name='Through track', points=[p for p in through if p[0] > CROSSOVER[0][0]-.1]),
        'north': dict(name='North track', points=north[FORK:]),
        'pier': dict(name='Second track of the coal wharf', points=wharf_track(coal_way(), -1)),
        'ladder': dict(name='Ladder', lay=ladder, guessed='AS shows a track here in 1880. In 1878 its switches are ours.'),
        'link': dict(name='Link to the north track', lay=link, guessed='AS shows a track here in 1880. In 1878 its switches are ours.'),
        'low': dict(name='Track on the low deck', lay=out, points=low[0][LOW:], guessed='No source shows how the tracks on the low deck left the yard. Their number is from AQ of 1883.'),
        'table': dict(name='Track to the turntable', lay=road, guessed='No source shows a turntable, nor how the engines were turned.')}
    for name, (side, a, b, end) in LOW_SIDES.items():
        rows[name] = dict(name='North track on the low deck' if side < 0 else 'South track on the low deck', points=low[side][b:end],
                          lay=flat(bend(corner(low[0], a), corner(low[side], b))),
                          guessed='AQ of 1883 has three tracks on the low deck. The switch is ours.')
    for row in rows.values():
        row['lay'] = [(*p[:2], p[2] if len(p) > 2 else YARD_DECK) for p in row.get('lay', [])]
        rest = [(*p[:2], p[2] if len(p) > 2 else YARD_DECK) for p in row.get('points', [])]
        row['points'] = row['lay']+rest[1 if row['lay'] and rest else 0:]
    return rows, middle


# Cars without an engine on 1 May 1878, by metres along their track to the middle of each. Glover's
# print has a coal train on the high track and no car in the yard, so their number and place are a
# guess: empties that wait for the mines, coal for the steamers at the low deck and a flat car.
# The siding is left free, for the passenger train has to come in there. Where the empties stand the
# north track runs so close to the through track that nothing gets past them to the turntable.
CARS = [('north', 'coal', 0, (108, 112.25, 116.5, 120.75)), ('low-north', 'coal', 1, (40, 44.25)), ('through', 'flat', 0, (89,))]


def network_1878(main):
    """What index.gz has of that yard for src/rails/: tracks with the top of the rail, the turntable
    and the loose cars. `main` is the line of the A. A. Denny, to the last digit."""
    from seattle.builders.pioneer_place import world
    rows, middle = yard_1878()
    tracks = [dict(id='mines', name='Coal wharf, yard and trestle to Beacon Hill', gauge='narrow', points=main)]
    for key, row in rows.items():
        points = [[round(float(v), 3) for v in (*world(x, y), z+.17)] for x, y, z in row['points']]
        tracks.append(dict(id=key, name=row['name'], gauge='narrow', points=points) | ({'guessed': row['guessed']} if 'guessed' in row else {}))
    table = dict(id='king', name='Turntable at King Street', gauge='narrow', at=[round(float(v), 3) for v in world(*middle)], r=TABLE,
                 level=round(DECK+.17, 3), guessed=rows['table']['guessed'])
    cars = [dict(track=track, at=at, kind=kind, load=load) for track, kind, load, places in CARS for at in places]
    return dict(tracks1878=tracks, tables1878=[table], cars1878=cars)


def wharf(main):
    """Where the rope takes the cars: from the kip over Front, down the incline and out to the end."""
    from seattle.builders import coal_wharf
    line, start = Track(main), YARDS['pike']['kip'][0]
    return [line.at(start), *(p for p, s in zip(line.points, line.arc) if s > start+1),
            *((x, y, z+.1) for x, y, z in coal_wharf.INCLINE[2:]), (*coal_wharf.END, coal_wharf.TRACK+.1)]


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
