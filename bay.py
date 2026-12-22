"""Ships, trains and coal cars of 1878.

Two ships are in W, a photograph taken between 1877 and July 1879. All others
come from Glover's print of 1878. It draws them as signs of trade, so their
places are his and their build is typical of the time. eras.WALK hides them in
every photograph. The two ships of W show in the walk and in W.
Lengths are metres. Every vessel floats at the tide of the model.
"""
from math import atan2, cos, hypot, pi, sin, sqrt

from eras import WALK, mark

TIDE = -54.65
GAUGE = .457
WHITE, CREAM, DARK, WALNUT, ROOF, SEAM, RED, ZINC, BOARD, FIR, GLASS = 1, 4, 5, 12, 15, 16, 18, 19, 22, 23, 6

# name: kind, bow, stern, options. Bow and stern at the waterline, east and north.
VESSELS = {
    # W, 2209 to 2468 px along the water, with four masts, a yard on each and a
    # dark funnel behind the second. Name unknown.
    'steamship at the coal trestle': ('ship', (-775.3, -577.8), (-734.6, -638.9), dict(
        beam=10.5, deck=6.6, masts=((.86, 42), (.6, 38), (.4, 43), (.14, 40)), square=(0, 1, 2, 3), yards=(.52,), funnel=.52, seen='W')),
    # W, 1700 to 2060 px. Three masts, the last close to the second.
    'bark near Seneca': ('ship', (-462.1, -91.8), (-419.3, -103.9), dict(
        beam=8.6, deck=4.4, masts=((.84, 33), (.5, 35), (.29, 28)), square=(0, 1), yards=(.38, .6, .8), seen='W')),
    'ship south of the Pike Street coal wharf': ('ship', (-661.4, 374.6), (-708.9, 390.1), dict(
        beam=9, deck=4.6, masts=((.8, 34), (.53, 36), (.26, 32)), square=(0, 1, 2), yards=(.38, .6, .8))),
    'ship north of the Pike Street coal wharf': ('ship', (-641.3, 401.2), (-684.1, 415.1), dict(
        beam=8.6, deck=4.4, masts=((.8, 31), (.53, 33), (.26, 28)), square=(0, 1), yards=(.38, .6, .8))),
    'ship at anchor': ('ship', (-608, -236), (-646, -262), dict(
        beam=8.8, deck=4.6, masts=((.8, 34), (.53, 36), (.26, 32)), square=(0, 1, 2), yards=(.38, .6, .8))),
    'schooner at the southern wharf': ('ship', (-508, -1080), (-481, -1063), dict(
        beam=7.4, deck=2.7, masts=((.68, 25), (.36, 26)), square=(), yards=())),
    # The print puts three small schooners in the slip south of Yesler's.
    'schooner in the slip': ('ship', (-526.2, -593.7), (-546.3, -580.9), dict(
        beam=6.4, deck=2.3, masts=((.68, 21), (.34, 22)), square=(), yards=())),
    'schooner at the head of the slip': ('ship', (-492.4, -614.9), (-510.1, -603.6), dict(
        beam=6, deck=2.2, masts=((.68, 20), (.34, 21)), square=(), yards=())),
    'schooner farther out in the slip': ('ship', (-585.4, -556.1), (-564.3, -569.5), dict(
        beam=6.8, deck=2.5, masts=((.68, 23), (.34, 24)), square=(), yards=())),
    'steamer off Yesler’s wharf': ('steamer', (-559, -612), (-584, -622), dict(beam=5.4, masts=(.86,))),
    'propeller steamer in the bay': ('steamer', (-551, -322), (-589, -338), dict(beam=6.6, masts=(.84, .26))),
    'sternwheeler at Union Street': ('stern', (-500, 178), (-526, 150), dict(beam=7)),
    'sternwheeler in the bay': ('stern', (-575, -158), (-617, -176), dict(beam=8.4)),
    # Lettered J. B. LIBBY on the print, a side-wheel mail steamer of the Sound.
    'side-wheeler J. B. Libby': ('side', (-590, -392), (-622, -412), dict(beam=6.4)),
}


