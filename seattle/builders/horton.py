"""S371, the home of Dexter Horton at Third and Seneca, with its yard walls, fence and steps.

    seattle/fits/fit_horton.py      the measurements, from photograph BQ and six others
    docs/research/horton-home.md    which part each photograph shows, and what is a guess

campus.py draws it into the mesh 'house' of public/grounds.bin. Numbers are metres of the survey
in the frame of the house, which stands TURN out of the grid. The walls of the yard follow the grid.
"""
from math import cos, pi, sin

from seattle.grades import grades

TURN, PIVOT = .016, (-87, -17)
STONE, WALL, TRIM, PAINT, SHADOW, GLASS = 0, 4, 2, 3, 5, 6
SHINGLE, SEAM, BRICK, WALNUT, TAN, BRONZE, SASH, LACE, IRON, BOARDS = 15, 16, 17, 12, 24, 14, 28, 29, 5, 43
# Walls: the front block, the block with the two gables, the lower rear, the kitchen.
FRONT = (-95.46, -21.56, -89.88, -15.29)
MAIN = (-89.88, -23.69, -84.45, -14.1)
REAR = (-84.45, -23.69, -79.72, -14.9)
KITCHEN = (-79.72, -22.4, -73.47, -17.9)
BAY = (-88.86, -25, -86.7, -23.69)
ENDS = {round(k, 2) for wall in (FRONT, MAIN, REAR, KITCHEN) for k in wall}
FLOOR, EAVE, REAR_EAVE, KITCHEN_EAVE = -13.07, -5.09, -5.96, -9.24
PEAK, DECK, RAIL = -3.8, -3.52, -2.91
OVER = .706                       # eaves beyond the wall
PORCH = (-97.16, -23.17)          # west and south edge of the veranda floor
WEST = (-15.69, -18.13, -20.57, -23.05)   # columns along Third, the last at the corner
SOUTH = (-94.72, -92.35)
CHIMNEYS = [(-91.68, -17.7, -1.08), (-87.64, -18.95, -1.52)]
# The yard, on the grid.
LINE, SENECA, BACK, NORTH = -104.9, -32.95, -71.2, 6.9
GATE = (-19.3, -16.7)
CURB = [(-32.95, -14.97), (-26, -15.14), (-19.4, -15.32), (-12.9, -15.5), (6.9, -16.05)]
COPING = [(-102.5, -14.27), (-99.3, -13.84), (-93.8, -13.1), (-85.7, -12.02), (-72.6, -10.38), (-71.2, -10.17)]
POST = .545
# Shrubs of the older model that would stand in the house, the walks or the walls.
CLEAR = [(-97.6, -23.7, -89.5, -14.8), (-104, -32.5, -96, -14.8), (-90.4, -25.5, -73, -13.6), (-105.3, -19.6, -96, -15.4)]


def along(table, at):
    """A height from [place, height] in rising order of places."""
    for (a, p), (b, q) in zip(table, table[1:]):
        if at <= b:
            break
    return p+(q-p)*(at-a)/(b-a)


class Side:
    """A wall seen from outside: u runs along it, d away from it, z up."""

    def __init__(self, t, at, out):
        self.t, self.at, self.out = t, at, out

    def point(self, u, d, z):
        a, s = self.out
        return (self.at+s*d, u, z) if a == 'x' else (u, self.at+s*d, z)

    def box(self, m, u, d, z, w, deep, h, ao=25):
        x, y, z = self.point(u, d+deep/2, z)
        self.t.box(m, x, y, z, *((deep, w) if self.out[0] == 'x' else (w, deep)), h, ao)

    def face(self, m, *pts, uv=False):
        pts = [self.point(*p) for p in pts]
        # Outward faces run against the clock as seen from outside.
        if (self.out[0] == 'x') != (self.out[1] > 0):
            pts = pts[::-1]
            if uv:
                pts = pts[2:]+pts[:2]
        self.t.face(m, *pts, uv=uv)

    def pole(self, m, a, b, r, R=None, N=5):
        self.t.pole(m, self.point(*a), self.point(*b), r, R, N)


def clapboards(side, u, w, low, high, peak=None):
    """A thin shadow under every board, 14 cm apart. With a peak they narrow up the gable."""
    z = low+.14
    while z < (peak[1] if peak else high)-.05:
        a, b = u, w
        if peak and z > high:
            f = (z-high)/(peak[1]-high)
            a, b = u+(peak[0]-u)*f, w+(peak[0]-w)*f
        side.face(TAN, (a, .006, z-.012), (b, .006, z-.012), (b, .006, z+.006), (a, .006, z+.006))
        z += .14


def block(t, shape, low, high, sides):
    a, b, c, d = shape
    t.box(WALL, (a+c)/2, (b+d)/2, low, c-a, d-b, high-low)
    planes = dict(W=(a, ('x', -1), b, d), E=(c, ('x', 1), b, d), S=(b, ('y', -1), a, c), N=(d, ('y', 1), a, c))
    for k in sides:
        at, out, u, v = planes[k]
        s = Side(t, at, out)
        clapboards(s, u, v, low, high)
        for w in (u+.07, v-.07):
            s.box(TRIM, w, 0, low, .14, .03, high-low)


