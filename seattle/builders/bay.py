"""Ships, coal cars and the lake railway of 1878.

Two ships are in W, a photograph taken between 1877 and July 1879. All others
come from Glover's print of 1878. It draws them as signs of trade, so their
places are his and their build is typical of the time. eras.WALK hides them in
every photograph. The two ships of W show in the walk and in W.
Glover stretches the bay. He puts the head of the coal trestle about 500 m
beyond its place in W. Vessels in open water follow the shift of the wharf heads
around them, so their places may be 50 m or more out.
Lengths are metres. Every vessel floats at the tide of the model.
"""
from math import atan2, cos, hypot, pi, sin, sqrt

from seattle.builders import mill
from seattle.builders import railways
from seattle.builders.railways import Track
from seattle.eras import WALK, mark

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
    'ship south of the Pike Street coal wharf': ('ship', (-558.3, 273.4), (-608.3, 276.0), dict(
        beam=9, deck=4.6, masts=((.8, 34), (.53, 36), (.26, 32)), square=(0, 1, 2), yards=(.38, .6, .8))),
    'ship north of the Pike Street coal wharf': ('ship', (-550.7, 304.7), (-595.4, 307.0), dict(
        beam=8.6, deck=4.4, masts=((.8, 31), (.53, 33), (.26, 28)), square=(0, 1), yards=(.38, .6, .8))),
    'ship at anchor': ('ship', (-607, -264), (-649, -239), dict(
        beam=8.8, deck=4.6, masts=((.8, 34), (.53, 36), (.26, 32)), square=(0, 1, 2), yards=(.38, .6, .8))),
    'ship off the Pike Street coal wharf': ('ship', (-662, 186), (-700, 216), dict(
        beam=8.8, deck=4.6, masts=((.8, 33), (.53, 35), (.26, 31)), square=(0, 1, 2), yards=(.38, .6, .8))),
    'schooner at the southern wharf': ('schooner', (-533.4, -1031.8), (-507.2, -1048.5), dict(beam=7.7)),
    # The print puts three small schooners in the slip south of Yesler's, in a
    # row along the wharf of Harrington and Smith.
    'schooner in the slip': ('schooner', (-522.6, -587.8), (-542.7, -575.1), dict(beam=6, port=True)),
    'schooner at the head of the slip': ('schooner', (-489.2, -608.8), (-506.9, -597.5), dict(beam=5.4, port=True)),
    'schooner farther out in the slip': ('schooner', (-582.2, -550.1), (-561.1, -563.6), dict(beam=6.4)),
    'steamer south of the slip': ('steamer', (-551.5, -603.4), (-573.8, -589.1), dict(beam=5.4, masts=(.86,))),
    'steamer at Yesler’s wharf': ('steamer', (-531, -507.6), (-553.6, -494.8), dict(beam=5, masts=(.88,))),
    'propeller steamer in the bay': ('steamer', (-748, -418), (-783, -396), dict(beam=6.6, masts=(.84, .26))),
    'sternwheeler at Union Street': ('stern', (-500, 178), (-526, 150), dict(beam=7)),
    'sternwheeler in the bay': ('stern', (-752, 12), (-788, 40), dict(beam=8.4)),
    # Lettered J. B. LIBBY on the print, a side-wheel mail steamer of the Sound.
    'side-wheeler J. B. Libby': ('side', (-834, -502), (-805, -527), dict(beam=6.4)),
    # Small craft under sail.
    'sloop off Union Street': ('sloop', (-590, 40), (-597, 51), dict(beam=3.4)),
    'sloop in the bay': ('sloop', (-770, -204), (-783, -193), dict(beam=4.6)),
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

    def rope(self, a, b, r=.03):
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