class Frame:
    """Drawing along a line in space: s forward, l to the left, z up."""

    def __init__(self, t, at, to, kind):
        self.t, self.o = t, at
        dx, dy, dz = (b-a for a, b in zip(at, to))
        self.span = hypot(dx, dy)
        self.d, self.climb, self.kind = (dx/self.span, dy/self.span), dz/self.span, kind

    def p(self, s, l, z):
        x, y, h = self.o
        a, b = self.d
        return x+a*s-b*l, y+b*s+a*l, h+self.climb*s+z

    def face(self, m, *q):
        self.t.mask = self.kind
        self.t.face(m, *(self.p(*c) for c in q))

    def rod(self, m, a, b, r, r2=None, n=5):
        self.t.mask = self.kind
        self.t.pole(m, self.p(*a), self.p(*b), r, r2, n)

    def tube(self, m, a, b, r, r2=None, n=6):
        """A rod without its ends."""
        a, b = self.p(*a), self.p(*b)
        d = [q-p for p, q in zip(a, b)]
        size = sqrt(sum(v*v for v in d))
        d = [v/size for v in d]
        e = (0, 0, 1) if abs(d[2]) < .8 else (1, 0, 0)
        u = [d[1]*e[2]-d[2]*e[1], d[2]*e[0]-d[0]*e[2], d[0]*e[1]-d[1]*e[0]]
        size = sqrt(sum(v*v for v in u))
        u = [v/size for v in u]
        w = [d[1]*u[2]-d[2]*u[1], d[2]*u[0]-d[0]*u[2], d[0]*u[1]-d[1]*u[0]]
        rings = [[[p[j]+k*(u[j]*cos(i*2*pi/n)+w[j]*sin(i*2*pi/n)) for j in range(3)] for i in range(n)]
                 for p, k in ((a, r), (b, r if r2 is None else r2))]
        self.t.mask = self.kind
        for i in range(n):
            self.t.face(m, rings[0][i-1], rings[0][i], rings[1][i], rings[1][i-1])

    def rope(self, a, b, r=.035):
        self.tube(DARK, a, b, r, n=3)

    def box(self, m, s, l, z, long, wide, high, lid=None):
        a, b, c, d = s-long/2, s+long/2, l-wide/2, l+wide/2
        ring = (a, c), (b, c), (b, d), (a, d)
        for i in range(4):
            (e, f), (g, h) = ring[i-1], ring[i]
            self.face(m, (e, f, z), (g, h, z), (g, h, z+high), (e, f, z+high))
        self.face(m if lid is None else lid, *((*q, z+high) for q in ring))

    def disc(self, m, s, l, z, r, n=12):
        """A wheel seen from its side."""
        rim = [(s+r*cos(i*2*pi/n), l, z+r*sin(i*2*pi/n)) for i in range(n)]
        for i in range(1, n-1):
            self.face(m, rim[0], rim[i], rim[i+1])


def hull(f, long, beam, deck, colour, sharp=.2, stern=.7, below=RED):
    """Sides from the tide to the rail, and the deck. s runs from 0 at the stern."""
    def section(k):
        wide = beam/2*(min(1, ((1-k)/sharp)**.62) if k > 1-sharp else min(1, stern+(1-stern)*k/.2))
        rise = deck*(1+.42*max(0, k-.5)**2*4*.5+.3*max(0, .4-k)**2*6)
        rake = .05*long*max(0, k-.9)*10-.03*long*max(0, .1-k)*10
        return k*long, rake, wide, rise
    line = [section(k) for k in (0, .05, .13, .25, .4, .55, .7, .8, .88, .94, 1)]
    for (s, e, w, h), (S, E, W, H) in zip(line, line[1:]):
        for side in (-1, 1):
            low, wet = (s, side*w*.72, -.5), (S, side*W*.72, -.5)
            a, b = (s, side*w*.86, .35), (S, side*W*.86, .35)
            c, d = (s+e*.8, side*w, h*.82), (S+E*.8, side*W, H*.82)
            top, end = (s+e, side*w, h+.8), (S+E, side*W, H+.8)
            f.face(below, low, wet, b, a)
            f.face(colour, a, b, d, c)
            f.face(colour, c, d, end, top)
        f.face(BOARD, (s+e*.8, -w, h), (S+E*.8, -W, H), (S+E*.8, W, H), (s+e*.8, w, h))
    s, e, w, h = line[0]
    f.face(colour, (s, -w*.86, .35), (s, w*.86, .35), (s+e, w, h+.8), (s+e, -w, h+.8))
    return line[-1][1], line[-1][3]