def window(side, u, low, high, w, lit=0, hood=True, curtain=False, bars=False):
    """A sash window. The casing swells into two ears and a round key over a low arch."""
    side.box(SHADOW, u, 0, low, w+.04, .02, high-low)
    side.face(lit or GLASS, (u-w/2, .03, low), (u+w/2, .03, low), (u+w/2, .03, high), (u-w/2, .03, high), uv=True)
    if curtain:
        for s in (-1, 1):
            side.face(LACE, (u+s*w*.27-w*.15, .036, low+.08), (u+s*w*.27+w*.15, .036, low+.08), (u+s*w*.27+w*.15, .036, high-.1), (u+s*w*.27-w*.15, .036, high-.1))
    middle = (low+high)/2
    side.box(SASH, u, .03, middle-.03, w, .035, .06)
    for s in (-1, 1):
        side.box(SASH, u+s*(w/2-.025), .03, low, .05, .025, high-low)
        side.box(TRIM, u+s*(w/2+.075), 0, low-.05, .15, .07, high-low+.05)
    if bars:
        side.box(SASH, u, .03, low, .03, .02, high-low)
    side.box(TRIM, u, 0, low-.13, w+.42, .13, .09)
    side.box(TRIM, u, 0, high, w+.3, .08, .15)
    for s in (-1, 1):
        side.box(SASH, u+s*(w/2-.05), .03, high-.07, .1, .03, .07)
    if hood:
        for s in (-1, 1):
            side.box(TRIM, u+s*(w/2+.07), 0, high-.32, .26, .085, .34)
        disc(side, TRIM, u, high+.2, .25, .1)
        disc(side, TAN, u, high+.3, .27, .06, half=True)
        disc(side, WALL, u, high+.22, .13, .12)


def disc(side, m, u, z, r, deep, half=False, n=8):
    k = n//2 if half else n
    p = [(u+r*cos(pi*2*i/n), z+r*sin(pi*2*i/n)) for i in range(k+(1 if half else 0))]
    for i in range(1, len(p)-1):
        side.face(m, (*p[0][:1], deep, p[0][1]), (p[i][0], deep, p[i][1]), (p[i+1][0], deep, p[i+1][1]))
    for i in range(len(p) if not half else len(p)-1):
        a, b = p[i], p[(i+1) % len(p)]
        side.face(m, (a[0], 0, a[1]), (b[0], 0, b[1]), (b[0], deep, b[1]), (a[0], deep, a[1]))


def bracket(side, u, z, deep=.52, high=.72, w=.11):
    """One of a pair under the eaves: a scroll with a white knob and a drop."""
    p = [(0, z), (deep, z), (deep, z-.12), (deep*.55, z-high*.4), (deep*.3, z-high*.8), (0, z-high)]
    for s in (-1, 1):
        v = u+s*w/2
        for i in range(1, len(p)-1):
            q = [(v, *p[0]), (v, *p[i]), (v, *p[i+1])]
            side.t.face(TRIM, *[side.point(*k) for k in (q if (s > 0) == (side.out in (('x', 1), ('y', -1))) else q[::-1])])
    for a, b in zip(p[1:], p[2:]):
        side.face(TRIM, (u-w/2, *b), (u+w/2, *b), (u+w/2, *a), (u-w/2, *a))
    side.pole(PAINT, (u, deep-.06, z-.2), (u, deep-.06, z-.1), .05, .05, 5)
    side.pole(PAINT, (u, .06, z-high-.13), (u, .06, z-high+.02), .03, .06, 5)


def eave(side, u, v, z, over=OVER, pairs=(), open_at=None):
    """The box of the eaves along one wall, and a frieze under it. open_at leaves the gable free."""
    for a, b in ([(u, open_at[0]), (open_at[1], v)] if open_at else [(u, v)]):
        c, w = (a+b)/2, b-a
        side.box(SHADOW, c, 0, z-.2, w, over-.06, .05)
        side.box(PAINT, c, over-.1, z-.22, w, .1, .13)
        side.box(TAN, c, over-.03, z-.09, w, .08, .05)
        side.box(TRIM, c, over-.06, z-.04, w, .13, .04)
        # The frieze ends with the wall, not with the eaves.
        a, b = a+over*(round(a+over, 2) in ENDS), b-over*(round(b-over, 2) in ENDS)
        side.box(TRIM, (a+b)/2, 0, z-1.02, b-a, .05, .07)
        side.box(TRIM, (a+b)/2, 0, z-.32, b-a, .1, .12)
    for q in pairs:
        for s in (-.17, .17):
            bracket(side, q+s, z-.2)


def slopes(t, wall, z, deck, top, over=OVER, open_side=None):
    """A hip roof cut off by a deck. wall and deck are x, y, x, y."""
    a, b, c, d = wall[0]-over, wall[1]-over, wall[2]+over, wall[3]+over
    e, f, g, h = deck
    low = [(a, b, z), (c, b, z), (c, d, z), (a, d, z)]
    up = [(e, f, top), (g, f, top), (g, h, top), (e, h, top)]
    for i in range(4):
        if i != open_side:
            j = (i+1) % 4
            t.face(SHINGLE, low[i], low[j], up[j], up[i])
            t.pole(SEAM, low[j], up[j], .045, N=4)
    t.face(SEAM, *up)