def hull(f, long, beam, deck, colour, sharp=.2, stern=.7, below=RED, wales=True):
    """Sides from the tide to the rail, and the deck. s runs from 0 at the stern."""
    def section(k):
        wide = beam/2*(min(1, ((1-k)/sharp)**.62) if k > 1-sharp else min(1, stern+(1-stern)*k/.2))
        rise = deck*(1+.42*max(0, k-.5)**2*4*.5+.3*max(0, .4-k)**2*6)
        rake = .05*long*max(0, k-.9)*10-.03*long*max(0, .1-k)*10
        return k*long, rake, wide, rise
    line = [section(k) for k in (0, .05, .13, .25, .4, .55, .7, .8, .88, .94, 1)]
    pale = CREAM if colour == DARK else BOARD
    # Bands from the keel up: copper paint, a pale line, planking, two wales, bulwark and rail.
    paint = (below, below, pale, colour, WALNUT, colour, WALNUT, colour, pale) if wales else (below, below, colour, colour, colour, colour, colour, colour, pale)
    def rib(c, side):
        s, e, w, h = c
        return [(s, side*w*.72, -.5), (s, side*w*.86, .35), (s+.02*e, side*w*.867, .45), (s+.03*e, side*w*.875, .56),
                (s+e*.52, side*w*.955, h*.56), (s+e*.58, side*w*.965, h*.56+.16),
                (s+e*.8, side*w, h*.94), (s+e*.83, side*w, h*.94+.2), (s+e*.97, side*w, h+.62), (s+e, side*w, h+.8)]
    for m, n in zip(line, line[1:]):
        for side in (-1, 1):
            a, b = rib(m, side), rib(n, side)
            for c, (p, q, r, t) in zip(paint, zip(a, b, b[1:], a[1:])):
                f.face(c, p, q, r, t)
            # The rail has a flat cap, and the bulwark is painted inside.
            (s, e, w, h), (S, E, W, H) = m, n
            w, W = max(0, w-.2), max(0, W-.2)
            f.face(BOARD, a[-1], b[-1], (S+E, side*W, H+.8), (s+e, side*w, h+.8))
            f.face(CREAM, (s+e, side*w, h+.8), (S+E, side*W, H+.8), (S+E*.8, side*W, H), (s+e*.8, side*w, h))
        f.face(BOARD, (s+e*.8, -w, h), (S+E*.8, -W, H), (S+E*.8, W, H), (s+e*.8, w, h))
    # The transom and the rudder.
    a, b = rib(line[0], -1), rib(line[0], 1)
    for c, (p, q, r, t) in zip(paint, zip(a, b, b[1:], a[1:])):
        f.face(c, p, q, r, t)
    s, e, w, h = line[0]
    f.box(WALNUT, -.35, 0, -.6, .6, .16, h*.8+.6)
    return line[-1][1], line[-1][3]


def shrouds(f, s, beam, deck, top, high, n):
    """Rigging of one mast on both sides, with deadeyes at the rail and ratlines."""
    head = (s-.3, 0, top)
    for side in (-1, 1):
        feet = [(s+.5-j*.85, side*beam*.485, deck+.85) for j in range(n)]
        f.box(WALNUT, s+.5-(n-1)*.425, side*(beam*.5+.05), deck+.62, (n-1)*.85+.6, .3, .1)
        for a in feet:
            f.rope(a, head, .024)
            f.rod(DARK, a, tuple(v+(w-v)*.045 for v, w in zip(a, head)), .07, None, 5)
        f.rope((feet[-1][0]-1, side*beam*.48, deck+.8), (s-.6, 0, high-.8), .028)
        x, y, _ = f.p(s, 0, 0)
        f.t.chunk(x, y, 1)
        for j in range(1, int((top-deck)*.86/.4)):
            k = j*.4/(top-deck)
            a, b = ([v+(w-v)*k for v, w in zip(q, head)] for q in (feet[0], feet[-1]))
            f.rope(a, b, .013)
        f.t.chunk()


def yard(f, s, w, z):
    """A yard with furled canvas, its gaskets and lifts."""
    s += .4
    for side in (-1, 1):
        f.rod(WALNUT, (s, 0, z), (s, side*w, z), .13, .06)
        for j in range(5):
            a, b = side*w*(.04+.17*j), side*w*(.04+.17*(j+1))
            f.tube(CREAM if j % 2 else WHITE, (s, a, z+.2), (s, b, z+.19), .2-.015*j, .185-.015*j, n=6)
        f.rope((s, side*w*.96, z), (s-.4, 0, z+w*.42), .018)