def ship(f, beam, deck, masts, square, yards, funnel=None):
    long = f.span
    rake, high = hull(f, long, beam, deck, DARK)
    bow = long+rake
    tip = (bow+long*.13, 0, high+long*.055)
    f.rod(FIR, (bow-4, 0, high+.6), tip, .27, .1)
    tops = []
    for i, (k, height) in enumerate(masts):
        s = k*long
        lower = deck+(height-deck)*.55
        f.rod(FIR, (s, 0, deck), (s-.3, 0, lower), .3, .24, 6)
        f.rod(FIR, (s-.3, 0, lower-1.5), (s-.7, 0, height), .17, .06)
        f.box(BOARD, s-.3, 0, lower-1.3, 1.5, 2, .12)
        tops.append((s, lower, height))
        if i in square:
            for h in yards:
                z = deck+(height-deck)*h
                w = beam*(1.02-.55*h)
                f.rod(DARK, (s+.4, -w, z), (s+.4, w, z), .14, .1)
                # Furled canvas on the yard.
                f.tube(CREAM, (s+.4, -w*.9, z+.2), (s+.4, w*.9, z+.2), .2, n=5)
        if i not in square or i == len(masts)-1:
            run = min(long*.24, s-1.5) if i == len(masts)-1 else (s-tops[-1][0]) or long*.24
            f.rod(FIR, (s-.4, 0, deck+2.6), (s-run, 0, deck+3.6), .16, .1)
            f.rod(FIR, (s-.4, 0, lower-2.5), (s-run*.7, 0, lower+2), .12, .08)
            f.tube(CREAM, (s-.7, 0, deck+2.95), (s-run*.93, 0, deck+3.85), .24, n=5)
        for side in (-1, 1):
            for j in range(3):
                f.rope((s-.6-j*1.1, side*beam*.47, deck+.7), (s-.3, 0, lower-1.2))
            f.rope((s-4, side*beam*.46, deck+.7), (s-.7, 0, height-1), .028)
    for h in (tops[0][2]-.6, tops[0][1]-1):
        f.rope(tip if h > tops[0][1] else (bow+long*.06, 0, high+long*.025), (tops[0][0]-.5, 0, h))
    for a, b in zip(tops, tops[1:]):
        f.rope((a[0]-.4, 0, a[1]-1), (b[0]-.7, 0, b[2]-.8))
        f.rope((a[0], 0, deck+.4), (b[0]-.3, 0, b[1]-1))
    if funnel:
        s = funnel*long
        f.box(WHITE, s-1, 0, deck, long*.2, beam*.5, 2.4, BOARD)
        f.tube(DARK, (s, 0, deck), (s-.5, 0, deck+9), 1.05, n=10)
        f.box(WHITE, long*.17, 0, deck, long*.13, beam*.55, 2.2, BOARD)
    else:
        f.box(WHITE, long*.13, 0, deck, long*.15, beam*.5, 1.6, BOARD)
        f.box(BOARD, long*.42, 0, deck, 2.6, 2.4, .6)
    f.box(WHITE, long*.7, 0, deck, 3.6, 2.6, 1.9, BOARD)


def windows(f, a, b, l, z, step=1.9):
    n = max(1, int((b-a)/step))
    for i in range(n):
        s = a+(b-a)*(i+.5)/n
        for side in (-1, 1):
            f.face(GLASS, (s-.36, side*l, z), (s+.36, side*l, z), (s+.36, side*l, z+.85), (s-.36, side*l, z+.85))


def house(f, a, b, wide, z, high):
    f.box(WHITE, (a+b)/2, 0, z, b-a, wide, high)
    f.box(ZINC, (a+b)/2, 0, z+high, b-a+.9, wide+.9, .14)
    windows(f, a+.6, b-.6, wide/2+.03, z+high*.36)