def balustrade(t, a, b, foot, top, step=.17, posts=()):
    """Turned balusters between two rails, from a to b."""
    (x, y), (u, v) = a, b
    long = abs(u-x)+abs(v-y)
    size = lambda w: (long, w) if y == v else (w, long)
    c = (x+u)/2, (y+v)/2
    t.box(TRIM, *c, foot, *size(.14), .06)
    t.box(TRIM, *c, top-.07, *size(.17), .07)
    n = max(1, round(long/step))
    for i in range(n):
        f = (i+.5)/n
        p, q = x+(u-x)*f, y+(v-y)*f
        t.pole(PAINT, (p, q, foot+.06), (p, q, (foot+top)/2), .055, .03, 4)
        t.pole(PAINT, (p, q, (foot+top)/2), (p, q, top-.07), .03, .05, 4)
    for f in posts:
        p, q = x+(u-x)*f, y+(v-y)*f
        t.box(TRIM, p, q, foot-.05, .19, .19, top-foot+.09)
        t.pole(TAN, (p, q, top+.04), (p, q, top+.16), .07, .02, 5)


def gable(t, side, u, half, z, foot, reach):
    """An open gable over the wall: its face, the boards of the rake and the roof behind it."""
    over = .824
    drop = (PEAK-z)/half
    inner = half-.32
    side.face(WALL, (u-inner, .012, foot), (u+inner, .012, foot), (u+inner, .012, z-.1), (u-inner, .012, z-.1))
    side.face(WALL, (u-inner, .012, z-.1), (u+inner, .012, z-.1), (u, .012, z-.1+inner*drop))
    clapboards(Side(t, side.at+.012*side.out[1], side.out), u-inner, u+inner, foot, z-.1, (u, z-.1+inner*drop))
    for s in (-1, 1):
        end, ridge = (u+s*half, over, z), (u, over, PEAK)
        back = [(u, -reach, PEAK), (u+s*half, -OVER*0-.0, z)]
        p = [ridge, end, back[1], back[0]]
        side.face(SHINGLE, *(p if s < 0 else p[::-1]))
        q = [(a, d, h-.12) for a, d, h in ((u, over-.04, PEAK), end, (u+s*half, 0, z), (u, 0, PEAK))]
        side.face(SHADOW, *(q[::-1] if s < 0 else q))
        for lift, deep, m, wide in ((-.2, over-.02, PAINT, .15), (-.055, over+.03, TAN, .06), (0, over+.05, TRIM, .05)):
            e = [(u, deep, PEAK+lift), (u, deep, PEAK+lift+wide), (u+s*(half+.03), deep, z+lift+wide), (u+s*(half+.03), deep, z+lift)]
            side.face(m, *(e if s < 0 else e[::-1]))
        for v in (.18, .42):
            side.face(TRIM, *[(u+s*half*w, .03, PEAK-(PEAK-z)*w-.3) for w in ((v, v+.1) if s > 0 else (v+.1, v))],
                      *[(u+s*half*w, .03, PEAK-(PEAK-z)*w-.16) for w in ((v+.1, v) if s > 0 else (v, v+.1))])


def diamond(side, u, z, r=.33):
    for d, m, k in ((.05, TRIM, r), (.06, GLASS, r*.62)):
        p = [(u, d, z-k), (u+k, d, z), (u, d, z+k), (u-k, d, z)]
        side.face(m, *p)
        if m == TRIM:
            for a, b in zip(p, p[1:]+p[:1]):
                side.face(m, (a[0], 0, a[2]), (b[0], 0, b[2]), b, a)


def chimney(t, x, y, top, foot):
    t.box(BRICK, x, y, foot, .72, .72, top-.95-foot)
    t.box(TRIM, x, y, top-1.0, .84, .84, .12)
    t.box(BRICK, x, y, top-.88, .74, .74, .2)
    for i, w in enumerate((.86, .98, 1.1)):
        t.box(TAN if i % 2 else BRICK, x, y, top-.68+i*.12, w, w, .12)
    a, b = .6, .36
    low = [(x-a, y-a, top-.32), (x+a, y-a, top-.32), (x+a, y+a, top-.32), (x-a, y+a, top-.32)]
    up = [(x+(p-x)*b/a, y+(q-y)*b/a, top) for p, q, _ in low]
    for i in range(4):
        t.face(TAN, low[i], low[(i+1) % 4], up[(i+1) % 4], up[i])
    t.face(SHADOW, *up)
    t.face(BRICK, *low[::-1])