def ship(f, beam, deck, masts, square, yards, funnel=None):
    long = f.span
    rake, high = hull(f, long, beam, deck, DARK)
    bow = long+rake
    tip = (bow+long*.13, 0, high+long*.055)
    f.rod(WALNUT, (bow-4, 0, high+.6), tip, .25, .08, 8)
    # Anchors at the bow, hung from their catheads.
    for side in (-1, 1):
        l = side*beam*.4
        f.rod(WALNUT, (long*.93, l*.7, high+.5), (long*.945, l*1.35, high+.8), .13, None, 4)
        f.rod(DARK, (long*.945, l*1.3, high+.7), (long*.945, l*1.22, high-1.6), .07, None, 5)
        f.rod(DARK, (long*.945-.8, l*1.22, high-1.25), (long*.945, l*1.22, high-1.65), .06, None, 5)
        f.rod(DARK, (long*.945+.8, l*1.22, high-1.25), (long*.945, l*1.22, high-1.65), .06, None, 5)
    tops = []
    for i, (k, height) in enumerate(masts):
        s = k*long
        lower = deck+(height-deck)*.55
        f.rod(WALNUT, (s, 0, deck), (s-.3, 0, lower), .28, .2, 9)
        f.rod(WALNUT, (s-.3, 0, lower-1.5), (s-.7, 0, height), .14, .04, 7)
        for z in (deck+1.2, lower-1.6, lower-.1):
            f.rod(DARK, (s-.3*(z-deck)/(lower-deck), 0, z), (s-.3*(z-deck)/(lower-deck), 0, z+.16), .3-.06*(z-deck)/(lower-deck), None, 9)
        f.box(BOARD, s-.3, 0, lower-1.3, 1.3, 1.9, .09)
        tops.append((s, lower, height))
        if i in square:
            for h in yards:
                yard(f, s, beam*(1.02-.55*h), deck+(height-deck)*h)
        if i not in square or i == len(masts)-1:
            run = min(long*.24, s-1.5) if i == len(masts)-1 else (s-tops[-1][0]) or long*.24
            f.rod(WALNUT, (s-.4, 0, deck+2.6), (s-run, 0, deck+3.6), .14, .08, 7)
            f.rod(WALNUT, (s-.4, 0, lower-2.5), (s-run*.7, 0, lower+2), .1, .06)
            for j in range(8):
                a, b = (s-.7-(run*.93-.7)*q/8 for q in (j, j+1))
                f.tube(CREAM if j % 2 else WHITE, (a, 0, deck+2.95+.9*j/8), (b, 0, deck+2.95+.9*(j+1)/8), .23+.02*(j % 3), n=7)
        shrouds(f, s, beam, deck, lower-1.2, height, 5)
    for h in (tops[0][2]-.6, tops[0][1]-1):
        f.rope(tip if h > tops[0][1] else (bow+long*.06, 0, high+long*.025), (tops[0][0]-.5, 0, h), .036)
    f.rope(tip, (long+rake*.3, 0, 1), .03)
    for a, b in zip(tops, tops[1:]):
        f.rope((a[0]-.4, 0, a[1]-1), (b[0]-.7, 0, b[2]-.8), .036)
        f.rope((a[0], 0, deck+.4), (b[0]-.3, 0, b[1]-1), .03)
    if funnel:
        s = funnel*long
        house(f, s-1-long*.1, s-1+long*.1, beam*.5, deck, 2.4)
        f.tube(DARK, (s, 0, deck), (s-.5, 0, deck+9), 1.05, n=12)
        f.tube(ZINC, (s-.03, 0, deck+2.5), (s-.05, 0, deck+2.9), 1.12, n=12)
        house(f, long*.105, long*.235, beam*.55, deck, 2.2)
    else:
        house(f, long*.06, long*.2, beam*.5, deck, 1.6)
        hatch(f, long*.42, deck)
    house(f, long*.7-1.8, long*.7+1.8, 2.6, deck, 1.9)
    # The wheel, aft.
    wheel(f, long*.045, deck)


def hatch(f, s, z, long=2.6, wide=2.4):
    f.box(WALNUT, s, 0, z, long, wide, .5)
    f.box(CREAM, s, 0, z+.5, long+.12, wide+.12, .1)


def wheel(f, s, z):
    f.box(WALNUT, s, 0, z, .5, .4, .95)
    for i in range(10):
        a, b = i*pi/5, (i+1)*pi/5
        f.rod(WALNUT, (s+.3, .52*cos(a), z+1+.52*sin(a)), (s+.3, .52*cos(b), z+1+.52*sin(b)), .035, None, 4)
        if i < 5:
            f.rod(WALNUT, (s+.3, .66*cos(a), z+1+.66*sin(a)), (s+.3, -.66*cos(a), z+1-.66*sin(a)), .02, None, 4)