def steamer(f, beam, masts):
    """A small propeller steamer with a long cabin."""
    long = f.span
    hull(f, long, beam, 1.8, DARK, .3)
    house(f, long*.1, long*.68, beam*.7, 1.8, 2.3)
    house(f, long*.55, long*.67, beam*.46, 4.24, 2)
    f.tube(DARK, (long*.44, 0, 4.2), (long*.43, 0, 9.4), .5, n=9)
    for k in masts:
        f.rod(FIR, (long*k, 0, 1.8), (long*k-.4, 0, 12.5), .15, .06)
        f.rope((long*k-.35, 0, 12), (long*k+(3.5 if k > .5 else -2.5), 0, 2.8), .028)


def paddles(f, s, l, z, r, wide):
    """A paddle wheel: spokes and floats around a shaft across the boat."""
    n = 12
    for i in range(n):
        a = i*2*pi/n
        b = a+2*pi/n
        x, y = s+r*cos(a), z+r*sin(a)
        X, Y = s+r*cos(b), z+r*sin(b)
        f.face(RED, (x, l-wide/2, y), (x, l+wide/2, y), (s+(r-.45)*cos(a), l+wide/2, z+(r-.45)*sin(a)), (s+(r-.45)*cos(a), l-wide/2, z+(r-.45)*sin(a)))
        for e in (-1, 1):
            m = l+e*wide/2
            f.tube(RED, (s, m, z), (x, m, y), .06, n=3)
            f.tube(RED, (x, m, y), (X, m, Y), .06, n=3)


def river(f, beam, side=False):
    """A shallow steamer with a freight deck, a cabin above it and a wheel at the stern or the sides."""
    long = f.span
    keel = 0 if side else long*.1
    g = Frame(f.t, f.p(keel, 0, 0), f.p(long, 0, 0), f.kind)
    hull(g, long-keel, beam, 1.1, WHITE, .3, .95)
    house(f, long*.14, long*.76, beam*.92, 1.1, 2.7)
    house(f, long*.18, long*.7, beam*.74, 3.94, 2.3)
    house(f, long*.55, long*.64, beam*.4, 6.38, 2)
    at = .4 if side else .6
    f.tube(DARK, (long*at, 0, 6.3), (long*at, 0, 12), .48, n=9)
    f.rod(FIR, (long*.86, 0, 1.1), (long*.86, 0, 8), .11, .05)
    if side:
        for e in (-1, 1):
            l = e*(beam/2+1)
            # A round box covers each wheel.
            for q in (l-.9, l+.9):
                f.face(WHITE, (long*.45-2.9, q, 1), (long*.45+2.9, q, 1), (long*.45+2.1, q, 3.7), (long*.45-2.1, q, 3.7))
                f.face(WHITE, (long*.45-2.1, q, 3.7), (long*.45+2.1, q, 3.7), (long*.45+1, q, 4.6), (long*.45-1, q, 4.6))
            for (a, b), (c, d) in zip(((-2.9, 1), (-2.1, 3.7), (-1, 4.6), (1, 4.6), (2.1, 3.7)), ((-2.1, 3.7), (-1, 4.6), (1, 4.6), (2.1, 3.7), (2.9, 1))):
                f.face(ZINC, (long*.45+a, l-.9, b), (long*.45+a, l+.9, b), (long*.45+c, l+.9, d), (long*.45+c, l-.9, d))
            paddles(f, long*.45, l, 1.35, 2.2, 1.5)
        # The walking beam above the cabin.
        f.rod(BOARD, (long*.45, 0, 6.3), (long*.45, 0, 9), .4, .2, 4)
        f.rod(DARK, (long*.45-3, 0, 9.5), (long*.45+3, 0, 8.7), .22, .22, 4)
    else:
        paddles(f, long*.04, 0, 1.75, 2.15, beam*.8)
        for e in (-1, 1):
            f.rod(BOARD, (long*.15, e*beam*.44, 1.6), (long*.03, e*beam*.44, 1.8), .16, None, 4)


def wheels(f, spots, r, m=DARK):
    for s in spots:
        for side in (-1, 1):
            f.disc(m, s, side*(GAUGE+.06), r, r, 12)