def column(t, x, y, ways):
    """A post of the veranda. ways are the directions in which arches spring from it."""
    box, pole = t.box, t.pole
    box(TRIM, x, y, FLOOR, .36, .36, .36)
    box(PAINT, x, y, FLOOR+.36, .4, .4, .05)
    pole(PAINT, (x, y, FLOOR+.41), (x, y, FLOOR+.56), .15, .12, 8)
    pole(PAINT, (x, y, FLOOR+.56), (x, y, -10.72), .115, .105, 8)
    box(PAINT, x, y, -10.74, .34, .34, .05)
    pole(PAINT, (x, y, -10.7), (x, y, -10.44), .11, .13, 8)
    box(TAN, x, y, -10.44, .46, .46, .05)
    box(PAINT, x, y, -10.39, .2, .2, .58)
    for a, b in ways:
        # A quarter ring and a pierced corner, then a knob where the arch meets the beam.
        at = [(.1+.62*(1-cos(k*pi/8)), -10.4+.55*sin(k*pi/8)) for k in range(5)]
        for (p, z), (q, h) in zip(at, at[1:]):
            pole(PAINT, (x+a*p, y+b*p, z), (x+a*q, y+b*q, h), .045, N=4)
        pole(TRIM, (x+a*.1, y+b*.1, -9.93), (x+a*.36, y+b*.36, -10.05), .03, N=4)
        pole(TRIM, (x+a*.12, y+b*.12, -10.15), (x+a*.4, y+b*.4, -9.88), .03, N=4)
        pole(PAINT, (x+a*.82, y+b*.82, -10.1), (x+a*.82, y+b*.82, -9.87), .03, .06, 5)


def veranda(t):
    box = t.box
    W, S = PORCH
    N, E = -15.45, MAIN[0]
    x, y = W+.12, S+.12
    m = (W+FRONT[0])/2, (S+FRONT[1])/2
    # Floor, its edge, and under it panels bored with holes between piers.
    box(TAN, m[0], (S+N)/2, FLOOR-.07, FRONT[0]-W, N-S, .07)
    box(TAN, (FRONT[0]+E)/2, m[1], FLOOR-.07, E-FRONT[0], FRONT[1]-S, .07)
    west, south = Side(t, W+.06, ('x', -1)), Side(t, S+.06, ('y', -1))
    west.box(TAN, (S+N)/2, 0, FLOOR-.27, N-S, .02, .2)
    south.box(TAN, (W+E)/2, 0, FLOOR-.27, E-W, .02, .2)
    foot = -14.6
    for side, spans in ((west, [(WEST[1], WEST[2]), (WEST[2], WEST[3])]), (south, [(x, SOUTH[0]), (SOUTH[0], SOUTH[1]), (SOUTH[1], E-.05)])):
        for p, q in spans:
            a, b = min(p, q), max(p, q)
            side.box(SHADOW, (a+b)/2, -.05, FLOOR-.32, b-a, .06, .06)
            side.box(TRIM, (a+b)/2, -.03, foot, b-a, .02, FLOOR-.36-foot)
            n = round((b-a-.4)/.2)
            for i in range(n):
                u = (a+b)/2+(i-(n-1)/2)*.2
                for j in range(5):
                    z, r = FLOOR-.5-j*.2, .045
                    side.face(SHADOW, *([(u, .0, z-.07), (u+.05, .0, z), (u, .0, z+.07), (u-.05, .0, z)] if not j else
                                        [(u-r, .0, z-r), (u+r, .0, z-r), (u+r, .0, z+r), (u-r, .0, z+r)]))
            for u in (a, b):
                side.box(TRIM, u, -.03, foot, .5 if u in (x, y) else .36, .07, FLOOR-.27-foot)
    # The beam over the arches, the soffit, the cornice and its roof.
    for side, a, b in ((Side(t, x, ('x', -1)), y, N), (Side(t, y, ('y', -1)), x, E)):
        side.box(PAINT, (a+b)/2, -.09, -9.87, b-a, .18, .13)
        side.box(SHADOW, (a+b)/2, -.04, -9.74, b-a, .08, .24)
        n = round((b-a)/.2)
        for i in range(n):
            side.box(TRIM, a+(i+.5)*(b-a)/n, .04, -9.6, .07, .06, .1)
    roof = (W-.41, S-.41)
    for z, h, m_, inset in ((-9.5, .1, TRIM, .1), (-9.4, .06, TAN, .04), (-9.34, .09, PAINT, 0), (-9.25, .03, TAN, -.02)):
        a, b = roof[0]+inset, roof[1]+inset
        box(m_, (a+FRONT[0])/2, (b+N+.4)/2, z, FRONT[0]-a, N+.4-b, h)
        box(m_, (FRONT[0]+E)/2, (b+FRONT[1])/2, z, E-FRONT[0], FRONT[1]-b, h)
    top = -9.1
    t.face(SEAM, (roof[0], N+.4, -9.22), (roof[0], roof[1], -9.22), (x-.2, y-.2, top), (x-.2, N, top))
    t.face(SEAM, (roof[0], roof[1], -9.22), (E, roof[1], -9.22), (E, y-.2, top), (x-.2, y-.2, top))
    box(SEAM, (x-.2+FRONT[0])/2, (y-.2+N)/2, top-.02, FRONT[0]-x+.2, N-y+.2, .02)
    box(SEAM, (FRONT[0]+E)/2, (y-.2+FRONT[1])/2, top-.02, E-FRONT[0], FRONT[1]-y+.2, .02)
    bays = [0, (WEST[2]-y)/(N-y), (WEST[1]-y)/(N-y), 1]
    balustrade(t, (x, y), (x, N), top, -8.59, posts=bays)
    balustrade(t, (x, y), (E, y), top, -8.59, posts=[(SOUTH[0]-x)/(E-x), (SOUTH[1]-x)/(E-x)])
    balustrade(t, (x, N), (FRONT[0], N), top, -8.59)
    for i, v in enumerate(WEST):
        column(t, x, y if i == 3 else v, [(0, 1)]*(i > 0)+[(0, -1)]*(i < 3)+[(1, 0)]*(i in (0, 3)))
    for u in SOUTH:
        column(t, u, y, [(1, 0), (-1, 0)])
    for u, v in ((E-.08, y), (FRONT[0]-.06, WEST[0]+.1)):
        box(PAINT, u, v, FLOOR, .16, .16, -9.87-FLOOR)
    # The wide steps up from the yard, between boarded sides with a coping.
    a, b, low = -100.95, W, -14.55
    n = 8
    s, e = WEST[1]+.1, WEST[0]-.1
    for i in range(n):
        d = (b-a)/n
        u, z = a+i*d, low+(i+1)*(FLOOR-low)/n
        box(TAN, u+d/2, (s+e)/2, low-.2, d, e-s, z-low+.16)
        box(PAINT, u+d/2-.02, (s+e)/2, z-.04, d+.04, e-s, .04)
    for v in (s-.1, e+.1):
        for o in (-1, 1):
            p = [(a-.1, v+o*.09, low-.25), (b, v+o*.09, low-.25), (b, v+o*.09, FLOOR+.05), (a-.1, v+o*.09, low+.36)]
            t.face(WALL, *(p if o < 0 else p[::-1]))
        p = [(a-.1, v-.16, low+.36), (b, v-.16, FLOOR+.05), (b, v+.16, FLOOR+.05), (a-.1, v+.16, low+.36)]
        t.face(PAINT, *p[::-1])
        t.face(PAINT, *[(i, j, k+.09) for i, j, k in p])
        for j in (v-.16, v+.16):
            q = [(a-.1, j, low+.36), (b, j, FLOOR+.05), (b, j, FLOOR+.14), (a-.1, j, low+.45)]
            t.face(TAN, *(q if j < v else q[::-1]))
        box(TRIM, a-.22, v, low-.2, .34, .34, .62)
        box(PAINT, a-.22, v, low+.42, .46, .46, .09)