class Schooner(mill.Yard):
    """The schooner at Yesler's wharf in mill.py, at another place and size."""

    def __init__(self, t, bow, stern, kind, beam, port=False):
        self.t, self.kind = t, kind
        self.size = hypot(stern[0]-bow[0], stern[1]-bow[1])/33
        self.wide = beam/8.86*(-1 if port else 1)
        self.d = [(b-a)/self.size/33 for a, b in zip(bow, stern)]
        self.o = [(a+b)/2 for a, b in zip(bow, stern)]
        self.schooner(1.1, 0)

    def pt(self, p):
        a, b = p[0]*self.size, p[1]*self.wide
        # Its own drawing has the dock on the right hand of the bow.
        return self.o[0]+self.d[0]*a-self.d[1]*b, self.o[1]+self.d[1]*a+self.d[0]*b, TIDE+(p[2]-TIDE)*self.size

    def face(self, m, *pts, ao=25):
        self.t.mask = self.kind
        self.t.face(m, *map(self.pt, pts), ao=ao, uv=True)

    def box(self, m, u, v, z, w, d, h, ao=25):
        low = [(u+a*w/2, v+b*d/2, z) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        top = [(a, b, z+h) for a, b, _ in low]
        for i in range(4):
            self.face(m, low[i-1], low[i], top[i], top[i-1], ao=ao)
        self.face(m, *top, ao=ao)

    def rod(self, m, a, b, r, R=None, n=6):
        # Spars of mill.py use the ink of sawn boards, which has seams.
        self.t.mask = self.kind
        k = self.size**.5
        self.t.pole(WALNUT if m in (22, 23) else m, self.pt(a), self.pt(b), r*k, None if R is None else R*k, n)

    def tile(self, u=0, v=0, k=0):
        x, y, _ = self.pt((u, v, 0))
        self.t.chunk(x, y, k) if k else self.t.chunk()


def sloop(f, beam):
    """A small open boat under sail, its boom out to one side."""
    long = f.span
    hull(f, long, beam, .8, WHITE, .5, .75, wales=False)
    high, s = long*1.15, long*.62
    f.rod(WALNUT, (s, 0, .5), (s-.2, 0, high), .1, .04, 7)
    f.rod(WALNUT, (long-.5, 0, 1.4), (long*1.2, 0, 1.9), .08, .04)
    end, peak = (-long*.04, beam*.5, 1.9), (long*.3, beam*.22, high*.98)
    f.rod(WALNUT, (s-.1, 0, 1.7), end, .07, .04)
    f.rod(WALNUT, (s-.1, 0, high*.72), peak, .06, .03)
    # The canvas bellies to leeward.
    belly = (long*.3, beam*.42, high*.45)
    for a, b in zip(((s-.12, 0, 1.75), end, peak, (s-.12, 0, high*.72)), (end, peak, (s-.12, 0, high*.72), (s-.12, 0, 1.75))):
        f.face(CREAM, a, b, belly)
    f.face(CREAM, (long*1.18, 0, 1.9), (s+.05, 0, high*.9), (s+.3, beam*.25, 1.8))
    for side in (-1, 1):
        f.rope((s-.4, side*beam*.46, 1.3), (s-.2, 0, high*.9), .015)
    f.box(WALNUT, long*.3, 0, .8, long*.3, beam*.5, .3)


def windows(f, a, b, l, z):
    n = max(1, int((b-a)/1.9))
    for i in range(n):
        s = a+(b-a)*(i+.5)/n
        for side in (-1, 1):
            f.face(GLASS, (s-.36, side*l, z), (s+.36, side*l, z), (s+.36, side*l, z+.85), (s-.36, side*l, z+.85))
            for x in (-.4, 0, .4):
                f.box(CREAM, s+x, side*(l+.01), z, .08 if x else .04, .05, .85)
            for y in (-.08, .85):
                f.box(CREAM, s, side*(l+.02), z+y, .96, .09, .08)


def house(f, a, b, wide, z, high):
    f.box(WHITE, (a+b)/2, 0, z, b-a, wide, high)
    f.box(CREAM, (a+b)/2, 0, z+high, b-a+.5, wide+.5, .1)
    f.box(ZINC, (a+b)/2, 0, z+high+.1, b-a+.4, wide+.4, .06)
    f.box(WALNUT, (a+b)/2, 0, z, b-a+.06, wide+.06, .16)
    windows(f, a+.6, b-.6, wide/2+.03, z+high*.36)
    # A door in each end.
    if high > 1.8:
        for s, e in ((a, -1), (b, 1)):
            f.box(WALNUT, s+e*.02, 0, z+.16, .06, .75, min(1.85, high-.35))


def railing(f, a, b, l, z):
    """Posts and two rails along both sides of an open deck."""
    n = max(1, round((b-a)/1.6))
    for side in (-1, 1):
        for i in range(n+1):
            s = a+(b-a)*i/n
            f.rod(CREAM, (s, side*l, z), (s, side*l, z+.9), .03, None, 4)
        for h in (.5, .9):
            f.rod(CREAM, (a, side*l, z+h), (b, side*l, z+h), .025, None, 4)


def boat(f, s, l, z, long=4.2):
    """A rowing boat, keel up on chocks."""
    for side in (-1, 1):
        for a, b, w, h in ((-.5, -.25, 0, .8), (-.25, .25, .8, .8), (.25, .5, .8, 0)):
            f.face(WHITE, (s+a*long, l+side*w*.7, z+.15), (s+b*long, l+side*h*.7, z+.15), (s+b*long*.9, l, z+.75), (s+a*long*.9, l, z+.75))
    for a in (-.2, .2):
        f.box(WALNUT, s+a*long, l, z, .12, 1.2, .16)


def steamer(f, beam, masts):
    """A small propeller steamer with a long cabin."""
    long = f.span
    hull(f, long, beam, 1.8, DARK, .3)
    house(f, long*.1, long*.68, beam*.7, 1.8, 2.3)
    house(f, long*.55, long*.67, beam*.46, 4.26, 2)
    railing(f, long*.11, long*.54, beam*.34, 4.26)
    boat(f, long*.24, beam*.12, 4.26)
    f.tube(DARK, (long*.44, 0, 4.2), (long*.43, 0, 9.4), .5, n=12)
    f.tube(ZINC, (long*.44, 0, 4.26), (long*.439, 0, 4.7), .62, .54, n=12)
    f.tube(DARK, (long*.43, 0, 9.3), (long*.43, 0, 9.5), .56, n=12)
    f.rod(DARK, (long*.44-.75, 0, 4.2), (long*.43-.75, 0, 8.6), .06, None, 5)
    hatch(f, long*.76, 1.9, 1.8, 1.6)
    for k in masts:
        f.rod(WALNUT, (long*k, 0, 1.8), (long*k-.4, 0, 12.5), .13, .04, 7)
        f.rope((long*k-.35, 0, 12), (long*k+(3.5 if k > .5 else -2.5), 0, 2.8), .02)
        for side in (-1, 1):
            f.rope((long*k-.6, side*beam*.38, 2.6), (long*k-.35, 0, 11.5), .018)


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
    hull(g, long-keel, beam, 1.1, WHITE, .3, .95, wales=False)
    house(f, long*.14, long*.76, beam*.92, 1.1, 2.7)
    house(f, long*.18, long*.7, beam*.74, 3.96, 2.3)
    house(f, long*.55, long*.64, beam*.4, 6.42, 2)
    railing(f, long*.15, long*.75, beam*.47, 3.96)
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


def coal_car(f):
    """A loaded four-wheel car with board sides, under a small roof. The frame ends at its front."""
    long = 3.7
    c = f.span-long/2
    f.box(DARK, c, 0, .6, long+.4, .5, .14)
    f.box(BOARD, c, 0, .74, long, 1.75, 1.05, DARK)
    ring = [(c-long*.44, -.78), (c+long*.44, -.78), (c+long*.44, .78), (c-long*.44, .78)]
    for i in range(4):
        f.face(DARK, (*ring[i-1], 1.76), (*ring[i], 1.76), (c, 0, 2.2))
    for x in (-1, 1):
        for l in (-1, 1):
            f.rod(BOARD, (c+x*long*.45, l*.8, 1.7), (c+x*long*.45, l*.8, 2.6), .05, None, 4)
    for l in (-1, 1):
        f.face(ROOF, (c-long*.54, 0, 2.95), (c+long*.54, 0, 2.95), (c+long*.54, l*1.05, 2.55), (c-long*.54, l*1.05, 2.55))
    for x in (-1, 1):
        for l in (-.89, .89):
            f.box(DARK, c+x*long*.24, l, .74, .08, .05, 1.05)
    wheels(f, (c-.85, c+.85), .33)


def follow(t, track, s, cars, kind, taken):
    """Coal cars that stand on the track, the first with its front at s."""
    long = 3.7
    for _ in range(cars):
        f = Frame(t, track.at(s-long), track.at(s), kind)
        coal_car(f)
        taken.append((f, long, 2.2))
        s -= long+.55


def rails(t, line, a, b, kind=0, step=4, sink=0):
    """The rails and ties of the lake railway from a to b, which no other file draws."""
    n = max(1, round((b-a)/step))
    for i in range(n):
        f = Frame(t, line.at(a+(b-a)*i/n), line.at(a+(b-a)*(i+1)/n), kind)
        x, y, _ = f.o
        t.chunk()
        for l in (-GAUGE, GAUGE):
            f.box(DARK, f.span/2, l, -.14, f.span, .08, .14)
        t.chunk(x, y, 1)
        ties = max(1, round(f.span*1.5))
        for j in range(ties):
            f.box(SEAM, (j+.5)*f.span/ties, 0, -.24-sink, .2, 1.8, .13)
    t.chunk()


def boom(t):
    """Logs held for the sash works inside a crescent of piles, south of the coal trestle."""
    from random import Random

    from seattle.builders.pioneer_place import world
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


def bridged(points):
    """The track over a narrow dip in the ground, on a few ties and a stringer.
    Where the town meets the far hill the ground drops a metre and comes back within 12 m."""
    high = []
    for i, (x, y, z) in enumerate(points):
        spans = [(points[i-a][2]*b+points[i+b][2]*a)/(a+b) for a in range(1, 4) for b in range(1, 4)
                 if i >= a and i+b < len(points)]
        top = max(spans, default=z)
        high.append((x, y, top if top > z+.2 else z))
    return high


def lines(t, place):
    """The railways, each as points in the direction that its engine faces. railways.py joins them."""
    from seattle.builders import coal_wharf
    from seattle.builders import fences
    from seattle.builders.pioneer_place import world
    way = place['peninsula']['rail']
    way = [p for p in way if p[0] >= -226.9]+railways.wharf_track(way, 1)
    coal = [(*world(u, v), z+.17) for u, v, z in reversed(way)]
    ground = fences.ground(t)
    lake = bridged([(x, y, ground(x, y)+.2) for x, y in railways.spline(LAKE, 4)])
    woods = [(x, y, ground(x, y)+.2) for x, y in railways.spline(WOODS, 4)]
    # Out on the landing, whose deck lies just above the lake.
    a, b, z = landing_line()
    n = railways.PIER//4
    woods[0] = (*woods[0][:2], z+.17)
    woods = [(a[0]+(b[0]-a[0])*k/n, a[1]+(b[1]-a[1])*k/n, z+.17) for k in range(n, 0, -1)]+woods
    a, b = coal_wharf.END, coal_wharf.SHORE
    pike = [(*a, coal_wharf.TRACK+.1), (*b, coal_wharf.TRACK+.1)]
    street = [(x, y, ground(x, y)+.17) for x, y in railways.spline(PIKE, 4)]
    # From the edge of Front the track lies on the deck of the incline.
    (u, _, top), (v, _, low) = coal_wharf.INCLINE[:2]
    street = [(x, y, top+(low-top)*(x-u)/(v-u)+.1 if x < u else z) for x, y, z in street]
    return coal, lake, pike, street, woods


# From the woods to Pike Street, on the line of data/glover/ground_town.json.
# The print shows the track running on down Pike to the wharf. It lay in the street.
# At Pine it keeps to the bed between the houses of both sides, as the print draws it.
PIKE = [(61.4, 376), (47, 353.3), (34, 335.5), (17, 323.5), (-5, 315.5), (-30, 312.6), (-60, 312.5), (-160, 313.5), (-270, 315.5),
        (-300, 319), (-325.6, 324.5)]
LAKE = [(218, 740), (203, 680), (188, 630), (172, 590), (153, 548), (132, 500), (109, 455), (86, 414.6), (61.4, 376)]
# The rest of the way to Lake Union, from the shore of the 1888 Sanborn sheet down Rollin, now
# Westlake Avenue, which took over the grade. Between Ninth and Eighth the 1893 sheet draws the
# trestle of the electric railway that was built on it. South of that the line keeps to the floor of the valley.
WOODS = [(705, 1691), (647, 1602), (508, 1381), (370, 1165), (317, 1082), (281, 1000), (240, 850), (218, 740)]


def landing_line():
    """Shore end and lake end of the landing, and the height of its deck."""
    from seattle.grades import grades
    (x, y), (u, v) = WOODS[:2]
    n = hypot(x-u, y-v)
    out = x+(x-u)*railways.PIER/n, y+(y-v)*railways.PIER/n
    level = grades['outskirts']['lakes']['waters'][0]['level']
    return (x, y), out, level+TIDE-(x*x+y*y)/14700000+.4


# The landing from side to side, to the left of someone who looks out on the lake.
DECK = (-5.2, 6.8)


def landing(t):
    """The railway met the coal scows at a dock on the south end of the lake. Its form is a guess.
    A photograph of December 1871 shows the track close above the water at this end, on short
    logs, with split logs and boards strewn about: https://www.historylink.org/File/5412.
    The turntable is drawn by src/engines/yardModel.js, since it turns."""
    from random import Random

    from seattle import houses
    a, b, z = landing_line()
    f = Frame(t, (*a, z), (*b, z), 0)
    low, high = DECK
    f.box(SEAM, f.span/2-1, (low+high)/2, -.12, f.span+2, high-low, .12)
    bents = 11
    for i in range(bents):
        s = 1+i*(f.span-1.5)/(bents-1)
        f.box(DARK, s, (low+high)/2, -.42, .26, high-low, .3)
        for l in (low+.25, low+3.1, .8, high-3.1, high-.25):
            f.rod(DARK, (s, l, -4), (s, l, .75 if l in (low+.25, high-.25) and i % 2 == 0 else -.1), .15)
    stage(t, f)
    scow(f)
    rng = Random(1871)
    for _ in range(26):
        s, l, long, turn = -rng.uniform(2, 26), rng.choice((-1, 1))*rng.uniform(2.2, 9), rng.uniform(1.6, 5), rng.uniform(-.5, .5)
        if s > -18 and l < 0:
            l -= 3.4  # clear of the second track
        ends = [(s, l), (s+long*sin(turn), l+long*cos(turn))]
        r = rng.uniform(.07, .16)
        f.rod(rng.choice((DARK, SEAM)), *[(u, v, houses.distant(*f.p(u, v, 0)[:2])-z+r*.6) for u, v in ends], r)


def stage(t, f):
    """A bin on posts beside the track, with a gate over each place of a car. Coal falls from it into the cars."""
    first, last = (railways.PIER-s for s in reversed(railways.YARDS['lake']['stage']))
    face, back, floor, brim = 2.5, 5.3, 2.75, 4.35
    posts = 8
    for i in range(posts):
        s = first+(last-first)*i/(posts-1)
        for l in (face+.1, back-.1):
            f.box(DARK, s, l, 0, .22, .22, brim+.1)
            x, y, _ = f.p(s, l, 0)
            t.rotate(x, y, atan2(f.d[1], f.d[0]))
            t.block(0, 0, .22, .22)
            t.rotate()
        f.box(DARK, s, (face+back)/2, floor-.35, .24, back-face+.3, .28)
        if i:
            w = s-(last-first)/(posts-1)
            for l in (face+.1, back-.1):
                f.rod(DARK, (w, l, .3), (s, l, floor-.4), .06, None, 4)
    middle, long = (first+last)/2, last-first+.4
    f.box(BOARD, middle, (face+back)/2, floor-.07, long, back-face, .1)
    for l in (face, back):
        for j in range(5):
            f.box(BOARD if (j+(l > face)) % 2 else SEAM, middle, l, floor+j*.32, long, .07, .3)
    for s in (first-.2, last+.2):
        f.box(BOARD, s, (face+back)/2, floor, .07, back-face, brim-floor)
    # The coal, heaped toward the scow.
    n = 14
    crest = [4.05+.28*sin(i*1.7)+.12*sin(i*4.1) for i in range(n+1)]
    for i in range(n):
        s, w = (first-.15+(last-first+.3)*k/n for k in (i, i+1))
        ridge = back-1.1
        f.face(DARK, (s, face+.04, crest[i]-.5), (w, face+.04, crest[i+1]-.5), (w, ridge, crest[i+1]+.35), (s, ridge, crest[i]+.35))
        f.face(DARK, (s, ridge, crest[i]+.35), (w, ridge, crest[i+1]+.35), (w, back-.04, crest[i+1]), (s, back-.04, crest[i]))
    # Gates, with their chutes drawn up out of the way of the engine.
    gates = 6
    for i in range(gates):
        s = middle+(i-(gates-1)/2)*4.25
        f.box(DARK, s, face-.06, floor+.02, .9, .07, .62)
        for k in (-.4, .4):
            f.face(BOARD, (s+k, face-.08, floor), (s+k, face-.08, floor+.3), (s+k, face-.62, floor+1.25), (s+k, face-.75, floor+1.05))
        f.face(BOARD, (s-.4, face-.08, floor), (s+.4, face-.08, floor), (s+.4, face-.75, floor+1.05), (s-.4, face-.75, floor+1.05))


def scow(f):
    """A scow of coal beside the landing, and the derrick that lifts it into the bin."""
    l, mid, long, wide, water = DECK[1]+3.7, 22, 21, 6, -.4
    f.box(DARK, mid, l, water-.5, long, wide, 1.2, SEAM)
    for side in (-1, 1):
        f.box(BOARD, mid, l+side*(wide/2-.5), water+.7, long-3, .12, .8)
        f.box(BOARD, mid+side*(long/2-1.5), l, water+.7, .12, wide-1, .8)
    ring = [(mid+(long/2-1.7)*cos(i*pi/6)*(1.12 if i % 3 else 1), l+(wide/2-.65)*sin(i*pi/6)) for i in range(12)]
    for i in range(12):
        f.face(DARK, (*ring[i-1], water+1.2), (*ring[i], water+1.2), (mid, l, water+2.5))
    # A mast on the landing, its boom, guys and the tub.
    s, foot = 36, DECK[1]-.7
    f.rod(DARK, (s, foot, 0), (s, foot, 9.2), .19, .14, 7)
    tip = s-7.5, l-1.2, 7.4
    f.rod(DARK, (s, foot, 1.1), tip, .13, .09, 6)
    f.rope((s, foot, 9), tip)
    # A stiff leg and one guy, for a guy on the other side would hang across the tracks.
    f.rod(DARK, (s, foot, 6.2), (s+4.6, foot, 0), .12, None, 6)
    f.rope((s, foot, 9), (s+17, DECK[1]-.3, .1))
    f.rope(tip, (tip[0], tip[1], 3.1))
    f.box(DARK, tip[0], tip[1], 2.3, .9, .9, .75)


def hoist(t, line):
    """The drum that lets the cars down the incline and winds them up again, beside the kip.
    B shows the incline but no hoist, and nothing tells how the cars were let down."""
    start = railways.YARDS['pike']['kip'][0]
    f = Frame(t, line.at(start+1), line.at(start+7), WALK)
    s, l = 3, -5
    f.box(SEAM, s, l, -.4, 4.6, 3.4, .34)
    for i in (-1, 1):
        for k in (-1, 1):
            f.box(DARK, s+i*2.1, l+k*1.5, -.1, .16, .16, 2.7)
        f.face(ROOF, (s-2.6, l, 3.4), (s+2.6, l, 3.4), (s+2.6, l+i*2, 2.5), (s-2.6, l+i*2, 2.5))
        f.box(DARK, s-.9+i*.85, l+.5, -.06, .2, 1.5, 1)
        f.disc(DARK, s-.9+i*.62, l+.5, .95, .62)
    # The drum lies along the track, and the rope leaves it square.
    f.rod(BOARD, (s-1.6, l+.5, .95), (s-.2, l+.5, .95), .4, None, 12)
    f.rod(DARK, (s+1.3, l-.4, -.06), (s+1.3, l-.4, 1.9), .42, .4, 10)
    f.rod(DARK, (s+1.3, l-.4, 1.9), (s+1.3, l-.4, 4.6), .12, None, 7)
    f.rope((s-.9, l+.6, .55), (s-.9, 0, -.1))
    f.rope((s-.9, 0, -.1), (0, 0, -.1))
    x, y, _ = f.p(s, l, 0)
    t.rotate(x, y, atan2(f.d[1], f.d[0]))
    t.block(0, 0, 4.6, 3.4)
    t.rotate()


def pier():
    """Where one can walk on the landing, in the form of coal_wharf.walks."""
    a, b, z = landing_line()
    return [[round(k, 3) for k in (*a, z, *b, z, *DECK)]]


def build(t, place):
    coal, lake, pike, street, woods = lines(t, place)
    from seattle.builders import fences
    ground = fences.ground(t)
    shore, _, deck = landing_line()
    # Rails beside the line lie on the ground, but on the landing they lie on its deck.
    bed = lambda x, y, z: z if abs(z-deck-.17) < .01 else min(z+.25, max(z-.25, ground(x, y)+.17))
    place['railways'] = railways.routes(coal, lake, woods, street, bed)
    place['yards'] = railways.YARDS
    place |= railways.network_1878(place['railways']['mines'])
    t.rotate()
    t.home = 'outer'
    t.chunk()
    record = []
    for name, (kind, bow, stern, options) in VESSELS.items():
        options = dict(options)
        options.pop('seen', None)
        t.owners.start('ship:'+name)
        k = mark(WALK, *bow)
        f = Frame(t, (*stern, TIDE), (*bow, TIDE), k)
        if kind in ('stern', 'side'):
            river(f, side=kind == 'side', **options)
        elif kind == 'schooner':
            Schooner(t, bow, stern, k, **options)
        else:
            {'ship': ship, 'steamer': steamer, 'sloop': sloop}[kind](f, **options)
        record.append(dict(name=name, bow=bow, stern=stern, beam=options['beam']))
        t.owners.stop()
    with t.owners.of('raft:king'):
        boom(t)
    taken = []
    # The print also draws a coal train on the high track, a passenger train on the first
    # trestle and a train behind Pike and Fifth. They move, so src/engines/engines.js has them.
    # Coal cars with small roofs on the wharf at Pike, at its end. The rope needs the rest of the bunker.
    with t.owners.of('cars:pike'):
        follow(t, Track(pike), 21.5, 5, WALK, taken)
    t.mask = 0
    t.home = 'base'
    t.chunk()
    line, yards = Track(place['railways']['lake']), railways.YARDS
    town, fifth = line.near(*WOODS[-1]), line.near(*PIKE[0])
    gap = {k: (yards[k]['table']-yards['radius'], yards[k]['table']+yards['radius']) for k in ('lake', 'pike')}
    with t.owners.of('rails:town'):
        rails(t, line, town, fifth)
    with t.owners.of('rails:pike'):
        rails(t, line, fifth, gap['pike'][0], WALK)
        rails(t, line, gap['pike'][1], line.arc[-1], WALK)
        second = Track(place['railways']['pikeLoop'])
        rails(t, second, 0, second.arc[-1], WALK, 2, .01)
        hoist(t, line)
    t.mask = 0
    t.home = 'outer'
    with t.owners.of('rails:woods'):
        rails(t, line, gap['lake'][1], town)
        second = Track(place['railways']['lakeLoop'])
        rails(t, second, 0, second.arc[-1], 0, 2, .01)
    with t.owners.of('rails:lake'):
        landing(t)
    t.home = 'base'
    t.mask = 0
    for f, long, wide in taken:
        x, y, _ = f.p(long/2, 0, 0)
        t.rotate(x, y, atan2(f.d[1], f.d[0]))
        with t.owners.of('cars:pike'):
            t.block(0, 0, long, wide)
        t.rotate()
    t.chunk()
    return record