def engine(f, s, drivers=3):
    """A small wood burner of the narrow gauge and its tender. s is the front of the pilot."""
    low = .95
    for side in (-1, 1):
        for j in range(4):
            f.rod(RED, (s-1.1, side*j*.2, .62), (s-.1-j*.09, side*j*.29, .12), .04, None, 3)
    f.box(DARK, s-3.7, 0, .72, 5.4, .9, .24)
    f.rod(DARK, (s-1.35, 0, low+.62), (s-4.6, 0, low+.62), .5, None, 10)
    f.tube(DARK, (s-1.75, 0, low+1), (s-1.75, 0, low+1.75), .17, .2, 8)
    f.tube(DARK, (s-1.75, 0, low+1.75), (s-1.75, 0, low+2.45), .24, .56, 10)
    f.tube(DARK, (s-1.75, 0, low+2.45), (s-1.75, 0, low+2.7), .56, .4, 10)
    f.box(DARK, s-1.75, 0, low+2.68, .5, .5, .03)
    for x in (2.7, 3.7):
        f.rod(14, (s-x, 0, low+1), (s-x, 0, low+1.5), .24, .16, 8)
    f.box(WALNUT, s-1.2, 0, low+1.1, .34, .4, .5)
    f.box(WALNUT, s-5.25, 0, low-.15, 1.4, 1.75, .85)
    for a in (s-4.6, s-5.9):
        for l in (-.83, .83):
            f.rod(WALNUT, (a, l, low+.6), (a, l, low+1.75), .06, None, 4)
    f.box(DARK, s-5.25, 0, low+1.7, 1.8, 2.05, .12)
    wheels(f, [s-1.4], .3)
    wheels(f, [s-2.7-j*1.05 for j in range(drivers)], .48)
    for side in (-1, 1):
        f.box(DARK, s-1.75, side*.68, .52, .75, .34, .4)
        f.rod(ZINC, (s-2.1, side*.62, .52), (s-2.7-(drivers-1)*1.05, side*.62, .42), .05, None, 4)
    # Tender with cordwood.
    f.box(DARK, s-7.9, 0, .72, 3, 1.75, 1)
    f.box(BOARD, s-7.5, 0, 1.7, 1.9, 1.5, .55)
    wheels(f, [s-6.95, s-8.85], .34)
    return s-9.6


def coal_car(f, s, roof=False, load=True):
    """A four-wheel car with board sides. s is its front. Returns the front of the next."""
    long = 3.7
    c = s-long/2
    f.box(DARK, c, 0, .6, long+.4, .5, .14)
    f.box(BOARD, c, 0, .74, long, 1.75, 1.05, DARK if load else BOARD)
    if load:
        ring = [(c-long*.44, -.78), (c+long*.44, -.78), (c+long*.44, .78), (c-long*.44, .78)]
        for i in range(4):
            f.face(DARK, (*ring[i-1], 1.76), (*ring[i], 1.76), (c, 0, 2.2))
    if roof:
        for x in (-1, 1):
            for l in (-1, 1):
                f.rod(BOARD, (c+x*long*.45, l*.8, 1.7), (c+x*long*.45, l*.8, 2.6), .05, None, 4)
        for l in (-1, 1):
            f.face(ROOF, (c-long*.54, 0, 2.95), (c+long*.54, 0, 2.95), (c+long*.54, l*1.05, 2.55), (c-long*.54, l*1.05, 2.55))
    for x in (-1, 1):
        for l in (-.89, .89):
            f.box(DARK, c+x*long*.24, l, .74, .08, .05, 1.05)
    wheels(f, (c-.85, c+.85), .33)
    return s-long-.55


def coach(f, s):
    """A passenger car of the narrow gauge."""
    long = 10.4
    c = s-long/2
    f.box(DARK, c, 0, .66, long, 1.5, .16)
    f.box(RED, c, 0, .82, long-1.5, 2.1, 1.95)
    windows(f, c-long/2+1.2, c+long/2-1.2, 1.07, 1.7, .95)
    f.box(ZINC, c, 0, 2.77, long, 2.3, .12)
    f.box(RED, c, 0, 2.89, long-1.6, 1.1, .36, ZINC)
    for x in (-1, 1):
        for l in (-.8, .8):
            f.rod(DARK, (c+x*(long/2-.1), l, .8), (c+x*(long/2-.1), l, 2.8), .035, None, 3)
        wheels(f, (c+x*3.2-.55, c+x*3.2+.55), .33)
    return s-long-.7