def doors(side, u, w, low, high, leaves=2):
    """Dark doors with round panels under tall ones, and a fanlight."""
    side.box(TRIM, u, 0, low, w+.42, .06, high-low+.72)
    side.box(SHADOW, u, .05, low, w, .03, high-low)
    side.box(TAN, u, .06, high, w+.1, .06, .09)
    side.face(9, (u-w*.42, .07, high+.12), (u+w*.42, .07, high+.12), (u+w*.42, .07, high+.42), (u-w*.42, .07, high+.42), uv=True)
    for s in (-1, 1):
        side.box(TRIM, u+s*w*.44, .05, high+.34, w*.16, .03, .12)
    disc(side, WALL, u, high+.62, .2, .1)
    for i in range(leaves):
        v = u+(i-(leaves-1)/2)*w/leaves
        k = w/leaves
        side.box(WALNUT, v, .08, low, k-.02, .02, high-low)
        side.box(13, v, .1, low+.98, k*.62, .015, high-low-1.12)
        disc(side, 13, v, low+.52, k*.33, .115)
        disc(side, WALNUT, v, low+.52, k*.2, .125)
    side.pole(BRONZE, (u+.06, .1, low+1), (u+.06, .16, low+1), .035, N=5)


def bay(t):
    """The window bay on the south side, with a balcony on it."""
    a, b, c, d = BAY
    box = t.box
    sides = [(Side(t, a, ('x', -1)), b, d, [(b+d)/2], .62), (Side(t, c, ('x', 1)), b, d, [(b+d)/2], .62), (Side(t, b, ('y', -1)), a, c, [(a+c)/2-.4, (a+c)/2+.4], .46)]
    m = (a+c)/2, (b+d)/2
    box(WALL, *m, -14.5, c-a, d-b, 5.2)
    for side, u, v, windows, w in sides:
        n = (u+v)/2, v-u
        side.box(TRIM, n[0], 0, -13.3, n[1]+.1, .06, .12)
        side.box(TRIM, n[0], 0, -12.72, n[1]+.12, .1, .08)
        for q in (u+.08, v-.08):
            side.box(PAINT, q, .0, -13.2, .16, .07, 3.52)
            side.box(TRIM, q, .0, -10.12, .2, .11, .1)
        for q in windows:
            side.box(TRIM, q, 0, -13.1, w, .05, .3)
            side.box(PAINT, q, .05, -13.02, w*.7, .02, .14)
            side.box(TRIM, q, 0, -9.98, w, .05, .3)
            side.box(PAINT, q, .05, -9.92, w*.75, .02, .16)
            window(side, q, -12.6, -10.25, w, hood=False, curtain=True)
        side.box(TRIM, n[0], 0, -9.58, n[1]+.1, .1, .09)
        bracket(side, u+.1, -9.05, .36, .5)
        bracket(side, v-.1, -9.05, .36, .5)
    for z, h, out, k in ((-9.1, .08, .36, SHADOW), (-9.02, .1, .42, PAINT), (-8.92, .05, .46, WALNUT), (-8.87, .03, .4, SEAM)):
        box(k, m[0], m[1]-out/2, z, c-a+2*out, d-b+out, h)
    e, f, g = a+.08, b+.08, c-.08
    balustrade(t, (e, f), (g, f), -8.84, -8.35, .16, posts=(0, 1))
    balustrade(t, (e, f), (e, d), -8.84, -8.35, .16)
    balustrade(t, (g, f), (g, d), -8.84, -8.35, .16)


