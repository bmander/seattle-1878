"""The foot of Marion and the craft off it, from Peterson's views of 1878.

No. 2 is F and No. 1 is AY, both taken from the end of Yesler's wharf. F shows
the log wall of Front Street open for 14 m at Marion, a bare beach below it
and three small craft. AY shows three rafts of saw logs north of the hulk and
a deckhouse on her. fit_quay.py turns their pixels into the places used here.
"""
from math import atan2, ceil, cos, hypot, pi, sin
from random import Random

WATER = -54.65
# Limits of the opening in the log wall. North of it the wall steps back.
OPEN = (-324.6, -311)
# The deck under Front ends here. Farther north F shows only the beach.
DECK_END = -388
# Rafts in AY. The water inside them is nearly covered.
RAFTS = [
    [(-452,-212),(-456.3,-230.7),(-450.4,-258.7),(-432,-278),(-412,-284),(-380,-273),(-392.3,-222),(-405.4,-197),(-427,-196)],
    [(-487.3,-294.1),(-494,-312.6),(-487.3,-331.8),(-468.8,-346.9),(-451.6,-343.5),(-449.3,-320.7),(-454.1,-298.2),(-461,-291.3),(-475.3,-288.3)]]
# A low walk of two logs and planks across the foot of the opening.
WALK = [(-333, -303, -54.1), (-333, -310.5, -53.7), (-333, -318, -53.3), (-333, -325, -53.55), (-333, -332, -54.12)]
# Outline of the logs between the wharf and the open water, F and AY.
COVE = [(-514.2,-339.6),(-502.4,-330.1),(-483.8,-336.9),(-468.8,-346.9),(-453.5,-351.8),(-431.4,-351.9),(-419.5,-357),
        (-410.5,-369.6),(-410.8,-384.2),(-404,-400),(-394,-446),(-440,-426),(-486,-390),(-501.9,-369.1)]


def inside(x, y, ring):
    odd = False
    for (a, b), (c, d) in zip(ring, ring[1:]+ring[:1]):
        if (b > y) != (d > y) and x < (c-a)*(y-b)/(d-b)+a:
            odd = not odd
    return odd


def keep(t, end):
    """The ground laid between two calls, for the walker's feet."""
    vertices, indices, _ = t.bins['base']
    if not end:
        keep.start = len(vertices), len(indices)
        return
    v, i = keep.start
    mesh = t.place.setdefault('foreshore', dict(vertices=[], faces=[], walk=[list(p) for p in WALK]))
    shift = len(mesh['vertices'])-v
    mesh['vertices'] += [[round(k, 3) for k in p[:3]] for p in vertices[v:]]
    mesh['faces'] += [k+shift for k in indices[i:]]


def beach(t):
    """Sand and drift logs from the wall down to the water."""
    rng = Random(18780606)
    vertices, indices, _ = t.bins['base']
    keep(t, 0)
    lines = (0, 3, 7, 11, 15, 19)
    count = ceil((-310-DECK_END)/3)
    for j in range(count+1):
        y = DECK_END+j*(-310-DECK_END)/count
        # The shore lies at x -341 off Marion and nearer the wall farther south.
        width = t.interp(y, [(-388, 15), (-372, 12), (-345, 13), (-318, 16), (-310, 12)])+.7*sin(y*.4)
        for i, k in enumerate(lines):
            k = k/15*width
            z = -53.75-(WATER+53.75)*-1*k/width if k < width else WATER-.35*(k-width)
            if 0 < i < 4:
                z += .1*sin(y*.9+i*2)
            v = len(vertices)
            vertices.append((-325-k, round(y, 2), round(z, 3), 62, 120 if i < 4 else 60, 0, 26))
            if i and j:
                b = v-len(lines)
                indices.extend((b-1, v, b, b-1, v-1, v))
    keep(t, 1)
    for _ in range(46):
        y = rng.choice((rng.uniform(DECK_END+3, -328), rng.uniform(-385, -345)))
        x, a, n = -325-rng.uniform(1.4, 10), rng.gauss(pi/2, .35), rng.uniform(2.5, 7)
        z = -53.6-.9*(-325-x)/14
        t.chunk()
        t.pole(rng.choice((39, 39, 22, 23)), (x-cos(a)*n/2, y-sin(a)*n/2, z), (x+cos(a)*n/2, y+sin(a)*n/2, z+rng.uniform(-.1, .25)),
               rng.uniform(.13, .3), rng.uniform(.1, .2), 6)
    t.chunk()