class Track:
    """A line of the railway, for vehicles that follow it. Points are world x, y and the top of the rail."""

    def __init__(self, points):
        self.points = points
        self.arc = [0]
        for a, b in zip(points, points[1:]):
            self.arc.append(self.arc[-1]+hypot(b[0]-a[0], b[1]-a[1]))

    def at(self, s):
        i = max(1, next((i for i, a in enumerate(self.arc) if a >= s), len(self.arc)-1))
        k = (s-self.arc[i-1])/(self.arc[i]-self.arc[i-1])
        return tuple(a+(b-a)*k for a, b in zip(self.points[i-1], self.points[i]))

    def frame(self, t, back, front, kind):
        """A frame whose origin is at back, looking to front."""
        return Frame(t, self.at(back), self.at(front), kind)


def train(t, track, head, cars, kind, taken, make=coal_car, **options):
    """An engine at distance head along the track, facing the way of the points, with its cars."""
    f = track.frame(t, head-9.6, head, kind)
    engine(f, f.span)
    taken.append((f, 9.6, 2.1))
    s = head-10.2
    follow(t, track, s, cars, kind, taken, make, **options)


def follow(t, track, s, cars, kind, taken, make=coal_car, **options):
    long = 10.4 if make is coach else 3.7
    for _ in range(cars):
        f = track.frame(t, s-long, s, kind)
        make(f, f.span, **options)
        taken.append((f, long, 2.2))
        s -= long+(.7 if make is coach else .55)


def rails(t, line):
    """The rails and ties of the lake railway, which no other file draws."""
    n = round(line.arc[-1]/4)
    for i in range(n):
        f = Frame(t, line.at(line.arc[-1]*i/n), line.at(line.arc[-1]*(i+1)/n), 0)
        x, y, _ = f.o
        t.chunk()
        for l in (-GAUGE, GAUGE):
            f.box(DARK, f.span/2, l, -.14, f.span, .08, .14)
        t.chunk(x, y, 1)
        for j in range(6):
            f.box(SEAM, (j+.5)*f.span/6, 0, -.24, .2, 1.8, .13)
    t.chunk()


def boom(t):
    """Logs held for the sash works inside a crescent of piles, south of the coal trestle."""
    from random import Random

    from pioneer_place import world
    rng = Random(1878)
    centre, wide, deep = (-128, -424), 50, 38
    f = Frame(t, (*world(*centre), TIDE), (*world(centre[0]+1, centre[1]), TIDE), WALK)
    ring = [(wide*cos(a), -deep*sin(a)) for a in (pi*i/15 for i in range(16))]
    for i, (x, y) in enumerate(ring):
        f.rod(BOARD, (x, y, -3), (x+.2, y, 1.9), .2, .17, 6)
        if i:
            a, b = ring[i-1]
            f.rod(SEAM, (a+(x-a)*.04, b+(y-b)*.04, .02), (a+(x-a)*.96, b+(y-b)*.96, .02), .27, .2, 6)
    # Rafts of parallel logs in rows.
    for row in range(3):
        for col in range(-4, 5):
            x, y = col*9.6+rng.uniform(-.8, .8), -6-row*10+rng.uniform(-.7, .7)
            if (x/wide)**2+((y-5)/deep)**2 > .82:
                continue
            tilt = rng.uniform(-.12, .12)
            for j in range(7):
                q = y+(j-3)*.95+rng.uniform(-.1, .1)
                long, r = rng.uniform(3.6, 4.3), rng.uniform(.24, .36)
                f.rod(SEAM if j % 3 else BOARD, (x-long, q-tilt*long, .03), (x+long, q+tilt*long, .03), r, r*.84, 6)