def house(t):
    box = t.box
    foot = -14.6
    for a, b, c, d in (FRONT, MAIN, REAR, KITCHEN):
        box(STONE, (a+c)/2, (b+d)/2, foot, c-a-.1, d-b-.1, FLOOR-.2-foot)
        box(SHADOW, (a+c)/2, (b+d)/2, FLOOR-.24, c-a+.03, d-b+.03, .05)
        box(TRIM, (a+c)/2, (b+d)/2, FLOOR-.19, c-a+.06, d-b+.06, .24)
    low = FLOOR
    block(t, FRONT, low, EAVE-.1, 'WSN')
    block(t, MAIN, low, EAVE-.1, 'WSN')
    block(t, REAR, low, REAR_EAVE-.1, 'SNE')
    block(t, KITCHEN, low, KITCHEN_EAVE-.1, 'SNE')
    a, b, c, d = FRONT
    front, south, north = Side(t, a, ('x', -1)), Side(t, b, ('y', -1)), Side(t, d, ('y', 1))
    middle = (b+d)/2
    eave(front, b-OVER, d+OVER, EAVE, pairs=(b+.3, b+1.35, d-1.35, d-.3), open_at=(middle-1.18, middle+1.18))
    eave(south, a-OVER, c, EAVE, pairs=(a+.3, a+1.5, a+2.95, a+4.3))
    eave(north, a-OVER, c, EAVE, pairs=(a+.3, a+1.5, a+2.95, a+4.3))
    deck = 1.7
    slopes(t, FRONT, EAVE, (a+deck, b+deck, c+.8, d-deck), DECK, open_side=1)
    gable(t, front, middle, 1.9, EAVE, EAVE-1, 3.2)
    diamond(front, middle, -5.15)
    a, b, c, d = MAIN
    ridge = (a+c)/2
    for at, out, v in ((b, ('y', -1), d), (d, ('y', 1), b)):
        side = Side(t, at, out)
        eave(side, a-OVER, c+OVER, EAVE, pairs=(a+.3, c-.3), open_at=(ridge-1.6, ridge+1.6))
        gable(t, side, ridge, 2.2, EAVE, EAVE-.6, 3.5)
        # Two tall windows side by side open on the balcony.
        for q in (-.42, .42):
            window(side, ridge+.45+q, -8.35, -6.05, .62, hood=False, curtain=True)
        side.box(TRIM, ridge+.45, 0, -5.86, 1.9, .3, .12)
        for q in (-.85, .85):
            bracket(side, ridge+.45+q, -5.86, .28, .42)
    for u, v in ((b-OVER, FRONT[1]), (FRONT[3], d+OVER)):
        eave(Side(t, a, ('x', -1)), u, v, EAVE, pairs=((v-.55,) if v == FRONT[1] else (u+.6,)))
    eave(Side(t, c, ('x', 1)), b-OVER, d+OVER, EAVE)
    slopes(t, MAIN, EAVE, (a+deck, b+deck, c-deck, d-deck), DECK)
    t.box(SEAM, (FRONT[0]+deck+c-deck)/2, middle, DECK-.03, c-deck-FRONT[0]-deck, FRONT[3]-FRONT[1]-2*deck, .04)
    w, s, e, n = FRONT[0]+deck, FRONT[1]+deck, a+deck, FRONT[3]-deck
    balustrade(t, (w, s), (w, n), DECK, RAIL, .2, posts=(0, 1))
    balustrade(t, (w, s), (e, s), DECK, RAIL, .2)
    balustrade(t, (w, n), (e, n), DECK, RAIL, .2)
    balustrade(t, (e, b+deck), (c-deck, b+deck), DECK, RAIL, .2, posts=(0, 1))
    balustrade(t, (e, d-deck), (c-deck, d-deck), DECK, RAIL, .2, posts=(0, 1))
    balustrade(t, (c-deck, b+deck), (c-deck, d-deck), DECK, RAIL, .2)
    balustrade(t, (e, b+deck), (e, s), DECK, RAIL, .2)
    balustrade(t, (e, n), (e, d-deck), DECK, RAIL, .2)
    for x, y, top in CHIMNEYS:
        chimney(t, x, y, top, DECK-.3)
    a, b, c, d = REAR
    slopes(t, (a-OVER, b, c, d), REAR_EAVE, (a, b+2.6, c-2.2, d-2.6), -4.6, open_side=3)
    for at, out, u, v in ((b, ('y', -1), a, c+OVER), (d, ('y', 1), a, c+OVER), (c, ('x', 1), b-OVER, d+OVER)):
        eave(Side(t, at, out), u, v, REAR_EAVE, pairs=(c-.3,) if out[0] == 'y' else (b+.3, d-.3))
    a, b, c, d = KITCHEN
    slopes(t, (a-.5, b, c, d), KITCHEN_EAVE, (a, b+2.1, c-2.2, d-2.1), -8.15, .5, open_side=3)
    for at, out, u, v in ((b, ('y', -1), a, c+.5), (d, ('y', 1), a, c+.5), (c, ('x', 1), b-.5, d+.5)):
        eave(Side(t, at, out), u, v, KITCHEN_EAVE, .5)