def opening(t):
    """Earth and fallen logs in the gap at Marion, between two crib ends."""
    rng = Random(18780607)
    low, high = OPEN
    reach = 7.4
    t.chunk()
    def z(u, y):
        # u runs from the street edge, 0, to the beach, 1.
        top = t.land(-325, y)-.05
        return top+(-53.95-top)*u**.86+(.28*sin(y*1.7+u*9)+.2*sin(y*.8-u*6))*4*u*(1-u)
    rows, columns = 8, 9
    at = lambda i, j: (-325-reach*i/rows, low+(high-low)*j/columns, z(i/rows, low+(high-low)*j/columns))
    vertices, indices, _ = t.bins['base']
    keep(t, 0)
    for i in range(rows+1):
        for j in range(columns+1):
            v = len(vertices)
            vertices.append((*(round(k, 3) for k in at(i, j)), 62, 165+60*((i*3+j*5) % 4)//3, 0, 26))
            if i and j:
                b = v-columns-1
                indices.extend((b-1, b, v, b-1, v, v-1))
    keep(t, 1)
    for _ in range(26):
        u, y = rng.uniform(.12, .9), rng.uniform(low+1, high-1)
        a, n = rng.gauss(0, .7), rng.uniform(1.8, 4.6)
        ends = [(-325-reach*min(.98, max(.02, u+s*cos(a)*n/2/reach)), min(high-.3, max(low+.3, y+s*sin(a)*n/2))) for s in (-1, 1)]
        t.chunk()
        t.pole(rng.choice((39, 22, 23, 39)), *((p, q, z((-325-p)/reach, q)+.16) for p, q in ends), rng.uniform(.12, .24), rng.uniform(.1, .17), 6)
    # The ends of the cribs step down the slope, log over log.
    for y, side in ((low, -1), (high, 1)):
        top = t.land(-325, y)
        courses = 16
        t.chunk()
        for j in range(courses):
            h = -53.9+(top-.3+53.9)*j/(courses-1)
            out = .5+(reach-.6)*(1-j/(courses-1))**1.1
            t.pole(39, (-324.9, y+side*.1, h), (-325-out-rng.uniform(0, .5), y+side*.1, h), .22, .2, 7)
            if j % 3 == 1:
                t.pole(39, (-325-out*.8, y-.5, h+.2), (-325-out*.8, y+.5, h+.2), .16, .16, 6)
        t.pole(39, (-325-reach, y-side*.35, -53.4), (-325.3, y-side*.35, top-.9), .2, .16, 6)
    t.chunk()
    points = WALK
    for p, q in zip(points, points[1:]):
        t.chunk()
        for s in (-.36, .36):
            t.pole(39, (p[0]+s, p[1], p[2]), (q[0]+s, q[1], q[2]), .13, .13, 6)
        for k in (0, .5):
            x, y, h = (a+(b-a)*k for a, b in zip(p, q))
            for s in (-.4, .4):
                t.pole(39, (x+s, y, -55), (x+s, y, h), .1, .09, 6)
        for k in range(9):
            y, h = (a+(b-a)*(k+.5)/9 for a, b in zip(p[1:], q[1:]))
            t.box(22, -333, y, h+.11, 1.05, .74, .06)
    t.chunk()


def hull(t, bow, stern, beam, high, sheer, paint=13, deck=22):
    """A small round hull between two places on the water. Returns a frame."""
    (a, b), (c, d) = bow, stern
    n, turn = hypot(a-c, b-d), atan2(b-d, a-c)
    x, y = (a+c)/2, (b+d)/2
    t.rotate(x, y, turn)
    t.chunk()
    def rib(k, side, up):
        w = beam/2*(1-max(0, (k-.45)/.55)**2.4)*(.72+.28*min(1, k/.2))
        return (x-n/2+n*k, y+side*w*(.62+.38*up), WATER-.3+(high+.3+sheer*(2*k-.9)**2)*up)
    for i in range(10):
        k, m = i/10, (i+1)/10
        for s in (-1, 1):
            t.face(paint, rib(k, s, 0), rib(m, s, 0), rib(m, s, 1), rib(k, s, 1))
            t.pole(2 if paint == 13 else 22, rib(k, s, 1), rib(m, s, 1), .05, N=4)
        t.face(deck, rib(k, -1, .72), rib(k, 1, .72), rib(m, 1, .72), rib(m, -1, .72))
    t.face(paint, rib(0, -1, 0), rib(0, 1, 0), rib(0, 1, 1), rib(0, -1, 1))
    return x, y, n


def craft(t):
    # A sloop at anchor. The top of her mast is at row 527 in F.
    x, y, n = hull(t, (-387.1, -337.2), (-393.3, -347.4), 3.1, .75, .45)
    foot, mast = WATER+.6, -46.4
    m = x+n*.2
    t.pole(22, (m, y, foot), (m, y, mast), .1, .05, 7)
    t.pole(22, (x+n/2-.5, y, foot+.6), (x+n/2+2, y, foot+.95), .07, .05, 5)
    t.pole(22, (m-.1, y, foot+1.1), (x-n/2-.3, y, foot+1.35), .07, .05, 5)
    t.pole(2, (m-.4, y, foot+1.28), (x-n/2+.6, y, foot+1.5), .16, .1, 6)
    t.box(2, x-n*.06, y, foot-.1, 2.6, 1.5, .72)
    t.box(24, x-n*.06, y, foot+.62, 2.8, 1.7, .07)
    for p in ((x+n/2+1.9, y, foot+.95), (m-.5, y-1.4, foot+.25), (m-.5, y+1.4, foot+.25)):
        t.pole(5, (m, y, mast-.5), p, .018, .018, 4)
    t.rotate()
    # A rowing boat nearer the beach.
    x, y, n = hull(t, (-383.2, -376.3), (-384.1, -372.1), 1.35, .42, .2)
    for k in (-.9, .2, 1.1):
        t.box(24, x+k, y, WATER+.28, .26, 1.1, .05)
    t.rotate()
    # A flat scow drawn up at the edge of the beach.
    (a, b), (c, d) = (-345.6, -376.8), (-357.7, -372.4)
    n, turn = hypot(a-c, b-d), atan2(b-d, a-c)
    x, y, w = (a+c)/2, (b+d)/2, 4.2
    t.rotate(x, y, turn)
    t.chunk()
    top = [(-n/2, -53.95), (-n/2+2, -54.05), (n/2-2.4, -53.8), (n/2, -53.45)]
    keel = [(-n/2+.5, -54.45), (-n/2+2, -54.95), (n/2-2.4, -54.9), (n/2-.6, -54.0)]
    for (p, q), (r, s) in zip(zip(top, keel), zip(top[1:], keel[1:])):
        for side in (-1, 1):
            t.face(5, (x+q[0], y+side*w/2, q[1]), (x+s[0], y+side*w/2, s[1]), (x+r[0], y+side*w/2, r[1]), (x+p[0], y+side*w/2, p[1]))
            t.pole(22, (x+p[0], y+side*w/2, p[1]), (x+r[0], y+side*w/2, r[1]), .08, N=4)
        t.face(24, (x+p[0], y-w/2, p[1]-.06), (x+r[0], y-w/2, r[1]-.06), (x+r[0], y+w/2, r[1]-.06), (x+p[0], y+w/2, p[1]-.06))
    for (p, q) in ((top[0], keel[0]), (top[-1], keel[-1])):
        t.face(5, (x+q[0], y-w/2, q[1]), (x+q[0], y+w/2, q[1]), (x+p[0], y+w/2, p[1]), (x+p[0], y-w/2, p[1]))
    for k in range(7):
        t.pole(22, (x-n/2+2+k*.3, y-1.6+k*.45, -53.9), (x+n/2-3.4, y-1.4+k*.42, -53.65), .1, .09, 5)
    t.rotate()
    t.chunk()


def rafts(t):
    rng = Random(18780608)
    for ring in RAFTS:
        for (a, b), (c, d) in zip(ring, ring[1:]+ring[:1]):
            t.chunk()
            t.pole(39, (a, b, WATER+.12), (c, d, WATER+.12), .25, .21, 6)
        # Logs lie along the raft in some places and across it in others.
        xs, ys = zip(*ring)
        y = min(ys)
        while y < max(ys):
            x = min(xs)+rng.uniform(0, 4)
            while x < max(xs):
                turn = pi/2+.55*sin(x*.09+y*.06)+(1.2 if sin(x*.23-y*.11) > .75 else 0)+rng.gauss(0, .12)
                n = rng.uniform(7, 14)
                a, b = cos(turn)*n/2, sin(turn)*n/2
                if all(inside(x+k*a, y+k*b, ring) and not inside(x+k*a, y+k*b, COVE) for k in (-1, 0, 1)):
                    t.chunk()
                    r = rng.uniform(.22, .42)
                    t.pole(rng.choice((39, 39, 22, 24, 20)), (x-a, y-b, WATER+.06), (x+a, y+b, WATER+.09), r, r*.8, 5)
                x += rng.uniform(.8, 1.5)
            y += rng.uniform(3.4, 5)
    t.chunk()


def deckhouse(t, x, y, turn):
    """The white house, stack and broken bulwarks on the hulk in AY."""
    t.rotate(x, y, turn)
    t.chunk()
    deck = -51.85
    # Its west side runs from column 670 to 716 of the scan, rows 320 to 334.
    l, r, s, w = -5.4, 7.2, 1.7, 3.6
    u, m = (l+r)/2, r-l
    t.box(2, x+u, y+.3, deck, m, w, 2.35)
    t.box(24, x+u, y+.3, deck+2.35, m+.7, w+.7, .13)
    side = y+.3-w/2
    for k, width, z, h in ((-4.1, 1.7, .05, 2.0), (-.9, .95, .05, 2.1), (1.4, 1.05, .05, 2.1), (3.6, .8, 1.35, .6)):
        t.box(5, x+k, side-.03, deck+z, width, .07, h)
        for e in (-1, 1):
            t.box(24, x+k+e*(width/2+.05), side-.05, deck+z, .1, .09, h+.08)
    t.pole(5, (x-1.4, y+.8, deck+2.4), (x-1.4, y+.8, deck+5), .42, .4, 10)
    for k, h in ((9.2, 6.4), (12.5, 3.2), (-9.5, 2.6)):
        t.pole(22, (x+k, y, deck), (x+k, y, deck+h), .24, .2, 7)
    rng = Random(18780609)
    for k in range(34):
        a = -9+k*.62
        if rng.random() < .82:
            t.box(22, x+a, y-4.05-.35*(a+9)/20, deck-.4, .2, .14, rng.uniform(.7, 1.35))
    t.box(16, x+9.5, y-.6, deck, 2.2, 1.6, .9)
    t.pole(39, (x-9, y-4.4, deck-1.6), (x+2.5, y-5.3, deck-1.7), .2, .17, 6)
    t.rotate()
    t.chunk()


# Single piles that S and F show in front of the sheds and in the cove north of
# Marion: x, y and top. S has them at a lower tide. The line of each comes from
# its picture. Its distance is that of the shed fronts, or of its foot in F.
PILES = [(-351.6, -396.7, -52.2), (-351.2, -399.1, -48.9), (-351.2, -401.9, -51.4), (-351.2, -404.8, -50.2),
         (-351.2, -406.8, -53.2), (-351.2, -407.6, -51.7), (-348.7, -409.9, -51.6), (-348.7, -412.7, -50.8),
         (-352.0, -418.1, -51.1), (-364.9, -438.8, -52.0),
         (-380.2, -294.8, -53.2), (-345.9, -275.0, -51.1), (-341.1, -279.8, -49.1), (-347.2, -292.4, -51.5),
         (-351.5, -301.0, -51.2), (-353.0, -302.8, -51.5), (-347.4, -303.7, -51.3),
         (-344.2, -286.5, -53.1), (-344.0, -287.9, -53.1), (-343.9, -288.7, -53.1)]
# Logs on the beach and along the wall: ends and radius.
LOGS = [((-335.6, -348.0, -54.1), (-337.7, -357.6, -54.2), .5),       # S 80 to 230, 805 to 825
        ((-336.8, -359.5, -53.9), (-342.5, -361.6, -54.45), .74),     # S 225 to 260, a cut butt toward the water
        ((-339.4, -349.8, -54.4), (-345.0, -351.6, -54.6), .5),       # S 60 to 85
        ((-336.6, -250.5, -54.55), (-336.0, -257.5, -54.5), .3),      # F 205 to 335, 590 to 600
        ((-335.6, -256.0, -54.5), (-334.9, -262.0, -54.55), .26)]


def finds(t):
    """Piles, timbers, a boat, a ladder and logs of the beach in S and F."""
    rng = Random(18780610)
    for x, y, top in PILES:
        t.chunk()
        r = rng.uniform(.17, .23)
        t.pole(39, (x, y, -56.4), (x+rng.uniform(-.08, .08), y+rng.uniform(-.08, .08), top), r, r*.85, 7)
    for p, q, r in LOGS:
        t.chunk()
        t.pole(22 if r > .4 else 39, p, q, r, r*.9, 9)
    # Two long squared timbers, almost white, float in front of the sheds.
    for x, a, b in ((-352.4, -389.5, -397.8), (-353.1, -396.8, -405.3)):
        t.chunk()
        t.box(2, x, (a+b)/2, WATER-.15, .55, a-b, .42)
    x, y, n = hull(t, (-354.5, -406.0), (-354.7, -409.4), 1.3, .4, .18)
    for k in (-.8, .5):
        t.box(24, x+k, y, WATER+.26, .24, 1.05, .05)
    t.rotate()
    # A ladder and a case of boards lean on the log wall.
    t.chunk()
    foot, head = (-327.0, -368.6, -53.95), (-325.2, -369.25, -49.4)
    for s in (-.21, .21):
        t.pole(24, (foot[0], foot[1]+s, foot[2]), (head[0], head[1]+s, head[2]), .04, .04, 4)
    for k in range(1, 15):
        x, y, z = (a+(b-a)*k/15 for a, b in zip(foot, head))
        t.pole(24, (x, y-.22, z), (x, y+.22, z), .025, .025, 4)
    for k in range(6):
        y = -370.25-.29*k
        t.face(2 if k % 2 else 24, (-327.3, y-.27, -53.75), (-327.3, y, -53.75), (-326.4, y, -51.6), (-326.4, y-.27, -51.6))
    t.chunk()


def build(t):
    beach(t)
    opening(t)
    craft(t)
    rafts(t)
    finds(t)