def lines(t, place):
    """The railways, each as points in the direction that its engine faces."""
    import numpy as np
    from scipy.interpolate import CubicSpline

    import coal_wharf
    import fences
    from grades import grades
    from pioneer_place import world
    coal = [(*world(u, v), z+.17) for u, v, z in reversed(place['peninsula']['rail'])]
    knots = np.array(grades['beacon_hill']['first_trestle']['points'])
    arc = np.r_[0, np.cumsum(np.hypot(*np.diff(knots, axis=0).T))]
    trestle = [(*world(*q), -51.05) for q in CubicSpline(arc, knots)(np.arange(330, -1, -3))]
    knots = np.array(LAKE)
    arc = np.r_[0, np.cumsum(np.hypot(*np.diff(knots, axis=0).T))]
    way = CubicSpline(arc, knots)(np.linspace(0, arc[-1], round(arc[-1]/4)))
    ground = fences.ground(t)
    lake = [(x, y, ground(x, y)+.2) for x, y in way]
    knots = np.array(WOODS)
    arc = np.r_[0, np.cumsum(np.hypot(*np.diff(knots, axis=0).T))]
    woods = [(x, y, ground(x, y)+.2) for x, y in CubicSpline(arc, knots)(np.linspace(0, arc[-1], round(arc[-1]/4)))]
    a, b = coal_wharf.END, coal_wharf.SHORE
    pike = [(*a, coal_wharf.TRACK+.1), (*b, coal_wharf.TRACK+.1)]
    knots = np.array(PIKE)
    arc = np.r_[0, np.cumsum(np.hypot(*np.diff(knots, axis=0).T))]
    street = [(x, y, ground(x, y)+.17) for x, y in CubicSpline(arc, knots)(np.linspace(0, arc[-1], round(arc[-1]/4)))]
    return coal, trestle, lake, pike, street, woods


# From the woods to Pike Street, on the line of glover/ground_town.json.
# The print shows the track running on down Pike to the wharf. It lay in the street.
# At Pine it keeps to the bed between the houses of both sides, as the print draws it.
PIKE = [(61.4, 376), (47, 353.3), (34, 335.5), (17, 323.5), (-5, 315.5), (-30, 312.6), (-60, 312.5), (-160, 313.5), (-270, 315.5),
        (-300, 319), (-325.6, 324.5)]
LAKE = [(224, 627), (180, 558), (143, 500), (112, 453.5), (86, 414.6), (61.4, 376)]
# The rest of the way to Lake Union. Beyond the edge of the woods the line is a guess.
WOODS = [(966, 1790), (833, 1582.5), (700, 1375), (560, 1155), (420, 935), (315, 770), (224, 627)]


def build(t, place):
    coal, trestle, lake, pike, street, woods = lines(t, place)
    t.rotate()
    t.home = 'outer'
    t.chunk()
    record = []
    for name, (kind, bow, stern, options) in VESSELS.items():
        options = dict(options)
        options.pop('seen', None)
        k = mark(WALK, *bow)
        f = Frame(t, (*stern, TIDE), (*bow, TIDE), k)
        if kind in ('stern', 'side'):
            river(f, side=kind == 'side', **options)
        else:
            {'ship': ship, 'steamer': steamer}[kind](f, **options)
        record.append(dict(name=name, bow=bow, stern=stern, beam=options['beam']))
    boom(t)
    taken = []
    # The coal train that the print draws on the high track, bound for the mines.
    line = Track(coal)
    train(t, line, line.arc[-1]-42, 14, WALK, taken)
    # The passenger train on the first trestle, bound for town.
    line = Track(trestle)
    train(t, line, line.arc[-1]-130, 4, WALK, taken, coach)
    # Coal cars with small roofs on the wharf at Pike.
    follow(t, Track(pike), 150, 5, WALK, taken, roof=True)
    t.mask = 0
    t.home = 'base'
    t.chunk()
    # The train of the Seattle Coal and Transportation Company behind Pike and Fifth.
    line = Track(lake)
    train(t, line, 158, 6, WALK, taken)
    t.mask = 0
    rails(t, line)
    t.mask = WALK
    rails(t, Track(street))
    t.mask = 0
    t.home = 'outer'
    rails(t, Track(woods))
    t.home = 'base'
    t.mask = 0
    for f, long, wide in taken:
        x, y, _ = f.p(long/2, 0, 0)
        t.rotate(x, y, atan2(f.d[1], f.d[0]))
        t.block(0, 0, long, wide)
        t.rotate()
    t.chunk()
    return record