def openings(t):
    a, b, c, d = FRONT
    west, south, north = Side(t, a, ('x', -1)), Side(t, b, ('y', -1)), Side(t, d, ('y', 1))
    for u in (-19.82, -17.07):
        window(west, u, -8.18, -6.42, .74, curtain=True)
    window(west, -19.4, -12.68, -10.2, 1.05, lit=9, hood=False, curtain=True, bars=True)
    doors(west, -16.5, 1.4, FLOOR, -10.55)
    window(south, -92.85, -8.18, -6.3, .74, lit=8)
    window(south, -93, -12.68, -10.2, .9, hood=False, curtain=True)
    # The north side is known from U and V only, which show a plain wall and the gable.
    window(north, -92.85, -8.18, -6.3, .74)
    doors(Side(t, MAIN[0], ('x', -1)), -22.55, 1.05, FLOOR, -10.72)
    a, b, c, d = MAIN
    window(Side(t, d, ('y', 1)), (a+c)/2, -12.6, -10.2, .74)
    a, b, c, d = REAR
    south, north, east = Side(t, b, ('y', -1)), Side(t, d, ('y', 1)), Side(t, c, ('x', 1))
    window(south, -84.05, -8.3, -6.95, .5)
    window(south, -81.03, -9.32, -7.12, .55)
    window(south, -81.22, -12.65, -10.2, .55, lit=10)
    for u in (-83.2, -81):
        window(north, u, -9.3, -7.1, .7, lit=8 if u < -82 else 0)
        window(north, u, -12.65, -10.2, .7)
    for u in (-21.5, -17):
        window(east, u, -8.6, -6.95, .7)
    a, b, c, d = KITCHEN
    window(Side(t, c, ('x', 1)), -20.6, -12, -10.3, .75, hood=False)
    window(Side(t, d, ('y', 1)), -75.2, -12, -10.3, .75, hood=False)
    side = Side(t, d, ('y', 1))
    side.box(TRIM, -77.6, 0, FLOOR, 1.15, .06, 2.3)
    side.box(WALNUT, -77.6, .05, FLOOR, .9, .03, 2.15)


def fence(t, a, b, flat):
    """The cast iron fence: spears, and between each two a ring held by four bars.
    flat(p) is the place p metres along it with the height of its foot."""
    n = round((b-a)/POST)
    d = (b-a)/n
    high = .72

    def at(p, h):
        x, y, z = flat(p)
        return x, y, z+h
    for i in range(n+1):
        p = a+i*d
        big = i in (0, n)
        t.pole(IRON, at(p, 0), at(p, high+.1), .045 if big else .016, N=5 if big else 3)
        t.pole(IRON, at(p, high+.07), at(p, high+.2), .045 if not big else .07, .004, 4)
        if i == n:
            break
        m = p+d/2
        for h in (.05, high):
            t.pole(IRON, at(p, h), at(p+d, h), .014, N=3)
        ring = [(m+.12*cos(k*pi/3), high/2+.02+.12*sin(k*pi/3)) for k in range(6)]
        for q, r in zip(ring, ring[1:]+ring[:1]):
            t.pole(IRON, at(*q), at(*r), .012, N=3)
        for s in (-1, 1):
            for h in (.05, high):
                t.pole(IRON, at(m+s*d/2, h), at(m+s*.085, high/2+.02+(.085 if h > .1 else -.085)), .01, N=3)


def solid(t, m, near, far):
    """A prism between two outlines of the same corners, with every face turned outward."""
    middle = [sum(p[i] for p in near+far)/len(near+far) for i in range(3)]
    n = len(near)
    for face in [near, far]+[[near[k], near[(k+1) % n], far[(k+1) % n], far[k]] for k in range(n)]:
        (a, b, c), out = face[:3], [face[0][i]-middle[i] for i in range(3)]
        u, v = [b[i]-a[i] for i in range(3)], [c[i]-a[i] for i in range(3)]
        way = (u[1]*v[2]-u[2]*v[1])*out[0]+(u[2]*v[0]-u[0]*v[2])*out[1]+(u[0]*v[1]-u[1]*v[0])*out[2]
        t.face(m, *(face if way > 0 else face[::-1]))


def wall(t, m, a, b, across, low, high, coping=0.):
    """A straight wall from a to b with its faces at `across`, and a sloping top. A dark line marks each joint."""
    axis, u, v = across

    def outline(s, e, foot, top):
        return [(k, s, z) if axis == 'x' else (s, k, z) for z, k in ((foot, u-e), (foot, v+e), (top, v+e), (top, u-e))]
    n = max(1, round((b-a)/2.4))
    for i in range(n):
        p, q = a+(b-a)*i/n, a+(b-a)*(i+1)/n
        solid(t, m, outline(p, 0, low, high(p)), outline(q, 0, low, high(q)))
        if coping:
            solid(t, TRIM, outline(p, .06, high(p), high(p)+coping), outline(q, .06, high(q), high(q)+coping))
        if i:
            solid(t, SHADOW, outline(p-.008, .004, low, high(p)-.02), outline(p+.008, .004, low, high(p)-.02))


def yard(t, ground):
    """The walls on Third and Seneca and behind, the fence, the steps and the walks."""
    curb, coping = (lambda y: along(CURB, y)), (lambda x: along(COPING, x))
    deep = -17
    wall(t, TRIM, SENECA, GATE[0], ('x', LINE, LINE+.36), deep, curb)
    wall(t, TRIM, GATE[1], NORTH, ('x', LINE, LINE+.36), deep, curb)
    turn = -102.5
    wall(t, TRIM, LINE+.36, turn, ('y', SENECA, SENECA+.36), deep, lambda x: curb(SENECA))
    wall(t, TRIM, turn, BACK+.1, ('y', SENECA, SENECA+.42), deep, lambda x: coping(x)-.1, .1)
    wall(t, TRIM, SENECA+.42, 4, ('x', BACK, BACK+.4), -14, lambda y: -10.37+.01*max(0, y+30), .1)
    fence(t, SENECA+.15, GATE[0], lambda y: (LINE+.18, y, curb(y)))
    fence(t, GATE[1], NORTH, lambda y: (LINE+.18, y, curb(y)))
    fence(t, LINE+.18, turn, lambda x: (x, SENECA+.18, curb(SENECA)))
    # Seven stone steps through the wall and a flagged path to the house.
    flight = grades['horton_lot']['yard']['flights'][0]
    a, b, s, n, low, high = flight
    for i in range(7):
        d = (b-a)/7
        z = low+(i+1)*(high-low)/7
        t.box(TRIM, a+(i+.5)*d, (s+n)/2, low-.4, d, n-s, z-low+.4)
        t.box(SHADOW, a+(i+.02)*d, (s+n)/2, z-.07, .01, n-s, .02)
    for y in (s-.14, n+.14):
        t.box(TRIM, (LINE+.3+b)/2, y, deep, b-LINE-.3, .28, along(CURB, y)-deep)
    a, b, s, n, low, high = grades['horton_lot']['yard']['flights'][1]
    k = 4
    for i in range(k):
        p, q = a+(b-a)*i/k, a+(b-a)*(i+1)/k
        z = low+(high-low)*(i+.5)/k
        t.box(30+i, (p+q)/2, (s+n)/2, z-.2, q-p-.03, n-s, .2)
    # Plank walks outside the walls. The later streets bring their own.
    for y in range(-92, 57, 2):
        a, b = LINE-2.6, LINE-.02
        P = [(x, v, ground(x, v)+.07) for x, v in ((a, y), (b, y), (b, y+1.97), (a, y+1.97))]
        t.face(BOARDS, *P, uv=False)
        t.face(BOARDS, *[(P[i][0], P[i][1], P[i][2]-(.16 if j else 0)) for i, j in ((3, 0), (0, 0), (0, 1), (3, 1))])
    x = LINE+.0
    while x < BACK-.1:
        b = min(BACK, x+1.5)
        P = [(u, v, ground(u, v)+.07) for u, v in ((x, SENECA-2.6), (b-.02, SENECA-2.6), (b-.02, SENECA-.02), (x, SENECA-.02))]
        t.face(BOARDS, *P)
        t.face(BOARDS, *[(P[i][0], P[i][1], P[i][2]-(.16 if j else 0)) for i, j in ((0, 1), (1, 1), (1, 0), (0, 0))])
        x = b
    # The picket fence on the north side, which UW seattle/929 shows.
    for i in range(int((BACK-LINE)/.16)):
        x = LINE+.5+i*.16
        if x < BACK:
            z = max(ground(x, NORTH-.1), ground(x, NORTH+.2))
            t.box(PAINT, x, NORTH, z-.1, .075, .02, 1.15, 25)
            if i % 15 == 0:
                w = min(2.4, BACK-x)
                for h in (.25, .8):
                    e = max(ground(x+w, NORTH-.1), ground(x+w, NORTH+.2))
                    t.pole(PAINT, (x, NORTH+.03, z+h), (x+w, NORTH+.03, e+h), .035, N=4)


def build(t, ground):
    t.rotate(*PIVOT, TURN)
    house(t)
    openings(t)
    bay(t)
    veranda(t)
    t.rotate()
    yard(t, ground)
